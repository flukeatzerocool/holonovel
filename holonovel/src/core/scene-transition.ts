/**
 * scene-transition.ts — build, apply, and render the scene `set` transition.
 * REQ-196h (a refusal leaves every store unchanged), REQ-076/REQ-081 (scene
 * state), REQ-087a (resolved scene-type catalog), REQ-250b (adventure
 * waypoint), REQ-252a (fast-forward), REQ-126 (lore stickiness).
 *
 * The plan is computed and validated in `buildSceneTransitionPlan`; nothing
 * mutates until `applySceneTransition` runs, and it writes only the scene
 * panels. The transition's side effects (countdowns, reactivity, discoveries,
 * faction autonomy, pacing reset, social cast, story moment, relationship
 * markers) stay in index.ts, in their existing order.
 */

import type { NovelState } from "./state.js";

export interface SceneTransitionArgs {
  description?: string;
  location?: string;
  time_of_day?: string;
  atmosphere?: string;
  scene_type?: string | string[];
  beat?: string;
  adventure_scene?: string | null;
  fast_forward?: {
    interval: string;
    changes?: Array<{ npc_id: string; location?: string; disposition?: string; condition?: string }>;
    skip_countdowns?: boolean;
  };
}

export interface SceneTransitionInput {
  args: SceneTransitionArgs;
  current: {
    description: string;
    location?: string;
    time_of_day?: string;
    atmosphere?: string;
    scene_type: string[];
    beat: string;
    adventure_scene: string | null;
  };
  derivedDescription: string | null;
  sceneTypes: string[];
  adventureScenes: string[];
  lore: Array<{ key: string; enabled: boolean; triggers: string[]; sticky: number; sticky_remaining: number }>;
  countdowns: Array<{ name: string; type: "round" | "narrative"; clock_type?: string; ticks: number }>;
  npcs: Array<{ id: string; location?: string; disposition?: string; conditions: string[] }>;
  presentIds: string[];
  now: string;
}

export interface FastForwardPlan {
  interval: string;
  summary: string;
  auditArgs: Record<string, unknown>;
  countdownWrites: Array<{ name: string; ticks: number }>;
  countdownRemovals: string[];
  npcWrites: Array<{ npc_id: string; location?: string; disposition?: string; condition?: string }>;
}

export interface SceneTransitionPlan {
  panels: {
    description: string;
    location?: string;
    time_of_day?: string;
    atmosphere?: string;
  };
  sceneType?: string[];
  beat?: string;
  waypointDefined: boolean;
  waypoint: string | null;
  historyEntry: NovelState["scene_history"][number] | null;
  isTransition: boolean;
  descriptionChanged: boolean;
  waypointChanged: boolean;
  hadScene: boolean;
  descriptionProvided: boolean;
  loreUpdates: Array<{ key: string; sticky_remaining: number }>;
  fastForward: FastForwardPlan | null;
}

export type SceneTransitionBuild =
  | { ok: true; plan: SceneTransitionPlan }
  | { ok: false; code: string; message: string; correctiveAction?: string };

// REQ-252a — the declared interval's magnitude for proportional countdown
// advancement. Digits win; number words cover the prose form the REQ's own
// acceptance criterion uses ("three days of travel"). Keyword-based and
// deterministic, never an NLP pass.
const INTERVAL_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, fortnight: 14, twenty: 20,
};
export function intervalMagnitude(interval: string): number {
  const digits = interval.match(/\d+/);
  if (digits) {
    const n = Number(digits[0]);
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }
  const lower = interval.toLowerCase();
  const week = lower.match(/(\w+)\s+weeks?/);
  if (week) {
    const n = INTERVAL_WORDS[week[1]!] ?? (Number(week[1]) || 1);
    return n * 7;
  }
  for (const [word, value] of Object.entries(INTERVAL_WORDS)) {
    if (new RegExp(`\\b${word}\\b`).test(lower)) return value;
  }
  return 1;
}

function fail(code: string, message: string, correctiveAction?: string): SceneTransitionBuild {
  return { ok: false, code, message, correctiveAction };
}

/**
 * Validate the whole transition and compute the panels it would write. Reads
 * only the plain input; no Novel or index-local state is touched.
 */
export function buildSceneTransitionPlan(input: SceneTransitionInput): SceneTransitionBuild {
  const { args, current } = input;
  const effectiveDescription = args.description !== undefined
    ? args.description
    : (input.derivedDescription ?? current.description);
  const hadScene = current.description !== "";
  const descriptionChanged = hadScene && current.description !== effectiveDescription;

  // REQ-087a — validate the requested scene types before anything is applied.
  let sceneType: string[] | undefined;
  if (args.scene_type !== undefined) {
    const requested = Array.isArray(args.scene_type) ? args.scene_type : [args.scene_type];
    const unknown = requested.filter((t) => !input.sceneTypes.includes(t));
    if (unknown.length > 0) {
      return fail("NOT_FOUND", `Unknown scene type '${unknown.join(", ")}'. Valid values: ${input.sceneTypes.join(", ")}.`);
    }
    sceneType = [...new Set(requested)];
  }

  // REQ-250b — validate the waypoint before anything is applied.
  let waypointDefined = false;
  let waypoint = current.adventure_scene;
  let waypointChanged = false;
  if (args.adventure_scene !== undefined) {
    waypointDefined = true;
    if (args.adventure_scene === "" || args.adventure_scene === null) {
      waypoint = null;
      waypointChanged = current.adventure_scene !== null;
    } else {
      if (!input.adventureScenes.includes(args.adventure_scene)) {
        return fail("NOT_FOUND", `Adventure scene '${args.adventure_scene}' not found in the structural index. Nearby scenes: ${input.adventureScenes.slice(0, 8).join(", ") || "(none)"}.`);
      }
      waypoint = args.adventure_scene;
      waypointChanged = current.adventure_scene !== args.adventure_scene;
    }
  }

  // REQ-252a — validate the fast-forward shape before anything is applied.
  const fastForward = args.fast_forward ? buildFastForward(input, effectiveDescription) : null;
  if (fastForward && "ok" in fastForward) return fastForward;

  const historyEntry = hadScene && descriptionChanged
    ? {
      timestamp: input.now,
      description: current.description,
      location: current.location,
      time_of_day: current.time_of_day,
      atmosphere: current.atmosphere,
      beat: current.beat,
      characters_present_ids: input.presentIds,
    }
    : null;

  // REQ-126 — recompute lore stickiness against the accepted description.
  const sceneLower = effectiveDescription.toLowerCase();
  const loreUpdates: Array<{ key: string; sticky_remaining: number }> = [];
  for (const entry of input.lore) {
    if (!entry.enabled) continue;
    const matched = (entry.triggers ?? []).some((t) => sceneLower.includes(t.toLowerCase()));
    if (matched) loreUpdates.push({ key: entry.key, sticky_remaining: entry.sticky });
    else if (entry.sticky_remaining > 0) loreUpdates.push({ key: entry.key, sticky_remaining: entry.sticky_remaining - 1 });
  }

  return {
    ok: true,
    plan: {
      panels: {
        description: effectiveDescription,
        location: args.location,
        time_of_day: args.time_of_day,
        atmosphere: args.atmosphere,
      },
      sceneType,
      beat: args.beat,
      waypointDefined,
      waypoint,
      historyEntry,
      isTransition: descriptionChanged || waypointChanged,
      descriptionChanged,
      waypointChanged,
      hadScene,
      descriptionProvided: args.description !== undefined,
      loreUpdates,
      fastForward: fastForward as FastForwardPlan | null,
    },
  };
}

function buildFastForward(input: SceneTransitionInput, effectiveDescription: string): FastForwardPlan | SceneTransitionBuild {
  const fastForward = input.args.fast_forward!;
  if (typeof fastForward.interval !== "string" || fastForward.interval.trim() === "") {
    return fail("INVALID_INPUT", "fast_forward.interval must be a non-empty string.");
  }
  for (const change of fastForward.changes ?? []) {
    if (!change || typeof change.npc_id !== "string" || change.npc_id.trim() === "") {
      return fail("INVALID_INPUT", "fast_forward.changes entries require a non-empty npc_id.");
    }
  }

  const ff: any = { interval: fastForward.interval, npc_changes: [], countdown_adjustments: [], lore_triggers: [] };
  const countdownWrites: Array<{ name: string; ticks: number }> = [];
  const countdownRemovals: string[] = [];
  const intervalSpan = intervalMagnitude(fastForward.interval);
  if (!fastForward.skip_countdowns) {
    for (const cd of input.countdowns) {
      // REQ-233b2 — a faction clock is transition-driven, not skip-driven;
      // its mirror is never decremented or deleted here.
      if (cd.clock_type === "faction") continue;
      // REQ-252a — narrative countdowns advance by the declared interval
      // and round countdowns advance proportionally to it.
      const decrement = cd.type === "round" ? Math.min(intervalSpan, cd.ticks) : intervalSpan;
      const ticks = cd.ticks - decrement;
      ff.countdown_adjustments.push({ name: cd.name, type: cd.type, ticks });
      if (ticks <= 0) {
        countdownRemovals.push(cd.name);
        ff.countdown_adjustments.push({ name: cd.name, fired: true });
      } else {
        countdownWrites.push({ name: cd.name, ticks });
      }
    }
  }
  // REQ-252a — location lore entries whose triggers match the new scene.
  const sceneLower = effectiveDescription.toLowerCase();
  for (const entry of input.lore) {
    if (!entry.enabled) continue;
    if ((entry.triggers ?? []).some((trigger) => trigger.length > 1 && sceneLower.includes(trigger.toLowerCase()))) {
      ff.lore_triggers.push(entry.key);
    }
  }
  const npcWrites: Array<{ npc_id: string; location?: string; disposition?: string; condition?: string }> = [];
  for (const change of fastForward.changes ?? []) {
    const npc = input.npcs.find((n) => n.id === change.npc_id);
    if (!npc) continue;
    const write: { npc_id: string; location?: string; disposition?: string; condition?: string } = { npc_id: change.npc_id };
    if (change.location !== undefined) write.location = change.location;
    if (change.disposition !== undefined) write.disposition = change.disposition;
    if (change.condition !== undefined && !npc.conditions.includes(change.condition)) write.condition = change.condition;
    npcWrites.push(write);
    ff.npc_changes.push({ npc_id: change.npc_id, location: change.location, disposition: change.disposition });
  }
  // REQ-252a/b — the bridging summary says what transpired during the
  // skipped interval: countdown deltas, NPC moves, and lore triggers.
  const bridged: string[] = [`During ${fastForward.interval}:`];
  if (ff.countdown_adjustments.length > 0) {
    bridged.push(`countdowns — ${ff.countdown_adjustments.map((c: any) => `${c.name} ${c.fired ? "fired" : `→ ${c.ticks}`}`).join(", ")}`);
  } else {
    bridged.push("countdowns — unchanged");
  }
  bridged.push(ff.npc_changes.length > 0
    ? `NPCs — ${ff.npc_changes.map((c: any) => `${c.npc_id}${c.location ? ` moved to ${c.location}` : ""}${c.disposition ? ` (${c.disposition})` : ""}`).join(", ")}`
    : "NPCs — unchanged");
  bridged.push(ff.lore_triggers.length > 0 ? `lore — ${ff.lore_triggers.join(", ")}` : "lore — no new triggers");
  ff.summary = bridged.join("; ");

  return {
    interval: fastForward.interval,
    summary: ff.summary,
    auditArgs: { interval: fastForward.interval, ...ff },
    countdownWrites,
    countdownRemovals,
    npcWrites,
  };
}

/**
 * Write the validated scene panels. Never validates and never returns an
 * error; the caller has already refused any invalid plan.
 */
export function applySceneTransition(novel: NovelState, plan: SceneTransitionPlan): void {
  if (plan.historyEntry) novel.scene_history.push(plan.historyEntry);
  novel.scene_description = plan.panels.description;
  if (plan.panels.location !== undefined) novel.scene_location = plan.panels.location;
  if (plan.panels.time_of_day !== undefined) novel.scene_time_of_day = plan.panels.time_of_day;
  if (plan.panels.atmosphere !== undefined) novel.scene_atmosphere = plan.panels.atmosphere;
  if (plan.sceneType !== undefined) novel.scene_type = plan.sceneType as NovelState["scene_type"];
  if (plan.beat !== undefined) novel.scene_beat = plan.beat;
  if (plan.waypointDefined) novel.adventure_scene_waypoint = plan.waypoint;
}

/** The user-facing reply for a committed scene set. */
export function renderSceneTransition(plan: SceneTransitionPlan, opts: { contradiction?: string | null } = {}): string {
  const summary = !plan.descriptionProvided && plan.beat !== undefined
    ? `beat ${plan.beat}`
    : plan.panels.description || (plan.panels.location ? `location ${plan.panels.location}` : "state updated");
  let output = `Scene set: ${summary}`;
  if (plan.fastForward) output += `\n\n[fast-forward] ${plan.fastForward.summary}`;
  if (opts.contradiction) output += `\n\n[WARNING] ${opts.contradiction}`;
  return output;
}
