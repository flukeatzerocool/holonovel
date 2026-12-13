// content-integrity.ts — pure referential and state checks for the packaged
// starter Novel. [gate helper]
//
// Used by check-content-integrity.ts and its self-test. The checks are
// content-specific by design: they guard the shipped Torre Nosferatu artifact
// against the defect classes that passed every existing gate (stale NPC and
// faction places, promised-but-empty containers, dead keys, candle state
// contradictions, destructive world effects, full increment clocks, and
// hazards bound to an inactive clock).

export interface IntegrityFinding {
  code: string;
  message: string;
  path: string;
}

export interface IntegrityReport {
  findings: IntegrityFinding[];
  checked: { rooms: number; things: number; npcs: number; countdowns: number };
}

const STALE_BEATS = ["caged iron stairwell", "social on the first floor", "dead lantern"];

function lower(value: unknown): string {
  return String(value ?? "").toLowerCase();
}

function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

export function auditContent(artifact: any): IntegrityReport {
  const findings: IntegrityFinding[] = [];
  const add = (code: string, message: string, path: string): void => {
    findings.push({ code, message, path });
  };

  const rooms = asArray(Object.values(artifact?.world?.rooms ?? {}));
  const things = asArray(Object.values(artifact?.world?.things ?? {}));
  const npcs = asArray(Object.values(artifact?.npcs ?? {}));
  const countdowns = (artifact?.countdowns ?? {}) as Record<string, any>;
  const roomNames = new Set(rooms.map((room) => lower(room?.name)));
  const thingNames = new Set(things.map((thing) => lower(thing?.name)));

  for (const npc of npcs) {
    const location = lower(npc?.location);
    if (location && !roomNames.has(location)) {
      add("npc-location", `NPC '${npc?.name}' is at '${npc?.location}', which is not a room`, `npcs.${npc?.id ?? npc?.name}`);
    }
  }

  for (const faction of asArray(artifact?.factions)) {
    for (const territory of asArray(faction?.territory)) {
      if (!roomNames.has(lower(territory))) {
        add("faction-territory", `Faction '${faction?.name}' claims '${territory}', which is not a room`, `factions.${faction?.id ?? faction?.name}`);
      }
    }
  }

  for (const beat of asArray(artifact?.story_beats)) {
    const text = lower(beat?.scene_preview);
    for (const stale of STALE_BEATS) {
      if (text.includes(stale)) {
        add("story-beat-stale", `Story beat '${beat?.beat}' contains stale phrase '${stale}'`, `story_beats.${beat?.beat}`);
      }
    }
  }

  for (const thing of things) {
    const location = lower(thing?.location);
    if (!location) continue;
    const type = String(thing?.locationType ?? "room");
    if (type === "room" && !roomNames.has(location)) {
      add("thing-location", `Thing '${thing?.name}' is in '${thing?.location}', which is not a room`, `world.things.${thing?.name}`);
    }
    if (type !== "room" && !thingNames.has(location)) {
      add("thing-location", `Thing '${thing?.name}' is in '${thing?.location}', which is not a thing`, `world.things.${thing?.name}`);
    }
  }

  for (const [name, clock] of Object.entries(countdowns)) {
    if (clock?.direction === "increment" && Number(clock?.ticks) >= Number(clock?.total)) {
      add("clock-start", `Increment clock '${name}' starts full at ${clock?.ticks}/${clock?.total}`, `countdowns.${name}`);
    }
    const effect = clock?.world_effect;
    if (!effect) continue;
    const target = lower(effect?.target);
    const targetExists = effect?.type === "property" ? thingNames.has(target) : roomNames.has(target);
    if (!targetExists) {
      add("effect-target", `Countdown '${name}' targets '${effect?.target}', which does not exist`, `countdowns.${name}.world_effect`);
    }
    if (effect?.type === "describe" && targetExists) {
      add("describe-overwrite", `Countdown '${name}' replaces the authored description of '${effect?.target}'`, `countdowns.${name}.world_effect`);
    }
  }

  for (const thing of things) {
    const name = String(thing?.name ?? "");
    const description = lower(thing?.description);
    if (/candle/i.test(name) && thing?.lit === false && /\bflame\b|\blit\b|\bburn/.test(description)) {
      add("candle-state", `Candle '${name}' is unlit but described as burning`, `world.things.${name}`);
    }
    if (/candle/i.test(name) && thing?.lit === true && /\bunlit\b|\bdead\b/.test(description)) {
      add("candle-state", `Candle '${name}' is lit but described as unlit`, `world.things.${name}`);
    }
  }

  const doorKeys = new Set(
    things.filter((thing) => thing?.kind === "door" && thing?.key).map((thing) => lower(thing.key)),
  );
  for (const thing of things) {
    const name = String(thing?.name ?? "");
    const description = lower(thing?.description);
    if (/jar/i.test(name) && thing?.openable === false && /key inside|key visible/.test(description)) {
      add("container-promise", `Jar '${name}' promises a key inside but cannot be opened`, `world.things.${name}`);
    }
    if (!/key/i.test(name) || /^page\b/i.test(name) || /jar/i.test(name)) continue;
    if (!/plate/i.test(name) && !doorKeys.has(lower(name))) {
      add("dead-key", `Key '${name}' opens no door`, `world.things.${name}`);
    }
    if (/painted/i.test(name) && /\biron\b/.test(description)) {
      add("key-state", `Painted key '${name}' is described as iron`, `world.things.${name}`);
    }
    if (/plate/i.test(name) && /\biron key\b/.test(description)) {
      add("key-state", `Key plate '${name}' is described as a key`, `world.things.${name}`);
    }
    if (/scale/i.test(name) && /\biron key\b/.test(description)) {
      add("key-state", `Scale '${name}' is described as a key`, `world.things.${name}`);
    }
  }

  for (const room of rooms) {
    const annotations = (room?.annotations ?? {}) as any;
    const hazard = annotations?.encounter ?? annotations?.trap;
    if (!hazard) continue;
    const kind = annotations?.encounter ? "encounter" : "trap";
    const resource = String(hazard?.resource ?? "");
    if (!countdowns[resource]) {
      add("hazard-resource", `${room?.name}: ${kind} resource '${resource}' is not an active countdown`, `world.rooms.${room?.name}.annotations`);
    }
    if (annotations?.trap) {
      const snuff = String(annotations.trap?.snuff ?? "");
      const clock = countdowns[snuff];
      if (!clock) {
        add("hazard-snuff", `${room?.name}: trap snuff clock '${snuff}' is not active`, `world.rooms.${room?.name}.annotations`);
      } else if (clock?.direction === "increment" && Number(clock?.ticks) >= Number(clock?.total)) {
        add("hazard-snuff", `${room?.name}: trap snuff clock '${snuff}' starts full (${clock?.ticks}/${clock?.total})`, `world.rooms.${room?.name}.annotations`);
      }
    }
  }

  return {
    findings,
    checked: {
      rooms: rooms.length,
      things: things.length,
      npcs: npcs.length,
      countdowns: Object.keys(countdowns).length,
    },
  };
}
