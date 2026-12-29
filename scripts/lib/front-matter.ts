// front-matter.ts — bounded colophon/front-matter classifier (REQ-562).
//
// The Convert workflow (§6.2) must not carry front matter into Discovery. This
// helper is the shared, tested predicate: conversion/extraction tooling imports
// it so the exclusion is one implementation, not per-pipeline regexes. Matching
// is anchored to heading labels and bounded to the leading front-matter zone so
// body rules pages that contain a CREDITS field or heading are kept.

export interface FrontMatterTocItem {
  level: number;
  title: string;
  page: number;
}

export interface FrontMatterLine {
  text: string;
  heading: boolean;
}

export interface FrontMatterPageInput {
  page: number;
  lines: FrontMatterLine[];
}

export interface FrontMatterExclusion {
  page: number;
  wholePage: boolean;
  prefixEnd: number;
  reason: string;
}

export interface FrontMatterZone {
  exclusions: Map<number, FrontMatterExclusion>;
  firstBodyPage: number | null;
}

// Role/surname stems match as prefixes (no trailing \b) so "Acknowledgments",
// "Illustrator", and "Editorial" classify; concrete nouns that would collide
// with ruleset vocabulary (e.g. "cover fire") are omitted. Matching is anchored
// at the start of the heading so a body heading like "Combat Credits" is kept.
const COLOPHON_LABEL =
  /^(?:credits?|editorial|editors?|artists?|typography|printing|printed|edition|copyright|©|dedication|acknowledg(?:e)?ments?|illustrat(?:or|ion|ions|ed)?|writer|designer|layout|isbn|staff|palladium books|siembieda|marciniszyn|wujcik|vancleave|title page|cover)\b/i;
const COLOPHON_QUALIFIED =
  /^(?:chief|senior|lead|associate|assistant|managing|executive|contributing|special|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+(?:st|nd|rd|th))\s+(?:editor|artist|typography|printing|edition|credits?|dedication|acknowledg(?:e)?ments?|illustrat(?:or|ion|ions|ed)?|writer|designer|layout|staff)\b/i;
const LEGAL_LINE = /\b(?:isbn|copyright)\b/i;
const TOC_HEADING = /^(?:table of contents|contents|toc)\b/i;

function normalizeHeading(heading: string): string {
  return String(heading)
    .replace(/[*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a heading is a front-matter or colophon label and MUST NOT be
 *  indexed as ruleset content when it appears inside the front-matter zone. */
export function isColophonHeading(heading: string): boolean {
  const text = normalizeHeading(heading);
  if (!text) return false;
  if (COLOPHON_LABEL.test(text) || COLOPHON_QUALIFIED.test(text)) return true;
  return LEGAL_LINE.test(text) && text.length <= 120;
}

export function isTocHeading(heading: string): boolean {
  return TOC_HEADING.test(normalizeHeading(heading));
}

export function isFrontMatterHeading(heading: string): boolean {
  return isColophonHeading(heading) || isTocHeading(heading);
}

function isColophonContentLine(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (trimmed.length > 120) return false;
  if (isColophonHeading(trimmed)) return true;
  return /^(?:all rights reserved|printed in|©)/i.test(trimmed) || /^\d{4}\b/.test(trimmed);
}

/**
 * Classify leading front-matter exclusions for a document. TOC bookmarks define
 * the first-chapter boundary when available; otherwise the first non-front-
 * matter heading does. Pages before the boundary are excluded whole, the first
 * body page may have a front-matter prefix excluded, and later pages are never
 * excluded so a body rules page headed CREDITS is kept.
 */
export function classifyFrontMatterZone(
  pages: FrontMatterPageInput[],
  toc: FrontMatterTocItem[] = [],
): FrontMatterZone {
  const exclusions = new Map<number, FrontMatterExclusion>();
  const tocBody = [...toc]
    .filter((item) => item.page > 0 && !isFrontMatterHeading(item.title))
    .sort((a, b) => a.page - b.page || a.level - b.level)[0];
  if (tocBody) {
    for (const page of pages) {
      if (page.page < tocBody.page) {
        exclusions.set(page.page, {
          page: page.page,
          wholePage: true,
          prefixEnd: page.lines.length,
          reason: `before first chapter (page ${tocBody.page})`,
        });
      }
    }
    return { exclusions, firstBodyPage: tocBody.page };
  }

  const firstBodyHeadingPage =
    pages.find((page) =>
      page.lines.some((line) => line.heading && !isFrontMatterHeading(line.text)),
    )?.page ?? null;

  for (const page of pages) {
    if (firstBodyHeadingPage !== null && page.page < firstBodyHeadingPage) {
      if (page.lines.some((line) => line.heading && isFrontMatterHeading(line.text))) {
        exclusions.set(page.page, {
          page: page.page,
          wholePage: true,
          prefixEnd: page.lines.length,
          reason: "leading front-matter page",
        });
      }
      continue;
    }
    if (firstBodyHeadingPage !== null && page.page === firstBodyHeadingPage) {
      const firstBodyIndex = page.lines.findIndex(
        (line) => line.heading && !isFrontMatterHeading(line.text),
      );
      const hasFrontMatterPrefix =
        firstBodyIndex > 0 &&
        page.lines
          .slice(0, firstBodyIndex)
          .some((line) => line.heading && isFrontMatterHeading(line.text));
      if (hasFrontMatterPrefix) {
        exclusions.set(page.page, {
          page: page.page,
          wholePage: false,
          prefixEnd: firstBodyIndex,
          reason: "front-matter prefix on first body page",
        });
      }
      continue;
    }
    if (firstBodyHeadingPage !== null) continue;

    const firstHeading = page.lines.find((line) => line.heading);
    if (!firstHeading || !isFrontMatterHeading(firstHeading.text)) continue;
    if (page.lines.every((line) => (line.heading ? isFrontMatterHeading(line.text) : isColophonContentLine(line.text)))) {
      exclusions.set(page.page, {
        page: page.page,
        wholePage: true,
        prefixEnd: page.lines.length,
        reason: "colophon page",
      });
    }
  }

  return { exclusions, firstBodyPage: firstBodyHeadingPage };
}
