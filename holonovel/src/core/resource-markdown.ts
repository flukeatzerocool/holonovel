/**
 * resource-markdown.ts — the REQ-022b resource render. [library]
 *
 * `resources/read` returns Markdown with a small source header (REQ-022b,
 * Appendix D). A handler that produces a structured payload is rendered as a
 * deterministic Markdown document; the exact payload stays available through
 * the output-format catalog's `json` selector (`?format=json`, REQ-425a).
 *
 * Pure: no state, registry, filesystem, or clock access.
 */

const MAX_DEPTH = 4;

/** The source header line. */
export function sourceHeader(uri: string): string {
  return `> **Source:** \`${uri}\``;
}

/**
 * Insert the source header. A leading ATX H1 or a status token (`[ERROR]`, …)
 * keeps the first line authoritative and the header lands on line 2; otherwise
 * the header is the first line and the body follows.
 */
export function insertSourceHeader(text: string, uri: string): string {
  const header = sourceHeader(uri);
  const newline = text.indexOf("\n");
  const first = newline >= 0 ? text.slice(0, newline) : text;
  const rest = newline >= 0 ? text.slice(newline + 1).replace(/^\n+/, "") : "";
  if (/^#\s/.test(first) || /^\[[A-Z_]+\]/.test(first)) {
    return rest === "" ? `${first}\n${header}` : `${first}\n${header}\n\n${rest}`;
  }
  return text === "" ? header : `${header}\n\n${text}`;
}

function scalarText(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return value.replace(/\r?\n/g, " ");
  return String(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonFence(value: unknown): string {
  return ["```json", JSON.stringify(value, null, 2), "```"].join("\n");
}

function renderArray(items: unknown[], depth: number): string {
  if (items.length === 0) return "_Empty list._";
  if (items.every((item) => !isPlainRecord(item) && !Array.isArray(item))) {
    return items.map((item) => `- ${scalarText(item)}`).join("\n");
  }
  return items
    .map((item) => {
      if (isPlainRecord(item)) {
        if (depth >= MAX_DEPTH) return `- ${JSON.stringify(item)}`;
        return renderObject(item, depth + 1)
          .split("\n")
          .map((line, i) => (i === 0 ? `- ${line}` : `  ${line}`))
          .join("\n");
      }
      if (Array.isArray(item)) return `- ${renderArray(item, depth + 1).replace(/\n/g, "\n  ")}`;
      return `- ${scalarText(item)}`;
    })
    .join("\n");
}

function renderObject(obj: Record<string, unknown>, depth: number): string {
  if (depth >= MAX_DEPTH) return jsonFence(obj);
  const entries = Object.entries(obj);
  if (entries.length === 0) return "_Empty object._";
  const lines: string[] = [];
  for (const [key, value] of entries) {
    if (isPlainRecord(value)) {
      lines.push(`### ${key}`, "", renderObject(value, depth + 1), "");
    } else if (Array.isArray(value)) {
      lines.push(`**${key}:**`, "", renderArray(value, depth + 1), "");
    } else {
      lines.push(`**${key}:** ${scalarText(value)}`);
    }
  }
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}

/**
 * Render a JSON value as Markdown. Primitives inline; objects as `**key:**`
 * lines with nested objects as `### key` sections; scalar arrays as bullets;
 * object arrays as bullet blocks. Insertion order is preserved, and a value
 * nested past the depth cap falls back to a fenced JSON block, verbatim.
 */
export function jsonToMarkdown(value: unknown): string {
  if (isPlainRecord(value)) return renderObject(value, 0);
  if (Array.isArray(value)) return renderArray(value, 0);
  return scalarText(value);
}
