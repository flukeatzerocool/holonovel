// REQ-083g — one-comparison lore activation predicate over a closed scalar
// path set. Pure: reads Novel state, never mutates it and never calls a model.

import type { NovelState } from "./state.js";

export type LoreCondition = { path: string; op: string; literal: string | number };
export type ConditionOutcome = { ok: boolean; unresolvedPath?: string };

const OPS = ["==", "!=", "<", "<=", ">", ">="] as const;
const TEXT_PATHS = new Set(["world.room"]);
const NUMERIC_PATHS = new Set(["party.size", "world.room_count", "world.thing_count"]);
const COUNTDOWN_PATH = /^countdown\.([^.]+)\.(remaining|total)$/;

// REQ-083g — the discovery catalog. A structural root names its dynamic tail
// with `<name>` so a caller can read the shape without probing an error.
export function validConditionRoots(): string[] {
  return [
    "party.size",
    "world.room",
    "world.room_count",
    "world.thing_count",
    "countdown.<name>.remaining",
    "countdown.<name>.total",
  ];
}

function validPathsText(): string {
  return validConditionRoots().join(", ");
}

function isNumericPath(path: string): boolean {
  return NUMERIC_PATHS.has(path) || COUNTDOWN_PATH.test(path);
}

function isPathValid(path: string): boolean {
  return TEXT_PATHS.has(path) || NUMERIC_PATHS.has(path) || COUNTDOWN_PATH.test(path);
}

function unquote(raw: string): string {
  const t = raw.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  return t;
}

// REQ-083g/D1/D5 — parse `path op literal`. Ordering is numeric-only; equality
// is numeric on a numeric path and case-insensitive text on the room path.
export function parseLoreCondition(text: string): LoreCondition | { error: string } {
  if (typeof text !== "string" || !text.trim()) {
    return { error: `Empty condition. Use "path op literal" with paths: ${validPathsText()}.` };
  }
  const match = text.match(/^\s*(\S+)\s*(==|!=|<=|>=|<|>)\s*(.+?)\s*$/);
  if (!match) {
    return { error: `Malformed condition '${text}'. Use "path op literal" with paths: ${validPathsText()}.` };
  }
  const [, path, op, literalRaw] = match;
  if (!(OPS as readonly string[]).includes(op)) {
    return { error: `Unknown operator '${op}'. Valid operators: ${OPS.join(", ")}.` };
  }
  if (!isPathValid(path)) {
    return { error: `Unknown condition path '${path}'. Valid paths: ${validPathsText()}.` };
  }
  const literal = unquote(literalRaw);
  if (isNumericPath(path)) {
    const n = Number(literal);
    if (!Number.isFinite(n)) {
      return { error: `Condition path '${path}' compares numerically; '${literal}' is not a number.` };
    }
    return { path, op, literal: n };
  }
  // Text path: equality only (D1/D5).
  if (op !== "==" && op !== "!=") {
    return { error: `Condition path '${path}' is text; only == and != are supported.` };
  }
  return { path, op, literal };
}

function resolvePath(path: string, novel: NovelState): { found: boolean; value?: string | number } {
  if (path === "party.size") return { found: true, value: novel.entities.size };
  if (path === "world.room_count") return { found: true, value: novel.world.rooms.size };
  if (path === "world.thing_count") return { found: true, value: novel.world.things.size };
  if (path === "world.room") {
    const activeId = novel.active_entity_id;
    const actor: any = activeId ? (novel.entities.get(activeId) ?? novel.npcs.get(activeId)) : null;
    return { found: true, value: String(actor?.current_room ?? novel.scene_location ?? "") };
  }
  const cd = path.match(COUNTDOWN_PATH);
  if (cd) {
    const clock = novel.countdowns.get(cd[1]);
    if (!clock) return { found: false };
    return { found: true, value: cd[2] === "remaining" ? clock.ticks : clock.total };
  }
  return { found: false };
}

function compare(left: string | number, op: string, right: string | number): boolean {
  if (typeof left === "number" && typeof right === "number") {
    switch (op) {
      case "==": return left === right;
      case "!=": return left !== right;
      case "<": return left < right;
      case "<=": return left <= right;
      case ">": return left > right;
      case ">=": return left >= right;
      default: return false;
    }
  }
  const a = String(left).toLowerCase();
  const b = String(right).toLowerCase();
  return op === "==" ? a === b : op === "!=" ? a !== b : false;
}

// REQ-083g/D4 — evaluate against the active Novel. A path that no longer
// resolves (a removed countdown) is inert and reported, never an error.
export function evaluateLoreCondition(text: string, novel: NovelState): ConditionOutcome {
  const parsed = parseLoreCondition(text);
  if ("error" in parsed) return { ok: false };
  const resolved = resolvePath(parsed.path, novel);
  if (!resolved.found) return { ok: false, unresolvedPath: parsed.path };
  return { ok: compare(resolved.value as string | number, parsed.op, parsed.literal) };
}
