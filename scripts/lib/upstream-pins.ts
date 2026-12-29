// upstream-pins.ts — pure upstream pin register parser and CLI contract.
//
// Purpose: parse `docs/upstream/pins.json` and the COF pin table, compare
// `next_review` dates against a supplied date, and implement the whole
// check-upstream-pins CLI contract. Pure: no filesystem, no clock, no network,
// and it does not import the shared argument parser.
//
// No exit codes: library module.

export interface UpstreamPin {
  name: string;
  version: string;
  source: string;
  reviewed_at: string;
  next_review: string;
}

export const REQUIRED_PIN_NAMES = ["node", "poppler", "tesseract", "pymupdf", "shellcheck", "mcp-publisher"] as const;

const COF_SOURCE = "https://github.com/yannsouetre/cof";
const PINS_PATH = "docs/upstream/pins.json";
const COF_PATH = "docs/upstream/cof.md";

const USAGE = `Usage: npx tsx scripts/check-upstream-pins.ts [--date YYYY-MM-DD] [--gate] [--json]

  --date      Report mode: list pins whose next review is before this date.
  --gate      With --date, exit 1 when any pin is overdue or malformed.
  --json      Emit the schema-1 JSON envelope instead of text.
  --help, -h  Show this message.

Exit codes: 0 = pass, 1 = malformed/overdue gate failure or bad arguments,
2 = fatal missing or unreadable required file.`;

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(0);
  probe.setUTCFullYear(year, month - 1, day);
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function parsePinsJson(text: string): { pins: UpstreamPin[]; errors: string[] } {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { pins: [], errors: ["pins.json: invalid JSON"] };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { pins: [], errors: ["pins.json: envelope must be an object"] };
  }
  const record = body as Record<string, unknown>;
  if (record.schema_version !== 1) {
    return { pins: [], errors: ["pins.json: schema_version must be 1"] };
  }
  if (!Array.isArray(record.pins)) {
    return { pins: [], errors: ["pins.json: pins must be an array"] };
  }

  const pins: UpstreamPin[] = [];
  const seen = new Set<string>();
  const errors: string[] = [];
  record.pins.forEach((raw, index) => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      errors.push(`pins.json: entry ${index + 1} must be an object`);
      return;
    }
    const entry = raw as Record<string, unknown>;
    const problems: string[] = [];
    if (!nonEmptyString(entry.name)) problems.push("name must be a non-empty string");
    if (!nonEmptyString(entry.version)) problems.push("version must be a non-empty string");
    if (!nonEmptyString(entry.source)) problems.push("source must be a non-empty string");
    if (!isIsoDate(entry.reviewed_at)) problems.push("reviewed_at must be a valid YYYY-MM-DD date");
    if (!isIsoDate(entry.next_review)) problems.push("next_review must be a valid YYYY-MM-DD date");
    const label = nonEmptyString(entry.name) ? ` "${entry.name}"` : "";
    if (problems.length > 0) {
      errors.push(`pins.json: entry ${index + 1}${label}: ${problems.join(", ")}`);
      return;
    }
    const name = entry.name as string;
    if (name === "cof") {
      errors.push(`pins.json: entry ${index + 1}: reserved pin name "cof"`);
      return;
    }
    if (seen.has(name)) {
      errors.push(`pins.json: duplicate pin "${name}"`);
      return;
    }
    seen.add(name);
    pins.push({
      name,
      version: entry.version as string,
      source: entry.source as string,
      reviewed_at: entry.reviewed_at as string,
      next_review: entry.next_review as string,
    });
  });
  return { pins, errors };
}

function tableRow(markdown: string, field: string): string | null {
  const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^\\|\\s*${escaped}\\s*\\|\\s*(.*?)\\s*\\|\\s*$`, "m").exec(markdown);
  if (!match) return null;
  return match[1]!.trim().replace(/^`(.*)`$/, "$1").trim();
}

export function parseCofPin(markdown: string): { pin: UpstreamPin | null; errors: string[] } {
  const errors: string[] = [];
  const version = tableRow(markdown, "Reviewed version");
  const reviewedAt = tableRow(markdown, "Reviewed date");
  const nextReviewCell = tableRow(markdown, "Next review");

  if (version === null) errors.push("cof.md: missing Reviewed version row");
  else if (version.length === 0) errors.push("cof.md: Reviewed version is empty");
  if (reviewedAt === null) errors.push("cof.md: missing Reviewed date row");
  else if (!isIsoDate(reviewedAt)) errors.push("cof.md: Reviewed date is not a valid YYYY-MM-DD date");
  let nextReview: string | null = null;
  if (nextReviewCell === null) {
    errors.push("cof.md: missing Next review row");
  } else {
    const lead = /^(\d{4}-\d{2}-\d{2})\b/.exec(nextReviewCell);
    if (lead && isIsoDate(lead[1])) nextReview = lead[1];
    else errors.push("cof.md: Next review does not lead with a valid YYYY-MM-DD date");
  }

  if (errors.length > 0 || version === null || reviewedAt === null || nextReview === null) {
    return { pin: null, errors };
  }
  return {
    pin: {
      name: "cof",
      version,
      source: COF_SOURCE,
      reviewed_at: reviewedAt,
      next_review: nextReview,
    },
    errors: [],
  };
}

export function validatePinSet(pins: UpstreamPin[], cofPresent: boolean): string[] {
  const errors: string[] = [];
  const names = new Set(pins.map((pin) => pin.name));
  for (const required of REQUIRED_PIN_NAMES) {
    if (!names.has(required)) errors.push(`missing required pin: ${required}`);
  }
  for (const name of names) {
    if (!(REQUIRED_PIN_NAMES as readonly string[]).includes(name) && name !== "cof") {
      errors.push(`unexpected pin: ${name}`);
    }
  }
  if (!cofPresent) errors.push("missing cof pin");
  return errors;
}

export function duePins(pins: UpstreamPin[], date: string): string[] {
  return pins.filter((pin) => pin.next_review < date).map((pin) => pin.name);
}

interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

function usageError(message: string): CliResult {
  return { exitCode: 1, stdout: "", stderr: `${message}\n${USAGE}\n` };
}

export function runCheckCli(argv: string[], readText: (path: string) => string | null): CliResult {
  if (argv.some((arg) => arg === "--help" || arg === "-h")) {
    return { exitCode: 0, stdout: `${USAGE}\n`, stderr: "" };
  }

  let date: string | null = null;
  let gate = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--gate") {
      gate = true;
      continue;
    }
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--date") {
      const value = argv[++i];
      if (value === undefined || value.length === 0) return usageError("--date requires a YYYY-MM-DD value");
      date = value;
      continue;
    }
    if (arg.startsWith("--date=")) {
      const value = arg.slice("--date=".length);
      if (value.length === 0) return usageError("--date requires a YYYY-MM-DD value");
      date = value;
      continue;
    }
    return usageError(`unknown argument: ${arg}`);
  }
  if (date !== null) {
    if (!isIsoDate(date)) return usageError(`invalid --date: ${date}`);
  }

  const pinsText = readText(PINS_PATH);
  if (pinsText === null) {
    return { exitCode: 2, stdout: "", stderr: `check-upstream-pins: cannot read ${PINS_PATH}\n` };
  }
  const cofText = readText(COF_PATH);
  if (cofText === null) {
    return { exitCode: 2, stdout: "", stderr: `check-upstream-pins: cannot read ${COF_PATH}\n` };
  }

  const parsedPins = parsePinsJson(pinsText);
  const parsedCof = parseCofPin(cofText);
  const errors = [...parsedPins.errors, ...parsedCof.errors];
  const combined: UpstreamPin[] = [];
  const seen = new Set<string>();
  for (const pin of [...parsedPins.pins, ...(parsedCof.pin ? [parsedCof.pin] : [])]) {
    if (seen.has(pin.name)) {
      errors.push(`duplicate pin "${pin.name}"`);
      continue;
    }
    seen.add(pin.name);
    combined.push(pin);
  }
  errors.push(...validatePinSet(combined, parsedCof.pin !== null));

  if (date === null) {
    if (json) {
      const envelope = {
        schema_version: 1,
        date: null,
        pins: combined.map((pin) => ({ ...pin, overdue: false })),
        overdue: [],
        malformed: errors,
      };
      return {
        exitCode: errors.length > 0 ? 1 : 0,
        stdout: `${JSON.stringify(envelope, null, 2)}\n`,
        stderr: "",
      };
    }
    if (errors.length > 0) {
      return {
        exitCode: 1,
        stdout: `${errors.map((error) => `malformed: ${error}`).join("\n")}\n`,
        stderr: "",
      };
    }
    return { exitCode: 0, stdout: `PASS: ${combined.length} upstream pins valid\n`, stderr: "" };
  }

  const overdue = duePins(combined, date);
  const failing = errors.length > 0 || overdue.length > 0;
  const exitCode = gate && failing ? 1 : 0;
  if (json) {
    const envelope = {
      schema_version: 1,
      date,
      pins: combined.map((pin) => ({ ...pin, overdue: pin.next_review < date })),
      overdue,
      malformed: errors,
    };
    return { exitCode, stdout: `${JSON.stringify(envelope, null, 2)}\n`, stderr: "" };
  }
  if (failing) {
    const lines: string[] = [];
    for (const pin of combined) {
      if (pin.next_review < date) lines.push(`overdue: ${pin.name} (next review ${pin.next_review})`);
    }
    for (const error of errors) lines.push(`malformed: ${error}`);
    return { exitCode, stdout: `${lines.join("\n")}\n`, stderr: "" };
  }
  return { exitCode: 0, stdout: `PASS: ${combined.length} upstream pins current as of ${date}\n`, stderr: "" };
}
