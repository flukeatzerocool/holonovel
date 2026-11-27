// roadmap.ts — shared ROADMAP.md section parser (library module).
//
// Role: library. One boundary rule for both consumers: `splitRoadmap`
// recognizes `##` headings outside HTML comments and fenced blocks, and
// `gateSections` / `parseRoadmap` both consume that list. The gate view keeps
// the admission-rule scan (a `###` ends a section's scanned content); the
// export view hashes the raw section, including comments, fences, and
// subheadings. Exit codes: not an entry point.

import { createHash } from "node:crypto";

export type Priority = "P0" | "P1" | "P2" | "P3";

export interface GateBullet {
  line: number;
  text: string;
}

export interface GateSection {
  title: string;
  line: number;
  body: string[];
  bullets: GateBullet[];
  triggers: number[];
  sha256: string;
}

export interface RawSection {
  title: string;
  line: number;
  lines: string[];
}

export interface RoadmapSection {
  title: string;
  key: string;
  priority: Priority;
  prioritySource: "suffix" | "default";
  trigger: string;
  bullets: string[];
  sha256: string;
  line: number;
}

const HEADING = /^##\s+(.+?)\s*$/;
const PRIORITY = /\((P[0-3])\)\s*$/;
const HEADING_STOP = /^#{1,6}\s+/;

/** Split `##` sections, retaining every raw line (comments and fences too). */
export function splitRoadmap(text: string): RawSection[] {
  const lines = text.split(/\r?\n/);
  const sections: RawSection[] = [];
  let current: RawSection | null = null;
  let inComment = false;
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (inComment) {
      current?.lines.push(line);
      if (line.includes("-->")) inComment = false;
      continue;
    }
    if (line.trimStart().startsWith("<!--")) {
      current?.lines.push(line);
      if (!line.includes("-->")) inComment = true;
      continue;
    }
    if (line.trimStart().startsWith("```")) {
      current?.lines.push(line);
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      current?.lines.push(line);
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      current = { title: heading[1] ?? "", line: i + 1, lines: [line] };
      sections.push(current);
      continue;
    }
    current?.lines.push(line);
  }

  return sections;
}

/** SHA-256 of the raw section: trailing blanks removed, one newline appended. */
export function hashSection(lines: string[]): string {
  const copy = [...lines];
  while (copy.length > 0 && (copy[copy.length - 1] ?? "").trim() === "") copy.pop();
  return createHash("sha256").update(`${copy.join("\n")}\n`).digest("hex");
}

/**
 * The gate's view: preserves the admission-rule scan. A `#`/`###` heading ends
 * the scanned content (so late bullets cannot satisfy the rule), comments and
 * fences are skipped, and bullet continuations are folded into the bullet.
 */
export function gateSections(text: string): GateSection[] {
  return splitRoadmap(text).map((raw) => {
    const section: GateSection = {
      title: raw.title,
      line: raw.line,
      body: [],
      bullets: [],
      triggers: [],
      sha256: hashSection(raw.lines),
    };
    let stopped = false;
    let inComment = false;
    let inFence = false;

    for (let i = 1; i < raw.lines.length; i++) {
      const line = raw.lines[i] ?? "";
      if (stopped) continue;
      if (inComment) {
        if (line.includes("-->")) inComment = false;
        continue;
      }
      if (line.trimStart().startsWith("<!--")) {
        if (!line.includes("-->")) inComment = true;
        continue;
      }
      if (line.trimStart().startsWith("```")) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      if (HEADING_STOP.test(line)) {
        stopped = true;
        continue;
      }
      if (line.trim() !== "") section.body.push(line);
      if (/^-\s+\S/.test(line)) {
        section.bullets.push({ line: raw.line + i, text: line });
      } else if (/^\s{2,}\S/.test(line) && section.bullets.length > 0) {
        const last = section.bullets[section.bullets.length - 1]!;
        last.text += `\n${line}`;
      }
      if (/^\*\*Trigger:\*\*\s+\S/.test(line)) section.triggers.push(raw.line + i);
    }

    return section;
  });
}

/** The export view. `Non-goals` is returned out of band, never in `sections`. */
export function parseRoadmap(text: string): {
  sections: RoadmapSection[];
  nonGoals: RoadmapSection | null;
} {
  const gate = new Map(gateSections(text).map((section) => [section.line, section]));
  const sections: RoadmapSection[] = [];
  let nonGoals: RoadmapSection | null = null;

  for (const raw of splitRoadmap(text)) {
    const section = toSection(raw, gate.get(raw.line));
    if (raw.title === "Non-goals") nonGoals = section;
    else sections.push(section);
  }

  return { sections, nonGoals };
}

function toSection(raw: RawSection, gate: GateSection | undefined): RoadmapSection {
  const suffix = PRIORITY.exec(raw.title);
  const priority = (suffix?.[1] as Priority | undefined) ?? "P2";
  return {
    title: raw.title,
    key: raw.title.replace(/\s*\((P[0-3])\)\s*$/, ""),
    priority,
    prioritySource: suffix ? "suffix" : "default",
    trigger: extractTrigger(raw.lines),
    bullets: gate?.bullets.map((bullet) => bullet.text) ?? [],
    sha256: gate?.sha256 ?? hashSection(raw.lines),
    line: raw.line,
  };
}

function extractTrigger(lines: string[]): string {
  for (let i = 1; i < lines.length; i++) {
    const match = /^\*\*Trigger:\*\*\s+(.+?)\s*$/.exec(lines[i] ?? "");
    if (!match) continue;
    const parts = [match[1] ?? ""];
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j] ?? "";
      if (next.trim() === "") break;
      if (/^-\s+\S/.test(next)) break;
      if (HEADING_STOP.test(next)) break;
      parts.push(next.trim());
    }
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }
  return "";
}
