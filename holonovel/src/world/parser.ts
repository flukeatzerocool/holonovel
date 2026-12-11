// Parser command dispatch — REQ-196
// Resolves natural-language commands against world-model current state.

import { WorldModel, WorldRoom, WorldThing, Direction, ROOM_DIRECTIONS, DIRECTION_ALIASES, resolveThingName, resolveThingInInventory, nearestVerbs, EXECUTABLE_EFFECT_KINDS, type PackageParserVerb } from "./model.js";

export interface ParserContext {
  world: WorldModel;
  currentRoom: string | null;
  inventory: string[]; // thing lowercased names
  badge: string | null;
  /** REQ-317c — the acting entity id, used to keep vehicle entry idempotent. */
  actorId?: string;
  /** REQ-197 — session-scoped room description mode (default `normal`). */
  descriptionMode?: "brief" | "verbose" | "normal";
  /** REQ-197b — rooms already described this session, for `normal` first-entry only. */
  seenRooms?: Set<string>;
  /** REQ-309b — verbs the caller may issue; filters nearest-verb hints. */
  allowedVerbs?: ReadonlySet<string>;
  /** REQ-196i — the active Novel's admitted package declarations, keyed by verb. */
  declarations?: ReadonlyMap<string, PackageParserVerb>;
}

/** REQ-196g — the resolved persistent effect of a successful command. */
export type CommandEffect =
  | { kind: "move"; room: string }
  | { kind: "take"; thing: string }
  | { kind: "drop"; thing: string }
  | { kind: "open" | "close" | "lock" | "unlock"; thing: string }
  | { kind: "put"; thing: string; target: string; placement: "container" | "supporter" | "room" }
  | { kind: "wear" | "remove" | "eat" | "drink"; thing: string }
  | { kind: "light" | "extinguish"; thing: string }
  | { kind: "switch"; thing: string; on: boolean }
  | { kind: "sit"; thing: string }
  | { kind: "stand" }
  | { kind: "enter"; thing: string }
  | { kind: "climb"; thing: string; room: string };

export interface ParserResult {
  prefix: "OK" | "WARNING" | "ERROR";
  code?: string;
  text: string;
  correctiveAction?: string;
  /** REQ-196e — numbered disambiguation prompt (rendered by the caller). */
  disambiguation?: { type: string; target: string; matches: Array<{ name: string; location: string }> };
  /** REQ-197a — status-line context, rendered after the room-description body. */
  status?: string;
  /** REQ-196g — present only on a success; the writer applies this object. */
  effect?: CommandEffect;
}

export function dispatchCommand(raw: string, ctx: ParserContext): ParserResult {
  const trimmed = raw.trim();
  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return { prefix: "ERROR", code: "INVALID_INPUT", text: "No command provided.", correctiveAction: "Try: look, go <direction>, examine <thing>, take <thing>, inventory, or wait." };

  const verb = tokens[0].toLowerCase();
  const args = tokens.slice(1);

  // Direction aliases as standalone commands
  if (verb in DIRECTION_ALIASES || ROOM_DIRECTIONS.includes(verb as any)) {
    const dir = DIRECTION_ALIASES[verb] || verb;
    return handleGo(dir, ctx);
  }

  switch (verb) {
    case "look":     return handleLook(ctx);
    case "go":       return handleGo(args[0] || "", ctx);
    case "walk":
    case "move":     return handleGo(args[0] || "", ctx);
    case "north":
    case "south":
    case "east":
    case "west":
    case "northeast":
    case "northwest":
    case "southeast":
    case "southwest":
    case "up":
    case "down":
    case "in":
    case "out":      return handleGo(verb, ctx);
    case "take":
    case "get":
    case "pick": {
      if (verb === "get" && args[0]?.toLowerCase() === "out") return handleExit(ctx);
      if (args[0] === "up" || args[0] === "") return handleGo(args[1] || "", ctx);
      return handleTake(args.join(" "), ctx);
    }
    case "drop":
    case "put": {
      // "put X in/on Y" vs "drop X"
      const inIdx = args.findIndex(a => a === "in" || a === "on");
      if (verb === "put" && inIdx > 0) {
        const thingName = args.slice(0, inIdx).join(" ");
        const targetName = args.slice(inIdx + 1).join(" ");
        return handlePut(thingName, targetName, ctx);
      }
      return handleDrop(args.join(" "), ctx);
    }
    case "open":    return handleOpen(args.join(" "), ctx);
    case "close":   return handleClose(args.join(" "), ctx);
    case "unlock":  return handleUnlock(args.join(" "), ctx);
    case "lock":    return handleLock(args.join(" "), ctx);
    case "inventory":
    case "i":       return handleInventory(ctx);
    case "examine":
    case "x":
    case "look at":
    case "search": {
      return handleExamine(args.join(" "), ctx);
    }
    case "wait":    return { prefix: "OK", text: "Time passes." };
    case "switch": {
      const onOff = args[0]?.toLowerCase();
      if (onOff === "on" || onOff === "off") return handleSwitch(onOff, args.slice(1).join(" "), ctx);
      return { prefix: "ERROR", code: "INVALID_INPUT", text: "Switch what on or off?", correctiveAction: "Try: switch on <device> or switch off <device>." };
    }
    case "wear":    return handleWear(args.join(" "), ctx);
    case "remove":  return handleRemove(args.join(" "), ctx);
    case "read":    return handleRead(args.join(" "), ctx);
    case "eat":     return handleConsume("eat", args.join(" "), ctx);
    case "drink":   return handleConsume("drink", args.join(" "), ctx);
    case "climb":   return handleClimb(args.join(" "), ctx);
    case "jump":    return handleJump(args.join(" "), ctx);
    case "enter":   return handleEnter(args.join(" "), ctx);
    case "exit":    return handleExit(ctx);
    case "sit":     return handleSit(args.join(" "), ctx);
    case "stand":   return handleStand(ctx);
    case "push":    return handlePushPull("push", args.join(" "), ctx);
    case "pull":    return handlePushPull("pull", args.join(" "), ctx);
    case "light":   return handleLightExtinguish("light", args.join(" "), ctx);
    case "extinguish": return handleLightExtinguish("extinguish", args.join(" "), ctx);
    case "listen":  return handleListen(ctx);
    case "smell":   return handleSmell(ctx);
    case "touch":   return handleTouch(args.join(" "), ctx);
    case "insert":  return handleInsert(args.join(" "), ctx);
    default: {
      // REQ-196i / REQ-222g — a declared verb executes its declared effect.
      // Single-token admission plus PARSER_RESERVED_TOKENS guarantees it
      // reached here rather than an earlier branch.
      const decl = ctx.declarations?.get(verb);
      if (decl) {
        if (!EXECUTABLE_EFFECT_KINDS.has(decl.effect.kind)) {
          return {
            prefix: "ERROR",
            code: "NOT_EXECUTABLE",
            text: `Declared verb '${verb}' is not executable in this build (extended tier).`,
            correctiveAction: "Use `help` to list executable commands.",
          };
        }
        return dispatchDeclaredVerb(decl, args, ctx);
      }
      // REQ-196c — an unrecognized command is a not-implemented refusal that
      // names the three nearest valid verbs it may use (REQ-309b filters the
      // list to the caller's vocabulary).
      const nearest = nearestVerbs(verb, ctx.allowedVerbs, 3);
      return {
        prefix: "ERROR",
        code: "UNIMPLEMENTED",
        text: nearest.length > 0
          ? `Unknown verb '${verb}'. Valid commands include: ${nearest.join(", ")}.`
          : `Unknown verb '${verb}'.`,
        correctiveAction: nearest.length > 0
          ? `Use one of: ${nearest.join(", ")}.`
          : "Use `help` to list the available commands.",
      };
    }
  }
}

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  let current = "";
  while (i < input.length) {
    if (input[i] === '"') {
      const end = input.indexOf('"', i + 1);
      if (end === -1) {
        current += input.slice(i);
        i = input.length;
      } else {
        tokens.push(input.slice(i + 1, end));
        i = end + 1;
      }
      continue;
    }
    if (input[i] === " ") {
      if (current) tokens.push(current);
      current = "";
      i++;
      continue;
    }
    current += input[i];
    i++;
  }
  if (current) tokens.push(current);
  return tokens;
}

function getRoom(name: string, ctx: ParserContext): WorldRoom | undefined {
  return ctx.world.rooms.get(name.toLowerCase());
}

function getRoomThings(roomName: string, ctx: ParserContext): WorldThing[] {
  const things: WorldThing[] = [];
  const rl = roomName.toLowerCase();
  for (const [, thing] of ctx.world.things) {
    if (!thing.location) continue;
    const loc = thing.location.toLowerCase();
    if (loc === rl && thing.locationType === "room") {
      things.push(thing);
    }
  }
  return things;
}

function getThingsInContainer(containerName: string, ctx: ParserContext): WorldThing[] {
  const things: WorldThing[] = [];
  const cl = containerName.toLowerCase();
  for (const [, thing] of ctx.world.things) {
    if (thing.location?.toLowerCase() === cl && thing.locationType === "container") {
      things.push(thing);
    }
  }
  return things;
}

function getThingsOnSupporter(supporterName: string, ctx: ParserContext): WorldThing[] {
  const things: WorldThing[] = [];
  const sl = supporterName.toLowerCase();
  for (const [, thing] of ctx.world.things) {
    if (thing.location?.toLowerCase() === sl && thing.locationType === "supporter") {
      things.push(thing);
    }
  }
  return things;
}

function getThing(name: string, ctx: ParserContext): WorldThing | undefined {
  const exact = ctx.world.things.get(name.trim().toLowerCase());
  if (exact) return exact;
  const lower = name.trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
  return [...ctx.world.things.values()].find((t) => {
    const k = t.name.toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
    return k === lower || k.includes(lower) || lower.includes(k);
  });
}

// Resolve a thing that is reachable from the current room: room things, the
// contents of open containers and supporters in the room, the room's doors,
// and the actor's own inventory. Mirrors the side-effect writer's room scope
// (`findMatchingThing` in index.ts) so the parser never reports [OK] for an
// object the writer cannot affect (F2/F5).
function getReachableThing(name: string, ctx: ParserContext): WorldThing | undefined {
  const norm = (s: string) => s.toLowerCase().trim().replace(/^the\s+/, "").replace(/^an?\s+/, "");
  const want = norm(name);
  if (!want) return undefined;
  const candidates: WorldThing[] = [];
  const room = ctx.currentRoom;
  if (room) {
    const rl = room.toLowerCase();
    for (const [, t] of ctx.world.things) {
      const loc = t.location?.toLowerCase();
      if (loc === rl) { candidates.push(t); continue; }
      if (t.locationType === "supporter" || t.locationType === "container") {
        const parent = ctx.world.things.get(t.location?.toLowerCase() ?? "");
        if (parent && parent.location?.toLowerCase() === rl && (t.locationType === "supporter" || (parent.openable && parent.open))) {
          candidates.push(t);
        }
      }
    }
    const roomObj = ctx.world.rooms.get(rl);
    if (roomObj?.doorRefs) {
      for (const [, doorName] of roomObj.doorRefs) {
        const d = ctx.world.things.get(String(doorName).toLowerCase());
        if (d) candidates.push(d);
      }
    }
  }
  for (const inv of ctx.inventory ?? []) {
    const t = ctx.world.things.get(String(inv).toLowerCase());
    if (t) candidates.push(t);
  }
  const exact = candidates.find((t) => norm(t.name) === want);
  if (exact) return exact;
  return candidates.find((t) => norm(t.name).includes(want) || want.includes(norm(t.name)));
}

export function bareName(name: string): string {
  return name.replace(/^(?:the|an?)\s+/i, "");
}

function normInv(s: string): string {
  return s.toLowerCase().trim().replace(/^the\s+/, "").replace(/^an?\s+/, "");
}

/** REQ-196g — the inventory stores the canonical key; compare article-free. */
function carries(ctx: ParserContext, name: string): boolean {
  const want = normInv(name);
  return ctx.inventory.some((entry) => normInv(entry) === want);
}

function getHeldThing(name: string, ctx: ParserContext): WorldThing | undefined {
  const thing = getThing(name, ctx);
  return thing && carries(ctx, thing.name) ? thing : undefined;
}

function handleLook(ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "You are nowhere. The world model has not been populated.", correctiveAction: "Use an adventure module or CRUD tools to populate the world model." };
  }
  const room = getRoom(ctx.currentRoom, ctx);
  if (!room) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `Room '${ctx.currentRoom}' not found.` };
  }

  // REQ-197b — `brief` returns name + exits; `normal` returns the full body on
  // first entry and name + exits afterwards; `verbose` always returns the full
  // body. The seen-set is session-scoped and owned by the caller.
  const mode = ctx.descriptionMode ?? "normal";
  const roomKey = room.name.toLowerCase();
  const alreadySeen = ctx.seenRooms?.has(roomKey) ?? false;
  ctx.seenRooms?.add(roomKey);
  if (mode === "brief" || (mode === "normal" && alreadySeen)) {
    const directions = [...room.exits.keys()];
    return {
      prefix: "OK",
      text: room.name,
      status: directions.length > 0 ? `Exits: ${directions.join(", ")}.` : "There are no obvious exits.",
    };
  }

  let text = `${room.name}\n${room.description || "There is nothing special about this place."}`;

  // Visible things
  const roomThings = getRoomThings(ctx.currentRoom, ctx).filter(t => t.locationType === "room");
  const containerThings = getThingsInContainer(ctx.currentRoom, ctx);
  const supporterThings = ctx.world.things.get(ctx.currentRoom.toLowerCase())?.kind === "supporter"
    ? getThingsOnSupporter(ctx.currentRoom, ctx) : [];

  const visibleThings = [...roomThings, ...containerThings, ...supporterThings];
  if (visibleThings.length > 0) {
    const names = visibleThings.map(t => `${bareName(t.name)}${t.portable ? "" : " (fixed)"}`);
    text += `\n\nYou can see: ${names.join(", ")}.`;
  }

  // REQ-367 — property propagation across containment: a lit+switched_on device
  // inside a transparent container reports its light state to the room; an
  // opaque/dark boundary at any level hides recursively contained contents.
  for (const [, t] of (ctx.world as any)?.things ?? new Map()) {
    if (t.locationType !== "container" && t.locationType !== "room") continue;
    const isOpaque = (t.transparent === false || t.transparent === undefined) && t.openable;
    const inner = (ctx.world as any)?.things ? [...(ctx.world as any).things.values()].filter((i: any) => i.location && String(i.location).toLowerCase() === t.name.toLowerCase() && i.locationType === "container") : [];
    if (!isOpaque && inner.length > 0) {
      for (const i of inner) {
        if (i.lit && i.switched_on) text += `\nA glowing ${bareName(i.name)} (inside the ${bareName(t.name)}).`;
        else if (i.lit) text += `\nA dark ${bareName(i.name)} (inside the ${bareName(t.name)}).`;
      }
    } else if (isOpaque && (t.openable || t.kind === "container")) {
      const hasContents = [...(ctx.world as any)?.things?.values() ?? []].some((i: any) => i.location && String(i.location).toLowerCase() === t.name.toLowerCase());
      if (hasContents) text += `\nA ${bareName(t.name)} (opaque, what's inside is hidden).`;
    }
  }

  // Exits
  const exitList: string[] = [];
  for (const [dir, target] of room.exits) {
    const door = room.doorRefs.get(dir);
    if (door) {
      const doorThing = getThing(door, ctx);
      if (doorThing) {
        const state = doorThing.open ? "open" : (doorThing.locked ? "closed, locked" : "closed");
        exitList.push(`${dir} (${door} — ${state})`);
      } else {
        exitList.push(`${dir}`);
      }
    } else {
      exitList.push(`${dir}`);
    }
  }
  if (exitList.length > 0) {
    // REQ-197a — exits render as status-line context, never inside the body.
    return { prefix: "OK", text, status: `Exits: ${exitList.join(", ")}.` };
  }

  return { prefix: "OK", text };
}

// REQ-196e — numbered disambiguation prompt carrying each match's location.
function disambiguationResult(matches: WorldThing[], ctx: ParserContext, type: string, target: string): ParserResult {
  return {
    prefix: "OK",
    text: `Which ${type}?`,
    disambiguation: {
      type,
      target,
      matches: matches.map((t) => ({ name: t.name, location: describeThingLocation(t, ctx) })),
    },
  };
}

function describeThingLocation(thing: WorldThing, ctx: ParserContext): string {
  if (ctx.inventory.includes(thing.name.toLowerCase())) return "inventory";
  if (!thing.location) return "elsewhere";
  const parent = ctx.world.things.get(thing.location.toLowerCase());
  return parent?.name ?? thing.location;
}

function handleGo(dir: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "You are nowhere. The world model has not been populated.", correctiveAction: "Use an adventure module or CRUD tools to populate the world model." };
  }

  if (!dir) {
    return { prefix: "ERROR", code: "INVALID_INPUT", text: "Go where?", correctiveAction: "Try: go north, go south, etc." };
  }

  const direction = dir.toLowerCase();
  if (!ROOM_DIRECTIONS.includes(direction as any)) {
    return { prefix: "ERROR", code: "INVALID_INPUT", text: `'${dir}' is not a valid direction.`, correctiveAction: `Valid directions: ${ROOM_DIRECTIONS.join(", ")}.` };
  }

  const room = getRoom(ctx.currentRoom, ctx);
  if (!room) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `Room '${ctx.currentRoom}' not found.` };
  }

  // Check for door blocking
  const doorName = room.doorRefs.get(direction as Direction);
  if (doorName) {
    const door = getThing(doorName, ctx);
    if (door) {
      if (!door.open) {
        if (door.locked) {
          return { prefix: "WARNING", text: `The ${bareName(door.name)} is closed and locked.`, correctiveAction: `Try: unlock ${bareName(door.name)} with <key>, then open ${bareName(door.name)}.` };
        }
        return { prefix: "WARNING", text: `The ${bareName(door.name)} is closed.`, correctiveAction: `Try: open ${bareName(door.name)}.` };
      }
    }
  }

  // Check for exit
  const target = room.exits.get(direction as Direction);
  if (!target) {
    return { prefix: "WARNING", text: `You can't go ${direction} from here.` };
  }

  const targetRoom = getRoom(target, ctx);
  if (!targetRoom) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `Room '${target}' not found.` };
  }

  // Actually move happens in the caller — the parser just resolves
  return { prefix: "OK", text: `${targetRoom.name}\n${targetRoom.description || "There is nothing special about this place."}`, effect: { kind: "move", room: targetRoom.name } };
}

function handleTake(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated.", correctiveAction: "Use an adventure module or CRUD tools to populate the world model." };
  }

  // REQ-200: things are reachable from the room directly, from an open
  // container in the room, or from a supporter in the room. REQ-196c: contents
  // of a closed openable container in the room stay in the candidate set so the
  // refusal is a rule violation, not a not-found.
  const roomThings = getRoomThings(ctx.currentRoom, ctx);
  const reachable: WorldThing[] = [...roomThings];
  for (const [, thing] of ctx.world.things) {
    if (!thing.location) continue;
    const parentName = thing.location;
    const parent = ctx.world.things.get(parentName.toLowerCase());
    if (!parent) continue;
    if (parent.location?.toLowerCase() !== ctx.currentRoom.toLowerCase()) continue;
    if (thing.locationType === "supporter") reachable.push(thing);
    else if (thing.locationType === "container" && parent.openable) reachable.push(thing);
  }
  const matches = resolveThingName(target, reachable, ctx.inventory);
  if (matches.length === 0) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  }
  if (matches.length > 1) {
    return disambiguationResult(matches, ctx, "thing", target);
  }

  const thing = matches[0];
  if (!thing.portable) {
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is fixed.`, correctiveAction: "Fixed objects cannot be taken." };
  }

  // Check if it's inside a closed container
  if (thing.locationType === "container") {
    const container = getThing(thing.location || "", ctx);
    if (container && !container.open && container.openable) {
      return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is inside the ${bareName(container.name)}, which is closed.`, correctiveAction: `Try: open ${bareName(container.name)} first.` };
    }
  }

  // Move to inventory (caller updates)
  return { prefix: "OK", text: `You take the ${bareName(thing.name)}.`, effect: { kind: "take", thing: thing.name.toLowerCase() } };
}

function handleDrop(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  }

  if (!target) {
    return { prefix: "ERROR", code: "INVALID_INPUT", text: "Drop what?" };
  }

  const heldThings: WorldThing[] = [];
  for (const name of ctx.inventory) {
    const t = ctx.world.things.get(name);
    if (t) heldThings.push(t);
  }

  const matches = resolveThingInInventory(target, heldThings);
  if (matches.length === 0) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You're not carrying '${target}'.` };
  }
  if (matches.length > 1) {
    return disambiguationResult(matches, ctx, "thing", target);
  }

  return { prefix: "OK", text: `You drop the ${matches[0].name}.`, effect: { kind: "drop", thing: matches[0].name.toLowerCase() } };
}

function handlePut(thingName: string, targetName: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  if (!thingName) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Put what where?" };

  const heldThing = getHeldThing(thingName, ctx);
  if (!heldThing) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You're not carrying '${thingName}'.` };
  }

  const targetThing = getReachableThing(targetName, ctx);
  if (!targetThing) {
    // REQ-196g — a room is a legitimate destination for putting something down.
    const room = getRoom(targetName, ctx);
    if (room) {
      return { prefix: "OK", text: `You put the ${thingName} in ${targetName}.`, effect: { kind: "put", thing: heldThing.name.toLowerCase(), target: room.name, placement: "room" } };
    }
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${targetName}' here.` };
  }

  if (targetThing.kind !== "container" && targetThing.kind !== "supporter") {
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(targetThing.name)} is not a container or supporter.` };
  }
  if (targetThing.kind === "container" && targetThing.openable && !targetThing.open) {
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${targetThing.name} is closed.`, correctiveAction: `Try: open ${targetThing.name} first.` };
  }

  const placement = targetThing.kind === "supporter" ? "supporter" : "container";
  return {
    prefix: "OK",
    text: `You put the ${thingName} ${placement === "supporter" ? "on" : "in"} the ${targetName}.`,
    effect: { kind: "put", thing: heldThing.name.toLowerCase(), target: targetThing.name.toLowerCase(), placement },
  };
}

function handleOpen(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  const thing = getReachableThing(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!thing.openable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} cannot be opened.` };
  if (thing.open) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already open.` };
  if (thing.locked) {
    // REQ-284b — a locked open is a rule violation; the hint names a reachable
    // key on its own line and is omitted when no key is reachable.
    const hint = findUnlockHint(ctx, thing);
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is locked.${hint ? `\n${hint}` : ""}` };
  }
  return { prefix: "OK", text: `You open the ${bareName(thing.name)}.`, effect: { kind: "open", thing: thing.name.toLowerCase() } };
}

// REQ-284/REQ-552 — locate a reachable key (a bound key, or a key/lockpick by
// name) in the room, inventory, or an open container; returns a Hint: line or null.
function normThingName(s: string): string {
  return s.toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
}

function carryingKey(ctx: ParserContext, name: string): boolean {
  const want = normThingName(name);
  return ctx.inventory.some((i) => {
    const n = normThingName(i);
    return n === want || n.includes(want) || want.includes(n);
  });
}

// REQ-284b — the one hint format: `Hint: You need the <object> (<location>) first.`
function hintLine(object: string, location: string): string {
  return `Hint: You need the ${object} (${location}) first.`;
}

// REQ-284a — reachable means the current room, the inventory, or an OPEN
// container in either.
function isHintReachable(thing: WorldThing, ctx: ParserContext): boolean {
  const room = (ctx.currentRoom ?? "").toLowerCase();
  if (carryingKey(ctx, thing.name)) return true;
  const loc = String(thing.location ?? "").toLowerCase();
  if (!loc) return false;
  if (loc === room) return true;
  const parent = ctx.world.things.get(loc);
  return !!(parent && String(parent.location ?? "").toLowerCase() === room && parent.open);
}

function roomDisplayName(ctx: ParserContext): string {
  const room = ctx.currentRoom ? ctx.world.rooms.get(ctx.currentRoom.toLowerCase()) : undefined;
  return room?.name ?? ctx.currentRoom ?? "";
}

function findUnlockHint(ctx: ParserContext, thing: WorldThing): string | null {
  const bound = thing.key;
  const candidates = [...ctx.world.things.values()].filter((t) => {
    const n = normThingName(t.name);
    return bound ? n === normThingName(bound) : (n.includes("key") || n.includes("lockpick"));
  });
  for (const t of candidates) {
    if (!isHintReachable(t, ctx)) continue;
    return hintLine(bareName(t.name), describeThingLocation(t, ctx) || roomDisplayName(ctx));
  }
  return null;
}

// REQ-284c — a vehicle or climbable one open exit away produces a
// direction-bearing hint. Containers and switched-off devices never do.
function adjacentHint(target: string, ctx: ParserContext, want: "vehicle" | "climbable"): string | null {
  const lower = normThingName(target);
  const room = ctx.currentRoom ? ctx.world.rooms.get(ctx.currentRoom.toLowerCase()) : undefined;
  if (!room) return null;
  for (const [dir, targetRoom] of room.exits) {
    const doorName = room.doorRefs.get(dir as Direction);
    if (doorName) {
      const door = ctx.world.things.get(String(doorName).toLowerCase());
      if (door && !door.open) continue;
    }
    for (const thing of ctx.world.things.values()) {
      if (String(thing.location ?? "").toLowerCase() !== String(targetRoom).toLowerCase()) continue;
      const n = normThingName(thing.name);
      if (!(n === lower || n.includes(lower) || lower.includes(n))) continue;
      const matches = want === "vehicle" ? thing.kind === "vehicle" : thing.climbable;
      if (!matches) continue;
      const dest = ctx.world.rooms.get(String(targetRoom).toLowerCase());
      return `Hint: The ${bareName(thing.name)} is in the ${dest?.name ?? targetRoom} (${dir}) — go ${dir} first.`;
    }
  }
  return null;
}

function handleClose(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  const thing = getReachableThing(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!thing.openable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} cannot be closed.` };
  if (!thing.open) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already closed.` };
  return { prefix: "OK", text: `You close the ${bareName(thing.name)}.`, effect: { kind: "close", thing: thing.name.toLowerCase() } };
}

function handleUnlock(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  // "unlock <door> with <key>" — resolve the door name only; the full phrase
  // would otherwise fuzzy-match the key.
  const parts = target.split(/\s+with\s+/i);
  const thing = getReachableThing(parts[0].trim(), ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${parts[0].trim()}' here.` };
  if (!thing.lockable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not lockable.` };
  if (!thing.locked) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already unlocked.` };

  const namedKey = parts[1]?.trim();
  if (namedKey && !carryingKey(ctx, namedKey)) {
    return { prefix: "WARNING", text: `You need ${namedKey} to unlock the ${bareName(thing.name)}. You're not carrying it.` };
  }
  const requiredKey = thing.key ?? (namedKey ? normThingName(namedKey) : undefined);
  if (requiredKey && !carryingKey(ctx, requiredKey)) {
    const hint = findUnlockHint(ctx, thing);
    return { prefix: "WARNING", text: `The ${bareName(thing.name)} is locked.${hint ? `\n${hint}` : `\nYou need the ${requiredKey} to unlock it.`}` };
  }

  return { prefix: "OK", text: `You unlock the ${bareName(thing.name)}.`, effect: { kind: "unlock", thing: thing.name.toLowerCase() } };
}

function handleLock(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  const parts = target.split(/\s+with\s+/i);
  const thing = getReachableThing(parts[0].trim(), ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${parts[0].trim()}' here.` };
  if (!thing.lockable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not lockable.` };
  if (thing.locked) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already locked.` };
  if (thing.open) return { prefix: "WARNING", text: `You must close the ${bareName(thing.name)} before locking it.` };

  const namedKey = parts[1]?.trim();
  if (namedKey && !carryingKey(ctx, namedKey)) {
    return { prefix: "WARNING", text: `You need ${namedKey} to lock the ${bareName(thing.name)}. You're not carrying it.` };
  }
  if (thing.key && !carryingKey(ctx, thing.key)) {
    const hint = findUnlockHint(ctx, thing);
    return { prefix: "WARNING", text: `The ${bareName(thing.name)} cannot be locked without its key.${hint ? `\n${hint}` : `\nYou need the ${thing.key}.`}` };
  }

  return { prefix: "OK", text: `You lock the ${bareName(thing.name)}.`, effect: { kind: "lock", thing: thing.name.toLowerCase() } };
}

function handleInventory(ctx: ParserContext): ParserResult {
  if (ctx.inventory.length === 0) {
    return { prefix: "OK", text: "You are carrying nothing." };
  }
  const items = ctx.inventory.map(i => {
    const thing = ctx.world.things.get(i);
    return thing ? thing.name : i;
  });
  return { prefix: "OK", text: `You are carrying: ${items.join(", ")}.` };
}

function handleExamine(target: string, ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) return { prefix: "ERROR", code: "STATE_CONFLICT", text: "The world model has not been populated." };
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Examine what?" };

  const thing = getReachableThing(target, ctx);
  if (thing) {
    let text = thing.description || `You see nothing special about the ${bareName(thing.name)}.`;
    // Show container contents if open
    if (thing.kind === "container" && thing.openable && thing.open) {
      const contents = getThingsInContainer(thing.name, ctx);
      if (contents.length > 0) {
        text += `\n\nInside the ${bareName(thing.name)}: ${contents.map(t => t.name).join(", ")}.`;
      }
    }
    if (thing.kind === "supporter") {
      const contents = getThingsOnSupporter(thing.name, ctx);
      if (contents.length > 0) {
        text += `\n\nOn the ${bareName(thing.name)}: ${contents.map(t => t.name).join(", ")}.`;
      }
    }
    return { prefix: "OK", text };
  }

  return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
}

// ── Extended parser commands (REQ-316 through REQ-320) ────────────

function getReachable(ctx: ParserContext): WorldThing[] {
  const reachable: WorldThing[] = [...getRoomThings(ctx.currentRoom || "", ctx)];
  for (const [, thing] of ctx.world.things) {
    if (!thing.location) continue;
    const parent = ctx.world.things.get(thing.location.toLowerCase());
    if (!parent) continue;
    if (parent.location?.toLowerCase() !== (ctx.currentRoom || "").toLowerCase()) continue;
    if (thing.locationType === "supporter") reachable.push(thing);
    else if (thing.locationType === "container" && parent.openable && parent.open) reachable.push(thing);
  }
  return reachable;
}

function resolveReachable(name: string, ctx: ParserContext): WorldThing | undefined {
  const lower = name.trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
  const inv = ctx.world.things.get(lower);
  if (inv && ctx.inventory.includes(lower)) return inv;
  const candidates = [...ctx.world.things.values()].filter((t) => {
    const k = t.name.toLowerCase();
    return k === lower || k.includes(lower) || lower.includes(k);
  });
  const reachable = candidates.filter((t) => {
    const inRoom = t.location?.toLowerCase() === (ctx.currentRoom || "").toLowerCase();
    if (inRoom) return true;
    const parent = t.location ? ctx.world.things.get(t.location.toLowerCase()) : undefined;
    const onSupporter = t.locationType === "supporter" && parent && parent.location?.toLowerCase() === (ctx.currentRoom || "").toLowerCase();
    const inOpenContainer = t.locationType === "container" && parent && parent.openable && parent.open && parent.location?.toLowerCase() === (ctx.currentRoom || "").toLowerCase();
    return onSupporter || inOpenContainer;
  });
  return reachable.length === 1 ? reachable[0] : undefined;
}

function handleSwitch(action: "on" | "off", target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: `Switch ${action} what?` };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!thing.switchable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not switchable.`, correctiveAction: "Only devices can be switched." };
  const want = action === "on";
  if (thing.switched_on === want) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already switched ${action}.` };
  return { prefix: "OK", text: `You switch ${action} the ${bareName(thing.name)}.`, effect: { kind: "switch", thing: thing.name.toLowerCase(), on: want } };
}

function handleWear(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Wear what?" };
  const thing = getThing(target, ctx);
  if (!thing || !carries(ctx, thing.name)) return { prefix: "ERROR", code: "NOT_FOUND", text: `You're not carrying '${target}'.` };
  if (!thing.wearable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not wearable.` };
  if (thing.worn_by) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already being worn.` };
  return { prefix: "OK", text: `You wear the ${bareName(thing.name)}.`, effect: { kind: "wear", thing: thing.name.toLowerCase() } };
}

function handleRemove(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Remove what?" };
  const thing = getThing(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!thing.wearable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not wearable.` };
  if (!thing.worn_by) return { prefix: "WARNING", text: `You are not wearing the ${bareName(thing.name)}.` };
  return { prefix: "OK", text: `You take off the ${bareName(thing.name)}.`, effect: { kind: "remove", thing: thing.name.toLowerCase() } };
}

function handleRead(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Read what?" };
  const reachable = resolveReachable(target, ctx);
  const thing = reachable ?? ctx.world.things.get(normThingName(target));
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!reachable) {
    // REQ-284c/e — a readable thing inside a closed container names the
    // container and the fix instead of leaking the text.
    const parent = thing.location ? ctx.world.things.get(String(thing.location).toLowerCase()) : undefined;
    const inRoom = String(parent?.location ?? "").toLowerCase() === (ctx.currentRoom ?? "").toLowerCase();
    if (parent && inRoom && parent.openable && !parent.open) {
      return {
        prefix: "ERROR",
        code: "RULE_VIOLATION",
        text: `The ${bareName(thing.name)} is inside the ${bareName(parent.name)}.\nHint: The ${bareName(thing.name)} is inside the ${bareName(parent.name)} — open it first.`,
      };
    }
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  }
  if (!thing.readable && !thing.read_text) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not readable.` };
  if (thing.read_text) return { prefix: "OK", text: `The ${bareName(thing.name)} reads: "${thing.read_text}"` };
  return { prefix: "OK", text: thing.description || `You read the ${bareName(thing.name)}.` };
}

function handleConsume(verb: "eat" | "drink", target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: `${verb[0].toUpperCase() + verb.slice(1)} what?` };
  const thing = getThing(target, ctx);
  if (!thing || !carries(ctx, thing.name)) return { prefix: "ERROR", code: "NOT_FOUND", text: `You're not carrying '${target}'.` };
  const prop = verb === "eat" ? "edible" : "drinkable";
  if (!(thing as any)[prop]) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not ${prop}.` };
  return { prefix: "OK", text: `You ${verb} the ${bareName(thing.name)}.`, effect: { kind: verb, thing: thing.name.toLowerCase() } };
}

function handleClimb(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Climb what?" };
  const thing = resolveReachable(target, ctx);
  if (!thing) {
    const hint = adjacentHint(target, ctx, "climbable");
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.${hint ? `\n${hint}` : ""}` };
  }
  if (!thing.climbable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not climbable.` };
  const room = ctx.currentRoom ? ctx.world.rooms.get(ctx.currentRoom.toLowerCase()) : undefined;
  const up = room?.exits.get("up") ?? room?.exits.get("climb");
  if (!up) return { prefix: "WARNING", text: "There is nowhere to climb from here." };
  return { prefix: "OK", text: `You climb the ${bareName(thing.name)}.`, effect: { kind: "climb", thing: thing.name.toLowerCase(), room: up } };
}

function handleJump(target: string, ctx: ParserContext): ParserResult {
  if (!target.trim()) return { prefix: "OK", text: "You jump on the spot." };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (!thing.climbable) {
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not climbable.`, correctiveAction: "Only climbable things can be jumped onto." };
  }
  return { prefix: "OK", text: `You jump onto the ${bareName(thing.name)}.` };
}

function handleEnter(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Enter what?" };
  const thing = resolveReachable(target, ctx);
  if (!thing) {
    const hint = adjacentHint(target, ctx, "vehicle");
    return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.${hint ? `\n${hint}` : ""}` };
  }
  if (!thing.enterable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is not enterable.` };
  const alreadyAboard = !!ctx.actorId && (thing.vehiclePassengers ?? []).includes(ctx.actorId);
  if (thing.kind === "vehicle" && !alreadyAboard && thing.capacity !== undefined && thing.vehiclePassengers.length >= thing.capacity) {
    return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} is full.` };
  }
  return { prefix: "OK", text: `You enter the ${bareName(thing.name)}.`, effect: { kind: "enter", thing: thing.name.toLowerCase() } };
}

function handleExit(ctx: ParserContext): ParserResult {
  // REQ-196g — the pre-dispatch vehicle block handles a real exit and returns
  // before the parser runs, so reaching here means the actor is not aboard.
  return { prefix: "WARNING", text: "You are not in a vehicle." };
}

function handleSit(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Sit on what?" };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (thing.kind !== "supporter") return { prefix: "ERROR", code: "RULE_VIOLATION", text: `You can't sit on the ${bareName(thing.name)}.` };
  return { prefix: "OK", text: `You sit on the ${bareName(thing.name)}.`, effect: { kind: "sit", thing: thing.name.toLowerCase() } };
}

function handleStand(ctx: ParserContext): ParserResult {
  return { prefix: "OK", text: "You stand up.", effect: { kind: "stand" } };
}

function handlePushPull(verb: "push" | "pull", target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: `${verb[0].toUpperCase() + verb.slice(1)} what?` };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  if (thing.portable) return { prefix: "ERROR", code: "RULE_VIOLATION", text: `The ${bareName(thing.name)} moves freely — you can't ${verb} it.` };
  return { prefix: "OK", text: `You ${verb} the ${bareName(thing.name)}, but it doesn't budge.` };
}

function handleLightExtinguish(verb: "light" | "extinguish", target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: `${verb[0].toUpperCase() + verb.slice(1)} what?` };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  const want = verb === "light";
  if (want && thing.lit) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is already lit.` };
  if (!want && !thing.lit) return { prefix: "WARNING", text: `The ${bareName(thing.name)} is not lit.` };
  return { prefix: "OK", text: `You ${verb} the ${bareName(thing.name)}.`, effect: { kind: verb, thing: thing.name.toLowerCase() } };
}

function handleListen(ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "You are nowhere. The world model has not been populated.", correctiveAction: "Use an adventure module or CRUD tools to populate the world model." };
  }
  const room = getRoom(ctx.currentRoom, ctx);
  if (!room) return { prefix: "ERROR", code: "NOT_FOUND", text: `Room '${ctx.currentRoom}' not found.` };

  const cues = new Set<string>();
  for (const t of localCueThings(ctx)) {
    if (t.noise) cues.add(`${t.noise} (from the ${bareName(t.name)})`);
  }

  // REQ-319b — sound crosses one open exit; a closed door suppresses it.
  for (const [dir, targetName] of room.exits) {
    const doorName = room.doorRefs.get(dir);
    if (doorName) {
      const door = getThing(doorName, ctx);
      if (door && !door.open) continue;
    }
    if (!getRoom(targetName, ctx)) continue;
    for (const t of getRoomThings(targetName, ctx)) {
      if (t.noise) cues.add(`${t.noise} (from the ${dir})`);
    }
  }

  if (cues.size === 0) return { prefix: "OK", text: "You hear nothing unusual." };
  return { prefix: "OK", text: `You hear:\n${[...cues].join("\n")}` };
}

function handleSmell(ctx: ParserContext): ParserResult {
  if (!ctx.currentRoom) {
    return { prefix: "ERROR", code: "STATE_CONFLICT", text: "You are nowhere. The world model has not been populated.", correctiveAction: "Use an adventure module or CRUD tools to populate the world model." };
  }
  if (!getRoom(ctx.currentRoom, ctx)) {
    return { prefix: "ERROR", code: "NOT_FOUND", text: `Room '${ctx.currentRoom}' not found.` };
  }

  const cues = new Set<string>();
  for (const t of localCueThings(ctx)) {
    if (t.scent) cues.add(`${t.scent} (from the ${bareName(t.name)})`);
  }
  for (const name of ctx.inventory) {
    const t = ctx.world.things.get(name);
    if (t?.scent) cues.add(`${t.scent} (carried)`);
  }

  if (cues.size === 0) return { prefix: "OK", text: "You smell nothing in particular." };
  return { prefix: "OK", text: `You smell:\n${[...cues].join("\n")}` };
}

// REQ-319b — things whose sensory cues are perceptible from the current room:
// room things, supporter contents, and contents of open containers.
function localCueThings(ctx: ParserContext): WorldThing[] {
  if (!ctx.currentRoom) return [];
  const out: WorldThing[] = getRoomThings(ctx.currentRoom, ctx);
  for (const [, thing] of ctx.world.things) {
    if (!thing.location) continue;
    const parent = ctx.world.things.get(thing.location.toLowerCase());
    if (!parent || parent.location?.toLowerCase() !== ctx.currentRoom.toLowerCase()) continue;
    if (thing.locationType === "supporter") out.push(thing);
    else if (thing.locationType === "container" && parent.openable && parent.open) out.push(thing);
  }
  return out;
}

function handleTouch(target: string, ctx: ParserContext): ParserResult {
  if (!target) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Touch what?" };
  const thing = resolveReachable(target, ctx);
  if (!thing) return { prefix: "ERROR", code: "NOT_FOUND", text: `You see no '${target}' here.` };
  return { prefix: "OK", text: `You touch the ${bareName(thing.name)}.` };
}

// ── Spatial perception queries (REQ-596, REQ-597) ────────────────────
// Read-only derivations over the existing containment and sound primitives;
// they do not mutate the world and do not replace `look` or `listen`.

// REQ-596 — a room is lit when it contains a lit, switched-on light source.
export function roomIsLit(world: WorldModel, roomName: string | null): boolean {
  if (!roomName) return false;
  const rl = roomName.toLowerCase();
  for (const thing of world.things.values()) {
    if (thing.locationType !== "room") continue;
    if (thing.location?.toLowerCase() !== rl) continue;
    if (thing.lit && thing.switched_on) return true;
  }
  return false;
}

// REQ-596 — resolve a containment parent by location name, tolerating the
// article the converter keeps on some thing names ("An iron chest").
function parentThing(world: WorldModel, location: string | null | undefined): WorldThing | undefined {
  if (!location) return undefined;
  const direct = world.things.get(location.toLowerCase());
  if (direct) return direct;
  const norm = (s: string) => s.toLowerCase().trim().replace(/^the\s+/, "").replace(/^an?\s+/, "");
  const want = norm(location);
  return [...world.things.values()].find((t) => norm(t.name) === want);
}

// REQ-596 — the room a thing ultimately sits in, walking containment upward.
export function thingRoom(world: WorldModel, thing: WorldThing): string | null {
  let node: WorldThing | undefined = thing;
  for (let depth = 0; node && depth < 32; depth++) {
    const parent = parentThing(world, node.location);
    if (!parent) return node.location ?? null;
    node = parent;
  }
  return null;
}

// REQ-596 — can an observer in `roomName` see `target`? The containment chain
// is read from location names (the converter records containment in `location`
// even when `locationType` is the legacy `room` value).
export function isVisibleFrom(world: WorldModel, roomName: string | null, target: WorldThing): boolean {
  if (!roomName || !roomIsLit(world, roomName)) return false;
  const room = roomName.toLowerCase();
  let node: WorldThing | undefined = target;
  for (let depth = 0; node && depth < 32; depth++) {
    const parent = parentThing(world, node.location);
    if (!parent) return (node.location ?? "").toLowerCase() === room;
    // REQ-367a–c — an openable container that is neither open nor transparent
    // blocks sight of its contents. A transparent or open one passes through.
    if (parent.kind === "container" && parent.openable && !parent.open && !parent.transparent) return false;
    node = parent;
  }
  return false;
}

// REQ-596 — everything an observer in `roomName` can see.
export function visibleHere(world: WorldModel, roomName: string | null): WorldThing[] {
  if (!roomName || !roomIsLit(world, roomName)) return [];
  const out: WorldThing[] = [];
  for (const thing of world.things.values()) {
    if (isVisibleFrom(world, roomName, thing)) out.push(thing);
  }
  return out;
}

// REQ-597 — sound crosses one open exit; a closed door suppresses it.
export function isAudibleFrom(world: WorldModel, sourceRoom: string | null, targetRoom: string | null): boolean {
  if (!sourceRoom || !targetRoom) return false;
  const src = world.rooms.get(sourceRoom.toLowerCase());
  if (!src) return false;
  if (sourceRoom.toLowerCase() === targetRoom.toLowerCase()) return true;
  for (const [dir, dest] of src.exits) {
    if (dest.toLowerCase() !== targetRoom.toLowerCase()) continue;
    const doorName = src.doorRefs.get(dir);
    if (doorName) {
      const door = world.things.get(doorName.toLowerCase());
      if (door && !door.open) return false;
    }
    return true;
  }
  return false;
}

function handleInsert(target: string, ctx: ParserContext): ParserResult {
  const words = target.split(/\s+/);
  const inIdx = words.findIndex(a => a === "in" || a === "into");
  if (inIdx < 0) return { prefix: "ERROR", code: "INVALID_INPUT", text: "Insert what into what?", correctiveAction: "Try: insert <thing> in <container>." };
  const thingName = words.slice(0, inIdx).join(" ");
  const containerName = words.slice(inIdx + 1).join(" ");
  return handlePut(thingName, containerName, ctx);
}

export function resolveGoMovement(
  command: string,
  ctx: ParserContext,
  precomputed?: ParserResult
): { newRoom: string | null; result: ParserResult } {
  const result = precomputed ?? dispatchCommand(command, ctx);
  // REQ-196g — the parser resolved the room; do not re-parse or re-check the
  // door here. The writer applies the same effect the response was built on.
  if (result.effect?.kind === "move") return { newRoom: result.effect.room, result };
  return { newRoom: null, result };
}

// REQ-222g — execute an admitted package declaration by reusing the base writer
// for its effect kind. The caller applies the returned effect, so a package
// verb commits and audits on the same path every base verb uses.
function dispatchDeclaredVerb(decl: PackageParserVerb, args: string[], ctx: ParserContext): ParserResult {
  const operand = args.join(" ");
  switch (decl.effect.kind) {
    case "navigate":
      return handleGo(operand, ctx);
    case "transfer":
      // Declared arity: one operand takes, two operands put into or onto the target.
      if (decl.args.length > 1) {
        const words = operand.split(/\s+/).filter(Boolean);
        const sep = words.findIndex((w) => ["in", "on", "into", "onto"].includes(w));
        const thingName = sep > 0 ? words.slice(0, sep).join(" ") : (words[0] ?? "");
        const targetName = sep > 0 ? words.slice(sep + 1).join(" ") : words.slice(1).join(" ");
        if (!targetName) {
          return { prefix: "ERROR", code: "INVALID_INPUT", text: `Put the ${thingName === "" ? "thing" : thingName} where?`, correctiveAction: `Try: ${decl.verb} <thing> in <target>.` };
        }
        return handlePut(thingName, targetName, ctx);
      }
      return handleTake(operand, ctx);
    case "read":
      return handleRead(operand, ctx);
    case "narrate": {
      const label = decl.verb[0]!.toUpperCase() + decl.verb.slice(1);
      return { prefix: "OK", text: operand ? `${label}: ${operand}` : `${label}.` };
    }
    case "mutate":
      return dispatchDeclaredMutate(decl, operand, ctx);
    default:
      return {
        prefix: "ERROR",
        code: "NOT_EXECUTABLE",
        text: `Declared verb '${decl.verb}' has no execution contract in this build.`,
      };
  }
}

// REQ-222g — a `mutate` declaration names the property it writes; the writer
// that owns that property is the only path, so save and audit stay in one place.
function dispatchDeclaredMutate(decl: PackageParserVerb, operand: string, ctx: ParserContext): ParserResult {
  const value = decl.effect.value === true;
  switch (decl.effect.property) {
    case "open":
      return value ? handleOpen(operand, ctx) : handleClose(operand, ctx);
    case "locked":
      return value ? handleLock(operand, ctx) : handleUnlock(operand, ctx);
    case "lit":
      return handleLightExtinguish(value ? "light" : "extinguish", operand, ctx);
    case "switched_on":
      return handleSwitch(value ? "on" : "off", operand, ctx);
    default:
      return {
        prefix: "ERROR",
        code: "NOT_EXECUTABLE",
        text: `Declared verb '${decl.verb}' names no writable property.`,
      };
  }
}
