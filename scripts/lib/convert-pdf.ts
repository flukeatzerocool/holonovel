// convert-pdf.ts — shared PDF probe/annotate/fidelity helpers and conversion
// record validation for the generic Convert entry point (REQ-670).
//
// The CLI (`scripts/convert-source.ts`), the conversion-evidence checker
// (`holonovel/scripts/check-conversion-evidence.ts`), and the tooling tests all
// import this module so the Appendix G.5 record schema and the DECISIONS
// fallback grammar stay in one place. Poppler utilities are the mandatory
// path; PyMuPDF is optional and falls back to poppler with bookmarks recorded
// unavailable. No source PDF is ever written.

import { spawnSync } from "node:child_process";
import {
  accessSync,
  constants,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { deriveAnchor } from "../../holonovel/src/core/anchors.js";
import { classifyFrontMatterZone } from "./front-matter.js";
import { hashFile, sha256 } from "./hash.js";

export const REQUIRED_PDF_UTILITIES = ["pdftotext", "pdftohtml", "pdfinfo"] as const;
export const OCR_PDF_UTILITIES = ["pdftoppm", "tesseract"] as const;
export const SCAN_CHAR_FLOOR = 200;
export const CONTENT_FIDELITY_FLOOR = 90;
export const PHASE1_FIDELITY_FLOOR = 70;

export class MissingUtilityError extends Error {
  readonly utility: string;

  constructor(utility: string) {
    super(`missing required utility: ${utility}`);
    this.name = "MissingUtilityError";
    this.utility = utility;
  }
}

export function findUtility(name: string, pathValue: string = process.env.PATH ?? ""): string | null {
  for (const dir of pathValue.split(delimiter)) {
    if (!dir) continue;
    const candidate = join(dir, name);
    try {
      if (!statSync(candidate).isFile()) continue;
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Candidate absent or not executable — keep searching PATH.
    }
  }
  return null;
}

export function requireUtilities(names: readonly string[], pathValue: string = process.env.PATH ?? ""): void {
  for (const name of names) {
    if (!findUtility(name, pathValue)) throw new MissingUtilityError(name);
  }
}

interface ToolResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runTool(name: string, args: string[]): ToolResult {
  const result = spawnSync(name, args, { encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) {
    const code = (result.error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") throw new MissingUtilityError(name);
    throw new Error(`failed to run ${name}: ${result.error.message}`);
  }
  return {
    status: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function detectPopplerVersion(): string {
  const result = runTool("pdftotext", ["-v"]);
  const text = `${result.stdout}\n${result.stderr}`;
  const match = text.match(/pdftotext version\s+([^\s]+)/i) ?? text.match(/version\s+([0-9][^\s]*)/i);
  return match?.[1] ?? "unknown";
}

export function defaultConverter(): { name: string; version: string } {
  return { name: "poppler", version: detectPopplerVersion() };
}

export interface PdfInfoSummary {
  pageCount: number;
  encrypted: boolean;
}

export function readPdfInfo(pdfPath: string): PdfInfoSummary {
  const result = runTool("pdfinfo", [pdfPath]);
  if (result.status !== 0) throw new Error(`pdfinfo failed: ${result.stderr.trim()}`);
  const text = `${result.stdout}\n${result.stderr}`;
  const pages = text.match(/^Pages:\s+(\d+)/im);
  const encrypted = /^Encrypted:\s+yes/im.test(text);
  return {
    pageCount: pages ? Number.parseInt(pages[1]!, 10) : 0,
    encrypted,
  };
}

const EXTRACTION_CACHE_DIR_NAME = "convert-extract-cache-v1";
const EXTRACTION_CACHE_MAX_FILES = 64;
let cachedPopplerVersion: string | null = null;

function extractionCacheVersion(): string {
  if (cachedPopplerVersion === null) {
    try {
      cachedPopplerVersion = detectPopplerVersion();
    } catch {
      // Version detection is part of the cache key; fallback keeps extraction working.
      cachedPopplerVersion = "unknown";
    }
  }
  return cachedPopplerVersion;
}

function pruneExtractionCache(dir: string): void {
  try {
    const entries = readdirSync(dir)
      .map((name) => {
        try {
          return { name, mtime: statSync(join(dir, name)).mtimeMs };
        } catch {
          // Entry disappeared between listing and stat; skip it.
          return null;
        }
      })
      .filter((entry): entry is { name: string; mtime: number } => entry !== null);
    if (entries.length <= EXTRACTION_CACHE_MAX_FILES) return;
    entries.sort((a, b) => a.mtime - b.mtime);
    for (const entry of entries.slice(0, entries.length - EXTRACTION_CACHE_MAX_FILES)) {
      try {
        rmSync(join(dir, entry.name), { force: true });
      } catch {
        // Best-effort eviction; the cache stays bounded on the next write.
      }
    }
  } catch {
    // Pruning is advisory; extraction must still succeed when cache maintenance fails.
  }
}

function cachedExtraction(kind: "text" | "xml", mode: string, pdfPath: string, run: () => string): string {
  const key = sha256(`${hashFile(pdfPath)}|poppler@${extractionCacheVersion()}|${kind}:${mode}`);
  const dir = join(tmpdir(), EXTRACTION_CACHE_DIR_NAME);
  const target = join(dir, `${key}.txt`);
  try {
    return readFileSync(target, "utf-8");
  } catch {
    // Cache miss; extract and store below.
  }
  const value = run();
  try {
    mkdirSync(dir, { recursive: true });
    const temporary = join(dir, `${key}.${process.pid}.tmp`);
    writeFileSync(temporary, value);
    renameSync(temporary, target);
    pruneExtractionCache(dir);
  } catch {
    // Cache writes are best-effort and never change extraction output.
  }
  return value;
}

export function extractPdfText(pdfPath: string, mode: "plain" | "layout" = "plain"): string {
  return cachedExtraction("text", mode, pdfPath, () => {
    const args = mode === "layout" ? ["-layout", pdfPath, "-"] : [pdfPath, "-"];
    const result = runTool("pdftotext", args);
    if (result.status !== 0) throw new Error(`pdftotext failed: ${result.stderr.trim()}`);
    return result.stdout;
  });
}

export function extractPdfXml(pdfPath: string, hidden: boolean): string {
  return cachedExtraction("xml", hidden ? "hidden" : "visible", pdfPath, () => {
    const args = ["-xml", "-stdout", ...(hidden ? ["-hidden"] : []), pdfPath];
    const result = runTool("pdftohtml", args);
    if (result.status !== 0) throw new Error(`pdftohtml failed: ${result.stderr.trim()}`);
    return result.stdout;
  });
}

export function splitPdfPages(text: string, pageCount: number): string[] {
  const parts = text.split("\f").map((page) => page.replace(/^\r?\n/, ""));
  const count = Math.max(pageCount, 1);
  const pages = parts.slice(0, count);
  while (pages.length < count) pages.push("");
  return pages;
}

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number.parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of raw.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)="([^"]*)"/g)) {
    attrs[match[1]!] = match[2]!;
  }
  return attrs;
}

export interface PdfXmlLine {
  top: number;
  left: number;
  font: number;
  size: number;
  text: string;
  bold?: boolean;
  right?: number;
}

export interface PdfXmlPage {
  number: number;
  lines: PdfXmlLine[];
}

export interface PdfXmlDocument {
  pages: PdfXmlPage[];
  fontSizes: Map<number, number>;
}

interface XmlTextItem {
  top: number;
  left: number;
  width: number;
  font: number;
  size: number;
  text: string;
  bold: boolean;
}

function estimateItemWidth(item: XmlTextItem): number {
  if (item.width > 0) return item.width;
  return Math.max(item.size, 1) * item.text.length * 0.5;
}

function groupXmlItems(items: XmlTextItem[]): PdfXmlLine[] {
  const sorted = [...items].sort((a, b) => a.top - b.top || a.left - b.left);
  const lines: PdfXmlLine[] = [];
  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - item.top) <= 2.5) {
      const lastRight = last.right ?? last.left;
      const gap = item.left - lastRight;
      const separator = gap > Math.max(6, Math.max(last.size, item.size) * 0.7) ? "  " : " ";
      last.text = `${last.text}${separator}${item.text}`.trim();
      if (item.left < last.left) last.left = item.left;
      last.right = Math.max(lastRight, item.left + estimateItemWidth(item));
      last.bold = Boolean(last.bold || item.bold);
    } else {
      lines.push({
        top: item.top,
        left: item.left,
        font: item.font,
        size: item.size,
        text: item.text,
        bold: item.bold,
        right: item.left + estimateItemWidth(item),
      });
    }
  }
  return lines;
}

function detectColumnBoundary(items: XmlTextItem[]): number | null {
  if (items.length < 2) return null;
  const pageLeft = Math.min(...items.map((item) => item.left));
  const pageRight = Math.max(...items.map((item) => item.left + estimateItemWidth(item)));
  const pageWidth = Math.max(1, pageRight - pageLeft);
  const sorted = [...items].sort((a, b) => a.left - b.left);
  let best: { gap: number; rightLeft: number } | null = null;
  for (let index = 0; index < sorted.length - 1; index++) {
    const leftValue = sorted[index]!.left;
    const rightValue = sorted[index + 1]!.left;
    const gap = rightValue - leftValue;
    if (gap < Math.max(24, pageWidth * 0.15)) continue;
    if (rightValue < pageLeft + pageWidth * 0.25) continue;
    if (!best || gap > best.gap) best = { gap, rightLeft: rightValue };
  }
  if (!best) return null;
  return best.rightLeft - Math.max(8, pageWidth * 0.02);
}

function xmlItemsToLines(items: XmlTextItem[]): PdfXmlLine[] {
  const rowClusters: XmlTextItem[][] = [];
  for (const item of [...items].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const row = rowClusters.find((candidate) => Math.abs(candidate[0]!.top - item.top) <= 2.5);
    if (row) row.push(item);
    else rowClusters.push([item]);
  }
  if (rowClusters.some((row) => row.length >= 3)) return groupXmlItems(items);
  const boundary = detectColumnBoundary(items);
  if (boundary === null) return groupXmlItems(items);
  const left: XmlTextItem[] = [];
  const right: XmlTextItem[] = [];
  const full: XmlTextItem[] = [];
  for (const item of items) {
    const rightEdge = item.left + estimateItemWidth(item);
    if (item.left >= boundary) right.push(item);
    else if (rightEdge <= boundary + 1) left.push(item);
    else full.push(item);
  }
  if (left.length === 0 || right.length === 0) return groupXmlItems(items);
  const leftLines = groupXmlItems(left);
  const rightLines = groupXmlItems(right);
  const fullLines = groupXmlItems(full);
  const lines: PdfXmlLine[] = [];
  let leftIndex = 0;
  let rightIndex = 0;
  for (const fullLine of fullLines) {
    while (leftIndex < leftLines.length && leftLines[leftIndex]!.top < fullLine.top - 2.5) {
      lines.push(leftLines[leftIndex++]!);
    }
    while (rightIndex < rightLines.length && rightLines[rightIndex]!.top < fullLine.top - 2.5) {
      lines.push(rightLines[rightIndex++]!);
    }
    lines.push(fullLine);
  }
  while (leftIndex < leftLines.length) lines.push(leftLines[leftIndex++]!);
  while (rightIndex < rightLines.length) lines.push(rightLines[rightIndex++]!);
  return lines;
}

export function parseXmlStructure(xml: string): PdfXmlDocument {
  const fontSizes = new Map<number, number>();
  const fontBolds = new Map<number, boolean>();
  for (const match of xml.matchAll(/<fontspec\b([^>]*)\/?>/g)) {
    const attrs = parseAttrs(match[1]!);
    const id = Number.parseInt(attrs.id ?? "", 10);
    const size = Number.parseFloat(attrs.size ?? "");
    if (!Number.isNaN(id) && !Number.isNaN(size)) fontSizes.set(id, size);
    if (!Number.isNaN(id)) {
      fontBolds.set(id, /bold|black|heavy|semibold/i.test(attrs.family ?? ""));
    }
  }
  const pages: PdfXmlPage[] = [];
  for (const match of xml.matchAll(/<page\b([^>]*)>([\s\S]*?)<\/page>/g)) {
    const attrs = parseAttrs(match[1]!);
    const number = Number.parseInt(attrs.number ?? "", 10) || pages.length + 1;
    const items: XmlTextItem[] = [];
    for (const textMatch of match[2]!.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
      const textAttrs = parseAttrs(textMatch[1]!);
      const inner = textMatch[2]!;
      const text = decodeXml(inner.replace(/<[^>]+>/g, ""))
        .replace(/\s+/g, " ")
        .trim();
      if (!text) continue;
      const font = Number.parseInt(textAttrs.font ?? "-1", 10);
      items.push({
        top:
          textAttrs.top !== undefined
            ? Number.parseFloat(textAttrs.top) || 0
            : items.length * 10,
        left: textAttrs.left !== undefined ? Number.parseFloat(textAttrs.left) || 0 : 0,
        width: Number.parseFloat(textAttrs.width ?? "0") || 0,
        font,
        size: fontSizes.get(font) ?? 0,
        text,
        bold: /<(?:b|strong)\b/i.test(inner) || Boolean(fontBolds.get(font)),
      });
    }
    pages.push({ number, lines: xmlItemsToLines(items) });
  }
  return { pages, fontSizes };
}

function countXmlTextChars(xml: string): number {
  let count = 0;
  for (const match of xml.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
    const text = decodeXml(match[1]!.replace(/<[^>]+>/g, ""));
    count += text.replace(/\s+/g, "").length;
  }
  return count;
}

function pageCountFromXml(xml: string): number {
  let count = 0;
  for (const _match of xml.matchAll(/<page\b/)) count++;
  return count;
}

export interface ColumnDetection {
  count: number;
  multi_column: boolean;
  mode: "reading-order-preserving" | "physical-layout";
}

export function detectColumns(layoutPages: string[]): ColumnDetection {
  let maxCount = 1;
  for (const page of layoutPages) {
    const splits = new Map<number, number>();
    for (const rawLine of page.split("\n")) {
      const line = rawLine.replace(/\s+$/, "");
      const trimmed = line.trim();
      if (!trimmed || trimmed.includes("|")) continue;
      const cells = line.split(/\s{2,}/).map((cell) => cell.trim());
      const first = cells[0] ?? "";
      const second = cells[1] ?? "";
      if (!first || !second) continue;
      const secondStart = line.indexOf(second, first.length);
      if (secondStart <= 0) continue;
      const bucket = Math.round(secondStart / 4) * 4;
      splits.set(bucket, (splits.get(bucket) ?? 0) + 1);
    }
    for (const frequency of splits.values()) {
      if (frequency >= 2) maxCount = Math.max(maxCount, 2);
    }
  }
  return {
    count: maxCount,
    multi_column: maxCount > 1,
    mode: maxCount > 1 ? "reading-order-preserving" : "physical-layout",
  };
}

function splitPipeCells(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return [];
  const parts = trimmed.split("|").map((cell) => cell.trim());
  if (parts[0] === "") parts.shift();
  if (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();
  return parts;
}

function isSeparatorCells(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, "")));
}

function tableCellsFromLine(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  if (trimmed.includes("|")) {
    const cells = splitPipeCells(trimmed);
    return cells.length >= 2 ? cells : [];
  }
  if (trimmed.includes("\t")) {
    const cells = trimmed.split("\t").map((cell) => cell.trim()).filter((cell) => cell.length > 0);
    return cells.length >= 2 ? cells : [];
  }
  const cells = trimmed.split(/\s{2,}/).map((cell) => cell.trim()).filter((cell) => cell.length > 0);
  return cells.length >= 3 ? cells : [];
}

export interface TableRun {
  startLine: number;
  endLine: number;
  rows: number;
  columns: number;
  cells: string[][];
}

export function detectTableRunsInLines(lines: string[]): TableRun[] {
  const runs: TableRun[] = [];
  let index = 0;
  while (index < lines.length) {
    const first = tableCellsFromLine(lines[index]!);
    if (first.length < 2) {
      index++;
      continue;
    }
    const start = index;
    const cells: string[][] = [];
    while (index < lines.length) {
      const next = tableCellsFromLine(lines[index]!);
      if (next.length < 2) break;
      cells.push(next);
      index++;
    }
    const dataRows = cells.filter((row) => !isSeparatorCells(row));
    const columns = dataRows.reduce((max, row) => Math.max(max, row.length), 0);
    if (dataRows.length >= 2 && columns >= 2) {
      runs.push({ startLine: start, endLine: index - 1, rows: dataRows.length, columns, cells });
    }
  }
  return runs;
}

export interface TableCandidate {
  page: number;
  rows: number;
  columns: number;
}

export interface TablePlacement extends TableRun {
  page: number;
  endPage: number;
}

interface TableDetection {
  placements: TablePlacement[];
  absorbed: Map<string, number>;
}

function normalizeTableRow(row: string[]): string {
  return row
    .map((cell) => cell.replace(/\s+/g, " ").trim().toLowerCase())
    .join("|");
}

function recomputeTableShape(placement: TablePlacement): void {
  const dataRows = placement.cells.filter((row) => !isSeparatorCells(row));
  placement.rows = dataRows.length;
  placement.columns = dataRows.reduce((max, row) => Math.max(max, row.length), 0);
}

function collectTableDetection(pagesLines: string[][]): TableDetection {
  const placements: TablePlacement[] = [];
  const absorbed = new Map<string, number>();
  pagesLines.forEach((pageLines, pageIndex) => {
    const pageNumber = pageIndex + 1;
    const runs = detectTableRunsInLines(pageLines);
    for (const run of runs) {
      const previous = placements[placements.length - 1];
      const previousEndPage = previous?.endPage;
      const repeatedHeader =
        previous !== undefined &&
        previous.cells[0] !== undefined &&
        run.cells[0] !== undefined &&
        normalizeTableRow(previous.cells[0]) === normalizeTableRow(run.cells[0]);
      const captionContinued = pageLines
        .slice(Math.max(0, run.startLine - 2), run.startLine)
        .some((line) => /\b(?:continued|cont\.)\b/i.test(line));
      if (previous !== undefined && previousEndPage === pageNumber - 1 && (repeatedHeader || captionContinued)) {
        const appendRows = repeatedHeader ? run.cells.slice(1) : run.cells;
        previous.cells.push(...appendRows);
        previous.endPage = pageNumber;
        recomputeTableShape(previous);
        absorbed.set(`${pageNumber}:${run.startLine}`, run.endLine);
        continue;
      }
      placements.push({ ...run, page: pageNumber, endPage: pageNumber });
    }
  });
  return { placements, absorbed };
}

export function detectTablesFromPages(pagesLines: string[][]): TableCandidate[] {
  return collectTableDetection(pagesLines).placements.map((placement) => ({
    page: placement.page,
    rows: placement.rows,
    columns: placement.columns,
  }));
}

export function detectTables(layoutPages: string[]): TableCandidate[] {
  return detectTablesFromPages(layoutPages.map((page) => page.split("\n")));
}

export function readPyMuPdfTables(pdfPath: string): TableCandidate[] {
  if (!findUtility("python3")) return [];
  const probe = runTool("python3", ["-c", "import fitz"]);
  if (probe.status !== 0) return [];
  const script =
    "import json, sys\n" +
    "import fitz\n" +
    "doc = fitz.open(sys.argv[1])\n" +
    "out = []\n" +
    "for i, page in enumerate(doc):\n" +
    "    for table in page.find_tables():\n" +
    "        data = table.extract()\n" +
    "        out.append({'page': i + 1, 'rows': len(data), 'columns': max([len(r) for r in data] or [0])})\n" +
    "print(json.dumps(out))";
  const result = runTool("python3", ["-c", script, pdfPath]);
  if (result.status !== 0) return [];
  try {
    const parsed: unknown = JSON.parse(result.stdout.trim() || "[]");
    if (!Array.isArray(parsed)) return [];
    const tables: TableCandidate[] = [];
    for (const entry of parsed) {
      if (!isRecord(entry)) continue;
      const page = Number(entry.page);
      const rows = Number(entry.rows);
      const columns = Number(entry.columns);
      if (isPositiveInt(page) && isPositiveInt(rows) && isPositiveInt(columns)) {
        tables.push({ page, rows, columns });
      }
    }
    return tables;
  } catch {
    // Unreadable PyMuPDF table output falls back to poppler/XML detection.
    return [];
  }
}

export function readPyMuPdfPageTexts(pdfPath: string, pages: number[]): Map<number, string> | null {
  if (!findUtility("python3")) return null;
  const probe = runTool("python3", ["-c", "import fitz"]);
  if (probe.status !== 0) return null;
  const uniquePages = [...new Set(pages)].filter((page) => isPositiveInt(page)).sort((a, b) => a - b);
  if (uniquePages.length === 0) return new Map();
  const script =
    "import json, sys\n" +
    "import fitz\n" +
    "doc = fitz.open(sys.argv[1])\n" +
    "pages = [int(x) for x in sys.argv[2].split(',')]\n" +
    "out = {}\n" +
    "for p in pages:\n" +
    "    if 1 <= p <= len(doc):\n" +
    "        out[str(p)] = doc[p - 1].get_text()\n" +
    "print(json.dumps(out))";
  const result = runTool("python3", ["-c", script, pdfPath, uniquePages.join(",")]);
  if (result.status !== 0) return null;
  try {
    const parsed: unknown = JSON.parse(result.stdout.trim() || "{}");
    if (!isRecord(parsed)) return null;
    const texts = new Map<number, string>();
    for (const page of uniquePages) {
      const value = parsed[String(page)];
      if (typeof value === "string") texts.set(page, value);
    }
    return texts;
  } catch {
    // Unreadable PyMuPDF page text falls back to the single-converter path.
    return null;
  }
}

function tokenDisagreementCount(sourceText: string, convertedText: string): number {
  const sourceTokens = tokenizeText(sourceText);
  const convertedTokens = tokenizeText(convertedText);
  const counts = new Map<string, number>();
  for (const token of sourceTokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  let matched = 0;
  for (const token of convertedTokens) {
    const remaining = counts.get(token) ?? 0;
    if (remaining > 0) {
      counts.set(token, remaining - 1);
      matched++;
    }
  }
  return sourceTokens.length + convertedTokens.length - 2 * matched;
}

export function autoComparisonRows(
  pdfPath: string,
  pageNumbers: number[],
  convertedText: string,
): ConversionComparison[] | null {
  const pages = readPyMuPdfPageTexts(pdfPath, pageNumbers);
  if (pages === null) return null;
  const convertedPages = splitConvertedPages(convertedText);
  const rows: ConversionComparison[] = [];
  for (const page of [...new Set(pageNumbers)].filter((value) => isPositiveInt(value)).sort((a, b) => a - b)) {
    const sourceText = pages.get(page) ?? "";
    const convertedSegment = convertedPages ? (convertedPages.get(page) ?? "") : convertedText;
    const disagreements = tokenDisagreementCount(sourceText, convertedSegment);
    rows.push({
      page,
      converter: "pymupdf",
      disagreements,
      disposition: disagreements === 0 ? "none" : "waived",
    });
  }
  return rows;
}

function mergeTableSignals(xmlTables: TableCandidate[], pyTables: TableCandidate[]): TableCandidate[] {
  const merged = [...xmlTables];
  for (const table of pyTables) {
    const duplicate = merged.some(
      (candidate) =>
        candidate.page === table.page && candidate.rows === table.rows && candidate.columns === table.columns,
    );
    if (!duplicate) merged.push(table);
  }
  return merged.sort((a, b) => a.page - b.page || a.rows - b.rows || a.columns - b.columns);
}

function pagesLinesFromDoc(doc: PdfXmlDocument, pageCount: number): string[][] {
  const byNumber = new Map(doc.pages.map((page) => [page.number, page]));
  return Array.from({ length: pageCount }, (_, index) => {
    const page = byNumber.get(index + 1) ?? doc.pages[index];
    return (page?.lines ?? []).map((line) => line.text);
  });
}

export interface TocBookmark {
  level: number;
  title: string;
  page: number;
}

export interface TocBookmarks {
  available: boolean;
  count: number;
  items: TocBookmark[];
  reason?: string;
}

export function readBookmarks(pdfPath: string): TocBookmarks {
  if (!findUtility("python3")) {
    return { available: false, count: 0, items: [], reason: "PyMuPDF unavailable (python3 not found); poppler fallback" };
  }
  const probe = runTool("python3", ["-c", "import fitz"]);
  if (probe.status !== 0) {
    return { available: false, count: 0, items: [], reason: "PyMuPDF unavailable; poppler fallback" };
  }
  const script =
    "import json, sys\n" +
    "import fitz\n" +
    "doc = fitz.open(sys.argv[1])\n" +
    "print(json.dumps([{'level': l, 'title': t, 'page': p} for l, t, p in doc.get_toc(simple=True)]))";
  const result = runTool("python3", ["-c", script, pdfPath]);
  if (result.status !== 0) {
    return { available: false, count: 0, items: [], reason: "PyMuPDF could not read bookmarks; poppler fallback" };
  }
  try {
    const parsed: unknown = JSON.parse(result.stdout.trim() || "[]");
    if (!Array.isArray(parsed)) throw new Error("bookmark payload is not an array");
    const items: TocBookmark[] = parsed.map((entry: unknown) => {
      const record = isRecord(entry) ? entry : {};
      return {
        level: Number(record.level) || 1,
        title: String(record.title ?? ""),
        page: Number(record.page) || 0,
      };
    });
    return { available: true, count: items.length, items };
  } catch {
    // Malformed PyMuPDF output is treated as unavailable bookmarks, not a crash.
    return { available: false, count: 0, items: [], reason: "PyMuPDF bookmark output unreadable; poppler fallback" };
  }
}

export interface ProbeResult {
  page_count: number;
  encrypted: boolean;
  hidden_text_layer: { detected: boolean; plain_chars: number; hidden_chars: number };
  columns: ColumnDetection;
  tables: TableCandidate[];
  scan_ocr_needed: boolean;
  mean_chars_per_page: number;
  toc_bookmarks: TocBookmarks;
}

function meanCharsPerPage(plainText: string, pageCount: number): number {
  const pages = splitPdfPages(plainText, pageCount);
  if (pages.length === 0) return 0;
  const total = pages.reduce((sum, page) => sum + page.replace(/\s+/g, "").length, 0);
  return round2(total / pages.length);
}

export function probePdf(pdfPath: string): ProbeResult {
  requireUtilities(REQUIRED_PDF_UTILITIES);
  const info = readPdfInfo(pdfPath);
  const layoutText = extractPdfText(pdfPath, "layout");
  const plainText = extractPdfText(pdfPath, "plain");
  const xmlPlain = extractPdfXml(pdfPath, false);
  const xmlHidden = extractPdfXml(pdfPath, true);
  const pageCount = info.pageCount || pageCountFromXml(xmlPlain) || splitPdfPages(plainText, 1).length || 1;
  const layoutPages = splitPdfPages(layoutText, pageCount);
  const plainChars = countXmlTextChars(xmlPlain);
  const hiddenChars = countXmlTextChars(xmlHidden);
  const meanChars = meanCharsPerPage(plainText, pageCount);
  const scanNeeded = meanChars < SCAN_CHAR_FLOOR;
  if (scanNeeded) requireUtilities(OCR_PDF_UTILITIES);
  const xmlDoc = parseXmlStructure(xmlPlain);
  const xmlTables = detectTablesFromPages(pagesLinesFromDoc(xmlDoc, pageCount));
  const tables = mergeTableSignals(xmlTables, readPyMuPdfTables(pdfPath));
  return {
    page_count: pageCount,
    encrypted: info.encrypted,
    hidden_text_layer: {
      detected: hiddenChars > plainChars,
      plain_chars: plainChars,
      hidden_chars: hiddenChars,
    },
    columns: detectColumns(layoutPages),
    tables,
    scan_ocr_needed: scanNeeded,
    mean_chars_per_page: meanChars,
    toc_bookmarks: readBookmarks(pdfPath),
  };
}

function bodyFontSize(doc: PdfXmlDocument): number {
  const weights = new Map<number, number>();
  for (const page of doc.pages) {
    for (const line of page.lines) {
      if (line.size <= 0) continue;
      weights.set(line.size, (weights.get(line.size) ?? 0) + line.text.length);
    }
  }
  let bestSize = 0;
  let bestWeight = -1;
  for (const [size, weight] of weights) {
    if (weight > bestWeight) {
      bestSize = size;
      bestWeight = weight;
    }
  }
  return bestSize || 10;
}

function headingSizesOf(doc: PdfXmlDocument, bodySize: number): number[] {
  const sizes = new Set<number>();
  for (const page of doc.pages) {
    for (const line of page.lines) {
      if (line.size > bodySize * 1.1) sizes.add(line.size);
    }
  }
  return [...sizes].sort((a, b) => b - a);
}

function normalizeHeadingText(text: string): string {
  return text
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function headingLevelFor(
  line: PdfXmlLine,
  bodySize: number,
  sizes: number[],
  tocLevels?: Map<string, number>,
): number {
  const text = line.text.replace(/\s+/g, " ").trim();
  if (!text) return 0;
  if (text.includes("|") || text.includes("\t")) return 0;
  const tocLevel = tocLevels?.get(normalizeHeadingText(text));
  if (tocLevel !== undefined) return Math.max(1, Math.min(6, tocLevel));
  const allCapsLabel = /^[A-Z][A-Z0-9 &\-:]{2,}$/.test(text) && !/[.!?]$/.test(text);
  if (line.size > bodySize * 1.1) {
    const index = sizes.indexOf(line.size);
    return Math.min(6, (index === -1 ? 0 : index) + 1);
  }
  if (line.bold && line.size >= bodySize * 0.98 && !allCapsLabel) {
    if (text.length > 80 || /[.!?]$/.test(text)) return 0;
    return Math.min(6, sizes.length + 1);
  }
  return 0;
}

export function renderMarkdownTable(run: TableRun): string {
  const data = run.cells.filter((row) => !isSeparatorCells(row));
  if (data.length === 0) return "";
  const width = Math.max(run.columns, ...data.map((row) => row.length));
  const padded = data.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ""));
  const header = padded[0]!;
  const lines = [`| ${header.join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`];
  for (const row of padded.slice(1)) lines.push(`| ${row.join(" | ")} |`);
  return lines.join("\n");
}

export interface AnnotateResult {
  markdown: string;
  page_count: number;
}

function formatPageRanges(pages: number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (const page of sorted.slice(1)) {
    if (page === previous + 1) {
      previous = page;
      continue;
    }
    ranges.push(start === previous ? String(start) : `${start}-${previous}`);
    start = page;
    previous = page;
  }
  if (start !== undefined) ranges.push(start === previous ? String(start) : `${start}-${previous}`);
  return ranges.join(",");
}

export interface RenderAnnotateOptions {
  toc?: TocBookmarks;
  pyTables?: TableCandidate[];
}

interface AnnotatedPageModel {
  pageNumber: number;
  lines: PdfXmlLine[];
  levels: number[];
}

function buildAnnotatedPageModel(
  doc: PdfXmlDocument,
  pageCount: number,
  bodySize: number,
  sizes: number[],
  options: RenderAnnotateOptions = {},
): { pageData: AnnotatedPageModel[]; zone: ReturnType<typeof classifyFrontMatterZone> } {
  const pagesByNumber = new Map(doc.pages.map((page) => [page.number, page]));
  const tocItems = options.toc?.available ? options.toc.items : [];
  const tocLevels = new Map<string, number>();
  for (const item of tocItems) {
    const key = normalizeHeadingText(item.title);
    if (key && !tocLevels.has(key)) tocLevels.set(key, item.level);
  }
  const pageData = Array.from({ length: pageCount }, (_, pageIndex) => {
    const page = pagesByNumber.get(pageIndex + 1) ?? doc.pages[pageIndex];
    const lines = page?.lines ?? [];
    const levels = lines.map((line) => headingLevelFor(line, bodySize, sizes, tocLevels));
    return { pageNumber: pageIndex + 1, lines, levels };
  });
  const zone = classifyFrontMatterZone(
    pageData.map((page) => ({
      page: page.pageNumber,
      lines: page.lines.map((line, index) => ({ text: line.text, heading: page.levels[index]! > 0 })),
    })),
    tocItems,
  );
  return { pageData, zone };
}

export function annotatedSourcePages(
  doc: PdfXmlDocument,
  pageCount: number,
  bodySize: number,
  sizes: number[],
  options: RenderAnnotateOptions = {},
): { pages: string[]; excludedPages: number[] } {
  const { pageData, zone } = buildAnnotatedPageModel(doc, pageCount, bodySize, sizes, options);
  const excludedPages: number[] = [];
  const pages = pageData.map((page) => {
    const exclusion = zone.exclusions.get(page.pageNumber);
    if (exclusion?.wholePage) {
      excludedPages.push(page.pageNumber);
      return "";
    }
    const start = exclusion ? exclusion.prefixEnd : 0;
    return page.lines
      .slice(start)
      .map((line) => line.text)
      .join("\n");
  });
  return { pages, excludedPages };
}

export function renderAnnotatedMarkdown(
  doc: PdfXmlDocument,
  pageCount: number,
  bodySize: number,
  sizes: number[],
  options: RenderAnnotateOptions = {},
): string {
  const existing = new Set<string>();
  const { pageData, zone } = buildAnnotatedPageModel(doc, pageCount, bodySize, sizes, options);
  const pageLines = pageData.map((page) => page.lines.map((line) => line.text));
  const detection = collectTableDetection(pageLines);
  const placementByStart = new Map<string, TablePlacement>();
  for (const placement of detection.placements) {
    placementByStart.set(`${placement.page}:${placement.startLine}`, placement);
  }
  const xmlCandidates = detection.placements.map((placement) => ({
    page: placement.page,
    rows: placement.rows,
    columns: placement.columns,
  }));
  const pyTables = options.pyTables ?? [];
  const parts: string[] = [];
  const excludedFullPages: number[] = [];
  for (const page of pageData) {
    const pageNumber = page.pageNumber;
    parts.push(`<!-- page ${pageNumber} -->`);
    const exclusion = zone.exclusions.get(pageNumber);
    if (exclusion?.wholePage) {
      excludedFullPages.push(pageNumber);
      parts.push(`<!-- front-matter excluded page=${pageNumber} -->`);
      parts.push("");
      continue;
    }
    if (exclusion) {
      parts.push(`<!-- front-matter excluded page=${pageNumber} prefix-lines=${exclusion.prefixEnd} -->`);
    }
    const lines = page.lines;
    const levels = page.levels;
    let index = exclusion ? exclusion.prefixEnd : 0;
    while (index < lines.length) {
      const absorbedEnd = detection.absorbed.get(`${pageNumber}:${index}`);
      if (absorbedEnd !== undefined) {
        index = absorbedEnd + 1;
        continue;
      }
      const line = lines[index]!;
      const level = levels[index]!;
      if (level > 0) {
        const text = line.text.replace(/\s+/g, " ").trim();
        const anchor = deriveAnchor(text, undefined, existing);
        parts.push(`${"#".repeat(level)} ${text} {#${anchor}}`);
        index++;
        continue;
      }
      const placement = placementByStart.get(`${pageNumber}:${index}`);
      if (placement) {
        const rendered = renderMarkdownTable(placement);
        const pageSuffix =
          placement.endPage > placement.page ? ` pages=${placement.page}-${placement.endPage}` : "";
        parts.push(
          `<!-- table-candidate page=${placement.page}${pageSuffix} rows=${placement.rows} columns=${placement.columns} -->`,
        );
        if (rendered) parts.push(rendered);
        index = placement.endLine + 1;
        continue;
      }
      const text = line.text.replace(/\s+/g, " ").trim();
      if (text) parts.push(text);
      index++;
    }
    for (const table of pyTables) {
      if (table.page !== pageNumber) continue;
      const duplicate = xmlCandidates.some(
        (candidate) =>
          candidate.page === table.page && candidate.rows === table.rows && candidate.columns === table.columns,
      );
      if (!duplicate) {
        parts.push(
          `<!-- table-candidate page=${table.page} rows=${table.rows} columns=${table.columns} source=pymupdf -->`,
        );
      }
    }
    parts.push("");
  }
  if (excludedFullPages.length > 0) {
    parts.unshift(`<!-- front-matter excluded pages: ${formatPageRanges(excludedFullPages)} -->`);
  }
  while (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();
  return `${parts.join("\n")}\n`;
}

export function annotatePdf(pdfPath: string): AnnotateResult {
  requireUtilities(REQUIRED_PDF_UTILITIES);
  const info = readPdfInfo(pdfPath);
  const xml = extractPdfXml(pdfPath, false);
  const doc = parseXmlStructure(xml);
  const pageCount = info.pageCount || doc.pages.length || 1;
  const bodySize = bodyFontSize(doc);
  const sizes = headingSizesOf(doc, bodySize);
  const toc = readBookmarks(pdfPath);
  const pyTables = readPyMuPdfTables(pdfPath);
  return {
    markdown: renderAnnotatedMarkdown(doc, pageCount, bodySize, sizes, { toc, pyTables }),
    page_count: pageCount,
  };
}

function normalizeForFidelity(text: string): string {
  const unified = text.normalize("NFKC");
  const stripped = unified
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/[`*]/g, "")
    .replace(/\u00ad/g, "");
  const dehyphenated = stripped.replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2");
  return dehyphenated.replace(/\s+/g, " ").trim().toLowerCase();
}

function tokenizeText(text: string): string[] {
  return normalizeForFidelity(text).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function tokenF1(sourceTokens: string[], convertedTokens: string[]): number {
  if (sourceTokens.length === 0 && convertedTokens.length === 0) return 100;
  if (sourceTokens.length === 0 || convertedTokens.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const token of sourceTokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  let matches = 0;
  for (const token of convertedTokens) {
    const remaining = counts.get(token) ?? 0;
    if (remaining > 0) {
      matches++;
      counts.set(token, remaining - 1);
    }
  }
  return round2(((2 * matches) / (sourceTokens.length + convertedTokens.length)) * 100);
}

function extractMechanicalLines(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.includes("|") && splitPipeCells(trimmed).length >= 2) {
      out.push(trimmed);
      continue;
    }
    if (/\*\*[^*]+\*\*\s*:/.test(trimmed)) {
      out.push(trimmed);
      continue;
    }
    if (/^[A-Z][A-Za-z0-9 /-]{1,40}:\s*\S/.test(trimmed)) {
      out.push(trimmed);
      continue;
    }
    if (/^\d+[.)]\s+[A-Za-z]/.test(trimmed)) {
      out.push(trimmed);
      continue;
    }
  }
  return out;
}

export function contentFidelity(sourceText: string, convertedText: string): number {
  const sourceMechanical = extractMechanicalLines(sourceText);
  const convertedMechanical = extractMechanicalLines(convertedText);
  const source = sourceMechanical.length > 0 && convertedMechanical.length > 0 ? sourceMechanical.join("\n") : sourceText;
  const converted =
    sourceMechanical.length > 0 && convertedMechanical.length > 0 ? convertedMechanical.join("\n") : convertedText;
  return tokenF1(tokenizeText(source), tokenizeText(converted));
}

export interface TableFidelityResult {
  fidelity: number;
  source_tables: number;
  converted_tables: number;
}

export function tableStructureFidelity(sourceText: string, convertedText: string): TableFidelityResult {
  const sourceRuns = detectTableRunsInLines(sourceText.split("\n"));
  const convertedRuns = detectTableRunsInLines(convertedText.split("\n"));
  if (sourceRuns.length === 0) {
    return { fidelity: 100, source_tables: 0, converted_tables: convertedRuns.length };
  }
  let total = 0;
  for (let index = 0; index < sourceRuns.length; index++) {
    const sourceRun = sourceRuns[index]!;
    const convertedRun = convertedRuns[index];
    if (!convertedRun) continue;
    const rowRatio = Math.min(sourceRun.rows, convertedRun.rows) / Math.max(sourceRun.rows, convertedRun.rows);
    const columnRatio =
      Math.min(sourceRun.columns, convertedRun.columns) / Math.max(sourceRun.columns, convertedRun.columns);
    const dimensionScore = sourceRun.rows === convertedRun.rows && sourceRun.columns === convertedRun.columns
      ? 100
      : 100 * Math.min(rowRatio, columnRatio);
    const sourceCells = tokenizeText(sourceRun.cells.flat().join(" "));
    const convertedCells = tokenizeText(convertedRun.cells.flat().join(" "));
    const cellScore = tokenF1(sourceCells, convertedCells);
    total += 0.5 * dimensionScore + 0.5 * cellScore;
  }
  return {
    fidelity: round2(total / sourceRuns.length),
    source_tables: sourceRuns.length,
    converted_tables: convertedRuns.length,
  };
}

function semanticBlocks(text: string): string[] {
  const withoutComments = text.replace(/<!--[\s\S]*?-->/g, "\n");
  const blocks: string[] = [];
  for (const rawLine of withoutComments.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (trimmed.includes("|") && !/[A-Za-z0-9]/.test(trimmed)) continue;
    const cleaned = trimmed
      .replace(/^#{1,6}\s+/, "")
      .replace(/\s*\{#[^}]+\}\s*$/, "")
      .replace(/^>\s?/, "");
    const normalized = normalizeForFidelity(cleaned);
    if (normalized) blocks.push(normalized);
  }
  return blocks;
}

function hashBlock(block: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < block.length; index++) {
    hash ^= block.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function lcsRowPrefix(
  a: Uint32Array,
  aStart: number,
  aEnd: number,
  b: Uint32Array,
  bStart: number,
  bEnd: number,
): Int32Array {
  const m = bEnd - bStart;
  let previous = new Int32Array(m + 1);
  let current = new Int32Array(m + 1);
  for (let i = aStart; i < aEnd; i++) {
    current[0] = 0;
    const token = a[i]!;
    for (let j = 1; j <= m; j++) {
      current[j] =
        token === b[bStart + j - 1]
          ? previous[j - 1]! + 1
          : Math.max(previous[j]!, current[j - 1]!);
    }
    const swap = previous;
    previous = current;
    current = swap;
  }
  return previous;
}

function lcsRowSuffix(
  a: Uint32Array,
  aStart: number,
  aEnd: number,
  b: Uint32Array,
  bStart: number,
  bEnd: number,
): Int32Array {
  const m = bEnd - bStart;
  let previous = new Int32Array(m + 1);
  let current = new Int32Array(m + 1);
  for (let i = aEnd - 1; i >= aStart; i--) {
    current[m] = 0;
    const token = a[i]!;
    for (let j = m - 1; j >= 0; j--) {
      current[j] =
        token === b[bStart + j]
          ? previous[j + 1]! + 1
          : Math.max(previous[j]!, current[j + 1]!);
    }
    const swap = previous;
    previous = current;
    current = swap;
  }
  return previous;
}

function lcsLinearSpace(a: Uint32Array, b: Uint32Array): number {
  let aStart = 0;
  let bStart = 0;
  let aEnd = a.length;
  let bEnd = b.length;
  let prefix = 0;
  while (aStart < aEnd && bStart < bEnd && a[aStart] === b[bStart]) {
    aStart++;
    bStart++;
    prefix++;
  }
  let suffix = 0;
  while (aEnd > aStart && bEnd > bStart && a[aEnd - 1] === b[bEnd - 1]) {
    aEnd--;
    bEnd--;
    suffix++;
  }
  const n = aEnd - aStart;
  const m = bEnd - bStart;
  if (n === 0 || m === 0) return prefix + suffix;
  if (n === 1) {
    const target = a[aStart];
    for (let j = bStart; j < bEnd; j++) {
      if (b[j] === target) return prefix + suffix + 1;
    }
    return prefix + suffix;
  }
  if (m === 1) {
    const target = b[bStart];
    for (let i = aStart; i < aEnd; i++) {
      if (a[i] === target) return prefix + suffix + 1;
    }
    return prefix + suffix;
  }
  const middle = aStart + Math.floor(n / 2);
  const left = lcsRowPrefix(a, aStart, middle, b, bStart, bEnd);
  const right = lcsRowSuffix(a, middle, aEnd, b, bStart, bEnd);
  let best = 0;
  for (let j = 0; j <= m; j++) best = Math.max(best, left[j]! + right[j]!);
  return prefix + suffix + best;
}

function blocksToHashes(blocks: string[]): Uint32Array {
  const hashes = new Uint32Array(blocks.length);
  for (let index = 0; index < blocks.length; index++) hashes[index] = hashBlock(blocks[index]!);
  return hashes;
}

function lcsRatio(sourceBlocks: string[], convertedBlocks: string[]): number {
  if (sourceBlocks.length === 0 && convertedBlocks.length === 0) return 100;
  if (sourceBlocks.length === 0 || convertedBlocks.length === 0) return 0;
  const matched = lcsLinearSpace(blocksToHashes(sourceBlocks), blocksToHashes(convertedBlocks));
  return round2((matched / Math.max(sourceBlocks.length, convertedBlocks.length)) * 100);
}

export function readingOrderScore(sourceText: string, convertedText: string): number {
  const sourcePages = splitConvertedPages(sourceText);
  const convertedPages = splitConvertedPages(convertedText);
  if (sourcePages && convertedPages) {
    const sharedPages = [...sourcePages.keys()].filter((page) => convertedPages.has(page)).sort((a, b) => a - b);
    if (sharedPages.length > 0) {
      let matched = 0;
      let total = 0;
      for (const page of sharedPages) {
        const sourceBlocks = semanticBlocks(sourcePages.get(page) ?? "");
        const convertedBlocks = semanticBlocks(convertedPages.get(page) ?? "");
        if (sourceBlocks.length === 0 && convertedBlocks.length === 0) continue;
        matched += lcsLinearSpace(blocksToHashes(sourceBlocks), blocksToHashes(convertedBlocks));
        total += Math.max(sourceBlocks.length, convertedBlocks.length);
      }
      if (total > 0) return round2((matched / total) * 100);
    }
  }
  return lcsRatio(semanticBlocks(sourceText), semanticBlocks(convertedText));
}

export interface ConversionComparison {
  page: number;
  converter: string;
  disagreements: number;
  disposition: string;
}

export interface ConversionArtifactRow {
  page: number;
  kind: string;
  description: string;
  disposition: string;
}

export interface ConversionPageRow {
  page: number;
  content_type: string;
  fidelity: number;
  artifacts: string[];
  disposition: string;
}

export interface ConversionDiagnosticRow extends ConversionPageRow {
  prose_fidelity: number;
  table_fidelity: number | null;
}

export interface ConversionDiagnostics {
  pages: ConversionDiagnosticRow[];
  excluded_pages: number[];
}

export interface ConversionRecord {
  schema_version: 1;
  source_workflow: "convert" | "markdown";
  provenance: "tool" | "hand-authored";
  justification: string;
  converter: { name: string; version: string };
  source: { path: string; sha256: string };
  phase1: { page: number; fidelity: number };
  reading_order: { score: number; metric: string };
  ocr: { used: boolean; confidence: number | null; mean_chars_per_page: number };
  pages: ConversionPageRow[];
  diagnostics?: ConversionDiagnostics;
  artifacts: ConversionArtifactRow[];
  cross_converter: { comparisons: ConversionComparison[]; single_converter_justification: string };
}

export interface OcrResult {
  used: boolean;
  confidence: number | null;
  mean_chars_per_page: number;
}

export function ocrFirstPage(pdfPath: string, workDir: string, meanChars: number): OcrResult {
  requireUtilities(OCR_PDF_UTILITIES);
  const prefix = join(workDir, "page");
  const render = runTool("pdftoppm", ["-png", "-r", "150", "-f", "1", "-l", "1", pdfPath, prefix]);
  if (render.status !== 0) throw new Error(`pdftoppm failed: ${render.stderr.trim()}`);
  const images = readdirSync(workDir)
    .filter((name) => name.startsWith("page") && name.endsWith(".png"))
    .sort();
  if (images.length === 0) throw new Error("pdftoppm produced no page image for OCR");
  const imagePath = join(workDir, images[0]!);
  const ocr = runTool("tesseract", [imagePath, "stdout", "--tsv"]);
  if (ocr.status !== 0) throw new Error(`tesseract failed: ${ocr.stderr.trim()}`);
  const confidences: number[] = [];
  for (const line of ocr.stdout.split("\n")) {
    const cells = line.split("\t");
    if (cells.length < 12) continue;
    const conf = Number.parseFloat(cells[10]!);
    const word = cells.slice(11).join("\t").trim();
    if (word && Number.isFinite(conf) && conf >= 0) confidences.push(conf);
  }
  const confidence =
    confidences.length > 0 ? round2(confidences.reduce((sum, value) => sum + value, 0) / confidences.length) : null;
  return { used: true, confidence, mean_chars_per_page: meanChars };
}

function splitConvertedPages(markdown: string): Map<number, string> | null {
  const matches = [...markdown.matchAll(/<!--\s*page\s+(\d+)\s*-->/g)];
  if (matches.length === 0) return null;
  const pages = new Map<number, string>();
  matches.forEach((match, index) => {
    const page = Number.parseInt(match[1]!, 10);
    const start = (match.index ?? 0) + match[0].length;
    const next = matches[index + 1];
    const end = next?.index ?? markdown.length;
    pages.set(page, markdown.slice(start, end));
  });
  return pages;
}

function classifyContentType(pageText: string): string {
  if (detectTables([pageText]).length > 0) return "table";
  const mechanical = extractMechanicalLines(pageText);
  if (mechanical.some((line) => /^\d+[.)]\s+/.test(line.trim()))) return "procedure";
  if (mechanical.some((line) => /^\*\*/.test(line.trim()) || /^[A-Z][A-Za-z0-9 /-]{1,40}:\s*\S/.test(line.trim()))) {
    return "stat-block";
  }
  return "prose";
}

function aggregateDisposition(rows: ConversionArtifactRow[]): string {
  if (rows.length === 0) return "none";
  return rows.some((row) => row.disposition === "waived") ? "waived" : "fixed";
}

export interface ConversionRecordInput {
  pdfPath: string;
  convertedPath: string;
  comparisons: ConversionComparison[];
  singleConverterJustification: string;
  artifacts: ConversionArtifactRow[];
  provenance: "tool" | "hand-authored";
  justification: string;
  sourceWorkflow: "convert" | "markdown";
  converter: { name: string; version: string };
  workDir: string;
}

export function buildConversionRecord(input: ConversionRecordInput): ConversionRecord {
  requireUtilities(REQUIRED_PDF_UTILITIES);
  const info = readPdfInfo(input.pdfPath);
  const xml = extractPdfXml(input.pdfPath, false);
  const doc = parseXmlStructure(xml);
  const plainText = extractPdfText(input.pdfPath, "plain");
  const pageCount = info.pageCount || doc.pages.length || splitPdfPages(plainText, 1).length || 1;
  const bodySize = bodyFontSize(doc);
  const sizes = headingSizesOf(doc, bodySize);
  const toc = readBookmarks(input.pdfPath);
  const sourceModel = annotatedSourcePages(doc, pageCount, bodySize, sizes, { toc });
  const sourcePages = sourceModel.pages;
  const convertedText = readFileSync(input.convertedPath, "utf-8");
  const convertedPages = splitConvertedPages(convertedText);
  const meanChars = meanCharsPerPage(plainText, pageCount);
  const scanNeeded = meanChars < SCAN_CHAR_FLOOR;
  const ocr: OcrResult = scanNeeded
    ? ocrFirstPage(input.pdfPath, input.workDir, meanChars)
    : { used: false, confidence: null, mean_chars_per_page: meanChars };
  const diagnosticPages: ConversionDiagnosticRow[] = sourcePages.map((pageText, index) => {
    const pageNumber = index + 1;
    const convertedSegment = convertedPages ? (convertedPages.get(pageNumber) ?? "") : convertedText;
    const pageArtifacts = input.artifacts.filter((artifact) => artifact.page === pageNumber);
    const contentType = classifyContentType(pageText);
    const proseFidelity = contentFidelity(pageText, convertedSegment);
    const tableResult = tableStructureFidelity(pageText, convertedSegment);
    const tableFidelity = tableResult.source_tables > 0 ? tableResult.fidelity : null;
    const fidelity = contentType === "table" && tableFidelity !== null ? tableFidelity : proseFidelity;
    return {
      page: pageNumber,
      content_type: contentType,
      fidelity,
      prose_fidelity: proseFidelity,
      table_fidelity: tableFidelity,
      artifacts: pageArtifacts.map((artifact) => artifact.description),
      disposition: aggregateDisposition(pageArtifacts),
    };
  });
  const samplePages: ConversionPageRow[] = [];
  const trial = diagnosticPages[0];
  if (trial) {
    samplePages.push({
      page: 1,
      content_type: "phase-1 trial",
      fidelity: trial.fidelity,
      artifacts: trial.artifacts,
      disposition: trial.disposition,
    });
  }
  const seenContentTypes = new Set<string>();
  for (const row of diagnosticPages) {
    if (seenContentTypes.has(row.content_type)) continue;
    seenContentTypes.add(row.content_type);
    samplePages.push({
      page: row.page,
      content_type: row.content_type,
      fidelity: row.fidelity,
      artifacts: row.artifacts,
      disposition: row.disposition,
    });
  }
  const sourceJoined = sourcePages.join("\n");
  return {
    schema_version: 1,
    source_workflow: input.sourceWorkflow,
    provenance: input.provenance,
    justification: input.justification,
    converter: input.converter,
    source: { path: input.pdfPath, sha256: hashFile(input.pdfPath) },
    phase1: { page: 1, fidelity: trial?.fidelity ?? 0 },
    reading_order: { score: readingOrderScore(sourceJoined, convertedText), metric: "lcs-block-sequence" },
    ocr,
    pages: samplePages,
    diagnostics: { pages: diagnosticPages, excluded_pages: sourceModel.excludedPages },
    artifacts: input.artifacts,
    cross_converter: {
      comparisons: input.comparisons,
      single_converter_justification: input.singleConverterJustification,
    },
  };
}

const PAGE_DISPOSITIONS = ["none", "fixed", "waived"] as const;
const ARTIFACT_DISPOSITIONS = ["fixed", "waived"] as const;
const COMPARISON_DISPOSITIONS = ["none", "fixed", "waived", "resolved"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function checkDisposition(value: unknown, label: string, allowed: readonly string[], errors: string[]): void {
  if (typeof value !== "string" || !allowed.includes(value)) {
    if (value === "pending") errors.push(`${label}: 'pending' disposition is not allowed (use ${allowed.join("/")})`);
    else errors.push(`${label}: must be one of ${allowed.join(", ")} (got ${JSON.stringify(value)})`);
  }
}

export function validateConversionRecord(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value)) return ["record must be a JSON object"];

  if (value.schema_version !== 1) errors.push("schema_version: must be 1");
  if (value.source_workflow !== "convert" && value.source_workflow !== "markdown") {
    errors.push("source_workflow: must be 'convert' or 'markdown'");
  }
  if (value.provenance !== "tool" && value.provenance !== "hand-authored") {
    errors.push("provenance: must be 'tool' or 'hand-authored'");
  }
  if (typeof value.justification !== "string") errors.push("justification: must be a string");
  if (value.provenance === "hand-authored" && !isNonEmptyString(value.justification)) {
    errors.push("justification: hand-authored records require a non-empty justification");
  }

  const converter = value.converter;
  if (!isRecord(converter)) {
    errors.push("converter: must be an object with name and version");
  } else {
    if (!isNonEmptyString(converter.name)) errors.push("converter.name: must be a non-empty string");
    if (!isNonEmptyString(converter.version)) errors.push("converter.version: must be a non-empty string");
  }

  const source = value.source;
  if (!isRecord(source)) {
    errors.push("source: must be an object with path and sha256");
  } else {
    if (!isNonEmptyString(source.path)) errors.push("source.path: must be a non-empty string");
    if (!isNonEmptyString(source.sha256)) errors.push("source.sha256: must be a non-empty string");
  }

  const phase1 = value.phase1;
  if (!isRecord(phase1)) {
    errors.push("phase1: must be an object with page and fidelity");
  } else {
    if (!isPositiveInt(phase1.page)) errors.push("phase1.page: must be a positive integer");
    const fidelity = phase1.fidelity;
    if (!isNumberInRange(fidelity, 0, 100)) {
      errors.push("phase1.fidelity: must be a number from 0 to 100");
    } else if (fidelity < PHASE1_FIDELITY_FLOOR) {
      errors.push(`phase1.fidelity: Phase-1 trial gate requires at least ${PHASE1_FIDELITY_FLOOR}% (got ${fidelity})`);
    }
  }

  const readingOrder = value.reading_order;
  if (!isRecord(readingOrder)) {
    errors.push("reading_order: must be an object with score and metric");
  } else {
    if (typeof readingOrder.score !== "number" || !Number.isFinite(readingOrder.score)) {
      errors.push("reading_order.score: must be a finite number");
    }
    if (!isNonEmptyString(readingOrder.metric)) errors.push("reading_order.metric: must be a non-empty string");
  }

  const ocr = value.ocr;
  if (!isRecord(ocr)) {
    errors.push("ocr: must be an object with used, confidence, and mean_chars_per_page");
  } else {
    if (typeof ocr.used !== "boolean") errors.push("ocr.used: must be a boolean");
    if (ocr.confidence !== null && !isNumberInRange(ocr.confidence, 0, 100)) {
      errors.push("ocr.confidence: must be null or a number from 0 to 100");
    }
    if (ocr.used === true && typeof ocr.confidence !== "number") {
      errors.push("ocr.confidence: required when ocr.used is true");
    }
    if (
      typeof ocr.mean_chars_per_page !== "number" ||
      !Number.isFinite(ocr.mean_chars_per_page) ||
      ocr.mean_chars_per_page < 0
    ) {
      errors.push("ocr.mean_chars_per_page: must be a non-negative number");
    }
    if (ocr.used === false && ocr.confidence !== null) {
      errors.push("ocr.confidence: must be null when ocr.used is false — fix: set ocr.confidence to null or record ocr.used: true with a 0-100 confidence");
    }
    if (
      typeof ocr.mean_chars_per_page === "number" &&
      Number.isFinite(ocr.mean_chars_per_page) &&
      ocr.mean_chars_per_page < SCAN_CHAR_FLOOR &&
      ocr.used !== true
    ) {
      errors.push(`ocr.used: mean_chars_per_page ${ocr.mean_chars_per_page} is below the ${SCAN_CHAR_FLOOR}-character scan floor — fix: run OCR and record ocr.used: true with a 0-100 confidence`);
    }
  }

  let sampleHasTrial = false;
  let sampleHasContentType = false;
  const sampledContentTypes = new Set<string>();
  if (!Array.isArray(value.pages)) {
    errors.push("pages: must be a non-empty array");
  } else if (value.pages.length === 0) {
    errors.push("pages: must be a non-empty array");
  } else {
    value.pages.forEach((row, index) => {
      const label = `pages[${index}]`;
      if (!isRecord(row)) {
        errors.push(`${label}: must be an object`);
        return;
      }
      if (!isPositiveInt(row.page)) errors.push(`${label}.page: must be a positive integer`);
      const contentType = typeof row.content_type === "string" ? row.content_type.trim().toLowerCase() : "";
      if (!isNonEmptyString(row.content_type)) errors.push(`${label}.content_type: must be a non-empty string`);
      else if (contentType === "phase-1 trial") sampleHasTrial = true;
      else {
        sampleHasContentType = true;
        sampledContentTypes.add(contentType);
      }
      const fidelity = row.fidelity;
      if (!isNumberInRange(fidelity, 0, 100)) {
        errors.push(`${label}.fidelity: must be a number from 0 to 100`);
      } else {
        const isTrial = contentType === "phase-1 trial";
        const floor = isTrial ? PHASE1_FIDELITY_FLOOR : CONTENT_FIDELITY_FLOOR;
        if (fidelity < floor) {
          errors.push(`${label}.fidelity: content-fidelity rate requires at least ${floor}% (got ${fidelity})`);
        }
      }
      if (!Array.isArray(row.artifacts) || row.artifacts.some((item) => typeof item !== "string")) {
        errors.push(`${label}.artifacts: must be an array of strings`);
      }
      checkDisposition(row.disposition, `${label}.disposition`, PAGE_DISPOSITIONS, errors);
    });
    if (!sampleHasTrial) errors.push("pages: must include a phase-1 trial row");
    if (!sampleHasContentType) errors.push("pages: must include at least one representative content-type sample row");
  }

  if (value.diagnostics !== undefined) {
    const diagnostics = value.diagnostics;
    if (!isRecord(diagnostics)) {
      errors.push("diagnostics: must be an object when present");
    } else {
      if (
        !Array.isArray(diagnostics.excluded_pages) ||
        diagnostics.excluded_pages.some((page) => !isPositiveInt(page))
      ) {
        errors.push("diagnostics.excluded_pages: must be an array of positive integers");
      }
      if (!Array.isArray(diagnostics.pages)) {
        errors.push("diagnostics.pages: must be an array");
      } else {
        diagnostics.pages.forEach((row, index) => {
          const label = `diagnostics.pages[${index}]`;
          if (!isRecord(row)) {
            errors.push(`${label}: must be an object`);
            return;
          }
          if (!isPositiveInt(row.page)) errors.push(`${label}.page: must be a positive integer`);
          if (!isNonEmptyString(row.content_type)) errors.push(`${label}.content_type: must be a non-empty string`);
          if (!isNumberInRange(row.fidelity, 0, 100)) {
            errors.push(`${label}.fidelity: must be a number from 0 to 100`);
          }
          if (!isNumberInRange(row.prose_fidelity, 0, 100)) {
            errors.push(`${label}.prose_fidelity: must be a number from 0 to 100`);
          }
          if (row.table_fidelity !== null && !isNumberInRange(row.table_fidelity, 0, 100)) {
            errors.push(`${label}.table_fidelity: must be null or a number from 0 to 100`);
          }
          if (!Array.isArray(row.artifacts) || row.artifacts.some((item) => typeof item !== "string")) {
            errors.push(`${label}.artifacts: must be an array of strings`);
          }
          checkDisposition(row.disposition, `${label}.disposition`, PAGE_DISPOSITIONS, errors);
          if (typeof row.content_type === "string" && !sampledContentTypes.has(row.content_type.trim().toLowerCase())) {
            errors.push(
              `pages: missing representative sample row for content type '${row.content_type}'`,
            );
          }
        });
      }
    }
  }

  if (!Array.isArray(value.artifacts)) {
    errors.push("artifacts: must be an array");
  } else {
    value.artifacts.forEach((row, index) => {
      const label = `artifacts[${index}]`;
      if (!isRecord(row)) {
        errors.push(`${label}: must be an object`);
        return;
      }
      if (!isPositiveInt(row.page)) errors.push(`${label}.page: must be a positive integer`);
      if (!isNonEmptyString(row.kind)) errors.push(`${label}.kind: must be a non-empty string`);
      if (typeof row.description !== "string") errors.push(`${label}.description: must be a string`);
      checkDisposition(row.disposition, `${label}.disposition`, ARTIFACT_DISPOSITIONS, errors);
    });
  }

  const cross = value.cross_converter;
  if (!isRecord(cross)) {
    errors.push("cross_converter: must be an object with comparisons and single_converter_justification");
  } else {
    const single = cross.single_converter_justification;
    const comparisons = cross.comparisons;
    if (typeof single !== "string") {
      errors.push("cross_converter.single_converter_justification: must be a string");
    }
    if (!Array.isArray(comparisons)) {
      errors.push("cross_converter.comparisons: must be an array");
    } else {
      if (comparisons.length === 0 && (typeof single !== "string" || single.trim().length === 0)) {
        errors.push(
          "cross_converter.comparisons: must be non-empty unless single_converter_justification is provided",
        );
      }
      comparisons.forEach((row, index) => {
        const label = `cross_converter.comparisons[${index}]`;
        if (!isRecord(row)) {
          errors.push(`${label}: must be an object`);
          return;
        }
        if (!isPositiveInt(row.page)) errors.push(`${label}.page: must be a positive integer`);
        if (!isNonEmptyString(row.converter)) errors.push(`${label}.converter: must be a non-empty string`);
        if (
          typeof row.disagreements !== "number" ||
          !Number.isInteger(row.disagreements) ||
          row.disagreements < 0
        ) {
          errors.push(`${label}.disagreements: must be a non-negative integer`);
        }
        checkDisposition(row.disposition, `${label}.disposition`, COMPARISON_DISPOSITIONS, errors);
        if (typeof row.disagreements === "number" && row.disagreements > 0 && row.disposition === "none") {
          errors.push(`${label}.disposition: disagreements require a fixed/waived/resolved disposition`);
        }
      });
    }
  }

  return errors;
}

export interface ConversionCheck {
  label: string;
  ok: boolean;
}

export interface DecisionsFallbackResult {
  selected: boolean;
  checks: ConversionCheck[];
}

function extractSection(text: string, marker: string): string {
  const start = text.indexOf(marker);
  if (start === -1) return "";
  const rest = text.slice(start + marker.length);
  const next = rest.match(/<!-- @section /);
  return next && next.index !== undefined ? rest.slice(0, next.index) : rest;
}

interface G5TableRow {
  page: string;
  contentType: string;
  fidelity: number | null;
  artifacts: string;
  disposition: string;
}

interface G5TableParse {
  found: boolean;
  rows: G5TableRow[];
  malformed: string[];
}

function parseG5Table(text: string): G5TableParse {
  const lines = text.split("\n");
  const expectedHeader = ["page", "content type", "fidelity %", "artifacts", "disposition"];
  let headerIndex = -1;
  for (let index = 0; index < lines.length; index++) {
    const cells = splitPipeCells(lines[index]!);
    if (
      cells.length >= 5 &&
      expectedHeader.every((header, cellIndex) => cells[cellIndex]!.trim().toLowerCase() === header)
    ) {
      headerIndex = index;
      break;
    }
  }
  if (headerIndex === -1) return { found: false, rows: [], malformed: [] };
  const rows: G5TableRow[] = [];
  const malformed: string[] = [];
  for (let index = headerIndex + 1; index < lines.length; index++) {
    const line = lines[index]!;
    if (!line.trim().startsWith("|")) break;
    const cells = splitPipeCells(line);
    if (cells.length === 0 || isSeparatorCells(cells)) continue;
    if (cells.length < 5) {
      malformed.push(line.trim());
      continue;
    }
    const fidelityText = cells[2]!.replace(/%/g, "").trim();
    const fidelity = Number.parseFloat(fidelityText);
    rows.push({
      page: cells[0]!.trim(),
      contentType: cells[1]!.trim(),
      fidelity: Number.isFinite(fidelity) ? fidelity : null,
      artifacts: cells[3]!.trim(),
      disposition: cells[4]!.trim(),
    });
  }
  return { found: true, rows, malformed };
}

function fallbackDisposition(cell: string): string {
  const normalized = cell.trim().toLowerCase();
  if (normalized === "" || normalized === "—" || normalized === "–" || normalized === "-" || normalized === "none") {
    return "none";
  }
  return normalized;
}

export function evaluateDecisionsFallback(text: string): DecisionsFallbackResult {
  const versions = extractSection(text, "<!-- @section versions -->");
  const waivers = extractSection(text, "<!-- @section waivers -->");
  const converterPin = /converter/i.test(versions);
  const dispositions = /\bdisposition\b/i.test(waivers) && /\b(fixed|waived|pending)\b/i.test(waivers);
  const table = parseG5Table(text);
  const selected = converterPin || dispositions || table.found;
  if (!selected) return { selected: false, checks: [] };

  const trialRows = table.rows.filter((row) => row.contentType.trim().toLowerCase() === "phase-1 trial");
  const contentRows = table.rows.filter((row) => row.contentType.trim().toLowerCase() !== "phase-1 trial");
  const invalidDisposition = table.rows.some((row) => {
    const disposition = fallbackDisposition(row.disposition);
    return !["none", "fixed", "waived"].includes(disposition);
  });
  const pendingInTable = table.rows.some((row) => fallbackDisposition(row.disposition) === "pending");
  const pendingInWaivers = /\bpending\b/i.test(waivers);
  const justificationLine = text.split("\n").some((line) => /^\s*Justification\s*:\s*\S/i.test(line));
  const crossLines = text.split("\n").filter((line) => /cross[- ]?converter/i.test(line));
  const crossLine = crossLines.length > 0 || /\[single-converter\]/i.test(text);
  const unresolvedCrossLine = crossLines.find((line) => {
    const match = line.match(/(\d+)\s+disagreements?/i);
    if (!match) return false;
    if (Number(match[1]) <= 0) return false;
    return !/\b(?:fixed|waived|resolved)\b/i.test(line);
  });
  const readingOrder = text.split("\n").some((line) => /reading[- ]?order/i.test(line));

  const checks: ConversionCheck[] = [
    { label: "converter + version pinned in DECISIONS.md (2)", ok: converterPin },
    { label: "artifact dispositions recorded in DECISIONS.md (5)", ok: dispositions },
    {
      label: "per-content-type fidelity recorded as a G.5 table",
      ok: table.found && table.malformed.length === 0 && table.rows.length > 0,
    },
    { label: "phase-1 trial row present in G.5 table", ok: trialRows.length > 0 },
    {
      label: "content-fidelity rate ≥ 90% (Phase 2)",
      ok:
        table.found &&
        table.malformed.length === 0 &&
        contentRows.length > 0 &&
        contentRows.every((row) => row.fidelity !== null && row.fidelity >= CONTENT_FIDELITY_FLOOR),
    },
    {
      label: "Phase-1 trial gate ≥ 70%",
      ok:
        trialRows.length > 0 &&
        trialRows.every((row) => row.fidelity !== null && row.fidelity >= PHASE1_FIDELITY_FLOOR),
    },
    { label: "cross-converter verification recorded in DECISIONS.md (5)/(6)", ok: crossLine },
    {
      label: unresolvedCrossLine
        ? `cross-converter disagreements require a fixed/waived/resolved disposition: ${unresolvedCrossLine.trim()}`
        : "cross-converter disagreements carry a fixed/waived/resolved disposition",
      ok: unresolvedCrossLine === undefined,
    },
    { label: "Justification line recorded in DECISIONS.md (G.5)", ok: justificationLine },
    { label: "reading-order metric recorded separately (G.2)", ok: readingOrder },
    {
      label: "G.5 table dispositions are fixed/waived/none with no pending",
      ok: table.found && !invalidDisposition && !pendingInTable && table.malformed.length === 0,
    },
    { label: "no pending artifact disposition", ok: !pendingInTable && !pendingInWaivers },
  ];
  return { selected: true, checks };
}
