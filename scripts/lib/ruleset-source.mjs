// ruleset-source.mjs — shared Markdown source heading parser, anchor
// derivation, legacy heading-path normalization, and REQ-315a search-omission
// record parser for the ruleset emitter, model gate, and coverage calculator.
//
// Pure: no filesystem access. Anchor derivation mirrors
// holonovel/src/core/anchors.ts; test-ruleset-gates pins parity.

const EXPLICIT_ID_RE = /\{#([^}]+)\}/;

// Mirror deriveAnchor from holonovel/src/core/anchors.ts without the explicit
// argument (inline `{#id}` takes precedence, duplicates append `-1`, `-2`, ...).
export function deriveSourceAnchor(heading, existing) {
  const raw = String(heading ?? "");
  const inlineId = raw.match(EXPLICIT_ID_RE)?.[1];
  if (inlineId) return inlineId;
  let text = raw
    .replace(/\*[^*]+\*/g, "")
    .replace(/(^|\s)_([^_\s][^_]*)_(?=\W|$)/g, "$1")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, "")
    .replace(/[\s\u00a0]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!text) text = "section";
  if (existing) {
    if (existing.has(text)) {
      let n = 1;
      while (existing.has(`${text}-${n}`)) n++;
      text = `${text}-${n}`;
    }
    existing.add(text);
  }
  return text;
}

export function stripExplicitHeadingId(heading) {
  return String(heading ?? "").replace(/\s*\{#[^}]+\}\s*/g, " ").replace(/\s+/g, " ").trim();
}

// Normalize an anchor, heading text, or legacy heading path (for example
// "Combat > Attack Roll") to the slug form used for coverage matching.
export function normalizeAnchorKey(value) {
  let text = String(value ?? "").trim();
  if (!text) return "";
  const inline = text.match(EXPLICIT_ID_RE);
  if (inline) return inline[1].trim().toLowerCase();
  if (text.includes(">")) text = text.split(">").pop().trim();
  if (/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(text) && text === text.toLowerCase()) return text;
  return deriveSourceAnchor(text);
}

// Parse ATX headings outside fenced code blocks. Each heading carries its
// cleaned text, collision-safe derived anchor, heading-path breadcrumb, depth,
// and 1-based source line.
export function parseMarkdownHeadings(markdown) {
  const headings = [];
  const existing = new Set();
  const stack = [];
  let inFence = false;
  const lines = String(markdown ?? "").split("\n");
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!match) continue;
    const rawHeading = match[2].trim();
    if (!rawHeading) continue;
    const depth = match[1].length;
    const text = stripExplicitHeadingId(rawHeading) || rawHeading;
    const anchor = deriveSourceAnchor(rawHeading, existing);
    while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
    const path = [...stack.map((entry) => entry.text), text].join(" > ");
    stack.push({ depth, text });
    headings.push({ line: index + 1, depth, text, anchor, raw_heading: rawHeading, path });
  }
  return headings;
}

// Body text directly under a heading, up to the next heading of any depth.
export function headingContent(markdown, headings, index) {
  const heading = headings[index];
  if (!heading) return "";
  const lines = String(markdown ?? "").split("\n");
  const start = heading.line;
  const end = index + 1 < headings.length ? headings[index + 1].line - 1 : lines.length;
  const body = lines.slice(start, end)
    .filter((line) => !/^\s*(?:```|~~~)/.test(line))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return body || heading.text;
}

// REQ-315a — parse durable-parts DECISIONS.md search-omission records:
//   - Search omission: <heading or anchor> — <justification>
// A matching rule with no justification returns an entry with an empty reason
// so the emitter can refuse naming the heading.
export function parseSearchOmissions(text) {
  const omissions = [];
  for (const line of String(text ?? "").split("\n")) {
    const match = line.match(/^\s*[-*]\s*(?:search[-\s]?omission|omitted heading|omitted section)\s*:\s*(.+)$/i);
    if (!match) continue;
    const body = match[1].trim();
    const split = body.match(/^(.*?)\s*(?:—|–|\s--\s|\s-\s)\s*(.*)$/);
    const rawHeading = (split ? split[1] : body).trim();
    const reason = (split ? split[2] : "").trim();
    if (!rawHeading) continue;
    omissions.push({
      heading: stripExplicitHeadingId(rawHeading),
      anchor: normalizeAnchorKey(rawHeading),
      reason,
    });
  }
  return omissions;
}

// 1-based inclusive line range for a heading's content block, trimming trailing
// blank lines before the next heading.
export function headingLineRange(markdown, headings, index) {
  const heading = headings[index];
  if (!heading) return null;
  const lines = String(markdown ?? "").split("\n");
  const start = heading.line;
  let end = index + 1 < headings.length ? headings[index + 1].line - 1 : lines.length;
  while (end > start && lines[end - 1].trim() === "") end--;
  return `${start}-${end}`;
}

// Shared Markdown pipe-table parser. Each table records its heading context
// (null when the table is page-local preamble before any heading), headers,
// rows, line range, and consistency issues (a row whose cell count differs from
// the header). Table candidates exclude preamble and omitted-heading tables at
// the caller.
function splitPipeTableRow(line) {
  const trimmed = String(line ?? "").trim();
  if (!trimmed.includes("|")) return null;
  const parts = trimmed.split("|").map((cell) => cell.trim());
  if (parts[0] === "") parts.shift();
  if (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();
  return parts.length >= 2 ? parts : null;
}

function isMarkdownSeparatorRow(cells) {
  return Boolean(cells) && cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, "")));
}

export function parseMarkdownTables(markdown) {
  const lines = String(markdown ?? "").split("\n");
  const headings = parseMarkdownHeadings(markdown);
  const tables = [];
  let headingIndex = -1;
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    while (headingIndex + 1 < headings.length && headings[headingIndex + 1].line <= i + 1) {
      headingIndex++;
    }
    const header = splitPipeTableRow(line);
    if (!header) continue;
    const separator = splitPipeTableRow(lines[i + 1] ?? "");
    if (!separator || !isMarkdownSeparatorRow(separator)) continue;
    const rows = [];
    let j = i + 2;
    while (j < lines.length) {
      if (/^\s*(?:```|~~~)/.test(lines[j])) break;
      const row = splitPipeTableRow(lines[j]);
      if (!row || isMarkdownSeparatorRow(row)) break;
      rows.push(row);
      j++;
    }
    const columns = header.length;
    const issues = [];
    for (let r = 0; r < rows.length; r++) {
      if (rows[r].length !== columns) {
        issues.push(`row ${r + 1} has ${rows[r].length} column(s), expected ${columns}`);
      }
    }
    const heading = headingIndex >= 0 ? headings[headingIndex] : null;
    tables.push({
      start_line: i + 1,
      end_line: j,
      headers: header,
      rows,
      columns,
      heading: heading
        ? { text: heading.text, anchor: heading.anchor, depth: heading.depth, path: heading.path, line: heading.line }
        : null,
      consistent: issues.length === 0,
      issues,
    });
    i = j - 1;
  }
  return tables;
}
