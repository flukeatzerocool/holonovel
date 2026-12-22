// Structured ending declarations — shared pure parser and validator
// (REQ-242e). Declarations live in the GM note key `endings` as a JSON array
// of `{id, requires}` entries over existing engine state: vow state/outcome,
// terminal story beats, inventory presence/absence, and countdown ticks.
// Prose `ending_contract` notes may only name flags backed by a declaration
// id. No engine state is read or mutated here.

export const ENDING_REQUIRES_KEYS = [
  "vows",
  "terminal_beat",
  "inventory_present",
  "inventory_absent",
  "countdowns",
] as const;

export const TERMINAL_BEATS = ["resolution", "denouement"] as const;

export type EndingFindingClass =
  | "ending_declaration_invalid"
  | "ending_contract_unbacked";

export interface EndingFinding {
  class: EndingFindingClass;
  pointer: string;
  detail: string;
  flag?: string;
}

export interface EndingDeclaration {
  id: string;
  requires: Record<string, unknown>;
}

export interface EndingDeclarationParseResult {
  declarations: EndingDeclaration[];
  findings: EndingFinding[];
}

const ENDINGS_BASE = 'notes["endings"].content';

function fold(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function invalid(pointer: string, detail: string): EndingFinding {
  return { class: "ending_declaration_invalid", pointer, detail };
}

function validateVows(value: unknown, pointer: string, findings: EndingFinding[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    findings.push(invalid(pointer, "vows must be a non-empty array of vow condition objects"));
    return;
  }
  value.forEach((entry, index) => {
    const entryPointer = `${pointer}[${index}]`;
    if (!isPlainObject(entry)) {
      findings.push(invalid(entryPointer, "vow condition must be an object"));
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!["name", "state", "outcome_contains"].includes(key)) {
        findings.push(invalid(`${entryPointer}.${key}`, `unsupported vow condition field '${key}'`));
      }
    }
    if (!isNonEmptyString(entry.name)) {
      findings.push(invalid(`${entryPointer}.name`, "vow condition requires a non-empty name"));
    }
    let hasCondition = false;
    if (entry.state !== undefined) {
      hasCondition = true;
      if (entry.state !== "resolved" && entry.state !== "forsaken") {
        findings.push(invalid(`${entryPointer}.state`, "vow state must be 'resolved' or 'forsaken'"));
      }
    }
    if (entry.outcome_contains !== undefined) {
      hasCondition = true;
      if (!isNonEmptyString(entry.outcome_contains)) {
        findings.push(invalid(`${entryPointer}.outcome_contains`, "outcome_contains must be a non-empty string"));
      }
    }
    if (!hasCondition) {
      findings.push(invalid(entryPointer, "vow condition requires state or outcome_contains"));
    }
  });
}

function validateTerminalBeat(value: unknown, pointer: string, findings: EndingFinding[]): void {
  const allowed = new Set<string>(TERMINAL_BEATS);
  if (typeof value === "string") {
    if (!allowed.has(value)) {
      findings.push(invalid(pointer, `terminal_beat must be one of: ${TERMINAL_BEATS.join(", ")}`));
    }
    return;
  }
  if (!Array.isArray(value) || value.length === 0) {
    findings.push(invalid(pointer, `terminal_beat must be a terminal beat string or non-empty array of them`));
    return;
  }
  value.forEach((beat, index) => {
    if (typeof beat !== "string" || !allowed.has(beat)) {
      findings.push(invalid(`${pointer}[${index}]`, `terminal beat must be one of: ${TERMINAL_BEATS.join(", ")}`));
    }
  });
}

function validateItemList(value: unknown, pointer: string, field: string, findings: EndingFinding[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    findings.push(invalid(pointer, `${field} must be a non-empty array of item names`));
    return;
  }
  value.forEach((item, index) => {
    if (!isNonEmptyString(item)) {
      findings.push(invalid(`${pointer}[${index}]`, `${field} entries must be non-empty item-name strings`));
    }
  });
}

function validateCountdowns(value: unknown, pointer: string, findings: EndingFinding[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    findings.push(invalid(pointer, "countdowns must be a non-empty array of countdown condition objects"));
    return;
  }
  const numericFields = ["ticks", "min_ticks", "max_ticks"] as const;
  value.forEach((entry, index) => {
    const entryPointer = `${pointer}[${index}]`;
    if (!isPlainObject(entry)) {
      findings.push(invalid(entryPointer, "countdown condition must be an object"));
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!["name", "present", ...numericFields].includes(key)) {
        findings.push(invalid(`${entryPointer}.${key}`, `unsupported countdown condition field '${key}'`));
      }
    }
    if (!isNonEmptyString(entry.name)) {
      findings.push(invalid(`${entryPointer}.name`, "countdown condition requires a non-empty name"));
    }
    let hasCondition = false;
    if (entry.present !== undefined) {
      hasCondition = true;
      if (typeof entry.present !== "boolean") {
        findings.push(invalid(`${entryPointer}.present`, "present must be a boolean"));
      }
    }
    for (const field of numericFields) {
      const raw = entry[field];
      if (raw === undefined) continue;
      hasCondition = true;
      if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0) {
        findings.push(invalid(`${entryPointer}.${field}`, `${field} must be a non-negative integer`));
      }
    }
    if (!hasCondition) {
      findings.push(invalid(entryPointer, "countdown condition requires at least one of present, ticks, min_ticks, or max_ticks"));
    }
  });
}

function validateRequires(value: unknown, pointer: string, findings: EndingFinding[]): void {
  if (!isPlainObject(value)) {
    findings.push(invalid(pointer, "requires must be a non-empty object"));
    return;
  }
  const keys = Object.keys(value);
  if (keys.length === 0) {
    findings.push(invalid(pointer, "requires must be a non-empty object"));
    return;
  }
  for (const key of keys) {
    const fieldPointer = `${pointer}.${key}`;
    if (!(ENDING_REQUIRES_KEYS as readonly string[]).includes(key)) {
      findings.push(invalid(fieldPointer, `unsupported requires field '${key}' (allowed: ${ENDING_REQUIRES_KEYS.join(", ")})`));
      continue;
    }
    const fieldValue = value[key];
    if (key === "vows") validateVows(fieldValue, fieldPointer, findings);
    else if (key === "terminal_beat") validateTerminalBeat(fieldValue, fieldPointer, findings);
    else if (key === "inventory_present") validateItemList(fieldValue, fieldPointer, "inventory_present", findings);
    else if (key === "inventory_absent") validateItemList(fieldValue, fieldPointer, "inventory_absent", findings);
    else if (key === "countdowns") validateCountdowns(fieldValue, fieldPointer, findings);
  }
}

/** Parse and validate one `endings` note content string. */
export function parseEndingDeclarations(content: unknown): EndingDeclarationParseResult {
  const declarations: EndingDeclaration[] = [];
  const findings: EndingFinding[] = [];
  if (typeof content !== "string") {
    findings.push(invalid(ENDINGS_BASE, "endings note content must be a JSON array string"));
    return { declarations, findings };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error: any) {
    findings.push(invalid(ENDINGS_BASE, `endings content is not valid JSON: ${error?.message ?? String(error)}`));
    return { declarations, findings };
  }
  if (!Array.isArray(parsed)) {
    findings.push(invalid(ENDINGS_BASE, "endings content must be a JSON array of {id, requires} entries"));
    return { declarations, findings };
  }
  const seenIds = new Set<string>();
  parsed.forEach((entry, index) => {
    const entryPointer = `${ENDINGS_BASE}[${index}]`;
    if (!isPlainObject(entry)) {
      findings.push(invalid(entryPointer, "ending declaration must be an object with id and requires"));
      return;
    }
    for (const key of Object.keys(entry)) {
      if (key !== "id" && key !== "requires") {
        findings.push(invalid(`${entryPointer}.${key}`, `unsupported ending declaration field '${key}'`));
      }
    }
    let validId: string | null = null;
    if (!isNonEmptyString(entry.id)) {
      findings.push(invalid(`${entryPointer}.id`, "ending declaration requires a non-empty id"));
    } else {
      const trimmed = entry.id.trim();
      const folded = fold(trimmed);
      if (seenIds.has(folded)) {
        findings.push(invalid(`${entryPointer}.id`, `duplicate ending declaration id '${trimmed}'`));
      } else {
        seenIds.add(folded);
        validId = trimmed;
      }
    }
    validateRequires(entry.requires, `${entryPointer}.requires`, findings);
    if (validId !== null && isPlainObject(entry.requires)) {
      declarations.push({ id: validId, requires: entry.requires });
    }
  });
  return { declarations, findings };
}

const FLAG_LIST_RE = /\bflags?\b\s+([a-z][a-z0-9_-]*(?:\s*,\s*[a-z][a-z0-9_-]*)*)/gi;

/** Extract prose-declared flags from an `ending_contract` note, first-seen order. */
export function extractEndingContractFlags(content: unknown): string[] {
  if (typeof content !== "string") return [];
  const flags: string[] = [];
  const seen = new Set<string>();
  for (const match of content.matchAll(FLAG_LIST_RE)) {
    const list = match[1] ?? "";
    for (const raw of list.split(",")) {
      const flag = raw.trim();
      if (!flag) continue;
      const folded = fold(flag);
      if (seen.has(folded)) continue;
      seen.add(folded);
      flags.push(flag);
    }
  }
  return flags;
}

/** Validate every `endings`/`ending_contract` note in a notes array. */
export function validateEndingNotes(notes: unknown): EndingFinding[] {
  const list = Array.isArray(notes) ? notes : [];
  const findings: EndingFinding[] = [];
  const declarationIds = new Set<string>();
  const proseFlags: string[] = [];
  for (const raw of list) {
    if (!isPlainObject(raw)) continue;
    if (raw.key === "endings") {
      const parsed = parseEndingDeclarations(raw.content);
      findings.push(...parsed.findings);
      for (const declaration of parsed.declarations) declarationIds.add(fold(declaration.id));
    } else if (raw.key === "ending_contract") {
      for (const flag of extractEndingContractFlags(raw.content)) {
        if (proseFlags.some((existing) => fold(existing) === fold(flag))) continue;
        proseFlags.push(flag);
      }
    }
  }
  for (const flag of proseFlags) {
    if (declarationIds.has(fold(flag))) continue;
    findings.push({
      class: "ending_contract_unbacked",
      pointer: 'notes["ending_contract"]',
      detail: `note 'ending_contract' declares flag '${flag}' with no matching 'endings' declaration id`,
      flag,
    });
  }
  return findings;
}

export function formatEndingFindings(findings: EndingFinding[]): string {
  return findings.map((finding) => `${finding.pointer}: ${finding.detail}`).join("\n");
}
