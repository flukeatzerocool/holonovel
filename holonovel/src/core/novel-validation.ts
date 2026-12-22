// Pure Novel content validation (REQ-289f). No tool imports and no state
// mutation: callers validate a prospective vow description before writing it
// or an imported Novel payload before applying it. Persisted Novels are only
// reported read-only by manage_diagnostics (action: verify).

export interface NovelValidationFinding {
  class: "vow_milestone_count_mismatch";
  pointer: string;
  detail: string;
}

const MILESTONES_MARKER_RE = /milestones:/i;
const LIST_ITEM_RE = /^\s*(?:[-*•]|\d+[.)])\s+\S/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Count entries in an explicit `Milestones:` list, or return null when the
 * description carries no explicit list. Inline lists are semicolon-separated;
 * a marker line with an empty remainder scans contiguous bulleted or numbered
 * entries. Prose outside the explicit list is never parsed.
 */
export function countMilestoneListEntries(description: unknown): number | null {
  if (typeof description !== "string") return null;
  const match = MILESTONES_MARKER_RE.exec(description);
  if (!match) return null;
  const markerEnd = match.index + match[0].length;
  const lineEnd = description.indexOf("\n", markerEnd);
  const remainder = description.slice(markerEnd, lineEnd === -1 ? description.length : lineEnd).trim();
  if (remainder.length > 0) {
    if (!remainder.includes(";")) return null;
    return remainder.split(";").map((entry) => entry.trim()).filter((entry) => entry.length > 0).length;
  }
  const nextLineStart = lineEnd === -1 ? description.length : lineEnd + 1;
  const lines = description.slice(nextLineStart).split(/\r?\n/);
  let count = 0;
  for (const line of lines) {
    if (line.trim() === "") {
      if (count === 0) continue;
      break;
    }
    if (!LIST_ITEM_RE.test(line)) break;
    count++;
  }
  return count > 0 ? count : null;
}

/** Validate one vow's description against its `rank_track`. */
export function validateVowMilestones(vow: unknown, pointer?: string): NovelValidationFinding[] {
  if (!isPlainObject(vow)) return [];
  const name = vow.name;
  const rankTrack = vow.rank_track;
  if (typeof name !== "string" || name.trim() === "") return [];
  if (typeof rankTrack !== "number" || !Number.isFinite(rankTrack) || rankTrack <= 0) return [];
  const count = countMilestoneListEntries(vow.description);
  if (count === null || count === rankTrack) return [];
  const entryPointer = pointer ?? `vows[${JSON.stringify(name)}].description`;
  return [{
    class: "vow_milestone_count_mismatch",
    pointer: entryPointer,
    detail: `vow '${name}' description lists ${count} milestones but rank_track is ${rankTrack}`,
  }];
}

/** Validate a Novel-like payload's vow content (array form). */
export function validateNovelContent(input: unknown): NovelValidationFinding[] {
  if (!isPlainObject(input) || !Array.isArray(input.vows)) return [];
  const findings: NovelValidationFinding[] = [];
  for (const vow of input.vows) {
    findings.push(...validateVowMilestones(vow));
  }
  return findings;
}

export function formatNovelValidationFindings(findings: NovelValidationFinding[]): string {
  return findings.map((finding) => `${finding.pointer}: ${finding.detail}`).join("\n");
}
