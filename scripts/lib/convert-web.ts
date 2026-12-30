// convert-web.ts — Appendix G.4 HTML/web-scrape source conversion (REQ-676). [build tool]
//
// Fetches a same-origin site within the Appendix G.4 protocol defaults, writes
// a verifiable snapshot with per-page provenance, and converts the snapshot to
// annotated Markdown plus the DECISIONS.web.md handoff fragment. Replay from a
// snapshot performs no network. Declared license/attribution are recorded
// verbatim (or null) and never validated or refused.

import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { deriveAnchor } from "../../holonovel/src/core/anchors.js";
import { contentFidelity, renderMarkdownTable, tableStructureFidelity, type TableFidelityResult } from "./convert-pdf.js";
import { sha256 } from "./hash.js";
import { parseMarkdownTables } from "./ruleset-source.mjs";

export const WEB_DELAY_MS = 1000;
export const WEB_MAX_RETRIES = 3;
export const WEB_BACKOFF_MS = [2000, 4000, 8000] as const;
export const WEB_TIMEOUT_MS = 30000;
export const WEB_MAX_DEPTH = 3;
export const WEB_MAX_PAGES = 200;
export const WEB_MAX_BYTES = 5_000_000;
export const WEB_DYNAMIC_TEXT_FLOOR = 500;
export const WEB_CONSECUTIVE_FAILURE_LIMIT = 3;
export const WEB_CHROME_FINGERPRINT_LINES = 20;
export const WEB_CRAWLER_VERSION = "holonovel-convert-web/1";
export const WEB_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;

export function isValidWebSlug(slug: string): boolean {
  return typeof slug === "string" && WEB_SLUG_RE.test(slug);
}

export interface WebFetchOptions {
  slug?: string;
  maxPages?: number;
  maxDepth?: number;
  delayMs?: number;
  timeoutMs?: number;
  retries?: number;
  maxBytes?: number;
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: typeof fetch;
  // REQ-676 — operator source-selection provenance. When `primary` differs from
  // the selected start URL the snapshot records a fallback selection.
  sourceSelection?: { primary?: string; reason?: string };
}

export interface WebSourceSelection {
  primary: string;
  selected: string;
  fallback_used: boolean;
  reason: string;
}

export interface WebLicenseExtraction {
  source: "link" | "anchor" | "meta" | null;
  line: number | null;
  line_bounded: true;
  declared_license: string | null;
}

export interface WebCrawlAccounting {
  discovered: string[];
  visited: string[];
  not_requested: Array<{ url: string; reason: string }>;
  unvisited: string[];
  mechanical_pages_visited: number;
  page_budget: number;
  page_budget_exhausted: boolean;
}

export interface WebPageRecord {
  url: string;
  path: string;
  status: number;
  bytes: number;
  content_type: string;
  classification: "mechanical" | "non-mechanical" | "js-dependent" | "error" | "skipped";
  mechanical_indicators: number;
  sha256: string;
  js_dependent: boolean;
  skipped_reason: string | null;
  title: string | null;
  readonly?: boolean;
}

export interface WebSkipRecord {
  url: string;
  reason: string;
  bytes: number;
}

export interface WebSnapshot {
  schema_version: 1;
  source_url: string;
  slug: string;
  fetched_at: string;
  crawler: string;
  protocol: {
    delay_ms: number;
    max_retries: number;
    backoff_ms: number[];
    timeout_ms: number;
    max_depth: number;
    max_pages: number;
    max_bytes: number;
    dynamic_text_floor: number;
    consecutive_failure_limit: number;
    chrome_fingerprint_lines: number;
  };
  pages: WebPageRecord[];
  skipped: WebSkipRecord[];
  declared_license: string | null;
  attribution: string | null;
  chrome_stripped_elements: Record<string, number>;
  chrome_dedup_line_count: number;
  boilerplate_line_count: number;
  page_budget_exhausted: boolean;
  total_pages_available: number;
  crawl?: WebCrawlAccounting;
  source_selection?: WebSourceSelection;
  license_extraction?: WebLicenseExtraction;
  annotation_freshness_sha256?: string;
  snapshot_sha256: string;
}

export interface FetchResult {
  snapshot: WebSnapshot;
  bodies: Map<string, string>;
}

export function computeSnapshotHash(pages: Array<{ url: string; sha256: string }>): string {
  return sha256(JSON.stringify(pages.map((page) => ({ url: page.url, sha256: page.sha256 }))));
}

export function defaultWebSlug(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`invalid URL '${url}'`);
  }
  const raw = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
  const slug = raw.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return slug || "web-source";
}

function normalizeUrl(raw: string, base?: string): string | null {
  try {
    const url = base ? new URL(raw, base) : new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    // Malformed links are skipped; a malformed start URL is rejected up front.
    return null;
  }
}

function nonContentUrl(url: string): boolean {
  const path = new URL(url).pathname.toLowerCase();
  return /(^|\/)(login|signin|sign-in|search|print)(\/|$)|\.pdf$/.test(path);
}

function safePagePath(index: number, url: string): string {
  const parsed = new URL(url);
  const base = `${parsed.pathname || "/"}${parsed.search}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "index";
  return `pages/${String(index).padStart(4, "0")}-${base}.html`;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&amp;/gi, "&");
}

function isChromeAttributes(openTag: string): boolean {
  if (/\brole\s*=\s*["'](?:navigation|banner|contentinfo|complementary)["']/i.test(openTag)) return true;
  const classId = [...openTag.matchAll(/\b(?:class|id)\s*=\s*["']([^"']*)["']/gi)]
    .map((match) => match[1])
    .join(" ");
  return /\b(?:site-nav|site-header|site-footer|navbar|nav-bar|navigation|main-nav|primary-nav|secondary-nav|breadcrumb|breadcrumbs|menu|footer|sidebar|site-chrome|skip-link)\b/i.test(classId);
}

function stripChromeTags(html: string, counts: Record<string, number>): string {
  let out = html;
  const always = new Set(["nav", "header", "footer", "aside", "script", "style"]);
  for (const tag of ["script", "style", "nav", "header", "footer", "aside", "div", "ol", "ul"]) {
    const token = new RegExp(`<${tag}\\b[^>]*>|<\\/${tag}\\s*>`, "gi");
    let result = "";
    let last = 0;
    let depth = 0;
    let skipStart = 0;
    for (const match of out.matchAll(token)) {
      const text = match[0];
      const closing = /^<\//.test(text);
      const index = match.index ?? 0;
      if (depth === 0) {
        if (closing) continue;
        const shouldStrip = always.has(tag) || ((tag === "div" || tag === "ol" || tag === "ul") && isChromeAttributes(text));
        if (shouldStrip) {
          depth = 1;
          skipStart = index;
        }
      } else if (closing) {
        depth--;
        if (depth === 0) {
          result += out.slice(last, skipStart);
          result += tag === "script" || tag === "style" ? "" : " ";
          last = index + text.length;
          counts[tag] = (counts[tag] ?? 0) + 1;
        }
      } else if (!/\/>$/.test(text)) {
        depth++;
      }
    }
    result += out.slice(last);
    out = result;
  }
  return out;
}

export function visibleText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = match ? decodeEntities(match[1]!.replace(/<[^>]+>/g, "")).trim() : "";
  return title || null;
}

function attrValue(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i"));
  return match ? decodeEntities(match[1]!).trim() : null;
}

// REQ-676 / S-2 — license extraction is line-bounded: only a single HTML line
// is inspected at a time, and an anchor must close on that same line. Returns
// the declaration plus the extraction provenance (source kind and 1-based line).
export function extractDeclaredLicense(html: string): WebLicenseExtraction {
  const lines = html.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    for (const match of line.matchAll(/<link\b[^>]*>/gi)) {
      const tag = match[0];
      if ((attrValue(tag, "rel") ?? "").toLowerCase() === "license") {
        const href = attrValue(tag, "href");
        if (href) {
          return { source: "link", line: i + 1, line_bounded: true, declared_license: href };
        }
      }
    }
    for (const match of line.matchAll(/<a\b[^>]*>([^<]*)<\/a>/gi)) {
      const tag = match[0].match(/^<a\b[^>]*>/i)?.[0] ?? "";
      if ((attrValue(tag, "rel") ?? "").toLowerCase() === "license") {
        const text = decodeEntities(match[1] ?? "").replace(/\s+/g, " ").trim();
        const value = text || attrValue(tag, "href");
        if (value) {
          return { source: "anchor", line: i + 1, line_bounded: true, declared_license: value };
        }
      }
    }
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    for (const match of line.matchAll(/<meta\b[^>]*>/gi)) {
      const tag = match[0];
      if ((attrValue(tag, "name") ?? "").toLowerCase() === "license") {
        const content = attrValue(tag, "content");
        if (content) {
          return { source: "meta", line: i + 1, line_bounded: true, declared_license: content };
        }
      }
    }
  }
  return { source: null, line: null, line_bounded: true, declared_license: null };
}

function extractAttribution(html: string): string | null {
  const meta = html.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i)?.[1]
    ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']author["']/i)?.[1];
  if (meta) return decodeEntities(meta).trim() || null;
  const text = visibleText(html);
  const labelled = text.match(/\bAttribution:\s*([^.]+?)(?:\s{2,}|$)/i)?.[1];
  return labelled ? labelled.trim() || null : null;
}

function mechanicalIndicators(html: string): number {
  const tables = (html.match(/<table\b/gi) ?? []).length;
  const strongs = (html.match(/<(?:strong|b)\b/gi) ?? []).length;
  const ordered = (html.match(/<ol\b/gi) ?? []).length;
  const text = visibleText(html);
  const statBlocks = (text.match(/\b(?:Armor Class|Hit Points|Challenge|Difficulty Class)\b/gi) ?? []).length;
  return tables * 2 + strongs + ordered * 2 + statBlocks;
}

function extractLinks(html: string, pageUrl: string): string[] {
  const links: string[] = [];
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)) {
    const raw = decodeEntities(match[1]!);
    if (/^(?:mailto:|javascript:|tel:|data:)/i.test(raw)) continue;
    const normalized = normalizeUrl(raw, pageUrl);
    if (normalized) links.push(normalized);
  }
  return links;
}

function parseRobots(text: string): string[] {
  const disallow: string[] = [];
  let applies = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const [keyRaw, ...rest] = line.split(":");
    const key = keyRaw!.trim().toLowerCase();
    const value = rest.join(":").trim();
    if (key === "user-agent") applies = value === "*" || /holonovel/i.test(value);
    else if (key === "disallow" && applies && value) disallow.push(value);
  }
  return disallow;
}

function robotsAllows(disallow: string[], url: string): boolean {
  const path = new URL(url).pathname;
  return !disallow.some((rule) => path.startsWith(rule));
}

function looksJsDependent(strippedHtml: string): boolean {
  return visibleText(strippedHtml).length < WEB_DYNAMIC_TEXT_FLOOR && mechanicalIndicators(strippedHtml) === 0;
}

export async function fetchWebSource(startUrl: string, options: WebFetchOptions = {}): Promise<FetchResult> {
  const start = normalizeUrl(startUrl);
  if (!start) throw new Error(`invalid URL '${startUrl}' (expected http(s)://)`);
  const origin = new URL(start).origin;
  const maxPages = options.maxPages ?? WEB_MAX_PAGES;
  const maxDepth = options.maxDepth ?? WEB_MAX_DEPTH;
  const delayMs = options.delayMs ?? WEB_DELAY_MS;
  const timeoutMs = options.timeoutMs ?? WEB_TIMEOUT_MS;
  const retries = options.retries ?? WEB_MAX_RETRIES;
  const maxBytes = options.maxBytes ?? WEB_MAX_BYTES;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const fetchImpl = options.fetchImpl ?? fetch;

  const request = async (url: string): Promise<{ status: number; headers: Headers; body: string; bytes: number }> => {
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) {
        const backoff = WEB_BACKOFF_MS[Math.min(attempt - 1, WEB_BACKOFF_MS.length - 1)]!;
        await sleep(backoff);
      }
      try {
        const response = await fetchImpl(url, {
          redirect: "manual",
          signal: AbortSignal.timeout(timeoutMs),
          headers: { "user-agent": `${WEB_CRAWLER_VERSION} (+ruleset-build)` },
        });
        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          return { status: response.status, headers: response.headers, body: location ?? "", bytes: 0 };
        }
        if (response.status === 429 || response.status >= 500) {
          lastError = new Error(`HTTP ${response.status}`);
          continue;
        }
        const text = await response.text();
        return { status: response.status, headers: response.headers, body: text, bytes: Buffer.byteLength(text) };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error(`fetch failed for ${url}`);
  };

  let disallow: string[] = [];
  try {
    const robots = await request(`${origin}/robots.txt`);
    if (robots.status === 200) disallow = parseRobots(robots.body);
  } catch {
    // A missing or unreachable robots.txt leaves the crawl rules empty; page
    // failures are recorded per page below.
  }

  const bodies = new Map<string, string>();
  const pages: WebPageRecord[] = [];
  const skipped: WebSkipRecord[] = [];
  const seen = new Set<string>();
  const discovered = new Set<string>([start]);
  const enqueued = new Set<string>([start]);
  const requested: string[] = [];
  const notRequested: Array<{ url: string; reason: string }> = [];
  const queue: Array<{ url: string; depth: number }> = [{ url: start, depth: 0 }];
  let consecutiveFailures = 0;
  let mechanicalPages = 0;
  let pageBudgetExhausted = false;
  let firstRequest = true;
  let declaredLicense: string | null = null;
  let licenseExtraction: WebLicenseExtraction = {
    source: null,
    line: null,
    line_bounded: true,
    declared_license: null,
  };
  let attribution: string | null = null;

  const recordNotRequested = (url: string, reason: string): void => {
    skipped.push({ url, reason, bytes: 0 });
    notRequested.push({ url, reason });
  };

  while (queue.length > 0) {
    const next = queue.shift()!;
    if (seen.has(next.url)) continue;
    if (next.depth > maxDepth) {
      recordNotRequested(next.url, "max-depth");
      continue;
    }
    if (nonContentUrl(next.url)) {
      recordNotRequested(next.url, "non-content-url");
      continue;
    }
    if (!robotsAllows(disallow, next.url)) {
      recordNotRequested(next.url, "robots-disallowed");
      continue;
    }
    if (mechanicalPages >= maxPages) {
      pageBudgetExhausted = true;
      break;
    }
    seen.add(next.url);
    requested.push(next.url);
    if (!firstRequest && delayMs > 0) await sleep(delayMs);
    firstRequest = false;

    let response: Awaited<ReturnType<typeof request>>;
    try {
      response = await request(next.url);
    } catch (error) {
      consecutiveFailures++;
      pages.push({
        url: next.url, path: "", status: 0, bytes: 0, content_type: "", classification: "error",
        mechanical_indicators: 0, sha256: "", js_dependent: false,
        skipped_reason: `fetch-failed: ${(error as Error).message}`, title: null,
      });
      skipped.push({ url: next.url, reason: "fetch-failed", bytes: 0 });
      if (consecutiveFailures >= WEB_CONSECUTIVE_FAILURE_LIMIT) break;
      continue;
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.body;
      const target = location ? normalizeUrl(location, next.url) : null;
      if (target && new URL(target).origin === origin) {
        skipped.push({ url: next.url, reason: `redirect:${response.status}`, bytes: 0 });
        discovered.add(target);
        if (!enqueued.has(target)) {
          enqueued.add(target);
          queue.push({ url: target, depth: next.depth });
        }
      } else {
        skipped.push({ url: next.url, reason: "redirect-off-origin", bytes: 0 });
      }
      pages.push({
        url: next.url, path: "", status: response.status, bytes: 0, content_type: "",
        classification: "skipped", mechanical_indicators: 0, sha256: "", js_dependent: false,
        skipped_reason: "redirect", title: null,
      });
      continue;
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (response.status !== 200) {
      consecutiveFailures++;
      skipped.push({ url: next.url, reason: `http-${response.status}`, bytes: response.bytes });
      pages.push({
        url: next.url, path: "", status: response.status, bytes: response.bytes, content_type: contentType,
        classification: "error", mechanical_indicators: 0, sha256: sha256(response.body), js_dependent: false,
        skipped_reason: `http-${response.status}`, title: null,
      });
      if (consecutiveFailures >= WEB_CONSECUTIVE_FAILURE_LIMIT) break;
      continue;
    }
    consecutiveFailures = 0;
    if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      skipped.push({ url: next.url, reason: "non-html", bytes: response.bytes });
      pages.push({
        url: next.url, path: "", status: response.status, bytes: response.bytes, content_type: contentType,
        classification: "skipped", mechanical_indicators: 0, sha256: sha256(response.body), js_dependent: false,
        skipped_reason: "non-html", title: null,
      });
      continue;
    }
    if (response.bytes > maxBytes) {
      skipped.push({ url: next.url, reason: "max-bytes", bytes: response.bytes });
      pages.push({
        url: next.url, path: "", status: response.status, bytes: response.bytes, content_type: contentType,
        classification: "skipped", mechanical_indicators: 0, sha256: sha256(response.body), js_dependent: false,
        skipped_reason: "max-bytes", title: null,
      });
      continue;
    }

    const html = response.body;
    const title = extractTitle(html);
    const strippedForText = stripChromeTags(html, {});
    if (looksJsDependent(strippedForText)) {
      skipped.push({ url: next.url, reason: "js-dependent", bytes: response.bytes });
      pages.push({
        url: next.url, path: "", status: response.status, bytes: response.bytes,
        content_type: contentType || "text/html", classification: "js-dependent", mechanical_indicators: 0,
        sha256: sha256(html), js_dependent: true, skipped_reason: "js-dependent", title,
      });
      continue;
    }
    const indicators = mechanicalIndicators(strippedForText);
    if (indicators === 0) {
      skipped.push({ url: next.url, reason: "non-mechanical", bytes: response.bytes });
      pages.push({
        url: next.url, path: "", status: response.status, bytes: response.bytes,
        content_type: contentType || "text/html", classification: "non-mechanical", mechanical_indicators: 0,
        sha256: sha256(html), js_dependent: false, skipped_reason: "non-mechanical", title,
      });
      continue;
    }

    const pagePath = safePagePath(pages.length, next.url);
    const pageHash = sha256(html);
    pages.push({
      url: next.url, path: pagePath, status: response.status, bytes: response.bytes,
      content_type: contentType || "text/html", classification: "mechanical",
      mechanical_indicators: indicators, sha256: pageHash, js_dependent: false, skipped_reason: null, title,
    });
    mechanicalPages++;
    bodies.set(pagePath, html);
    if (licenseExtraction.declared_license === null) {
      const extracted = extractDeclaredLicense(html);
      if (extracted.declared_license !== null) {
        licenseExtraction = extracted;
        declaredLicense = extracted.declared_license;
      }
    }
    attribution ??= extractAttribution(html);

    for (const link of extractLinks(html, next.url)) {
      if (new URL(link).origin !== origin) continue;
      discovered.add(link);
      if (enqueued.has(link)) continue;
      enqueued.add(link);
      queue.push({ url: link, depth: next.depth + 1 });
    }
  }

  if (pageBudgetExhausted) {
    skipped.push({ url: queue[0]?.url ?? start, reason: "page-budget-exhausted", bytes: 0 });
  }
  const notRequestedUrls = new Set(notRequested.map((entry) => entry.url));
  const unvisited = [...discovered].filter((url) => !seen.has(url) && !notRequestedUrls.has(url));
  const crawl: WebCrawlAccounting = {
    discovered: [...discovered],
    visited: requested,
    not_requested: notRequested,
    unvisited,
    mechanical_pages_visited: mechanicalPages,
    page_budget: maxPages,
    page_budget_exhausted: pageBudgetExhausted,
  };
  const selectionPrimary = options.sourceSelection?.primary?.trim() || start;
  const sourceSelection: WebSourceSelection = {
    primary: selectionPrimary,
    selected: start,
    fallback_used: selectionPrimary !== start,
    reason: options.sourceSelection?.reason?.trim()
      || (selectionPrimary !== start
        ? "fallback source selected after the primary was unavailable"
        : "primary source selected"),
  };

  const snapshot: WebSnapshot = {
    schema_version: 1,
    source_url: start,
    slug: options.slug ?? defaultWebSlug(start),
    fetched_at: new Date().toISOString(),
    crawler: WEB_CRAWLER_VERSION,
    protocol: {
      delay_ms: delayMs,
      max_retries: retries,
      backoff_ms: [...WEB_BACKOFF_MS],
      timeout_ms: timeoutMs,
      max_depth: maxDepth,
      max_pages: maxPages,
      max_bytes: maxBytes,
      dynamic_text_floor: WEB_DYNAMIC_TEXT_FLOOR,
      consecutive_failure_limit: WEB_CONSECUTIVE_FAILURE_LIMIT,
      chrome_fingerprint_lines: WEB_CHROME_FINGERPRINT_LINES,
    },
    pages,
    skipped,
    declared_license: declaredLicense,
    attribution,
    chrome_stripped_elements: {},
    chrome_dedup_line_count: 0,
    boilerplate_line_count: 0,
    page_budget_exhausted: pageBudgetExhausted,
    total_pages_available: discovered.size,
    crawl,
    source_selection: sourceSelection,
    license_extraction: licenseExtraction,
    snapshot_sha256: computeSnapshotHash(pages),
  };
  return { snapshot, bodies };
}

function safeSnapshotPath(rootDir: string, relPath: string): string {
  if (typeof relPath !== "string" || relPath.trim() === "" || relPath.includes("\0")) {
    throw new Error(`web snapshot page path must be a non-empty relative path`);
  }
  if (isAbsolute(relPath)) {
    throw new Error(`web snapshot page path '${relPath}' must be relative`);
  }
  const root = resolve(rootDir);
  const target = resolve(root, relPath);
  const rel = relative(root, target);
  if (rel === "" || rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new Error(`web snapshot page path '${relPath}' escapes the snapshot directory`);
  }
  return target;
}

function assertNoSymlinkEscape(rootDir: string, target: string, label: string): void {
  if (!existsSync(target)) return;
  const lst = lstatSync(target);
  if (lst.isSymbolicLink()) throw new Error(`${label} must not be a symbolic link`);
  const rootReal = realpathSync(rootDir);
  const real = realpathSync(target);
  if (real !== rootReal && !real.startsWith(rootReal + sep)) {
    throw new Error(`${label} resolves outside the snapshot directory`);
  }
}

export function writeWebSnapshot(outDir: string, result: FetchResult): void {
  const { snapshot, bodies } = result;
  mkdirSync(join(outDir, "pages"), { recursive: true });
  for (const page of snapshot.pages) {
    if (!page.path) continue;
    const target = safeSnapshotPath(outDir, page.path);
    const body = bodies.get(page.path);
    if (body === undefined) throw new Error(`web snapshot missing body for ${page.url}`);
    writeFileSync(target, body);
  }
  writeFileSync(join(outDir, "web-snapshot.json"), JSON.stringify(snapshot, null, 2) + "\n");
}

export function readWebSnapshot(dir: string): FetchResult {
  const snapshotPath = join(dir, "web-snapshot.json");
  if (!existsSync(snapshotPath)) throw new Error(`web snapshot not found: ${snapshotPath}`);
  let parsed: WebSnapshot;
  try {
    parsed = JSON.parse(readFileSync(snapshotPath, "utf-8")) as WebSnapshot;
  } catch (error) {
    throw new Error(`web snapshot invalid JSON at ${snapshotPath}: ${(error as Error).message}`);
  }
  if (parsed.schema_version !== 1 || !Array.isArray(parsed.pages)) {
    throw new Error(`web snapshot unsupported schema at ${snapshotPath}`);
  }
  if (typeof parsed.slug === "string" && !isValidWebSlug(parsed.slug)) {
    throw new Error(`web snapshot invalid slug '${parsed.slug}'`);
  }
  const bodies = new Map<string, string>();
  for (const page of parsed.pages) {
    if (!page.path) continue;
    const bodyPath = safeSnapshotPath(dir, page.path);
    if (!existsSync(bodyPath)) throw new Error(`web snapshot missing page body: ${page.path}`);
    assertNoSymlinkEscape(dir, bodyPath, `web snapshot page body '${page.path}'`);
    const body = readFileSync(bodyPath, "utf-8");
    if (sha256(body) !== page.sha256) {
      throw new Error(`web snapshot hash mismatch for ${page.url} (${page.path})`);
    }
    bodies.set(page.path, body);
  }
  const computed = computeSnapshotHash(parsed.pages);
  if (computed !== parsed.snapshot_sha256) {
    throw new Error(`web snapshot hash mismatch: expected ${parsed.snapshot_sha256}, got ${computed}`);
  }
  return { snapshot: parsed, bodies };
}

interface InlineState {
  text: string;
  link: string | null;
}

function renderTable(html: string): string {
  const rows: string[][] = [];
  for (const rowMatch of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells: string[] = [];
    for (const cellMatch of rowMatch[1]!.matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)) {
      const text = visibleText(cellMatch[1]!).replace(/\|/g, "\\|");
      cells.push(text);
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return "";
  return renderMarkdownTable({
    startLine: 0,
    endLine: 0,
    rows: rows.length,
    columns: Math.max(...rows.map((row) => row.length)),
    cells: rows,
  });
}

function extractHtmlTables(html: string): string[] {
  const tables: string[] = [];
  for (const match of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)) {
    const rendered = renderTable(match[0]);
    if (rendered) tables.push(rendered);
  }
  return tables;
}

function repeatedParagraphTexts(pages: string[], minPages = 3): Set<string> {
  const counts = new Map<string, number>();
  for (const html of pages) {
    const seen = new Set<string>();
    for (const match of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
      const text = visibleText(match[1]!).trim();
      if (text.length > 3) seen.add(text);
    }
    for (const text of seen) counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  return new Set([...counts.entries()].filter(([, count]) => count >= minPages).map(([text]) => text));
}

function stripBoilerplateParagraphs(html: string, boilerplate: Set<string>): { html: string; removed: number } {
  if (boilerplate.size === 0) return { html, removed: 0 };
  let removed = 0;
  const cleaned = html.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (match, inner: string) => {
    const text = visibleText(inner).trim();
    if (boilerplate.has(text)) {
      removed++;
      return " ";
    }
    return match;
  });
  return { html: cleaned, removed };
}

export interface PageConversion {
  url: string;
  title: string | null;
  markdown: string;
  anchors: Set<string>;
}

export function htmlToMarkdown(html: string, pageUrl: string, anchors: Set<string>): string {
  // Tables are extracted first and replaced by placeholder paragraphs so their
  // cells are not re-parsed as block structure.
  const tables: string[] = [];
  let working = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<!doctype[^>]*>/gi, "")
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, " ")
    .replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (match) => {
    const rendered = renderTable(match);
    const index = tables.push(rendered) - 1;
    return `<p>@@TABLE_${index}@@</p>`;
  });
  working = stripChromeTags(working, {});

  const blocks: string[] = [];
  let inline: InlineState = { text: "", link: null };
  let headingLevel = 0;
  let pendingBullet: string | null = null;
  const listStack: Array<{ tag: "ul" | "ol"; index: number }> = [];
  let quoteDepth = 0;
  let preDepth = 0;
  let preText = "";

  const flush = (): void => {
    const text = inline.text.replace(/\s+/g, " ").trim();
    inline = { text: "", link: null };
    if (!text) return;
    if (headingLevel > 0) {
      const anchor = deriveAnchor(text, undefined, anchors);
      const prefix = "#".repeat(Math.min(6, headingLevel));
      blocks.push(`${prefix} ${text} {#${anchor}}`);
      headingLevel = 0;
    } else if (pendingBullet !== null) {
      blocks.push(`${"  ".repeat(Math.max(0, quoteDepth))}${pendingBullet} ${text}`);
      pendingBullet = null;
    } else if (quoteDepth > 0) {
      blocks.push(`${"> ".repeat(quoteDepth)}${text}`);
    } else {
      blocks.push(text);
    }
  };

  const tokenPattern = /<(\/?)([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
  for (const match of working.matchAll(tokenPattern)) {
    const closing = match[1] === "/";
    const tag = (match[2] ?? "").toLowerCase();
    const attrs = match[3] ?? "";
    const text = match[4];
    if (text !== undefined) {
      if (preDepth > 0) preText += decodeEntities(text);
      else inline.text += decodeEntities(text);
      continue;
    }
    if (tag === "br") {
      if (preDepth > 0) preText += "\n";
      else inline.text += "\n";
      continue;
    }
    if (tag === "hr") {
      flush();
      blocks.push("---");
      continue;
    }
    if (tag === "pre") {
      if (!closing) {
        flush();
        preDepth++;
        preText = "";
      } else if (preDepth > 0) {
        preDepth--;
        blocks.push("```\n" + preText.replace(/\n+$/, "") + "\n```");
        preText = "";
      }
      continue;
    }
    if (preDepth > 0) continue;
    if (/^h[1-6]$/.test(tag)) {
      if (!closing) {
        flush();
        headingLevel = Number(tag[1]);
      } else flush();
      continue;
    }
    if (tag === "p" || tag === "div" || tag === "section" || tag === "article" || tag === "main" || tag === "body") {
      if (closing || tag === "p") flush();
      else flush();
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      flush();
      if (closing) listStack.pop();
      else listStack.push({ tag, index: 0 });
      continue;
    }
    if (tag === "li") {
      if (!closing) {
        flush();
        const list = listStack[listStack.length - 1];
        if (list?.tag === "ol") {
          list.index++;
          pendingBullet = `${list.index}.`;
        } else pendingBullet = "-";
      } else flush();
      continue;
    }
    if (tag === "blockquote") {
      flush();
      quoteDepth = closing ? Math.max(0, quoteDepth - 1) : quoteDepth + 1;
      continue;
    }
    if (tag === "strong" || tag === "b") {
      inline.text += "**";
      continue;
    }
    if (tag === "em" || tag === "i") {
      inline.text += "*";
      continue;
    }
    if (tag === "code") {
      inline.text += "`";
      continue;
    }
    if (tag === "a") {
      if (!closing) {
        const href = attrs.match(/href=["']([^"']+)["']/i)?.[1];
        inline.link = href ? decodeEntities(href) : null;
        if (inline.link) inline.text += "[";
      } else {
        if (inline.link) {
          const resolved = normalizeUrl(inline.link, pageUrl);
          inline.text += `](${resolved ?? inline.link})`;
        }
        inline.link = null;
      }
      continue;
    }
    // Unknown inline tags are ignored; their text content is preserved.
  }
  flush();

  const rendered = blocks
    .map((block) => {
      const tableMatch = block.match(/^@@TABLE_(\d+)@@$/);
      if (tableMatch) return tables[Number(tableMatch[1])] ?? "";
      return block;
    })
    .filter((block) => block.trim().length > 0);
  let markdown = "";
  for (const block of rendered) {
    const listItem = /^\s*(?:[-*]|\d+\.)\s/.test(block);
    if (markdown === "") markdown = block;
    else if (listItem && /(?:^|\n)\s*(?:[-*]|\d+\.)\s[^\n]*$/.test(markdown)) markdown += `\n${block}`;
    else markdown += `\n\n${block}`;
  }
  return markdown;
}

export interface AnnotateWebResult {
  markdown: string;
  output_path: string;
  decisions_path: string;
  page_count: number;
  skipped_count: number;
  chrome_stripped_elements: Record<string, number>;
  boilerplate_line_count: number;
  chrome_dedup_line_count: number;
}

export interface AnnotationManifest {
  schema_version: 1;
  slug: string;
  source_snapshot_sha256: string;
  markdown_sha256: string;
  decisions_sha256: string;
  copied_files: Record<string, string>;
  freshness_sha256: string;
}

export interface StageWebAnnotationOptions {
  slug?: string;
  copyFiles?: string[];
  // Test seam: defaults to fs.renameSync for the atomic swap.
  renameImpl?: (from: string, to: string) => void;
}

export interface StageWebAnnotationResult extends AnnotateWebResult {
  source_snapshot_sha256: string;
  annotation_freshness_sha256: string;
  reused: boolean;
}

export function computeAnnotationFreshness(
  sourceSnapshotSha256: string,
  slug: string,
  markdown: string,
  decisions: string,
  copiedFiles: Record<string, string> = {},
): string {
  return sha256(JSON.stringify({
    schema_version: 1,
    slug,
    source_snapshot_sha256: sourceSnapshotSha256,
    markdown_sha256: sha256(markdown),
    decisions_sha256: sha256(decisions),
    copied_files: Object.fromEntries(Object.entries(copiedFiles).sort(([a], [b]) => a.localeCompare(b))),
  }));
}

function buildWebAnnotation(snapshot: WebSnapshot, bodies: Map<string, string>, slug: string) {
  const anchors = new Set<string>();
  const strippedCounts: Record<string, number> = {};
  const pageMarkdowns: Array<{ url: string; title: string | null; sha256: string; lines: string[] }> = [];
  const strippedPages: Array<{ page: WebPageRecord; html: string }> = [];

  for (const page of snapshot.pages) {
    if (page.classification !== "mechanical" || !page.path) continue;
    const body = bodies.get(page.path);
    if (body === undefined) continue;
    strippedPages.push({ page, html: stripChromeTags(body, strippedCounts) });
  }

  // Cross-page boilerplate: an identical paragraph present on three or more
  // pages is site chrome, not rules text. Strip it at the HTML level so that
  // repeated table rows/separators and repeated list entries survive.
  const boilerplate = repeatedParagraphTexts(strippedPages.map((entry) => entry.html));
  let boilerplateLineCount = 0;
  for (const { page, html } of strippedPages) {
    const stripped = stripBoilerplateParagraphs(html, boilerplate);
    boilerplateLineCount += stripped.removed;
    const markdown = htmlToMarkdown(stripped.html, page.url, anchors);
    pageMarkdowns.push({
      url: page.url,
      title: page.title,
      sha256: page.sha256,
      lines: markdown.split("\n"),
    });
  }

  // Header/footer fingerprints: drop the first and last 20 non-empty lines of
  // a page when an identical block already appeared on an earlier page.
  const seenFingerprints = new Set<string>();
  let dedupLineCount = 0;
  for (const page of pageMarkdowns) {
    const first = page.lines.slice(0, WEB_CHROME_FINGERPRINT_LINES);
    const last = page.lines.slice(Math.max(0, page.lines.length - WEB_CHROME_FINGERPRINT_LINES));
    const firstHash = sha256(first.join("\n"));
    const lastHash = sha256(last.join("\n"));
    if (first.length > 0 && seenFingerprints.has(firstHash)) {
      page.lines = page.lines.slice(first.length);
      dedupLineCount += first.length;
    }
    if (last.length > 0 && seenFingerprints.has(lastHash) && page.lines.length >= last.length) {
      page.lines = page.lines.slice(0, page.lines.length - last.length);
      dedupLineCount += last.length;
    }
    if (first.length > 0) seenFingerprints.add(firstHash);
    if (last.length > 0) seenFingerprints.add(lastHash);
  }

  const parts: string[] = [];
  for (const page of pageMarkdowns) {
    const body = page.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    parts.push(`<!-- source: ${page.url} sha256:${page.sha256} -->`);
    parts.push(body);
  }
  const markdown = parts.join("\n\n") + "\n";
  const updated: WebSnapshot = {
    ...snapshot,
    slug,
    chrome_stripped_elements: strippedCounts,
    chrome_dedup_line_count: dedupLineCount,
    boilerplate_line_count: boilerplateLineCount,
  };
  const decisions = renderWebDecisions(updated);
  return {
    markdown,
    decisions,
    updated,
    pageCount: pageMarkdowns.length,
    strippedCounts,
    boilerplateLineCount,
    dedupLineCount,
  };
}

export function annotateWebSnapshot(dir: string, options: { slug?: string } = {}): AnnotateWebResult {
  const { snapshot, bodies } = readWebSnapshot(dir);
  const slug = options.slug ?? snapshot.slug ?? defaultWebSlug(snapshot.source_url);
  if (!isValidWebSlug(slug)) throw new Error(`invalid web slug '${slug}'`);
  const built = buildWebAnnotation(snapshot, bodies, slug);
  const freshness = computeAnnotationFreshness(snapshot.snapshot_sha256, slug, built.markdown, built.decisions);
  const updated: WebSnapshot = { ...built.updated, annotation_freshness_sha256: freshness };
  writeFileSync(join(dir, "web-snapshot.json"), JSON.stringify(updated, null, 2) + "\n");
  mkdirSync(join(dir, "source"), { recursive: true });
  const outputPath = join(dir, "source", `${slug}.md`);
  writeFileSync(outputPath, built.markdown);
  const decisionsPath = join(dir, "DECISIONS.web.md");
  writeFileSync(decisionsPath, built.decisions);
  const manifest: AnnotationManifest = {
    schema_version: 1,
    slug,
    source_snapshot_sha256: snapshot.snapshot_sha256,
    markdown_sha256: sha256(built.markdown),
    decisions_sha256: sha256(built.decisions),
    copied_files: {},
    freshness_sha256: freshness,
  };
  writeFileSync(join(dir, "annotation_manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return {
    markdown: built.markdown,
    output_path: outputPath,
    decisions_path: decisionsPath,
    page_count: built.pageCount,
    skipped_count: updated.skipped.length,
    chrome_stripped_elements: built.strippedCounts,
    boilerplate_line_count: built.boilerplateLineCount,
    chrome_dedup_line_count: built.dedupLineCount,
  };
}

function reusableAnnotation(
  targetDir: string,
  slug: string,
  sourceSnapshotSha256: string,
  freshness: string,
  copiedFiles: Record<string, string>,
): StageWebAnnotationResult | null {
  try {
    const manifest = JSON.parse(readFileSync(join(targetDir, "annotation_manifest.json"), "utf-8")) as AnnotationManifest;
    if (manifest.schema_version !== 1 || manifest.slug !== slug) return null;
    if (manifest.source_snapshot_sha256 !== sourceSnapshotSha256 || manifest.freshness_sha256 !== freshness) return null;
    const currentCopies = manifest.copied_files ?? {};
    const expectedNames = Object.keys(copiedFiles).sort();
    if (JSON.stringify(Object.keys(currentCopies).sort()) !== JSON.stringify(expectedNames)) return null;
    for (const name of expectedNames) if (currentCopies[name] !== copiedFiles[name]) return null;
    const markdownPath = join(targetDir, "source", `${slug}.md`);
    const decisionsPath = join(targetDir, "DECISIONS.web.md");
    if (!existsSync(markdownPath) || !existsSync(decisionsPath)) return null;
    const markdown = readFileSync(markdownPath, "utf-8");
    const decisions = readFileSync(decisionsPath, "utf-8");
    if (sha256(markdown) !== manifest.markdown_sha256) return null;
    if (sha256(decisions) !== manifest.decisions_sha256) return null;
    const reread = readWebSnapshot(targetDir);
    if (reread.snapshot.snapshot_sha256 !== sourceSnapshotSha256) return null;
    return {
      markdown,
      output_path: markdownPath,
      decisions_path: decisionsPath,
      page_count: reread.snapshot.pages.filter((page) => page.classification === "mechanical" && page.path).length,
      skipped_count: reread.snapshot.skipped.length,
      chrome_stripped_elements: reread.snapshot.chrome_stripped_elements ?? {},
      boilerplate_line_count: reread.snapshot.boilerplate_line_count ?? 0,
      chrome_dedup_line_count: reread.snapshot.chrome_dedup_line_count ?? 0,
      source_snapshot_sha256: sourceSnapshotSha256,
      annotation_freshness_sha256: freshness,
      reused: true,
    };
  } catch {
    // Any missing or corrupted derived directory is restaged from the pinned source.
    return null;
  }
}

// REQ-676 / C-5 — stage annotation of a (possibly read-only) snapshot into a
// derived writable directory with an atomic swap. The source snapshot is never
// written; the derived directory records a trusted freshness hash over the
// source snapshot hash and the annotation outputs.
export function stageWebAnnotation(
  sourceDir: string,
  targetDir: string,
  options: StageWebAnnotationOptions = {},
): StageWebAnnotationResult {
  const { snapshot, bodies } = readWebSnapshot(sourceDir);
  const slug = options.slug ?? snapshot.slug ?? defaultWebSlug(snapshot.source_url);
  if (!isValidWebSlug(slug)) throw new Error(`invalid web slug '${slug}'`);
  const built = buildWebAnnotation(snapshot, bodies, slug);
  const copiedFiles: Record<string, string> = {};
  const copyContents: Array<{ name: string; content: Buffer }> = [];
  for (const name of options.copyFiles ?? []) {
    if (basename(name) !== name) throw new Error(`copyFiles entry '${name}' must be a plain file name`);
    const sourceFile = join(sourceDir, name);
    if (!existsSync(sourceFile)) continue;
    const content = readFileSync(sourceFile);
    copiedFiles[name] = sha256(content.toString("utf-8"));
    copyContents.push({ name, content });
  }
  const freshness = computeAnnotationFreshness(snapshot.snapshot_sha256, slug, built.markdown, built.decisions, copiedFiles);
  const existing = reusableAnnotation(targetDir, slug, snapshot.snapshot_sha256, freshness, copiedFiles);
  if (existing) return existing;

  const staging = `${targetDir}.staging-${process.pid}`;
  const rename = options.renameImpl ?? renameSync;
  rmSync(staging, { recursive: true, force: true });
  try {
    mkdirSync(join(staging, "pages"), { recursive: true });
    for (const page of snapshot.pages) {
      if (!page.path) continue;
      const body = bodies.get(page.path);
      if (body === undefined) throw new Error(`web snapshot missing body for ${page.url}`);
      const target = safeSnapshotPath(staging, page.path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, body);
    }
    const updated: WebSnapshot = { ...built.updated, annotation_freshness_sha256: freshness };
    writeFileSync(join(staging, "web-snapshot.json"), JSON.stringify(updated, null, 2) + "\n");
    mkdirSync(join(staging, "source"), { recursive: true });
    writeFileSync(join(staging, "source", `${slug}.md`), built.markdown);
    writeFileSync(join(staging, "DECISIONS.web.md"), built.decisions);
    for (const extra of copyContents) writeFileSync(join(staging, extra.name), extra.content);
    const manifest: AnnotationManifest = {
      schema_version: 1,
      slug,
      source_snapshot_sha256: snapshot.snapshot_sha256,
      markdown_sha256: sha256(built.markdown),
      decisions_sha256: sha256(built.decisions),
      copied_files: copiedFiles,
      freshness_sha256: freshness,
    };
    writeFileSync(join(staging, "annotation_manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

    mkdirSync(dirname(resolve(targetDir)), { recursive: true });
    if (existsSync(targetDir)) {
      const backup = `${targetDir}.previous-${process.pid}`;
      rmSync(backup, { recursive: true, force: true });
      rename(targetDir, backup);
      try {
        rename(staging, targetDir);
      } catch (error) {
        try { rename(backup, targetDir); } catch { /* restoration attempted; original error wins */ }
        rmSync(staging, { recursive: true, force: true });
        throw error;
      }
      rmSync(backup, { recursive: true, force: true });
    } else {
      rename(staging, targetDir);
    }
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
  return {
    markdown: built.markdown,
    output_path: join(targetDir, "source", `${slug}.md`),
    decisions_path: join(targetDir, "DECISIONS.web.md"),
    page_count: built.pageCount,
    skipped_count: snapshot.skipped.length,
    chrome_stripped_elements: built.strippedCounts,
    boilerplate_line_count: built.boilerplateLineCount,
    chrome_dedup_line_count: built.dedupLineCount,
    source_snapshot_sha256: snapshot.snapshot_sha256,
    annotation_freshness_sha256: freshness,
    reused: false,
  };
}

export interface WebPageDiagnostic {
  url: string;
  path: string | null;
  title: string | null;
  classification: WebPageRecord["classification"];
  skipped_reason: string | null;
  mechanical_indicators: number;
  bytes: number;
  converted: boolean;
  source_headings: number;
  converted_headings: number;
  source_tables: number;
  converted_tables: number;
  unresolved_internal_links: number;
  diagnostics: string[];
}

// Defined artifact producer rules for the web-source pipeline. The same keys
// are documented in docs/ruleset-evaluation.md and embedded in every fidelity
// report so downstream manifests cite the owning producer.
export const WEB_ARTIFACT_PRODUCER_RULES = {
  "web-snapshot.json": "convert-source fetch; derived staging copy by build-ruleset snapshot intake",
  "source/<slug>.md": "convert-source fetch annotation or build-ruleset staged annotation",
  "DECISIONS.web.md": "convert-source fetch annotation or build-ruleset staged annotation",
  "web-fidelity.json": "convert-source web-fidelity (report-only; embeds page_diagnostics)",
  "Appendix G.5 conversion record": "convert-source fidelity --record",
} as const;

export interface WebFidelityReport {
  schema_version: 1;
  report_only: true;
  source_url: string;
  snapshot_sha256: string;
  page_count: number;
  skipped_count: number;
  js_dependent_pages: string[];
  skipped_pages: Array<{ url: string; reason: string }>;
  content_fidelity: number;
  table_structure_fidelity: TableFidelityResult;
  source_headings: number;
  converted_headings: number;
  internal_links: number;
  unresolved_internal_links: number;
  chrome_stripped_elements: Record<string, number>;
  chrome_dedup_line_count: number;
  boilerplate_line_count: number;
  page_budget_exhausted: boolean;
  declared_license: string | null;
  attribution: string | null;
  page_diagnostics: WebPageDiagnostic[];
  artifact_producers: Record<string, string>;
}

function splitConvertedPages(converted: string): Map<string, string> {
  const sections = new Map<string, string>();
  const markers = [...converted.matchAll(/<!-- source: (\S+) sha256:[0-9a-f]+ -->/g)];
  for (let i = 0; i < markers.length; i++) {
    const start = (markers[i].index ?? 0) + markers[i][0].length;
    const end = i + 1 < markers.length ? (markers[i + 1].index ?? converted.length) : converted.length;
    sections.set(markers[i][1]!, converted.slice(start, end).trim());
  }
  return sections;
}

function linkMetricsFor(markdown: string, snapshot: WebSnapshot): { internal: number; unresolved: number } {
  const origin = new URL(snapshot.source_url).origin;
  const known = new Set<string>();
  const addKnown = (raw: string): void => {
    try {
      const url = new URL(raw);
      url.hash = "";
      known.add(url.toString());
    } catch {
      // A malformed recorded URL simply does not enter the known-target set.
    }
  };
  for (const page of snapshot.pages) addKnown(page.url);
  for (const skip of snapshot.skipped) addKnown(skip.url);
  for (const url of snapshot.crawl?.discovered ?? []) addKnown(url);
  const anchors = new Set<string>();
  for (const match of markdown.matchAll(/\{#[^}\s]+\}/g)) anchors.add(match[0].slice(2, -1));
  let internal = 0;
  let unresolved = 0;
  for (const match of markdown.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const raw = match[1]!;
    if (raw.startsWith("#")) {
      internal++;
      if (!anchors.has(raw.slice(1))) unresolved++;
      continue;
    }
    if (/^(?:mailto:|tel:|javascript:|data:)/i.test(raw)) continue;
    try {
      const url = new URL(raw, snapshot.source_url);
      if (url.origin !== origin) continue;
      internal++;
      const anchor = url.hash ? url.hash.slice(1) : "";
      url.hash = "";
      if (anchor && !anchors.has(anchor)) unresolved++;
      else if (!known.has(url.toString())) unresolved++;
    } catch {
      unresolved++;
    }
  }
  return { internal, unresolved };
}

export function computeWebFidelity(snapshotDir: string, convertedMarkdownPath: string): WebFidelityReport {
  if (!existsSync(convertedMarkdownPath)) {
    throw new Error(`converted Markdown not found: ${convertedMarkdownPath}`);
  }
  const { snapshot, bodies } = readWebSnapshot(snapshotDir);
  const converted = readFileSync(convertedMarkdownPath, "utf-8");
  const sourceTexts: string[] = [];
  const sourceTableBlocks: string[] = [];
  for (const page of snapshot.pages) {
    if (page.classification !== "mechanical" || !page.path) continue;
    const stripped = stripChromeTags(bodies.get(page.path) ?? "", {});
    sourceTexts.push(visibleText(stripped));
    sourceTableBlocks.push(...extractHtmlTables(stripped));
  }
  const sourceText = sourceTexts.join("\n");
  const sourceTablesText = sourceTableBlocks.join("\n\n");
  const linkMetrics = linkMetricsFor(converted, snapshot);
  const pageSections = splitConvertedPages(converted);
  const pageDiagnostics: WebPageDiagnostic[] = snapshot.pages.map((page) => {
    const body = page.path ? bodies.get(page.path) : undefined;
    const strippedBody = body ? stripChromeTags(body, {}) : "";
    const sourceHeadingCount = strippedBody ? (strippedBody.match(/<h[1-6]\b/gi) ?? []).length : 0;
    const sourceTableCount = strippedBody ? extractHtmlTables(strippedBody).length : 0;
    const section = pageSections.get(page.url);
    const convertedPage = page.classification === "mechanical" && Boolean(section);
    const convertedHeadingCount = section ? (section.match(/^#{1,6}\s/gm) ?? []).length : 0;
    const convertedTableCount = section ? parseMarkdownTables(section).length : 0;
    const pageLinks = section ? linkMetricsFor(section, snapshot) : { internal: 0, unresolved: 0 };
    const diagnostics: string[] = [];
    if (page.classification !== "mechanical") {
      diagnostics.push(`classification:${page.classification}${page.skipped_reason ? ` (${page.skipped_reason})` : ""}`);
    }
    if (page.classification === "mechanical" && !convertedPage) diagnostics.push("missing-converted-section");
    if (convertedPage && sourceHeadingCount !== convertedHeadingCount) {
      diagnostics.push(`heading-count-mismatch source=${sourceHeadingCount} converted=${convertedHeadingCount}`);
    }
    if (convertedPage && sourceTableCount !== convertedTableCount) {
      diagnostics.push(`table-count-mismatch source=${sourceTableCount} converted=${convertedTableCount}`);
    }
    if (pageLinks.unresolved > 0) diagnostics.push(`unresolved-internal-links=${pageLinks.unresolved}`);
    return {
      url: page.url,
      path: page.path || null,
      title: page.title,
      classification: page.classification,
      skipped_reason: page.skipped_reason,
      mechanical_indicators: page.mechanical_indicators,
      bytes: page.bytes,
      converted: convertedPage,
      source_headings: sourceHeadingCount,
      converted_headings: convertedHeadingCount,
      source_tables: sourceTableCount,
      converted_tables: convertedTableCount,
      unresolved_internal_links: pageLinks.unresolved,
      diagnostics,
    };
  });
  return {
    schema_version: 1,
    report_only: true,
    source_url: snapshot.source_url,
    snapshot_sha256: snapshot.snapshot_sha256,
    page_count: snapshot.pages.filter((page) => page.classification === "mechanical").length,
    skipped_count: snapshot.skipped.length,
    js_dependent_pages: snapshot.pages.filter((page) => page.js_dependent).map((page) => page.url),
    skipped_pages: snapshot.skipped.map((skip) => ({ url: skip.url, reason: skip.reason })),
    content_fidelity: contentFidelity(sourceText, converted),
    table_structure_fidelity: tableStructureFidelity(sourceTablesText, converted),
    source_headings: snapshot.pages
      .filter((page) => page.classification === "mechanical" && page.path)
      .reduce((total, page) => total + (bodies.get(page.path)?.match(/<h[1-6]\b/gi)?.length ?? 0), 0),
    converted_headings: (converted.match(/^#{1,6}\s/gm) ?? []).length,
    internal_links: linkMetrics.internal,
    unresolved_internal_links: linkMetrics.unresolved,
    chrome_stripped_elements: snapshot.chrome_stripped_elements,
    chrome_dedup_line_count: snapshot.chrome_dedup_line_count,
    boilerplate_line_count: snapshot.boilerplate_line_count,
    page_budget_exhausted: snapshot.page_budget_exhausted,
    declared_license: snapshot.declared_license,
    attribution: snapshot.attribution,
    page_diagnostics: pageDiagnostics,
    artifact_producers: { ...WEB_ARTIFACT_PRODUCER_RULES },
  };
}

export function renderWebDecisions(snapshot: WebSnapshot): string {
  const lines: string[] = ["# DECISIONS.web.md — Appendix G.4 conversion records", ""];
  lines.push("## Section 2 — Conversion decisions", "");
  lines.push(`- Source URL: ${snapshot.source_url}`);
  lines.push(`- Snapshot SHA-256: ${snapshot.snapshot_sha256}`);
  lines.push(
    `- Stripped chrome element types: ${
      Object.keys(snapshot.chrome_stripped_elements).length > 0
        ? Object.entries(snapshot.chrome_stripped_elements).map(([tag, count]) => `${tag} (${count})`).join(", ")
        : "none"
    }`,
  );
  if (snapshot.source_selection) {
    lines.push(
      `- Source selection: primary ${snapshot.source_selection.primary}; selected ${snapshot.source_selection.selected}; fallback_used=${snapshot.source_selection.fallback_used}; reason: ${snapshot.source_selection.reason}`,
    );
  }
  lines.push(
    `- Declared license: ${snapshot.declared_license ?? "none declared"}`,
  );
  if (snapshot.license_extraction) {
    const extraction = snapshot.license_extraction;
    lines.push(
      `- License extraction: line-bounded=${extraction.line_bounded}; source=${extraction.source ?? "none"}; line=${extraction.line ?? "none"}`,
    );
  }
  lines.push(`- Attribution: ${snapshot.attribution ?? "none declared"}`);
  lines.push("");
  lines.push("## Section 6 — Conversion log", "");
  const jsPages = snapshot.pages.filter((page) => page.js_dependent);
  lines.push(
    `- [js-dependent] pages: ${
      jsPages.length > 0 ? jsPages.map((page) => page.url).join(", ") : "none"
    }`,
  );
  lines.push(`- Chrome dedup lines: ${snapshot.chrome_dedup_line_count}`);
  lines.push(`- Cross-page boilerplate lines: ${snapshot.boilerplate_line_count}`);
  if (snapshot.crawl) {
    const crawl = snapshot.crawl;
    lines.push(
      `- Crawl buckets: discovered ${crawl.discovered.length}; visited ${crawl.visited.length}; not-requested ${crawl.not_requested.length}; unvisited ${crawl.unvisited.length}`,
    );
    lines.push(
      `- Mechanical-page budget: visited ${crawl.mechanical_pages_visited}/${crawl.page_budget}; exhausted=${crawl.page_budget_exhausted}`,
    );
    if (crawl.not_requested.length > 0) {
      lines.push(
        `- Not requested: ${crawl.not_requested.map((entry) => `${entry.url} (${entry.reason})`).join(", ")}`,
      );
    }
    if (crawl.unvisited.length > 0) {
      lines.push(`- Unvisited: ${crawl.unvisited.join(", ")}`);
    }
  }
  lines.push(
    `- [page-budget-exhausted]: ${
      snapshot.page_budget_exhausted
        ? `yes (budget ${snapshot.protocol.max_pages}; discovered ${snapshot.total_pages_available})`
        : "no"
    }`,
  );
  lines.push("");
  lines.push("### Skipped pages", "");
  if (snapshot.skipped.length === 0) lines.push("- none");
  for (const skip of snapshot.skipped) {
    lines.push(`- ${skip.url} — ${skip.reason} — ${skip.bytes} bytes`);
  }
  lines.push("");
  lines.push("### Per-page scrape log", "");
  lines.push("| URL | Status | Bytes | Content-Type | Classification |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const page of snapshot.pages) {
    lines.push(
      `| ${page.url} | ${page.status} | ${page.bytes} | ${page.content_type || "unknown"} | ${page.classification} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}
