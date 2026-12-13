// prose-quality.ts — pure prose metrics and promise checks for the packaged
// starter Novel. [gate helper]
//
// Used by check-prose-quality.ts and its self-test. The gate is deliberately
// content-specific: it measures the shipped Torre Nosferatu artifact against
// the same criteria used in the QC pass (boilerplate, duplicate sentences,
// negative parallelism, triads, article openings, room POV, and promised
// objects). Findings are baselined; new findings fail.

export interface ProseFinding {
  code: string;
  message: string;
  path: string;
}

export interface ProseMetrics {
  rooms: number;
  things: number;
  proseWords: number;
  boilerplateObjects: number;
  boilerplateShare: number;
  duplicateSentences: number;
  duplicateShare: number;
  negativeParallelism: number;
  negativePer1k: number;
  triads: number;
  triadsPer1k: number;
  articleOpenings: number;
  articleOpeningShare: number;
  secondPersonRooms: number;
  secondPersonShare: number;
  promisesChecked: number;
  promiseMisses: number;
  promiseRecall: number;
}

export interface ProseReport {
  metrics: ProseMetrics;
  findings: ProseFinding[];
}

export const THRESHOLDS = {
  boilerplateShare: 0.1,
  negativePer1k: 1,
  triadsPer1k: 2,
  articleOpeningShare: 0.3,
  secondPersonShare: 0.9,
  promiseRecall: 0.95,
};

const KIT = /(door|dust|floor|wall|candle|stair|table|mirror|portrait)/i;
const KIT_DESCRIPTION = [
  "A candle, its flame small and steady in the draft.",
  "A stair, its treads hollowed by more feet than the tower admits.",
  "A table worn smooth by hands that counted or waited.",
  "A mirror that holds the room a moment too long.",
  "A wrapped bundle of wax, enough to feed the flame a while.",
  "An iron key, cold and heavier than its size.",
  "A portrait of the same man, the paint warm where the eyes are.",
];
const KIT_DESCRIPTION_PATTERN = /^(The door of .* is heavy, warped, and shut against the dark\.|Dust gathers in .*, undisturbed except where the light has been\.|The floor of .* is worn to a dull sheen where feet have crossed it\.|The wall of .* is cold, marked by old smoke and older fingers\.)$/;

const PROMISES: Array<{ phrase: string; head: string }> = [
  { phrase: "curtain", head: "curtain" },
  { phrase: "a bell hangs", head: "bell" },
  { phrase: "bell rope", head: "rope" },
  { phrase: "tally board", head: "tally" },
  { phrase: "muster board", head: "muster" },
  { phrase: "specimen shelf", head: "shelf" },
  { phrase: "shelves", head: "shelf" },
  { phrase: "cache", head: "cache" },
  { phrase: "terms", head: "terms" },
  { phrase: "warning", head: "warning" },
  { phrase: "catalogue", head: "catalogue" },
  { phrase: "sill", head: "sill" },
  { phrase: "lamplight", head: "lamp" },
  { phrase: "steam", head: "steam" },
  { phrase: "drain", head: "drain" },
  { phrase: "wolf", head: "wolf" },
  { phrase: "key strongbox", head: "strongbox" },
];

function lower(value: unknown): string {
  return String(value ?? "").toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentions(text: string, phrase: string): boolean {
  return new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "i").test(text);
}

function words(text: string): number {
  return (text.match(/[A-Za-z’'\-]+/g) ?? []).length;
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => words(sentence) >= 4);
}

function cells(artifact: any): Array<{ kind: string; name: string; text: string }> {
  const out: Array<{ kind: string; name: string; text: string }> = [];
  for (const room of Object.values(artifact?.world?.rooms ?? {}) as any[]) {
    out.push({ kind: "room", name: String(room?.name ?? ""), text: String(room?.description ?? "") });
  }
  for (const thing of Object.values(artifact?.world?.things ?? {}) as any[]) {
    out.push({ kind: "thing", name: String(thing?.name ?? ""), text: String(thing?.description ?? "") });
  }
  for (const npc of Object.values(artifact?.npcs ?? {}) as any[]) {
    out.push({ kind: "npc", name: String(npc?.name ?? ""), text: String(npc?.description ?? "") });
    out.push({ kind: "npc", name: String(npc?.name ?? ""), text: String(npc?.persona ?? "") });
    for (const voice of npc?.voice_examples ?? []) {
      out.push({ kind: "npc", name: String(npc?.name ?? ""), text: String(voice?.dialogue ?? "") });
    }
  }
  for (const [key, lore] of Object.entries(artifact?.lore ?? {}) as Array<[string, any]>) {
    if (key.startsWith("sin-")) continue;
    out.push({ kind: "lore", name: key, text: String(lore?.content ?? "") });
  }
  for (const secret of artifact?.secrets ?? []) {
    out.push({ kind: "secret", name: String(secret?.key ?? ""), text: String(secret?.content ?? "") });
  }
  if (artifact?.description) out.push({ kind: "novel", name: "description", text: String(artifact.description) });
  if (artifact?.scene_description) out.push({ kind: "novel", name: "scene", text: String(artifact.scene_description) });
  return out;
}

function isAuthoredThing(thing: any): boolean {
  const description = String(thing?.description ?? "");
  return !KIT_DESCRIPTION.includes(description) && !KIT_DESCRIPTION_PATTERN.test(description);
}

export function auditProse(artifact: any): ProseReport {
  const findings: ProseFinding[] = [];
  const allCells = cells(artifact);
  const things = Object.values(artifact?.world?.things ?? {}) as any[];
  const rooms = Object.values(artifact?.world?.rooms ?? {}) as any[];

  const descriptionCounts = new Map<string, number>();
  for (const thing of things) {
    const description = String(thing?.description ?? "");
    descriptionCounts.set(description, (descriptionCounts.get(description) ?? 0) + 1);
  }
  const boilerplateObjects = things.filter((thing) => {
    const description = String(thing?.description ?? "");
    return (descriptionCounts.get(description) ?? 0) >= 3 || KIT_DESCRIPTION_PATTERN.test(description);
  }).length;

  const sentenceCounts = new Map<string, number>();
  for (const cell of allCells) {
    for (const sentence of sentences(cell.text)) {
      sentenceCounts.set(sentence, (sentenceCounts.get(sentence) ?? 0) + 1);
    }
  }
  const totalSentences = [...sentenceCounts.values()].reduce((sum, count) => sum + count, 0);
  const duplicateSentences = [...sentenceCounts.values()]
    .filter((count) => count >= 2)
    .reduce((sum, count) => sum + count, 0);

  const authoredCells = allCells.filter((cell) => {
    if (cell.kind !== "thing") return true;
    const thing = things.find((candidate) => candidate?.name === cell.name);
    return thing ? isAuthoredThing(thing) : true;
  });
  const authoredText = authoredCells.map((cell) => cell.text).join(" ");
  const authoredWords = words(authoredText);
  const authoredSentences = authoredCells.flatMap((cell) => sentences(cell.text));

  const negativeParallelism = (authoredText.match(/\bnot\b[^.!?]{0,80}\b(it|they|this|that|he|she)\b/gi) ?? []).length;
  const triads = (authoredText.match(/\b[A-Za-z-]+,\s+[A-Za-z-]+(?:\s+[A-Za-z-]+)?,\s+and\s+[A-Za-z-]+/g) ?? []).length;
  const articleOpenings = authoredSentences.filter((sentence) => /^(The|A|An)\b/.test(sentence)).length;
  const secondPersonRooms = rooms.filter((room) => /^(You|Your|You're)\b/.test(String(room?.description ?? "").trim())).length;

  let promisesChecked = 0;
  let promiseMisses = 0;
  for (const room of rooms) {
    const text = lower(room?.description);
    const owned = things.filter((thing) => lower(thing?.location) === lower(room?.name));
    for (const promise of PROMISES) {
      if (!mentions(text, promise.phrase)) continue;
      promisesChecked++;
      const matched = owned.some((thing) => {
        const name = lower(thing?.name);
        if (KIT.test(name)) return false;
        return name.includes(promise.head) || lower(thing?.description).includes(promise.head);
      });
      if (!matched) {
        promiseMisses++;
        findings.push({
          code: "promise-miss",
          message: `Room '${room?.name}' promises '${promise.phrase}' but no matching thing is present`,
          path: `world.rooms.${room?.name}.description`,
        });
      }
    }
  }

  const metrics: ProseMetrics = {
    rooms: rooms.length,
    things: things.length,
    proseWords: authoredWords,
    boilerplateObjects,
    boilerplateShare: things.length > 0 ? boilerplateObjects / things.length : 0,
    duplicateSentences,
    duplicateShare: totalSentences > 0 ? duplicateSentences / totalSentences : 0,
    negativeParallelism,
    negativePer1k: authoredWords > 0 ? (negativeParallelism / authoredWords) * 1000 : 0,
    triads,
    triadsPer1k: authoredWords > 0 ? (triads / authoredWords) * 1000 : 0,
    articleOpenings,
    articleOpeningShare: authoredSentences.length > 0 ? articleOpenings / authoredSentences.length : 0,
    secondPersonRooms,
    secondPersonShare: rooms.length > 0 ? secondPersonRooms / rooms.length : 0,
    promisesChecked,
    promiseMisses,
    promiseRecall: promisesChecked > 0 ? 1 - promiseMisses / promisesChecked : 1,
  };

  if (metrics.boilerplateShare > THRESHOLDS.boilerplateShare) {
    findings.push({
      code: "boilerplate-share",
      message: `${(metrics.boilerplateShare * 100).toFixed(1)}% of object descriptions are shared by 3+ objects (limit ${THRESHOLDS.boilerplateShare * 100}%)`,
      path: "world.things",
    });
  }
  if (metrics.negativePer1k > THRESHOLDS.negativePer1k) {
    findings.push({
      code: "negative-parallelism",
      message: `${metrics.negativeParallelism} negative-parallel constructions (${metrics.negativePer1k.toFixed(1)}/1k words, limit ${THRESHOLDS.negativePer1k}/1k)`,
      path: "prose",
    });
  }
  if (metrics.triadsPer1k > THRESHOLDS.triadsPer1k) {
    findings.push({
      code: "triad-density",
      message: `${metrics.triads} three-item lists (${metrics.triadsPer1k.toFixed(1)}/1k words, limit ${THRESHOLDS.triadsPer1k}/1k)`,
      path: "prose",
    });
  }
  if (metrics.articleOpeningShare > THRESHOLDS.articleOpeningShare) {
    findings.push({
      code: "article-openings",
      message: `${(metrics.articleOpeningShare * 100).toFixed(1)}% of sentences open with an article (limit ${THRESHOLDS.articleOpeningShare * 100}%)`,
      path: "prose",
    });
  }
  if (metrics.secondPersonShare < THRESHOLDS.secondPersonShare) {
    findings.push({
      code: "room-pov",
      message: `${metrics.secondPersonRooms}/${metrics.rooms} room descriptions are second person (target ${THRESHOLDS.secondPersonShare * 100}%)`,
      path: "world.rooms",
    });
  }
  if (metrics.promiseRecall < THRESHOLDS.promiseRecall) {
    findings.push({
      code: "promise-recall",
      message: `${metrics.promiseMisses} of ${metrics.promisesChecked} promised objects are unmodeled (recall ${(metrics.promiseRecall * 100).toFixed(1)}%, target ${THRESHOLDS.promiseRecall * 100}%)`,
      path: "world.rooms",
    });
  }

  return { metrics, findings };
}
