// Type declarations for ruleset-source.mjs shared source helpers.

export interface ParsedHeading {
  line: number;
  depth: number;
  text: string;
  anchor: string;
  raw_heading: string;
  path: string;
}

export interface SearchOmissionRecord {
  heading: string;
  anchor: string;
  reason: string;
}

export function deriveSourceAnchor(heading: string, existing?: Set<string>): string;
export function stripExplicitHeadingId(heading: string): string;
export function normalizeAnchorKey(value: string): string;
export function parseMarkdownHeadings(markdown: string): ParsedHeading[];
export function headingContent(markdown: string, headings: ParsedHeading[], index: number): string;
export function headingLineRange(markdown: string, headings: ParsedHeading[], index: number): string | null;
export function parseSearchOmissions(text: string): SearchOmissionRecord[];

export interface ParsedTable {
  start_line: number;
  end_line: number;
  headers: string[];
  rows: string[][];
  columns: number;
  heading: { text: string; anchor: string; depth: number; path: string; line: number } | null;
  consistent: boolean;
  issues: string[];
}

export function parseMarkdownTables(markdown: string): ParsedTable[];
