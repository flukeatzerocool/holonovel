// World-graph validation — shared pure checks for runtime tools and the
// playability gate (REQ-198a). Reports unresolved exit targets, rooms
// unreachable from a deterministic start, and non-reciprocal exits that the
// source room does not annotate in `oneWayExits`.

export type WorldGraphFindingClass =
  | "unresolved_exit"
  | "unreachable_room"
  | "non_reciprocal_exit";

export interface WorldGraphFinding {
  class: WorldGraphFindingClass;
  pointer: string;
  detail: string;
  roomKey?: string;
  roomName?: string;
  direction?: string;
  target?: string;
}

export interface WorldGraphRoomInput {
  name?: string;
  exits?: Map<string, string> | Record<string, string> | null;
  oneWayExits?: string[];
}

export type WorldGraphRoomsInput =
  | Map<string, WorldGraphRoomInput>
  | Record<string, WorldGraphRoomInput>;

export interface ValidateRoomGraphOptions {
  startKey?: string | null;
}

function fold(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function roomEntries(rooms: WorldGraphRoomsInput): Array<[string, WorldGraphRoomInput]> {
  if (rooms instanceof Map) return [...rooms.entries()];
  return Object.entries(rooms ?? {});
}

function exitEntries(room: WorldGraphRoomInput | undefined): Array<[string, string]> {
  const exits = room?.exits;
  if (!exits) return [];
  if (exits instanceof Map) return [...exits.entries()];
  return Object.entries(exits);
}

function displayName(key: string, room: WorldGraphRoomInput | undefined): string {
  const name = typeof room?.name === "string" ? room.name.trim() : "";
  return name || key;
}

function resolveRoomKey(ref: string, entries: Array<[string, WorldGraphRoomInput]>): string | null {
  const wanted = fold(ref);
  if (!wanted) return null;
  const exact = entries.find(([key]) => key === ref);
  if (exact) return exact[0];
  const keyMatches = entries.filter(([key]) => fold(key) === wanted);
  if (keyMatches.length === 1) return keyMatches[0][0];
  if (keyMatches.length > 1) return null;
  const nameMatches = entries.filter(([key, room]) => fold(displayName(key, room)) === wanted);
  if (nameMatches.length === 1) return nameMatches[0][0];
  return null;
}

/** Deterministic BFS start: active room when it resolves, then scene
 *  location, then the first room key. */
export function worldGraphStartKey(
  sceneLocation: string | null | undefined,
  activeRoom: string | null | undefined,
  rooms: WorldGraphRoomsInput,
): string | null {
  const entries = roomEntries(rooms);
  if (entries.length === 0) return null;
  for (const candidate of [activeRoom, sceneLocation]) {
    if (typeof candidate !== "string") continue;
    const resolved = resolveRoomKey(candidate, entries);
    if (resolved) return resolved;
  }
  return entries[0][0];
}

export function validateRoomGraph(
  rooms: WorldGraphRoomsInput,
  options: ValidateRoomGraphOptions = {},
): WorldGraphFinding[] {
  const entries = roomEntries(rooms);
  if (entries.length === 0) return [];
  const byKey = new Map(entries.map(([key, room]) => [key, room]));
  const start = (options.startKey ? resolveRoomKey(options.startKey, entries) : null) ?? entries[0][0];
  const findings: WorldGraphFinding[] = [];

  // Resolve every exit once; unresolved targets are reported per exit.
  const resolved = new Map<string, Array<{ direction: string; target: string; destKey: string | null }>>();
  for (const [key, room] of entries) {
    const roomName = displayName(key, room);
    const exits: Array<{ direction: string; target: string; destKey: string | null }> = [];
    for (const [direction, target] of exitEntries(room)) {
      const destKey = typeof target === "string" ? resolveRoomKey(target, entries) : null;
      exits.push({ direction, target: String(target ?? ""), destKey });
      if (!destKey) {
        findings.push({
          class: "unresolved_exit",
          pointer: `world.rooms["${key}"].exits.${direction}`,
          detail: `room '${roomName}' exit '${direction}' targets missing room '${String(target ?? "")}' (unresolved exit target)`,
          roomKey: key,
          roomName,
          direction,
          target: String(target ?? ""),
        });
      }
    }
    resolved.set(key, exits);
  }

  // Reachability from the deterministic start through resolved exits.
  const visited = new Set<string>([start]);
  const queue: string[] = [start];
  while (queue.length > 0) {
    const key = queue.shift()!;
    for (const edge of resolved.get(key) ?? []) {
      if (!edge.destKey || visited.has(edge.destKey)) continue;
      visited.add(edge.destKey);
      queue.push(edge.destKey);
    }
  }
  const startName = displayName(start, byKey.get(start));
  for (const [key, room] of entries) {
    if (visited.has(key)) continue;
    const roomName = displayName(key, room);
    findings.push({
      class: "unreachable_room",
      pointer: `world.rooms["${key}"]`,
      detail: `room '${roomName}' (${key}) is unreachable from '${startName}'`,
      roomKey: key,
      roomName,
    });
  }

  // Reciprocity: the destination must have an exit resolving back to the
  // source key unless the source room annotates this direction one-way.
  for (const [key, room] of entries) {
    const roomName = displayName(key, room);
    const oneWay = new Set((Array.isArray(room.oneWayExits) ? room.oneWayExits : []).map(fold));
    for (const edge of resolved.get(key) ?? []) {
      if (!edge.destKey) continue;
      if (oneWay.has(fold(edge.direction))) continue;
      const sourceFold = fold(key);
      const hasReverse = (resolved.get(edge.destKey) ?? []).some(
        (back) => back.destKey !== null && fold(back.destKey) === sourceFold,
      );
      if (hasReverse) continue;
      const destName = displayName(edge.destKey, byKey.get(edge.destKey));
      findings.push({
        class: "non_reciprocal_exit",
        pointer: `world.rooms["${key}"].exits.${edge.direction}`,
        detail: `exit '${edge.direction}' of room '${roomName}' to '${destName}' has no reverse exit`,
        roomKey: key,
        roomName,
        direction: edge.direction,
        target: destName,
      });
    }
  }

  return findings;
}

export function formatWorldGraphFindings(findings: WorldGraphFinding[]): string {
  return findings.map((finding) => `${finding.pointer}: ${finding.detail}`).join("\n");
}

export function worldGraphFindingSignature(finding: WorldGraphFinding): string {
  return `${finding.class}|${finding.pointer}|${finding.detail}`;
}
