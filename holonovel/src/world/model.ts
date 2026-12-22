// World Model — kinds, properties, rooms, things, exits, containment, convert_source
// REQ-195, REQ-196, REQ-198, REQ-199, REQ-200, REQ-201, REQ-202, REQ-222
// REQ-316, REQ-317, REQ-318, REQ-319, REQ-320

export const WORLD_MODEL_KINDS = {
  thing: { parent: null, description: "A physical object in the world." },
  container: { parent: "thing", description: "A thing that can hold other things. Portable by default. When closed, contents are blocked." },
  supporter: { parent: "thing", description: "A thing that other things can rest on. Fixed by default." },
  door: { parent: "thing", description: "A thing that connects two rooms and may be opened or closed. Blocks passage when closed. Lockable." },
  device: { parent: "thing", description: "A thing that can be switched on or off. Portable by default." },
  vehicle: { parent: "thing", description: "An enterable thing with a virtual interior room. Moves between rooms. Fixed by default." },
  person: { parent: "thing", description: "An animate being. Visible and examinable in rooms." },
  backdrop: { parent: "thing", description: "A thing present in multiple rooms; scenery-level." },
  region: { parent: null, description: "A named area spanning multiple rooms." },
} as const;

export type WorldKind = keyof typeof WORLD_MODEL_KINDS;

// REQ-201 — kinds accepted by the declarative assertion syntax. `region` is a
// hierarchy kind but is not declared per-thing; keep this list in step with the
// `convertSource` grammar and the provider template's `{{KIND_LIST}}`.
export const WORLD_MODEL_DECLARABLE_KINDS = [
  "thing", "container", "supporter", "door", "device", "vehicle", "person", "backdrop",
] as const;

export type DeclarableKind = (typeof WORLD_MODEL_DECLARABLE_KINDS)[number];

// REQ-200/REQ-202a — documented property contracts. This table is the single
// source for the `world://kinds` property section and the generated provider
// document. `WorldThing` and the `convertSource` regexes remain the behavioral
// source: adding a property or changing an accepted setter form requires
// updating this table in the same change.
export interface WorldPropertyContract {
  name: string;
  values: string;
  contract: string;
  group: string;
  doc: "all-things" | WorldKind[];
  settersNamed?: string[];
  settersCurrent?: string[];
}

export const WORLD_MODEL_PROPERTIES: readonly WorldPropertyContract[] = [
  {
    name: "portable", values: "true / false", group: "Universal Properties (all things)", doc: "all-things",
    contract: "IF false THEN the thing cannot be taken.",
    settersNamed: ["is fixed", "is portable"], settersCurrent: ["It is fixed", "It is portable"],
  },
  {
    name: "openable", values: "true / false", group: "Container Properties", doc: ["container"],
    contract: "IF true THEN the thing has open/closed state.",
    settersNamed: ["is openable"], settersCurrent: ["It is openable"],
  },
  {
    name: "open", values: "true / false", group: "Container and Door Properties", doc: ["container", "door"],
    contract: "IF true THEN contents are visible and accessible; a closed door blocks passage.",
    settersNamed: ["is open"], settersCurrent: ["It is open", "It is closed"],
  },
  {
    name: "lockable", values: "true / false", group: "Container and Door Properties", doc: ["container", "door"],
    contract: "IF true THEN the thing has locked/unlocked state.",
    settersNamed: ["is lockable"], settersCurrent: ["It is lockable"],
  },
  {
    name: "locked", values: "true / false", group: "Container and Door Properties", doc: ["container", "door"],
    contract: "IF true AND closed THEN the thing cannot be opened.",
    settersNamed: ["is locked"], settersCurrent: ["It is locked"],
  },
  {
    name: "capacity", values: "integer", group: "Supporter and Vehicle Properties", doc: ["supporter", "vehicle"],
    contract: "Maximum number of things the supporter or vehicle can hold.",
  },
  {
    name: "lit", values: "true / false", group: "Light Properties (things)", doc: "all-things",
    contract: "Whether the thing provides light.",
    settersNamed: ["is lit", "is dark"], settersCurrent: ["It is lit", "It is dark"],
  },
  {
    name: "switchable", values: "true / false", group: "Device Properties", doc: ["device"],
    contract: "IF true THEN the thing exposes switched on/off state.",
    settersNamed: ["is switchable"], settersCurrent: ["It is switchable"],
  },
  {
    name: "switched_on", values: "true / false", group: "Device Properties", doc: ["device"],
    contract: "Current device state; set with `It is switched on.` or `It is switched off.`",
    settersCurrent: ["It is switched on", "It is switched off"],
  },
  {
    name: "enterable", values: "true / false", group: "Vehicle Properties", doc: ["vehicle"],
    contract: "IF true THEN the thing has a virtual interior room.",
    settersNamed: ["is enterable"], settersCurrent: ["It is enterable"],
  },
  {
    name: "wearable", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN the thing can be worn on the body.",
    settersNamed: ["is wearable"], settersCurrent: ["It is wearable"],
  },
  {
    name: "readable", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN the thing carries discoverable `read_text`.",
    settersNamed: ["is readable"], settersCurrent: ["It is readable"],
  },
  {
    name: "read_text", values: "text", group: "Extended Properties (all things)", doc: "all-things",
    contract: "Text `read` reveals; null when no text is modeled (REQ-318a).",
    settersNamed: ["reads '...'"], settersCurrent: [],
  },
  {
    name: "edible", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN the thing can be eaten and is consumed on use.",
    settersNamed: ["is edible"], settersCurrent: ["It is edible"],
  },
  {
    name: "drinkable", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN the thing can be drunk and is consumed on use.",
    settersNamed: ["is drinkable"], settersCurrent: ["It is drinkable"],
  },
  {
    name: "climbable", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN the thing can be climbed.",
    settersNamed: ["is climbable"], settersCurrent: ["It is climbable"],
  },
  {
    name: "transparent", values: "true / false", group: "Extended Properties (all things)", doc: "all-things",
    contract: "IF true THEN contents are visible without opening.",
    settersNamed: ["is transparent"], settersCurrent: ["It is transparent"],
  },
  {
    name: "noise", values: "text", group: "Extended Properties (all things)", doc: "all-things",
    contract: "Auditory cue text the thing emits; `listen` reports it. Null when no cue is modeled.",
    settersNamed: ['has a noise of "..."'], settersCurrent: [],
  },
  {
    name: "scent", values: "text", group: "Extended Properties (all things)", doc: "all-things",
    contract: "Olfactory cue text the thing emits; `smell` reports it. Null when no cue is modeled.",
    settersNamed: ['has a scent of "..."'], settersCurrent: [],
  },
];

export const ROOM_DIRECTIONS = [
  "north", "south", "east", "west",
  "northeast", "northwest", "southeast", "southwest",
  "up", "down", "in", "out",
] as const;

export type Direction = (typeof ROOM_DIRECTIONS)[number];

// REQ-196i — the short direction forms the parser intercepts before its switch.
// They live here so `PARSER_RESERVED_TOKENS` is built from the same table.
export const DIRECTION_ALIASES: Record<string, string> = {
  n: "north", s: "south", e: "east", w: "west",
  ne: "northeast", nw: "northwest", se: "southeast", sw: "southwest",
  u: "up", d: "down",
};

export function oppositeDirection(dir: Direction): Direction {
  const pairs: Record<string, Direction> = {
    north: "south", south: "north", east: "west", west: "east",
    northeast: "southwest", northwest: "southeast", southeast: "northwest", southwest: "northeast",
    up: "down", down: "up", in: "out", out: "in",
  };
  return pairs[dir] ?? dir;
}

// REQ-622 — hazard annotations. `encounter` spills the declared count from the
// named survival resource; `trap` resolves a seeded check sized by `faces`
// against the `snuff` countdown's remaining ticks. `avoid` is a non-normative
// starter field (the wax cost of detouring) consumed by the balance report.
export interface EncounterAnnotation {
  spill: number;
  resource: string;
  avoid?: number;
}

export interface TrapAnnotation {
  snuff: string;
  faces: number;
  resource: string;
  avoid?: number;
}

export interface RoomAnnotations {
  encounter?: EncounterAnnotation;
  trap?: TrapAnnotation;
  npc?: string;
  lore?: string;
}

// REQ-622c — a thing carrying `bundle_of` is a bundle of the named resource;
// taking it advances that countdown by its declared bundle increment.
export interface ThingAnnotations {
  bundle_of?: string;
  encounter?: string;
  trap?: string;
  npc?: string;
  lore?: string;
}

export interface WorldThing {
  name: string;
  description: string;
  kind: WorldKind;
  location: string | null; // room name, container name, or supporter name
  locationType: "room" | "container" | "supporter" | "vehicle" | null;
  // Core properties
  portable: boolean;
  openable: boolean;
  open: boolean;
  lockable: boolean;
  locked: boolean;
  lit: boolean;
  capacity?: number; // supporter or vehicle capacity
  // Door connections
  doorConnects?: { roomA: string; roomB: string };
  // REQ-316 — Device properties
  switchable: boolean;
  switched_on: boolean;
  // REQ-317 — Vehicle properties
  enterable: boolean;
  vehicleInterior?: string; // description of vehicle interior room
  vehiclePassengers: string[];
  // REQ-318 — Extended properties
  wearable: boolean;
  worn_by: string | null;
  readable: boolean;
  read_text: string | null;
  edible: boolean;
  drinkable: boolean;
  climbable: boolean;
  transparent: boolean;
  // REQ-318 — sensory text properties (null when no cue is modeled).
  noise: string | null;
  scent: string | null;
  key?: string;
  // Annotations
  annotations: ThingAnnotations;
}

export interface WorldRoom {
  name: string;
  description: string;
  exits: Map<string, string>; // direction -> target room name
  doorRefs: Map<string, string>; // direction -> door thing name
  // REQ-198 — directions this room exits one-way (no implicit reverse edge).
  oneWayExits?: string[];
  annotations: RoomAnnotations;
}

export interface WorldModel {
  rooms: Map<string, WorldRoom>;
  things: Map<string, WorldThing>;
}

export function createEmptyWorldModel(): WorldModel {
  return { rooms: new Map(), things: new Map() };
}

// ── Parser command catalog (REQ-196, REQ-283, REQ-319, REQ-320) ─────
// Single source of truth for help output, `world://kinds`, the generated
// provider document, and the tier counts. `source` is the extraction anchor
// REQ-222b requires; base vocabulary verbs cite the spec clause that defines
// them.

export type ParserCategory =
  | "navigation" | "inspection" | "object_interaction" | "inventory" | "narrative" | "wait";
export type ParserTier = "core" | "standard" | "alias" | "extended";

export interface ParserCommand {
  verb: string;
  category: ParserCategory;
  tier: ParserTier;
  args: string[];
  effect: string;
  source: string;
  /** REQ-196g — the verb asserts a persistent world-state change. */
  stateClaiming?: true;
}

const BASE_SOURCE = "REQ-196 base vocabulary";
const STANDARD_SOURCE = "REQ-319 standard vocabulary";
const NARRATIVE_SOURCE = "REQ-320 narrative vocabulary";

export const PARSER_CATALOG: readonly ParserCommand[] = [
  { verb: "look", category: "navigation", tier: "core", args: [], effect: "Describe the current room: name, description, visible things, exits.", source: BASE_SOURCE },
  { verb: "go", category: "navigation", tier: "core", args: ["direction"], effect: "Move through an exit in the given direction.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "examine", category: "inspection", tier: "core", args: ["thing"], effect: "Show a thing's description.", source: BASE_SOURCE },
  { verb: "take", category: "object_interaction", tier: "core", args: ["thing"], effect: "Pick up a portable thing in the current room.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "drop", category: "object_interaction", tier: "core", args: ["thing"], effect: "Drop a held thing in the current room.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "inventory", category: "inventory", tier: "core", args: [], effect: "List held things.", source: BASE_SOURCE },
  { verb: "wait", category: "wait", tier: "core", args: [], effect: "Pass time; advance narrative countdowns.", source: BASE_SOURCE },
  ...ROOM_DIRECTIONS.map((dir) => ({
    verb: dir, category: "navigation" as ParserCategory, tier: "alias" as ParserTier,
    args: [], effect: `Short-form alias for \`go ${dir}\`.`, source: BASE_SOURCE,
  })),
  { verb: "open", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Open an openable thing.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "close", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Close an openable thing.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "unlock", category: "object_interaction", tier: "standard", args: ["thing", "key"], effect: "Unlock a lockable thing with the named key.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "lock", category: "object_interaction", tier: "standard", args: ["thing", "key"], effect: "Lock a lockable thing with the named key.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "put", category: "object_interaction", tier: "standard", args: ["thing", "target"], effect: "Place a thing inside or on a container or supporter.", stateClaiming: true, source: BASE_SOURCE },
  { verb: "search", category: "inspection", tier: "standard", args: ["thing"], effect: "Examine a thing's contents (containers, supporters).", source: BASE_SOURCE },
  { verb: "walk", category: "navigation", tier: "alias", args: ["direction"], effect: "Alias for `go`.", source: BASE_SOURCE },
  { verb: "move", category: "navigation", tier: "alias", args: ["direction"], effect: "Alias for `go`.", source: BASE_SOURCE },
  { verb: "get", category: "object_interaction", tier: "alias", args: ["thing"], effect: "Alias for `take`.", source: BASE_SOURCE },
  { verb: "pick", category: "object_interaction", tier: "alias", args: ["thing"], effect: "Alias for `take`.", source: BASE_SOURCE },
  { verb: "i", category: "inventory", tier: "alias", args: [], effect: "Alias for `inventory`.", source: BASE_SOURCE },
  { verb: "x", category: "inspection", tier: "alias", args: ["thing"], effect: "Alias for `examine`.", source: BASE_SOURCE },
  { verb: "push", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Push a movable thing.", source: STANDARD_SOURCE },
  { verb: "pull", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Pull a movable thing.", source: STANDARD_SOURCE },
  { verb: "insert", category: "object_interaction", tier: "standard", args: ["thing", "target"], effect: "Insert a thing into a container (synonym for `put in`).", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "light", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Light a light source.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "extinguish", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Extinguish a light source.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "switch on", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Switch a switchable device on.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "switch off", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Switch a switchable device off.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "wear", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Wear a wearable thing from inventory.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "remove", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Take off a worn thing.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "eat", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Eat an edible thing, removing it from inventory.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "drink", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Drink a drinkable thing.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "climb", category: "navigation", tier: "standard", args: ["thing"], effect: "Climb a climbable thing with an associated exit.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "enter", category: "navigation", tier: "standard", args: ["thing"], effect: "Enter an enterable container or vehicle.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "exit", category: "navigation", tier: "standard", args: [], effect: "Leave a vehicle or container; returns to the parent room.", source: STANDARD_SOURCE },
  { verb: "jump", category: "navigation", tier: "standard", args: ["thing"], effect: "Jump on the spot, or onto a climbable thing.", source: STANDARD_SOURCE },
  { verb: "sit", category: "object_interaction", tier: "standard", args: ["thing"], effect: "Sit on a supporter.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "stand", category: "object_interaction", tier: "standard", args: [], effect: "Stop sitting.", stateClaiming: true, source: STANDARD_SOURCE },
  { verb: "read", category: "inspection", tier: "standard", args: ["thing"], effect: "Read a readable thing; returns its `read_text` or description.", source: STANDARD_SOURCE },
  { verb: "listen", category: "inspection", tier: "standard", args: [], effect: "Report modeled noise cues from the room and one open exit.", source: STANDARD_SOURCE },
  { verb: "smell", category: "inspection", tier: "standard", args: [], effect: "Report modeled scent cues from the room and inventory.", source: STANDARD_SOURCE },
  { verb: "touch", category: "inspection", tier: "standard", args: ["thing"], effect: "Touch a reachable thing and report its tactile description.", source: STANDARD_SOURCE },
  { verb: "ask", category: "narrative", tier: "standard", args: ["npc", "topic"], effect: "Ask an NPC about a topic; records the intent for the Game Master.", source: NARRATIVE_SOURCE },
  { verb: "tell", category: "narrative", tier: "standard", args: ["npc", "topic"], effect: "Tell an NPC about a topic; records the intent for the Game Master.", source: NARRATIVE_SOURCE },
  { verb: "give", category: "narrative", tier: "standard", args: ["thing", "npc"], effect: "Give a held thing to an NPC in the current room.", stateClaiming: true, source: NARRATIVE_SOURCE },
  { verb: "show", category: "narrative", tier: "standard", args: ["thing", "npc"], effect: "Show a held thing to an NPC without transferring it.", source: NARRATIVE_SOURCE },
  { verb: "throw", category: "narrative", tier: "standard", args: ["thing", "npc"], effect: "Throw a held thing at a target; it lands in the target's room.", stateClaiming: true, source: NARRATIVE_SOURCE },
];

/** REQ-222b — the registered vocabulary, verb and category with its source. */
export const BASE_PARSER_COMMANDS = PARSER_CATALOG;

// REQ-222d — every token the parser routes before its `default` case: catalog
// verbs, direction aliases, and the `switch` sub-verb prefix. A package verb
// drawn from this set would be intercepted and, for `n`, would even move the
// character, so the validator refuses it.
export const PARSER_RESERVED_TOKENS: ReadonlySet<string> = new Set<string>([
  ...PARSER_CATALOG.map((c) => c.verb),
  ...ROOM_DIRECTIONS,
  ...Object.keys(DIRECTION_ALIASES),
  "switch",
]);

// ── Package-declared parser verbs (REQ-222d–f) ─────────────────────
// A ruleset package may declare parser verbs in its `model` payload under
// `parser_verbs`. One pure validator serves both primitives — install refuses
// before writing, hydration skips and records — so the two paths cannot drift.
// A package verb does not enter PARSER_CATALOG until REQ-283a classifies it.

export type PackageEffectKind = "read" | "navigate" | "transfer" | "mutate" | "narrate";

export const PACKAGE_EFFECT_KINDS: readonly PackageEffectKind[] = [
  "read", "navigate", "transfer", "mutate", "narrate",
];

/** REQ-222d — the property a `mutate` declaration writes, with its boolean value. */
export type PackageMutateProperty = "open" | "locked" | "lit" | "switched_on";

export const PACKAGE_MUTATE_PROPERTIES: readonly PackageMutateProperty[] = [
  "open", "locked", "lit", "switched_on",
];

export type PackageVerbCategory = ParserCategory | "ruleset_custom";

export interface PackageParserVerb {
  verb: string;
  category: PackageVerbCategory;
  args: string[];
  effect: { kind: PackageEffectKind; property?: PackageMutateProperty; value?: boolean };
  stateClaiming: boolean;
  source: string;
}

export interface PackageVerbRefusal {
  verb: string;
  field: string;
  reason: string;
}

const CLAIMING_EFFECTS: ReadonlySet<PackageEffectKind> = new Set<PackageEffectKind>([
  "navigate", "transfer", "mutate",
]);

const PACKAGE_VERB_CATEGORIES: ReadonlySet<PackageVerbCategory> = new Set<PackageVerbCategory>([
  "navigation", "inspection", "object_interaction", "inventory", "narrative", "wait",
  "ruleset_custom",
]);

/** REQ-222d/e — validate one package's `parser_verbs`; returns every refusal. */
export function validatePackageParserVerbs(
  input: unknown,
): { admitted: PackageParserVerb[]; refusals: PackageVerbRefusal[] } {
  const admitted: PackageParserVerb[] = [];
  const refusals: PackageVerbRefusal[] = [];
  if (input === undefined || input === null) return { admitted, refusals };
  if (!Array.isArray(input)) {
    return { admitted, refusals: [{ verb: "(package)", field: "parser_verbs", reason: "must be an array" }] };
  }
  const seen = new Set<string>();
  for (const raw of input) {
    const d = (raw && typeof raw === "object" && !Array.isArray(raw))
      ? raw as Record<string, unknown>
      : null;
    const verb = d && typeof d.verb === "string" ? d.verb : "";
    const fail = (field: string, reason: string) => {
      refusals.push({ verb: verb || "(unnamed)", field, reason });
    };
    if (!d) { fail("verb", "declaration must be an object"); continue; }
    const missing = ["verb", "category", "args", "effect", "stateClaiming", "source"]
      .find((f) => !(f in d));
    if (missing) { fail(missing, "required field is missing"); continue; }
    if (typeof d.verb !== "string" || d.verb.length === 0) { fail("verb", "must be a non-empty string"); continue; }
    if (d.verb !== d.verb.toLowerCase()) { fail("verb", "must be lowercase"); continue; }
    if (/\s/.test(d.verb)) { fail("verb", "must be a single token"); continue; }
    if (PARSER_RESERVED_TOKENS.has(d.verb)) { fail("verb", "is already routed by the parser"); continue; }
    if (!PACKAGE_VERB_CATEGORIES.has(d.category as PackageVerbCategory)) {
      fail("category", `unknown category '${String(d.category)}'`); continue;
    }
    if (!Array.isArray(d.args) || d.args.some((a) => typeof a !== "string")) {
      fail("args", "must be an array of strings"); continue;
    }
    const effect = d.effect as { kind?: unknown } | null;
    const kind = effect && typeof effect === "object" ? effect.kind : undefined;
    if (typeof kind !== "string" || !PACKAGE_EFFECT_KINDS.includes(kind as PackageEffectKind)) {
      fail("effect", `unknown effect kind '${String(kind)}'`); continue;
    }
    if (typeof d.stateClaiming !== "boolean") {
      fail("stateClaiming", "must be an explicit boolean"); continue;
    }
    if (typeof d.source !== "string" || d.source.trim().length === 0) {
      fail("source", "must be a non-empty anchor"); continue;
    }
    const claims = CLAIMING_EFFECTS.has(kind as PackageEffectKind);
    if (claims !== d.stateClaiming) {
      fail("stateClaiming", claims
        ? `effect '${kind}' requires stateClaiming: true`
        : `effect '${kind}' requires stateClaiming: false`);
      continue;
    }
    const effectObj = effect as { kind: string; property?: unknown; value?: unknown };
    if (kind === "mutate") {
      if (typeof effectObj.property !== "string" || !PACKAGE_MUTATE_PROPERTIES.includes(effectObj.property as PackageMutateProperty)) {
        fail("effect.property", "a mutate declaration requires property: open, locked, lit, or switched_on");
        continue;
      }
      if (typeof effectObj.value !== "boolean") {
        fail("effect.value", "a mutate declaration requires a boolean value");
        continue;
      }
    }
    if (seen.has(d.verb)) { fail("verb", "duplicate verb in this package"); continue; }
    seen.add(d.verb);
    admitted.push({
      verb: d.verb,
      category: d.category as PackageVerbCategory,
      args: [...(d.args as string[])],
      effect: kind === "mutate"
        ? { kind: kind as PackageEffectKind, property: effectObj.property as PackageMutateProperty, value: effectObj.value as boolean }
        : { kind: kind as PackageEffectKind },
      stateClaiming: d.stateClaiming,
      source: d.source,
    });
  }
  return { admitted, refusals };
}

export function resolveThingName(input: string, thingsInRoom: WorldThing[], _inventory: string[]): WorldThing[] {
  // Normalize both sides (lowercase, strip a leading article) so `take the
  // pulse rifle` matches a thing named `A Pulse Rifle`. Prefer exact matches.
  const norm = (s: string) => s.toLowerCase().trim().replace(/^(?:the|an?)\s+/, "");
  const want = norm(input);
  if (!want) return [];
  const exact = thingsInRoom.filter(t => norm(t.name) === want);
  if (exact.length > 0) return exact;
  return thingsInRoom.filter(t => {
    const n = norm(t.name);
    return n.includes(want) || want.includes(n);
  });
}

export function resolveThingInInventory(input: string, heldThings: WorldThing[]): WorldThing[] {
  const norm = (s: string) => s.toLowerCase().trim().replace(/^(?:the|an?)\s+/, "");
  const want = norm(input);
  if (!want) return [];
  const exact = heldThings.filter(t => norm(t.name) === want);
  if (exact.length > 0) return exact;
  return heldThings.filter(t => {
    const n = norm(t.name);
    return n.includes(want) || want.includes(n);
  });
}

// ── convert_source (REQ-201) ──────────────────────────────────────

export interface ConvertResult {
  rooms: number;
  things: number;
  exits: number;
  annotations: { encounters: number; npcs: number; traps: number; lore: number };
  warnings: { line: number; pattern: string; message: string }[];
  directives: AnnotationDirective[];
}

// REQ-201 — the thing-kind grammar is derived from the declarable-kind list so
// the parser and the documented assertion syntax cannot drift.
const THING_KIND_DECLARATION = new RegExp(
  `^(.+?) is a (${WORLD_MODEL_DECLARABLE_KINDS.join("|")})\\.\\s*(?:"(.*)")?\\s*$`,
  "i",
);

function splitStatements(source: string): string[] {
  const statements: string[] = [];
  const raw = source.split("\n");
  for (const line of raw) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#")) continue;
    // REQ-079a — an annotation directive occupies one line. Splitting it on
    // sentence periods would sever a parameter clause from the prose after it.
    if (trimmed.startsWith("@")) {
      statements.push(trimmed);
      continue;
    }
    let current = "";
    let inQuote = false;
    let skipNextSpace = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '"') inQuote = !inQuote;
      current += ch;
      if (!inQuote && ch === "." && i < trimmed.length - 1 && trimmed[i + 1] === " ") {
        // Don't split if next non-space char is a quote (attached description)
        let j = i + 1;
        while (j < trimmed.length && trimmed[j] === " ") j++;
        if (j < trimmed.length && trimmed[j] === '"') {
          current += " ";
          i++;
          skipNextSpace = true;
          continue;
        }
        statements.push(current.trim());
        current = "";
        skipNextSpace = true;
      } else if (skipNextSpace && ch === " ") {
        skipNextSpace = false;
        continue;
      } else {
        skipNextSpace = false;
      }
    }
    const remain = current.trim();
    if (remain) statements.push(remain);
  }
  return statements;
}

// ── TTRPG annotations (REQ-079a, REQ-622) ────────────────────────
// A directive links module content to a named world-model object. `@encounter`
// and `@trap` carry a parameter clause — the REQ-622 field values — before an
// optional prose tail. Anything that does not parse is ignored with a warning
// and never blocks the load (REQ-622 malformed rule).

export interface AnnotationWarning {
  line: number;
  pattern: string;
  message: string;
}

export interface AnnotationCounts {
  encounters: number;
  npcs: number;
  traps: number;
  lore: number;
}

/** A directive that writes Novel state rather than world state (REQ-079a):
 *  `@npc` and `@lore` are parsed here and materialized by the adapter, which
 *  is the layer that owns the Novel. */
export interface AnnotationDirective {
  category: "npc" | "lore";
  /** Raw parenthesized target: `Name, Room` for `@npc`; object/room for `@lore`. */
  target: string;
  /** Prose after the clause — guidance, stored but never mechanically parsed. */
  content: string;
  line: number;
}

const ANNOTATION_CATEGORY_KEYS: Record<string, readonly string[]> = {
  encounter: ["spill", "resource", "avoid"],
  trap: ["snuff", "faces", "resource", "avoid"],
};

export interface ParsedAnnotationClause {
  params: Record<string, string>;
  prose: string;
  error?: string;
}

const CLAUSE_TOKEN = /([A-Za-z_][\w-]*)\s*=\s*("([^"]*)"|'([^']*)'|[^\s]+)/g;

export function parseAnnotationClause(content: string): ParsedAnnotationClause {
  const trimmed = content.trim();
  if (!trimmed) return { params: {}, prose: "", error: "missing parameter clause" };
  const separator = trimmed.match(/\s+(?:—|--)\s+/);
  const head = separator && separator.index !== undefined ? trimmed.slice(0, separator.index).trim() : trimmed;
  const prose = separator && separator.index !== undefined ? trimmed.slice(separator.index + separator[0].length).trim() : "";
  const matches = [...head.matchAll(CLAUSE_TOKEN)];
  if (matches.length === 0) return { params: {}, prose: trimmed, error: `missing parameter clause ('${head}')` };
  const params: Record<string, string> = {};
  for (const match of matches) params[match[1].toLowerCase()] = match[3] ?? match[4] ?? match[2];
  const leftover = head.replace(CLAUSE_TOKEN, "").replace(/[\s,;]+/g, "");
  if (leftover) return { params, prose: trimmed, error: `unexpected text '${leftover}' in the parameter clause` };
  return { params, prose };
}

function nonNegativeInteger(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function positiveInteger(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

/** Annotations name objects the way prose does ("Entrance Chamber"), while
 *  declarations often carry a leading article ("The Entrance Chamber is a
 *  room."). Compare on the article-free lowercase form. */
export function annotationName(name: string): string {
  return name.trim().toLowerCase().replace(/^the\s+/, "");
}

function applyAnnotationLine(
  text: string,
  world: WorldModel,
  line: number,
): { counted?: keyof AnnotationCounts; warning?: AnnotationWarning; directive?: AnnotationDirective } {
  const match = text.match(/^@(\w+)\((.+?)\)(?:\s+(.+))?$/);
  const warn = (message: string) => ({ warning: { line, pattern: text, message } });
  if (!match) return warn("Unrecognized annotation directive — ignored.");

  const category = match[1].toLowerCase();
  const target = match[2].trim();
  const content = match[3];

  if (category === "npc" || category === "lore") {
    // REQ-079a — these write Novel state, which the world layer cannot see.
    // Syntax is validated here; the adapter materializes the directive.
    if (category === "npc") {
      const comma = target.indexOf(",");
      if (comma <= 0 || !target.slice(comma + 1).trim()) {
        return warn(`TTRPG annotation '@npc(${target})': expected '<Name>, <Room Name>' — annotation not materialized.`);
      }
    } else if (!target) {
      return warn("TTRPG annotation '@lore': a target name is required — annotation not materialized.");
    }
    return { directive: { category, target, content: (content ?? "").trim(), line } };
  }
  if (category !== "encounter" && category !== "trap") {
    return warn(`Unrecognized annotation category '@${category}' — indexed as guidance only.`);
  }

  const wanted = annotationName(target);
  const room = [...world.rooms.values()].find((candidate) => annotationName(candidate.name) === wanted);
  if (!room) {
    return warn(`TTRPG annotation '@${category}' targets unknown room '${target}' — annotation not materialized.`);
  }

  const parsed = parseAnnotationClause(content ?? "");
  if (parsed.error) {
    return warn(`TTRPG annotation '@${category}(${target})': ${parsed.error} — annotation not materialized.`);
  }
  for (const key of Object.keys(parsed.params)) {
    if (!ANNOTATION_CATEGORY_KEYS[category].includes(key)) {
      return warn(`TTRPG annotation '@${category}(${target})': unknown parameter '${key}' — annotation not materialized.`);
    }
  }

  const resource = parsed.params.resource?.trim();
  if (!resource) {
    return warn(`TTRPG annotation '@${category}(${target})': 'resource' is required — annotation not materialized.`);
  }
  // `avoid` is a non-normative starter field; an invalid value is dropped
  // rather than rejecting an otherwise well-formed hazard.
  const parsedAvoid = parsed.params.avoid === undefined ? undefined : nonNegativeInteger(parsed.params.avoid);
  const avoid = parsedAvoid === null ? undefined : parsedAvoid;

  if (category === "encounter") {
    const spill = nonNegativeInteger(parsed.params.spill);
    if (spill === null) {
      return warn(`TTRPG annotation '@encounter(${target})': 'spill' must be a non-negative integer — annotation not materialized.`);
    }
    room.annotations.encounter = { spill, resource, ...(avoid !== undefined ? { avoid } : {}) };
    return { counted: "encounters" };
  }

  const snuff = parsed.params.snuff?.trim();
  if (!snuff) {
    return warn(`TTRPG annotation '@trap(${target})': 'snuff' is required — annotation not materialized.`);
  }
  const faces = positiveInteger(parsed.params.faces);
  if (faces === null) {
    return warn(`TTRPG annotation '@trap(${target})': 'faces' must be a positive integer — annotation not materialized.`);
  }
  room.annotations.trap = { snuff, faces, resource, ...(avoid !== undefined ? { avoid } : {}) };
  return { counted: "traps" };
}

/** Link every annotation directive in `source` to `world` (REQ-079a). Returns
 *  the materialized hazard counts, the warnings for ignored directives, and the
 *  `@npc`/`@lore` directives the adapter must materialize against the Novel. */
export function linkAnnotations(
  source: string,
  world: WorldModel,
): { counts: AnnotationCounts; warnings: AnnotationWarning[]; directives: AnnotationDirective[] } {
  const counts: AnnotationCounts = { encounters: 0, npcs: 0, traps: 0, lore: 0 };
  const warnings: AnnotationWarning[] = [];
  const directives: AnnotationDirective[] = [];
  const lines = source.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const text = lines[index].trim();
    if (!text.startsWith("@")) continue;
    const applied = applyAnnotationLine(text, world, index + 1);
    if (applied.counted) counts[applied.counted] += 1;
    if (applied.directive) directives.push(applied.directive);
    if (applied.warning) warnings.push(applied.warning);
  }
  return { counts, warnings, directives };
}

export function convertSource(source: string, _existingWorld: WorldModel): { world: WorldModel; result: ConvertResult } {
  const warnings: { line: number; pattern: string; message: string }[] = [];
  const world = createEmptyWorldModel();
  const statements = splitStatements(source);
  const statementLines: { line: number; text: string }[] = statements.map((text, i) => ({ line: i + 1, text }));
  // REQ-079a — annotations are materialized after every room is known, so a
  // directive may precede the room it targets.
  const pendingAnnotations: { line: number; text: string }[] = [];
  const annotationCounts = { encounters: 0, npcs: 0, traps: 0, lore: 0 };
  const annotationDirectives: AnnotationDirective[] = [];

  // Pass 1: collect room names and declarations
  let currentThing: string | null = null;
  let currentRoom: string | null = null;

  for (const stmt of statementLines) {
    const text = stmt.text;
    const lnum = stmt.line;

    // TTRPG annotations (REQ-079a) — collected now, materialized after the loop
    if (text.startsWith("@")) {
      pendingAnnotations.push({ line: lnum, text });
      continue;
    }

    // Room declaration: "<Name> is a room." or "<Name> is a room. "Description.""
    const roomMatch = text.match(/^(.+?) is a room\.\s*(?:"(.*)")?\s*(with\s+.*)?$/i);
    if (roomMatch) {
      const name = roomMatch[1].trim();
      const description = roomMatch[2] || "";
      const existingRoom = world.rooms.get(name.toLowerCase());
      if (existingRoom) {
        // Preserve exits/doorRefs accumulated when this room was first referenced
        // as an exit target (a stub); replacing it would silently drop them.
        existingRoom.name = name;
        if (description) existingRoom.description = description;
      } else {
        world.rooms.set(name.toLowerCase(), { name, description, exits: new Map(), doorRefs: new Map(), annotations: {} });
      }
      currentRoom = name;
      currentThing = null;
      continue;
    }

    // Multi-direction door form: "<Name> is <dir> of <RoomA> and <dir2> of <RoomB>."
    const doorMatch = text.match(/^(.+?) is (\w+) of (.+?) and (\w+) of (.+?)\.$/i);
    if (doorMatch) {
      const doorName = doorMatch[1].trim();
      const dirA = doorMatch[2].toLowerCase();
      const roomA = doorMatch[3].trim();
      const dirB = doorMatch[4].toLowerCase();
      const roomB = doorMatch[5].trim();
      if (isDirection(dirA) && isDirection(dirB)) {
        let rA = world.rooms.get(roomA.toLowerCase());
        if (!rA) { rA = { name: roomA, description: "", exits: new Map(), doorRefs: new Map(), annotations: {} }; world.rooms.set(roomA.toLowerCase(), rA); }
        let rB = world.rooms.get(roomB.toLowerCase());
        if (!rB) { rB = { name: roomB, description: "", exits: new Map(), doorRefs: new Map(), annotations: {} }; world.rooms.set(roomB.toLowerCase(), rB); }
        rA.exits.set(dirA as Direction, roomB);
        rB.exits.set(dirB as Direction, roomA);
        rA.doorRefs.set(dirA as Direction, doorName);
        rB.doorRefs.set(dirB as Direction, doorName);
        const door: WorldThing = {
          name: doorName,
          description: "",
          kind: "door",
          location: roomA,
          locationType: "room",
          portable: false,
          openable: true,
          open: false,
          lockable: true,
          locked: true,
          lit: false,
          switchable: false,
          switched_on: false,
          enterable: false,
          vehiclePassengers: [],
          wearable: false,
          worn_by: null,
          readable: false,
          read_text: null,
          edible: false,
          drinkable: false,
          climbable: false,
          transparent: false,
          noise: null,
          scent: null,
          annotations: {},
          doorConnects: { roomA, roomB },
        };
        world.things.set(doorName.toLowerCase(), door);
        currentThing = doorName;
        currentRoom = null;
        continue;
      }
    }

    // Exit declaration: "<Direction> of <Room> is <Target>."
    const exitMatch = text.match(/^(\w+) of (.+?) is (.+?)\.$/i);
    if (exitMatch) {
      const dir = exitMatch[1].toLowerCase();
      const roomName = exitMatch[2].trim();
      const targetName = exitMatch[3].trim();
      if (!isDirection(dir)) {
        warnings.push({ line: lnum, pattern: text, message: `Unknown direction '${dir}'.` });
        continue;
      }
      if (targetName.toLowerCase() === "nowhere") {
        const room = world.rooms.get(roomName.toLowerCase());
        if (room) room.exits.delete(dir as Direction);
        continue;
      }
      const findRoom = (name: string): WorldRoom | undefined => {
        const exact = world.rooms.get(name.toLowerCase());
        if (exact) return exact;
        const bare = annotationName(name);
        for (const candidate of world.rooms.values()) {
          if (annotationName(candidate.name) === bare) return candidate;
        }
        return undefined;
      };
      let room = findRoom(roomName);
      if (!room) {
        room = { name: roomName, description: "", exits: new Map(), doorRefs: new Map(), annotations: {} };
        world.rooms.set(roomName.toLowerCase(), room);
      }
      let target = findRoom(targetName);
      if (!target) {
        target = { name: targetName, description: "", exits: new Map(), doorRefs: new Map(), annotations: {} };
        world.rooms.set(targetName.toLowerCase(), target);
      }
      if (room.exits.has(dir as Direction)) {
        warnings.push({ line: lnum, pattern: text, message: `Exit '${dir}' from '${roomName}' overwrites an existing exit.` });
      }
      room.exits.set(dir as Direction, target.name);
      // Implicit reverse exit
      if (target.exits.has(oppositeDirection(dir as Direction))) {
        warnings.push({ line: lnum, pattern: text, message: `Implicit reverse exit into '${targetName}' overwrites an existing exit.` });
      }
      target.exits.set(oppositeDirection(dir as Direction), room.name);
      currentRoom = null;
      currentThing = null;
      continue;
    }

    // Current-thing placement: "It is in <Room>." / "It is on <Supporter>."
    // (places the thing declared by the preceding kind/property statement).
    const placeMatch = text.match(/^It is (in|on) (.+?)\.\s*$/i);
    if (placeMatch) {
      if (!currentThing) {
        warnings.push({ line: lnum, pattern: text, message: "Placement with no current thing." });
        continue;
      }
      const thing = world.things.get(currentThing.toLowerCase());
      if (thing) {
        thing.location = placeMatch[2].trim();
        // REQ-199/REQ-200 — an `in` placement binds the containing object, not
        // the room: resolve the named parent so container contents are
        // reachable (and gated by its open state) afterwards.
        const parentNorm = (s: string) => s.toLowerCase().trim().replace(/^(?:the|an?)\s+/, "");
        const parent = world.things.get(thing.location.toLowerCase())
          ?? [...world.things.values()].find((candidate) => parentNorm(candidate.name) === parentNorm(thing.location!));
        if (placeMatch[1].toLowerCase() === "on") {
          thing.locationType = "supporter";
        } else if (parent && (parent.kind === "container" || parent.openable)) {
          thing.locationType = "container";
        } else if (parent && parent.kind === "vehicle") {
          thing.locationType = "vehicle";
        } else {
          thing.locationType = "room";
        }
      }
      continue;
    }

    // Thing in room: "<Name> is in <Room>." or "A <name> is in <Room>."
    const thingInMatch = text.match(/^(?:A |An )?(.+?) is in (.+?)\.\s*(?:"(.*)")?\s*$/i);
    if (thingInMatch) {
      const thingName = thingInMatch[1].trim();
      const location = thingInMatch[2].trim();
      const desc = thingInMatch[3] || "";
      const thing: WorldThing = {
        name: thingName,
        description: desc,
        kind: "thing",
        location: location,
        locationType: "room",
        portable: true,
        openable: false,
        open: false,
        lockable: false,
        locked: false,
        lit: false,
        switchable: false,
        switched_on: false,
        enterable: false,
        vehiclePassengers: [],
        wearable: false,
        worn_by: null,
        readable: false,
        read_text: null,
        edible: false,
        drinkable: false,
        climbable: false,
        transparent: false,
        noise: null,
        scent: null,
        annotations: {},
      };
      world.things.set(thingName.toLowerCase(), thing);
      currentThing = thingName;
      currentRoom = null;
      continue;
    }

    // Thing on supporter: "<Name> is on <Supporter>."
    const thingOnMatch = text.match(/^(.+?) is on (.+?)\.\s*(?:"(.*)")?\s*$/i);
    if (thingOnMatch) {
      const thingName = thingOnMatch[1].trim();
      const supporter = thingOnMatch[2].trim();
      const desc = thingOnMatch[3] || "";
      const thing: WorldThing = {
        name: thingName,
        description: desc,
        kind: "thing",
        location: supporter,
        locationType: "supporter",
        portable: true,
        openable: false,
        open: false,
        lockable: false,
        locked: false,
        lit: false,
        switchable: false,
        switched_on: false,
        enterable: false,
        vehiclePassengers: [],
        wearable: false,
        worn_by: null,
        readable: false,
        read_text: null,
        edible: false,
        drinkable: false,
        climbable: false,
        transparent: false,
        noise: null,
        scent: null,
        annotations: {},
      };
      world.things.set(thingName.toLowerCase(), thing);
      currentThing = thingName;
      currentRoom = null;
      continue;
    }

    // Thing kind declaration: "<Name> is a <kind>." or "<Name> is a <kind>. "Description.""
    const kindMatch = text.match(THING_KIND_DECLARATION);
    if (kindMatch) {
      const name = kindMatch[1].trim();
      const kind = kindMatch[2].toLowerCase() as WorldKind;
      const desc = kindMatch[3] || "";
      const existing = world.things.get(name.toLowerCase());
      if (existing) {
        existing.kind = kind;
        existing.description = existing.description || desc;
        if (kind === "container") { existing.openable = true; existing.portable = true; }
        if (kind === "supporter") { existing.portable = false; }
        if (kind === "door") { existing.openable = true; existing.portable = false; }
        if (kind === "device") { existing.switchable = true; }
        if (kind === "vehicle") { existing.portable = false; existing.enterable = true; existing.vehiclePassengers = existing.vehiclePassengers || []; existing.vehicleInterior = existing.vehicleInterior || desc; existing.capacity = existing.capacity ?? 4; }
      } else {
        const thing: WorldThing = {
          name,
          description: desc,
          kind,
          location: currentRoom || null,
          locationType: currentRoom ? "room" : null,
          portable: kind === "supporter" || kind === "door" || kind === "vehicle" ? false : true,
          openable: kind === "container" || kind === "door",
          open: false,
          lockable: kind === "container" || kind === "door",
          locked: kind === "door",
          lit: false,
          switchable: kind === "device",
          switched_on: false,
          enterable: kind === "vehicle",
          vehicleInterior: kind === "vehicle" ? desc : undefined,
          vehiclePassengers: [],
          capacity: kind === "vehicle" ? 4 : undefined,
          wearable: false,
          worn_by: null,
          readable: false,
          read_text: null,
          edible: false,
          drinkable: false,
          climbable: false,
          transparent: false,
          noise: null,
          scent: null,
          annotations: {},
        };
        if (kind === "door") {
          thing.locked = true;
        }
        world.things.set(name.toLowerCase(), thing);
      }
      currentThing = name;
      currentRoom = null;
      continue;
    }

    // Key binding: "Its key is <thing>." binds the preceding thing's lock (REQ-552).
    const keyMatch = text.match(/^Its key is (.+?)\.\s*$/i);
    if (keyMatch && currentThing) {
      const thing = world.things.get(currentThing.toLowerCase());
      if (thing) thing.key = keyMatch[1].trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
      continue;
    }

    // read_text extraction: "The inscription on the altar reads 'Beware.'" (REQ-318b)
    const readTextMatch = text.match(/^The inscription on (.+?) reads ['"](.+)['"]\.?$/i);
    if (readTextMatch) {
      const target = readTextMatch[1].trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
      const norm = (n: string) => n.toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
      const things = [...world.things.values()];
      const thing = things.find((t) => norm(t.name) === target)
        ?? things.find((t) => norm(t.name).includes(target) || target.includes(norm(t.name)));
      if (thing) {
        thing.readable = true;
        thing.read_text = readTextMatch[2];
      } else {
        warnings.push({ line: lnum, pattern: text, message: `Thing '${readTextMatch[1].trim()}' not found for inscription.` });
      }
      continue;
    }

    // Sensory cue extraction: "<Name> has a noise of \"...\"." (REQ-318b)
    const senseMatch = text.match(/^(.+?) has (?:a )?(noise|scent) of ["'](.+)["']\.?\s*$/i);
    if (senseMatch) {
      const target = senseMatch[1].trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
      const norm = (n: string) => n.toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
      const things = [...world.things.values()];
      const thing = things.find((t) => norm(t.name) === target)
        ?? things.find((t) => norm(t.name).includes(target) || target.includes(norm(t.name)));
      if (thing) {
        const field = senseMatch[2].toLowerCase() as "noise" | "scent";
        thing[field] = senseMatch[3];
      } else {
        warnings.push({ line: lnum, pattern: text, message: `Thing '${senseMatch[1].trim()}' not found for sensory cue.` });
      }
      continue;
    }

    // Device switch-state assertion: "It is switched on." / "It is switched off." (REQ-316b)
    const switchedMatch = text.match(/^It is (switched on|switched off)\.\s*$/i);
    if (switchedMatch) {
      const thing = world.things.get((currentThing ?? "").toLowerCase());
      if (thing) {
        thing.switched_on = switchedMatch[1].toLowerCase() === "switched on";
      } else {
        warnings.push({ line: lnum, pattern: text, message: "Switched-state declaration with no current thing target." });
      }
      continue;
    }

    // Property declaration: "<Name> is <property>." or "It is <property> and <property>."
    const propMatch = text.match(/^It is (fixed|portable|openable|open|close|closed|lockable|locked|unlocked|lit|dark|switchable|wearable|readable|edible|drinkable|climbable|transparent|enterable)(?: and (fixed|portable|locked|unlocked|open|closed))?\.\s*$/i) ||
                      text.match(/^(.+?) is (fixed|portable|openable|open|lockable|locked|unlocked|lit|dark|switchable|wearable|readable|edible|drinkable|climbable|transparent|enterable)\.\s*$/i);

    if (propMatch) {
      let targetName = currentThing;
      let props: string[] = [];

      if (propMatch[1] && propMatch[1].match(/^(fixed|portable|openable|open|lockable|locked|unlocked|lit|dark|close|closed|switchable|wearable|readable|edible|drinkable|climbable|transparent|enterable)$/i)) {
        // "It is ..." form
        props = [propMatch[1], propMatch[2]].filter(Boolean).map(s => s!.toLowerCase().replace(/close$/, "closed"));
      } else if (propMatch[1]) {
        targetName = propMatch[1].trim();
        props = [propMatch[2]].filter(Boolean).map(s => s!.toLowerCase());
      }

      if (!targetName) {
        warnings.push({ line: lnum, pattern: text, message: "Property declaration with no current thing target." });
        continue;
      }

      const thing = world.things.get(targetName.toLowerCase());
      if (!thing) {
        warnings.push({ line: lnum, pattern: text, message: `Thing '${targetName}' not found for property declaration.` });
        continue;
      }

      for (const prop of props) {
        switch (prop) {
          case "fixed": thing.portable = false; break;
          case "portable": thing.portable = true; break;
          case "openable": thing.openable = true; break;
          case "open": thing.open = true; break;
          case "closed": thing.open = false; break;
          case "lockable": thing.lockable = true; break;
          case "locked": thing.locked = true; break;
          case "unlocked": thing.locked = false; break;
          case "lit": thing.lit = true; break;
          case "dark": thing.lit = false; break;
          case "switchable": thing.switchable = true; break;
          case "wearable": thing.wearable = true; break;
          case "readable": thing.readable = true; break;
          case "edible": thing.edible = true; break;
          case "drinkable": thing.drinkable = true; break;
          case "climbable": thing.climbable = true; break;
          case "transparent": thing.transparent = true; break;
          case "enterable": thing.enterable = true; break;
          default:
            warnings.push({ line: lnum, pattern: text, message: `Unknown property '${prop}'.` });
        }
      }
      continue;
    }

    // Unrecognized
    warnings.push({ line: lnum, pattern: text, message: `Unrecognized assertion pattern.` });
  }

  // Materialize the collected annotations now that every room is known
  // (REQ-079a/REQ-622): a well-formed clause writes the structured field, a
  // malformed one warns without blocking the conversion. `@npc`/`@lore`
  // directives are returned for the adapter to materialize.
  for (const pending of pendingAnnotations) {
    const applied = applyAnnotationLine(pending.text, world, pending.line);
    if (applied.counted) annotationCounts[applied.counted] += 1;
    if (applied.directive) annotationDirectives.push(applied.directive);
    if (applied.warning) warnings.push(applied.warning);
  }

  // Finalize: count all objects
  let exitCount = 0;
  for (const [, room] of world.rooms) {
    exitCount += room.exits.size;
  }
  for (const [, thing] of world.things) {
    if (!thing.location) warnings.push({ line: 0, pattern: thing.name, message: `Thing '${thing.name}' has no location — declare it directly after its room, before any exit statement.` });
  }

  return {
    world,
    result: {
      rooms: world.rooms.size,
      things: world.things.size,
      exits: exitCount,
      annotations: annotationCounts,
      warnings,
      directives: annotationDirectives,
    },
  };
}

function isDirection(s: string): s is Direction {
  return (ROOM_DIRECTIONS as readonly string[]).includes(s);
}

// ── World-model resources ─────────────────────────────────────────

export function worldMap(world: WorldModel, badge: "player" | "game_master" = "game_master"): string {
  const lines: string[] = [];
  for (const [, room] of world.rooms) {
    const exitList: string[] = [];
    for (const [dir, target] of room.exits) {
      exitList.push(`${dir} → ${target}`);
    }
    lines.push(`${room.name}: ${exitList.join(", ") || "no exits"}`);
  }
  if (badge === "game_master") {
    const annotated = [...world.rooms.values()].filter((room) => Object.keys(room.annotations ?? {}).length > 0);
    if (annotated.length > 0) {
      lines.push("\n## Annotations");
      for (const room of annotated) {
        const parts: string[] = [];
        const a: any = room.annotations;
        if (a.encounter) parts.push(`encounter spill=${a.encounter.spill} resource=${a.encounter.resource}`);
        if (a.trap) parts.push(`trap snuff=${a.trap.snuff} faces=${a.trap.faces} resource=${a.trap.resource}`);
        if (a.npc) parts.push(`npc ${a.npc}`);
        if (a.lore) parts.push(`lore ${a.lore}`);
        lines.push(`${room.name}: ${parts.join("; ")}`);
      }
    }
  }
  return lines.join("\n");
}

// REQ-202b — GM-only containment chain: thing → parent thing(s) → room.
// Cycle-safe: stops on a repeated name or when neither map resolves the
// location, so a corrupted `location` cannot hang a resource read.
export function containmentChain(world: WorldModel, thing: WorldThing): string[] {
  const chain = [thing.name];
  const seen = new Set([thing.name.toLowerCase()]);
  let location = thing.location;
  while (location && chain.length <= world.things.size + world.rooms.size) {
    const lower = location.toLowerCase();
    if (seen.has(lower)) break;
    seen.add(lower);
    const parent = world.things.get(lower);
    if (parent) {
      chain.push(parent.name);
      location = parent.location;
      continue;
    }
    const room = world.rooms.get(lower);
    if (room) {
      chain.push(room.name);
      break;
    }
    break;
  }
  return chain;
}

export function worldKinds(
  badge: "player" | "game_master" = "game_master",
  rulesetBound = true,
  packageVerbs: readonly { slug: string; verb: PackageParserVerb }[] = [],
  tierDeclarations: readonly { slug: string; verb: PackageParserVerb }[] = packageVerbs,
): string {
  const lines = ["## Kind Hierarchy"];
  for (const [kind, def] of Object.entries(WORLD_MODEL_KINDS)) {
    const parent = def.parent ? ` (extends ${def.parent})` : "";
    lines.push(`- **${kind}**${parent}: ${def.description}`);
  }

  lines.push("\n## Property Contracts");
  let lastGroup = "";
  for (const prop of WORLD_MODEL_PROPERTIES) {
    if (prop.group !== lastGroup) {
      lines.push(`\n### ${prop.group}`);
      lastGroup = prop.group;
    }
    lines.push(`- **${prop.name}** (${prop.values}): ${prop.contract}`);
  }

  // REQ-309b — the Player badge never sees parser verb names on a
  // ruleset-bound Novel; ruleset-free Novels keep the parser as the primary
  // Player surface (REQ-218/REQ-309h).
  if (badge === "player" && rulesetBound) return lines.join("\n");

  lines.push("\n## Parser Commands");
  const categories: ParserCategory[] = ["navigation", "inspection", "object_interaction", "inventory", "narrative", "wait"];
  for (const category of categories) {
    const entries = PARSER_CATALOG.filter((cmd) => cmd.category === category);
    if (entries.length === 0) continue;
    lines.push(`\n### ${category}`);
    for (const cmd of entries) {
      const args = cmd.args.length ? ` ${cmd.args.map((a) => `<${a}>`).join(" ")}` : "";
      lines.push(`- \`${cmd.verb}${args}\` (${cmd.tier}) [${cmd.category}] — ${cmd.effect} (source: ${cmd.source})`);
    }
  }

  lines.push("\n## Verb Coverage Tiers");
  const tiers = verbCatalog(undefined, tierDeclarations);
  lines.push(`- core (${tiers.core.length}): ${tiers.core.map(v => v.verb).join(", ") || "none"}`);
  lines.push(`- standard (${tiers.standard.length}): ${tiers.standard.map(v => v.available ? v.verb : v.verb + " (unavailable)").join(", ") || "none"}`);
  lines.push(`- extended (${tiers.extended.length}): ${tiers.extended.map(v => v.available ? v.verb : v.verb + " (unavailable)").join(", ") || "none registered"}`);

  // REQ-222f — admitted package declarations, below the REQ-309b early return,
  // so a Player badge on a ruleset-bound Novel never sees a verb name.
  // REQ-222f — the section names package verbs, so it requires the Game Master
  // badge in every case, not only when a ruleset is bound.
  if (badge === "game_master" && packageVerbs.length > 0) {
    lines.push("\n## Package Parser Verbs");
    const ordered = [...packageVerbs].sort((a, b) =>
      a.slug.localeCompare(b.slug) || a.verb.verb.localeCompare(b.verb.verb));
    for (const entry of ordered) {
      const decl = entry.verb;
      const args = decl.args.length ? ` ${decl.args.map((a) => `<${a}>`).join(" ")}` : "";
      const claim = decl.stateClaiming ? "claims state" : "no claim";
      lines.push(`- \`${decl.verb}${args}\` (${decl.effect.kind}, ${claim}) [package: ${entry.slug}] — ${decl.source}`);
    }
  }

  return lines.join("\n");
}

// ── Verb coverage tiers (REQ-283) ─────────────────────────────────

export interface TieredVerb {
  verb: string;
  available: boolean;
}

export interface VerbCatalog {
  core: TieredVerb[];
  standard: TieredVerb[];
  extended: TieredVerb[];
}

const CORE_VERBS = PARSER_CATALOG.filter((c) => c.tier === "core").map((c) => c.verb);
const STANDARD_VERBS = PARSER_CATALOG.filter((c) => c.tier === "standard").map((c) => c.verb);

// REQ-309h — the read-only perception commands a Player badge may issue on a
// ruleset-bound Novel. REQ-309b — the Player badge never sees parser verb names
// the Game Master owns, so nearest-verb hints filter through the same set.
export const READONLY_VERBS: ReadonlySet<string> = new Set(["look", "examine", "search", "inventory"]);

// Maps a standard verb to the world-model property whose presence makes it
// available; verbs without an entry are always available.
const VERB_PROPERTY: Record<string, (t: any) => boolean> = {
  "open": (t) => t.openable,
  "close": (t) => t.openable,
  "lock": (t) => t.lockable,
  "unlock": (t) => t.lockable,
  "read": (t) => t.readable || !!t.read_text,
  "wear": (t) => t.wearable,
  "remove": (t) => t.wearable,
  "eat": (t) => t.edible,
  "drink": (t) => t.drinkable,
  "climb": (t) => t.climbable,
  "enter": (t) => t.enterable,
  "exit": (t) => t.enterable,
  "light": (t) => t.lit || t.switchable,
  "extinguish": (t) => t.lit || t.switchable,
  "sit": (t) => t.kind === "supporter",
  "stand": (t) => t.kind === "supporter",
  "switch on": (t) => t.switchable,
  "switch off": (t) => t.switchable,
};

export function verbCatalog(
  world: { things: Map<string, any> } | undefined,
  declarations: readonly { slug: string; verb: PackageParserVerb }[] = [],
): VerbCatalog {
  const things = world ? [...world.things.values()] : [];
  const core = CORE_VERBS.map(verb => ({ verb, available: true }));
  const standard = STANDARD_VERBS.map((verb) => {
    const check = VERB_PROPERTY[verb];
    if (!check) return { verb, available: true };
    return { verb, available: things.some(check) };
  });
  // REQ-283d — for this tier `available` means executable in this build, not
  // world support. A declaration is listed and marked unavailable only when a
  // future effect kind has no writer.
  const unique: { slug: string; verb: PackageParserVerb }[] = [];
  for (const entry of declarations) {
    if (unique.some((seen) => seen.verb.verb === entry.verb.verb)) continue;
    unique.push(entry);
  }
  // REQ-283d — every admitted effect kind has a writer, and the dispatcher's
  // exhaustive switch makes a new kind a compile error, so availability is true.
  const extended: TieredVerb[] = unique
    .sort((a, b) => a.verb.verb.localeCompare(b.verb.verb))
    .map(({ verb }) => ({ verb: verb.verb, available: true }));
  return { core, standard, extended };
}

/** REQ-283b — the one-line effect label a declaration renders in help. */
export function packageEffectLabel(decl: PackageParserVerb): string {
  if (decl.effect.kind === "mutate") {
    return `mutate ${decl.effect.property}=${decl.effect.value}`;
  }
  return decl.effect.kind;
}

/**
 * REQ-196h — the dispatch-time state-claim guard. A claiming declaration that
 * succeeds without an effect, or a non-claiming declaration that carries one,
 * has asserted a claim it did not honour.
 */
export function packageClaimViolation(
  decl: Pick<PackageParserVerb, "stateClaiming">,
  result: { prefix: string; effect?: unknown; disambiguation?: unknown },
): string | null {
  if (result.prefix !== "OK" || result.disambiguation) return null;
  const wrote = Boolean(result.effect);
  if (decl.stateClaiming && !wrote) return "STATE_CONFLICT";
  if (!decl.stateClaiming && wrote) return "STATE_CONFLICT";
  return null;
}

/** REQ-222g — the declaration a command dispatches, or undefined. */
function commandDeclaration(
  declarations: ReadonlyMap<string, PackageParserVerb> | undefined,
  command: string,
): PackageParserVerb | undefined {
  const verb = command.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return declarations?.get(verb);
}

/** REQ-222g — a command whose declaration carries a `navigate` effect. */
export function isDeclaredNavigate(
  command: string,
  declarations: ReadonlyMap<string, PackageParserVerb> | undefined,
): boolean {
  return commandDeclaration(declarations, command)?.effect.kind === "navigate";
}

/**
 * REQ-221/REQ-317/REQ-222g — a declared `navigate` verb is a navigation verb:
 * combat blocks it and a vehicle moves with it, exactly as `go` does.
 */
export function packageNavigationGate(
  command: string,
  declarations: ReadonlyMap<string, PackageParserVerb> | undefined,
  env: { combatActive: boolean; inVehicle: boolean },
): "combat" | "vehicle" | null {
  if (!isDeclaredNavigate(command, declarations)) return null;
  if (env.combatActive) return "combat";
  if (env.inVehicle) return "vehicle";
  return null;
}

/** REQ-196h — resolve the declaration and apply the claim guard in one step. */
export function guardDeclaredResult(
  declarations: ReadonlyMap<string, PackageParserVerb> | undefined,
  command: string,
  result: { prefix: string; effect?: unknown; disambiguation?: unknown },
): { code: string; decl: PackageParserVerb } | null {
  const decl = commandDeclaration(declarations, command);
  if (!decl) return null;
  const code = packageClaimViolation(decl, result);
  return code ? { code, decl } : null;
}

// REQ-196c — the `count` nearest catalog verbs by edit distance. `allowed`
// restricts the result to the caller's vocabulary (REQ-309b); ties break
// alphabetically so the same tree always renders the same list.
export function nearestVerbs(verb: string, allowed: ReadonlySet<string> | undefined, count = 3): string[] {
  const want = verb.toLowerCase();
  const candidates = [...CORE_VERBS, ...STANDARD_VERBS].filter((v) => !allowed || allowed.has(v));
  return candidates
    .map((v) => ({ v, distance: editDistance(want, v) }))
    .sort((a, b) => a.distance - b.distance || a.v.localeCompare(b.v))
    .slice(0, count)
    .map((entry) => entry.v);
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
}

// ── REQ-663/REQ-664/REQ-665 — the Novel clock ────────────────────────────
// An in-world calendar: an epoch date, integer minutes since its 00:00 UTC,
// and a named-period catalog. Every derived value is pure UTC arithmetic; no
// host clock or time zone participates.

export interface NovelClock {
  /** ISO calendar date of the clock's day 0, e.g. `2000-01-01`. */
  epoch: string;
  /** Integer minutes since the epoch's 00:00 UTC. */
  minutes: number;
  /** Named periods in day order; the first is the 06:00–12:00 slot. */
  periods: string[];
}

export const DEFAULT_CLOCK_PERIODS: readonly string[] = ["morning", "afternoon", "evening", "night"];

const CLOCK_DEFAULT_MINUTES = 8 * 60;
const PERIOD_START_MINUTES: Record<string, number> = {
  morning: 8 * 60,
  afternoon: 12 * 60,
  evening: 18 * 60,
  night: 22 * 60,
};

export interface DerivedClock {
  date: string;
  clock_time: string;
  period: string;
  minute: number;
  stamp: string;
}

function epochUtcMs(epoch: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(epoch);
  if (!match) return Date.UTC(2000, 0, 1);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function utcDateString(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function defaultClock(): NovelClock {
  return { epoch: "2000-01-01", minutes: CLOCK_DEFAULT_MINUTES, periods: [...DEFAULT_CLOCK_PERIODS] };
}

/**
 * REQ-663 — parse a persisted clock. A missing clock defaults from the legacy
 * `scene_time_of_day` when it names a period, else to 08:00 morning.
 */
export function clockFromJSON(raw: unknown, legacyTimeOfDay?: string): NovelClock {
  const clock = defaultClock();
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.epoch === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.epoch)) clock.epoch = obj.epoch;
    if (typeof obj.minutes === "number" && Number.isFinite(obj.minutes)) {
      clock.minutes = Math.max(0, Math.floor(obj.minutes));
    }
    if (Array.isArray(obj.periods)) {
      const periods = obj.periods
        .filter((period): period is string => typeof period === "string" && period.length > 0)
        .slice(0, 8);
      if (periods.length > 0) clock.periods = periods;
    }
    return clock;
  }
  const legacy = typeof legacyTimeOfDay === "string" ? legacyTimeOfDay.trim().toLowerCase() : "";
  const start = PERIOD_START_MINUTES[legacy];
  if (start !== undefined && clock.periods.includes(legacy)) clock.minutes = start;
  return clock;
}

/** REQ-663 — derive the calendar date, clock time, and period from the clock. */
export function deriveClock(clock: NovelClock): DerivedClock {
  const minutes = Math.max(0, Math.floor(clock.minutes));
  const days = Math.floor(minutes / 1440);
  const remaining = minutes % 1440;
  const date = utcDateString(epochUtcMs(clock.epoch) + days * 86400000);
  const hours = Math.floor(remaining / 60);
  const mins = remaining % 60;
  const periods = clock.periods.length > 0 ? clock.periods : [...DEFAULT_CLOCK_PERIODS];
  // Six-hour slots; the catalog's last entry is the 00:00–06:00 slot, so the
  // default 08:00 reads "morning".
  const slot = (Math.floor(hours / 6) + periods.length - 1) % periods.length;
  const pad = (n: number): string => String(n).padStart(2, "0");
  const clockTime = `${pad(hours)}:${pad(mins)}`;
  return {
    date,
    clock_time: clockTime,
    period: periods[slot]!,
    minute: minutes,
    stamp: `${date} ${clockTime} ${periods[slot]!}`,
  };
}

export function formatClock(clock: NovelClock): string {
  return deriveClock(clock).stamp;
}
