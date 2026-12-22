// Behavioral `TTRPG_*` configuration readers (REQ-336, REQ-338, REQ-339,
// REQ-344, REQ-353). One convention for every on/off switch: `true`, `on`,
// `yes`, and `1` enable; `false`, `off`, `no`, and `0` disable. An empty or
// absent variable keeps the caller's documented default, and an unrecognized
// value keeps that default while warning once on stderr.
//
// Before this module each reader carried its own literal comparison, so
// `TTRPG_AUTO_RECORD=off` was ignored (only `"false"` disabled it) while
// `TTRPG_NPC_AUTONOMY=true` was ignored (only `"on"` enabled it). The
// normalization is deliberately additive: every value that worked before still
// works.

const TRUE_TOKENS = new Set(["true", "on", "yes", "1"]);
const FALSE_TOKENS = new Set(["false", "off", "no", "0"]);

const warned = new Set<string>();

function warnOnce(name: string, raw: string, dflt: string, accepted: string): void {
  if (warned.has(name)) return;
  warned.add(name);
  process.stderr.write(
    `[holonovel] ${name}='${raw}' is not recognized; using the default (${dflt}). Accepted: ${accepted}.\n`,
  );
}

/** Read an on/off switch. Absent or empty returns `dflt`. */
export function configBool(name: string, dflt: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  const value = raw.trim().toLowerCase();
  if (TRUE_TOKENS.has(value)) return true;
  if (FALSE_TOKENS.has(value)) return false;
  warnOnce(name, raw, dflt ? "on" : "off", "true/on/yes/1 or false/off/no/0");
  return dflt;
}

/** Read an integer setting. A non-numeric value returns `dflt`. */
export function configInt(name: string, dflt: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  const value = parseInt(raw, 10);
  if (Number.isNaN(value)) {
    warnOnce(name, raw, String(dflt), "an integer");
    return dflt;
  }
  return value;
}

/** Read a numeric setting. A non-finite value returns `dflt`. */
export function configNumber(name: string, dflt: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    warnOnce(name, raw, String(dflt), "a number");
    return dflt;
  }
  return value;
}

/** Read a string setting. Absent or empty returns `dflt`. */
export function configString(name: string, dflt: string): string {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  return raw;
}

/** Read a BCP 47 language tag (REQ-669). Absent or empty returns `dflt`; invalid warns once. */
export function configLocale(name: string, dflt: string): string {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  const value = raw.trim();
  try {
    const canonical = Intl.getCanonicalLocales(value)[0];
    if (canonical) return canonical;
  } catch {
    // Invalid BCP 47 syntax falls through to the default with one warning.
  }
  warnOnce(name, raw, dflt, "a BCP 47 language tag");
  return dflt;
}

/** Read one of a fixed set of tokens. Absent or empty returns `dflt`. */
export function configEnum<T extends string>(name: string, allowed: readonly T[], dflt: T): T {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return dflt;
  const value = raw.trim().toLowerCase();
  const match = allowed.find((entry) => entry.toLowerCase() === value);
  if (match !== undefined) return match;
  warnOnce(name, raw, dflt, allowed.join("/"));
  return dflt;
}
