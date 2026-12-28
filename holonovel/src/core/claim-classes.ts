// claim-classes.ts — declared state-claim class per host tool action (REQ-196h).
//
// REQ-196h requires every tool action to declare whether it claims persistent
// Novel state (`novel`), a persistent server-level store outside the Novel
// (`server`: roster, codex, artifact registry, archive files, server notes),
// session or in-memory state only (`session`), or nothing (`none`).
//
// The declaration is code, not a document table, so the completeness gate in
// `scripts/test-claim-classes.ts` reads the same source the handler reports.
// Classification follows the primary success path of the handler. Actions that
// write a persistent store only when no Novel is active (character create,
// NPC create, adventure generate with target codex) are declared by their
// Novel-active path; the no-Novel fallback is named here rather than split
// into a second class, because the action's reply claims the same logical
// object either way. Ruleset-derived tools are not in this map: their class is
// derived from `schema.kind` through `claimClassForRulesetKind`.

export type ClaimClass = "novel" | "server" | "session" | "none";

export const CLAIM_CLASSES: readonly ClaimClass[] = ["novel", "server", "session", "none"];

export interface ClaimClassCounts {
  novel: number;
  server: number;
  session: number;
  none: number;
  unclassified: number;
}

/**
 * `<tool>.<action>` for an action-discriminated tool, `<tool>.*` for a tool
 * with no action parameter. Keys not present are unclassified.
 */
const DECLARATION: Readonly<Record<string, ClaimClass>> = {
  // ── Composite and session tools (no action parameter) ──────────────
  "set_badge.*": "session",
  "respond_decision.*": "novel",
  "manage_history.*": "novel",
  "run_command.*": "novel",
  "open_session.*": "session",
  "close_session.*": "session",
  "take_turn.*": "session",

  // ── Character: Novel entity when active, roster when not ──────────
  "manage_character.create": "novel",
  "manage_character.stage": "server",
  "manage_character.import": "novel",
  "manage_character.sheet": "none",
  "manage_character.set_active": "novel",
  "manage_character.personality": "novel",
  "manage_character.voice": "novel",
  "manage_character.signal": "novel",
  "manage_character.update": "novel",
  "manage_character.remove": "novel",
  "manage_character.roster_remove": "server",
  "manage_character.roster_list": "none",

  // ── World and causality (Novel world model) ───────────────────────
  "manage_world.list": "none",
  "manage_world.get": "none",
  "manage_world.create_room": "novel",
  "manage_world.update_room": "novel",
  "manage_world.remove_room": "novel",
  "manage_world.create_thing": "novel",
  "manage_world.update_thing": "novel",
  "manage_world.remove_thing": "novel",
  "manage_world.create_exit": "novel",
  "manage_world.remove_exit": "novel",
  "manage_world.convert": "novel",
  "manage_world.generate": "novel",
  "manage_world.time": "none",
  "manage_world.advance_time": "novel",
  "manage_world.causal_propose": "novel",
  "manage_world.causal_admit": "novel",
  "manage_world.causal_reject": "novel",
  "manage_world.causal_list": "none",
  "manage_world.causal_state": "none",
  "manage_world.causal_ingress": "novel",
  "manage_causality.causal_propose": "novel",
  "manage_causality.causal_admit": "novel",
  "manage_causality.causal_reject": "novel",
  "manage_causality.causal_list": "none",
  "manage_causality.causal_state": "none",
  "manage_causality.causal_ingress": "novel",

  // ── Combat, conditions, countdowns, factions, vows ────────────────
  "manage_combat.init": "novel",
  "manage_combat.advance": "novel",
  "manage_combat.end": "novel",
  "manage_combat.add_participant": "novel",
  "manage_combat.remove_participant": "novel",
  "manage_combat.damage": "novel",
  "manage_combat.status": "none",
  "manage_condition.apply": "novel",
  "manage_condition.remove": "novel",
  "manage_condition.list": "none",
  "manage_countdown.set": "novel",
  "manage_countdown.advance": "novel",
  "manage_countdown.remove": "novel",
  "manage_countdown.list": "none",
  "manage_faction.create": "novel",
  "manage_faction.update": "novel",
  "manage_faction.remove": "novel",
  "manage_faction.list": "none",
  "manage_vow.set": "novel",
  "manage_vow.milestone": "novel",
  "manage_vow.resolve": "novel",
  "manage_vow.forsake": "novel",
  "manage_vow.list": "none",
  "manage_relationship.set": "novel",
  "manage_relationship.get": "none",

  // ── Scene and staging (Novel narrative panels) ────────────────────
  "manage_scene.set": "novel",
  "manage_scene.directive": "novel",
  "manage_scene.presence": "novel",
  "manage_scene.autonomy": "novel",
  "manage_scene.choices": "novel",
  "manage_scene.oracle": "novel",
  "manage_staging.presence": "novel",
  "manage_staging.autonomy": "novel",
  "manage_staging.cast": "novel",
  "manage_staging.next_speaker": "novel",

  // ── NPC, lore, corpus, story, notes ───────────────────────────────
  "manage_npc.create": "novel",
  "manage_npc.update": "novel",
  "manage_npc.remove": "novel",
  "manage_npc.list": "none",
  "manage_npc.get": "none",
  "manage_npc.import_card": "novel",
  "manage_npc.export_card": "none",
  "manage_npc.import_cof": "novel",
  "manage_lore.set": "novel",
  "manage_lore.update": "novel",
  "manage_lore.remove": "novel",
  "manage_lore.toggle": "novel",
  "manage_lore.group": "novel",
  "manage_lore.suggest": "none",
  "manage_lore.list": "none",
  "manage_lore.get": "none",
  "manage_lore.export": "none",
  "manage_lore.import": "novel",
  "manage_lore.set_secret": "novel",
  "manage_lore.reveal": "novel",
  "manage_lore.secret_list": "none",
  "manage_lore.knowledge": "none",
  "manage_corpus.corpus_register": "novel",
  "manage_corpus.corpus_list": "none",
  "manage_corpus.corpus_get": "none",
  "manage_corpus.corpus_route": "novel",
  "manage_corpus.corpus_grant": "novel",
  "manage_corpus.corpus_deny": "novel",
  "manage_corpus.corpus_access": "none",
  "manage_corpus.corpus_consume": "novel",
  "manage_corpus.corpus_acquisitions": "none",
  "manage_story.record": "novel",
  "manage_story.update": "novel",
  "manage_story.remove": "novel",
  "manage_story.list": "none",
  "manage_story.promote": "novel",
  "manage_note.set": "novel",
  "manage_note.remove": "novel",
  "manage_note.list": "none",
  "manage_note.set_server": "server",
  "manage_note.remove_server": "server",
  "manage_note.list_server": "none",

  // ── Belief, identity, knowledge, agents ───────────────────────────
  "manage_belief.list": "none",
  "manage_belief.get": "none",
  "manage_belief.evidence": "novel",
  "manage_belief.admit": "novel",
  "manage_belief.retract": "novel",
  "manage_belief.conflicts": "none",
  "manage_belief.reconcile": "novel",
  "manage_belief.knowledge_query": "none",
  "manage_belief.perception_record": "novel",
  "manage_belief.perception_list": "none",
  "manage_belief.perception_for_entity": "none",
  "manage_belief.perception_for_event": "none",
  "manage_belief.subjective_record": "novel",
  "manage_belief.subjective_list": "none",
  "manage_belief.subjective_verify": "none",
  "manage_belief.subjective_disclose": "novel",
  "manage_belief.subjective_recall": "novel",
  "manage_identity.stage": "server",
  "manage_identity.accept": "server",
  "manage_identity.reject": "server",
  "manage_identity.revert": "server",
  "manage_identity.list": "none",
  "manage_identity.snapshot": "server",
  "manage_identity.bootstrap": "server",
  "manage_knowledge.index_build": "session",
  "manage_knowledge.index_status": "none",
  "manage_knowledge.index_list": "none",
  "manage_knowledge.index_search": "none",
  "manage_knowledge.index_relations": "none",
  "manage_knowledge.graph_build": "session",
  "manage_knowledge.graph_status": "none",
  "manage_knowledge.graph_get": "none",
  "manage_knowledge.graph_nodes": "none",
  "manage_knowledge.graph_edges": "none",
  "manage_knowledge.graph_neighbors": "none",
  "manage_agent.create": "novel",
  "manage_agent.list": "none",
  "manage_agent.get": "none",
  "manage_agent.start": "novel",
  "manage_agent.advance": "novel",
  "manage_agent.complete": "novel",
  "manage_agent.fail": "novel",
  "manage_agent.cancel": "novel",

  // ── Context and diagnostics ───────────────────────────────────────
  "manage_context.recap": "none",
  "manage_context.verbosity": "session",
  "manage_context.briefing_order": "novel",
  "manage_context.discover": "none",
  "manage_session.recap": "none",
  "manage_session.verbosity": "session",
  "manage_session.briefing_order": "novel",
  "manage_session.discover": "none",
  "manage_diagnostics.health": "none",
  "manage_diagnostics.context_report": "none",
  "manage_diagnostics.compress": "none",
  "manage_diagnostics.compact": "novel",
  "manage_diagnostics.subscribe": "session",
  "manage_diagnostics.category": "session",
  "manage_diagnostics.event": "novel",
  "manage_diagnostics.history": "none",
  "manage_diagnostics.verify": "none",
  "manage_diagnostics.replay": "none",
  "manage_diagnostics.visibility_check": "novel",
  "manage_diagnostics.visibility_audit": "none",

  // ── Adventure and Novel lifecycle (server-level save files) ───────
  "manage_adventure.generate": "novel",
  "manage_adventure.generate_encounter": "novel",
  "manage_adventure.load": "novel",
  "manage_adventure.list": "none",
  "manage_novel.create": "server",
  "manage_novel.resume": "session",
  "manage_novel.switch": "session",
  "manage_novel.end": "server",
  "manage_novel.export": "server",
  "manage_novel.import": "server",
  "manage_novel.rename": "novel",
  "manage_novel.description": "novel",
  "manage_novel.list": "none",
  "manage_novel.archive": "server",
  "manage_novel.unarchive": "server",
  "manage_novel.info": "none",
  "manage_novel.genre": "novel",
  "manage_novel.complete_session_zero": "novel",
  "manage_novel.clone": "server",
  "manage_novel.branch": "server",
  "manage_novel.save_context": "novel",
  "manage_novel.get_context": "none",
  "manage_novel.checkpoint_set": "server",
  "manage_novel.checkpoint_list": "none",
  "manage_novel.checkpoint_restore": "server",
  "manage_novel.checkpoint_remove": "server",
  "manage_novel.provenance": "novel",
  "manage_archive.export": "server",
  "manage_archive.import": "server",
  "manage_archive.archive": "server",
  "manage_archive.unarchive": "server",
  "manage_archive.clone": "server",
  "manage_archive.branch": "server",
  "manage_archive.checkpoint_set": "server",
  "manage_archive.checkpoint_list": "none",
  "manage_archive.checkpoint_restore": "server",
  "manage_archive.checkpoint_remove": "server",

  // ── Ruleset packages, artifacts, codex, synthesis ─────────────────
  "manage_ruleset.search": "none",
  "manage_ruleset.install": "server",
  "manage_ruleset.remove": "server",
  "manage_ruleset.list": "none",
  "manage_ruleset.bind": "novel",
  "manage_ruleset.roll": "none",
  "manage_ruleset.reload": "server",
  "manage_ruleset.import_supplementary": "server",
  "manage_ruleset.remove_supplementary": "server",
  "manage_artifact.list": "none",
  "manage_artifact.install": "server",
  "manage_artifact.remove": "server",
  "manage_artifact.verify": "none",
  "manage_codex.set": "server",
  "manage_codex.list": "none",
  "manage_codex.get": "none",
  "manage_codex.capture": "server",
  "manage_codex.import": "server",
  "manage_codex.export": "server",
  "manage_codex.delete": "server",
  "manage_synthesis.run": "novel",
  "manage_synthesis.revert": "novel",
  "manage_synthesis.list": "none",
  "manage_synthesis.activate": "novel",
  "manage_synthesis.deactivate": "novel",
  "manage_synthesis.toggle": "novel",
  "manage_synthesis.toggle_action": "novel",
  "manage_synthesis.player_add": "novel",
  "manage_synthesis.player_remove": "novel",
  "manage_synthesis.player_list": "none",
  "manage_synthesis.verify": "none",
  "manage_synthesis.record_ruling": "novel",
  "manage_synthesis.revert_ruling": "novel",
  "manage_synthesis.ruling_list": "none",

  // ── Base capabilities: Fate, Ironsworn, Forged ────────────────────
  "resolve_fate.roll": "novel",
  "resolve_fate.aspect": "novel",
  "resolve_fate.fate_point": "novel",
  "resolve_fate.stress": "novel",
  "resolve_ironsworn.momentum": "novel",
  "resolve_ironsworn.move": "novel",
  "resolve_ironsworn.progress": "novel",
  "resolve_forged.action_roll": "novel",
  "resolve_forged.stress": "novel",
  "resolve_forged.downtime": "novel",
  "resolve_mechanic.roll": "none",
  "resolve_mechanic.fate_roll": "novel",
  "resolve_mechanic.fate_aspect": "novel",
  "resolve_mechanic.fate_point": "novel",
  "resolve_mechanic.fate_stress": "novel",
  "resolve_mechanic.ironsworn_momentum": "novel",
  "resolve_mechanic.ironsworn_move": "novel",
  "resolve_mechanic.ironsworn_progress": "novel",
  "resolve_mechanic.forged_action_roll": "novel",
  "resolve_mechanic.forged_stress": "novel",
  "resolve_mechanic.forged_downtime": "novel",
};

/** The claimed class for a host action, or `null` when undeclared. */
export function claimClassFor(tool: string, action?: string): ClaimClass | null {
  const key = action ? `${tool}.${action}` : `${tool}.*`;
  return DECLARATION[key] ?? null;
}

/** Every declared key, for a stale-declaration check. */
export function declaredClaimKeys(): string[] {
  return Object.keys(DECLARATION);
}

/** Counts over the declaration; `unclassified` is supplied by the caller. */
export function claimClassCounts(unclassified = 0): ClaimClassCounts {
  const counts: ClaimClassCounts = { novel: 0, server: 0, session: 0, none: 0, unclassified };
  for (const cls of Object.values(DECLARATION)) counts[cls]++;
  return counts;
}

/** Ruleset-derived tool kinds (REQ-042g, REQ-379, REQ-430). */
export type RulesetSchemaKind = "lookup" | "search" | "info" | "table" | "roll" | "create";

/** `create` writes the roster; every read kind claims nothing. */
export const RULESET_CLAIM_BY_KIND: Readonly<Record<RulesetSchemaKind, ClaimClass>> = {
  lookup: "none",
  search: "none",
  info: "none",
  table: "none",
  roll: "none",
  create: "server",
};

/**
 * At drain a package `create` also writes Novel state (the roster import into
 * the active Novel). It is counted separately from the server-tier roster
 * write (plan condition C-1) and never folded into the `create` kind.
 */
export const RULESET_DRAIN_CLAIM: ClaimClass = "novel";

/** The class a ruleset kind derives, or `null` for an unknown kind. */
export function claimClassForRulesetKind(kind: string): ClaimClass | null {
  return (RULESET_CLAIM_BY_KIND as Record<string, ClaimClass>)[kind] ?? null;
}

/**
 * Health payload: the declared counts plus any live action the declaration
 * does not cover. `unclassified` is `0` when the completeness gate is green.
 */
export function claimClassHealth(unclassified = 0): ClaimClassCounts {
  return claimClassCounts(unclassified);
}
