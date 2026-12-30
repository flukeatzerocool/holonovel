// REQ-194 — deterministic anchor derivation. Anchors are derived from heading
// text: lowercase, strip `[\p{P}\p{S}]`, collapse whitespace/hyphen runs to a
// single hyphen, trim leading/trailing hyphens. Explicit `{#id}` takes
// precedence; role-scoping markers (`*Keeper only*`, `*Player only*`) are
// stripped before derivation; duplicate anchors within a file append `-1`,
// `-2`, … per GFM convention. CJK and non-ASCII word characters are preserved.
// Re-deriving the same source reproduces identical anchors (determinism).

export function deriveAnchor(
  heading: string,
  explicitId?: string,
  existing?: Set<string>,
): string {
  // Explicit `{#id}` takes precedence over derived anchors (REQ-194a).
  const inlineId = String(heading).match(/\{#([^}]+)\}/)?.[1];
  if (explicitId) return explicitId;
  if (inlineId) return inlineId;
  let text = heading
    .replace(/\*[^*]+\*/g, "")
    // REQ-194 / §7.1 — an underscore role marker (`_GM only_`) is emphasis, not
    // an identifier. The opening boundary (start or whitespace) keeps a mid-token
    // underscore — `set_active_state` — untouched, so no existing anchor moves;
    // the closing lookahead accepts any non-word character so a comma after the
    // marker strips exactly as a space does.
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

// REQ-061/REQ-280 — canonical source anchor id used in citation labels and
// lookup joins. An already-derived slug is preserved (hyphens intact); a legacy
// heading path or heading text is derived via deriveAnchor.
export function sourceAnchorId(value: string): string {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const inlineId = text.match(/\{#([^}]+)\}/)?.[1];
  if (inlineId) return inlineId.trim();
  if (/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(text) && text === text.toLowerCase()) return text;
  return deriveAnchor(text);
}
