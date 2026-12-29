// ruleset-search.ts — deterministic ruleset index ranking (REQ-674).
//
// Pure, offline ranking shared by RulesetsManager.search and both search
// handlers. Lowercase Unicode tokenization strips punctuation and possessives,
// drops a fixed stopword list, scores a BM25-style term contribution with fixed
// field weights (id 3.0, anchor 2.5, category 1.0, content 1.0) plus a 6.0
// phrase bonus, multiplies by query-term coverage, and breaks ties by id then
// anchor.

export interface SearchEntry {
  id: string;
  anchor: string;
  category?: string;
  content?: string;
}

export interface SearchResult<T extends SearchEntry> {
  hits: T[];
  total: number;
}

const STOPWORDS = new Set([
  "a",
  "about",
  "after",
  "again",
  "all",
  "also",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "because",
  "been",
  "before",
  "being",
  "both",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "down",
  "during",
  "each",
  "few",
  "for",
  "from",
  "further",
  "had",
  "has",
  "have",
  "he",
  "her",
  "here",
  "hers",
  "him",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "just",
  "me",
  "more",
  "most",
  "my",
  "no",
  "nor",
  "not",
  "of",
  "off",
  "on",
  "once",
  "only",
  "or",
  "other",
  "our",
  "out",
  "over",
  "own",
  "same",
  "she",
  "should",
  "so",
  "some",
  "such",
  "than",
  "that",
  "the",
  "their",
  "theirs",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "to",
  "too",
  "under",
  "until",
  "up",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
  "yours",
]);

const FIELD_WEIGHTS = {
  id: 3.0,
  anchor: 2.5,
  category: 1.0,
  content: 1.0,
} as const;

const PHRASE_BONUS = 6.0;
const BM25_K1 = 1.2;
const BM25_B = 0.75;

function normalizeText(text: unknown): string {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/([\p{L}\p{N}])['’]s\b/gu, "$1");
}

function tokenizeNormalized(text: unknown): string[] {
  return normalizeText(text).match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function tokenizeSearchQuery(query: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const token of tokenizeNormalized(query)) {
    if (STOPWORDS.has(token) || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens;
}

function fieldTokens(entry: SearchEntry): Record<keyof typeof FIELD_WEIGHTS, string[]> {
  return {
    id: tokenizeNormalized(entry.id).filter((token) => !STOPWORDS.has(token)),
    anchor: tokenizeNormalized(entry.anchor).filter((token) => !STOPWORDS.has(token)),
    category: tokenizeNormalized(entry.category).filter((token) => !STOPWORDS.has(token)),
    content: tokenizeNormalized(entry.content).filter((token) => !STOPWORDS.has(token)),
  };
}

function containsPhrase(tokens: string[], phrase: string[]): boolean {
  if (phrase.length < 2 || tokens.length < phrase.length) return false;
  for (let start = 0; start <= tokens.length - phrase.length; start++) {
    let matched = true;
    for (let offset = 0; offset < phrase.length; offset++) {
      if (tokens[start + offset] !== phrase[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

interface ScoreModel {
  idf: Map<string, number>;
  avgLength: Record<keyof typeof FIELD_WEIGHTS, number>;
}

function scoreFields(
  fields: Record<keyof typeof FIELD_WEIGHTS, string[]>,
  queryTokens: string[],
  model: ScoreModel,
): number {
  if (queryTokens.length === 0) return 0;
  let bm25 = 0;
  const matched = new Set<string>();
  for (const term of queryTokens) {
    const idf = model.idf.get(term) ?? 0;
    for (const field of Object.keys(FIELD_WEIGHTS) as Array<keyof typeof FIELD_WEIGHTS>) {
      const tokens = fields[field];
      let tf = 0;
      for (const token of tokens) if (token === term) tf++;
      if (tf === 0) continue;
      matched.add(term);
      if (idf <= 0) continue;
      const length = tokens.length || 1;
      const avg = model.avgLength[field] || 1;
      const norm = (tf * (BM25_K1 + 1)) / (tf + BM25_K1 * (1 - BM25_B + BM25_B * (length / avg)));
      bm25 += FIELD_WEIGHTS[field] * idf * norm;
    }
  }
  if (matched.size === 0) return 0;
  const phraseBonus = queryTokens.length >= 2 && (
    containsPhrase(fields.id, queryTokens) ||
    containsPhrase(fields.anchor, queryTokens) ||
    containsPhrase(fields.content, queryTokens)
  )
    ? PHRASE_BONUS
    : 0;
  const coverage = matched.size / queryTokens.length;
  return (bm25 + phraseBonus) * (0.5 + 0.5 * coverage);
}

export function scoreSearchEntry(entry: SearchEntry, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;
  const fields = fieldTokens(entry);
  const idf = new Map<string, number>();
  for (const term of queryTokens) idf.set(term, 1);
  const avgLength = {
    id: fields.id.length || 1,
    anchor: fields.anchor.length || 1,
    category: fields.category.length || 1,
    content: fields.content.length || 1,
  };
  return scoreFields(fields, queryTokens, { idf, avgLength });
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// REQ-012/T4 — when no entry carries any query term as an exact token, fall
// back to a deterministic token prefix/substring pass over the same fields.
function fallbackScoreFields(
  fields: Record<keyof typeof FIELD_WEIGHTS, string[]>,
  queryTokens: string[],
): number {
  if (queryTokens.length === 0) return 0;
  let score = 0;
  const matched = new Set<string>();
  for (const term of queryTokens) {
    for (const field of Object.keys(FIELD_WEIGHTS) as Array<keyof typeof FIELD_WEIGHTS>) {
      for (const token of fields[field]) {
        if (token === term) {
          score += FIELD_WEIGHTS[field] * 1.5;
          matched.add(term);
        } else if (token.startsWith(term)) {
          score += FIELD_WEIGHTS[field];
          matched.add(term);
        } else if (token.includes(term)) {
          score += FIELD_WEIGHTS[field] * 0.5;
          matched.add(term);
        }
      }
    }
  }
  if (matched.size === 0) return 0;
  const coverage = matched.size / queryTokens.length;
  return score * (0.5 + 0.5 * coverage);
}

function compareScored<T extends SearchEntry>(a: { entry: T; score: number }, b: { entry: T; score: number }): number {
  return (
    b.score - a.score ||
    compareText(String(a.entry.id ?? ""), String(b.entry.id ?? "")) ||
    compareText(String(a.entry.anchor ?? ""), String(b.entry.anchor ?? ""))
  );
}

export function searchIndexWithTotal<T extends SearchEntry>(
  entries: T[],
  query: string,
  maxResults: number,
  visible?: (entry: T) => boolean,
): SearchResult<T> {
  const allowed = visible ? entries.filter(visible) : [...entries];
  const trimmed = String(query ?? "").trim();
  if (!trimmed) return { hits: allowed.slice(0, Math.max(0, maxResults)), total: allowed.length };
  const queryTokens = tokenizeSearchQuery(trimmed);
  if (queryTokens.length === 0) return { hits: [], total: 0 };

  const docs = allowed.map((entry) => ({ entry, fields: fieldTokens(entry) }));
  const df = new Map<string, number>();
  const totals = { id: 0, anchor: 0, category: 0, content: 0 };
  for (const term of queryTokens) df.set(term, 0);
  for (const doc of docs) {
    for (const field of Object.keys(FIELD_WEIGHTS) as Array<keyof typeof FIELD_WEIGHTS>) {
      totals[field] += doc.fields[field].length;
    }
    const present = new Set<string>();
    for (const field of Object.keys(FIELD_WEIGHTS) as Array<keyof typeof FIELD_WEIGHTS>) {
      for (const token of doc.fields[field]) if (df.has(token)) present.add(token);
    }
    for (const term of present) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const count = docs.length || 1;
  const idf = new Map<string, number>();
  for (const term of queryTokens) {
    const frequency = df.get(term) ?? 0;
    idf.set(term, frequency === 0 ? 0 : Math.log(1 + (docs.length - frequency + 0.5) / (frequency + 0.5)));
  }
  const model: ScoreModel = {
    idf,
    avgLength: {
      id: totals.id / count || 1,
      anchor: totals.anchor / count || 1,
      category: totals.category / count || 1,
      content: totals.content / count || 1,
    },
  };
  const scored: Array<{ entry: T; score: number }> = [];
  for (const doc of docs) {
    const score = scoreFields(doc.fields, queryTokens, model);
    if (score > 0) scored.push({ entry: doc.entry, score });
  }
  let ranked = scored;
  if (ranked.length === 0) {
    const fallback: Array<{ entry: T; score: number }> = [];
    for (const doc of docs) {
      const score = fallbackScoreFields(doc.fields, queryTokens);
      if (score > 0) fallback.push({ entry: doc.entry, score });
    }
    ranked = fallback;
  }
  ranked.sort(compareScored);
  return {
    hits: ranked.slice(0, Math.max(0, maxResults)).map((item) => item.entry),
    total: ranked.length,
  };
}

export function searchIndex<T extends SearchEntry>(
  entries: T[],
  query: string,
  maxResults: number,
  visible?: (entry: T) => boolean,
): T[] {
  return searchIndexWithTotal(entries, query, maxResults, visible).hits;
}
