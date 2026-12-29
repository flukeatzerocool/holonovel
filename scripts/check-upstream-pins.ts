#!/usr/bin/env npx tsx
/**
 * check-upstream-pins.ts — upstream pin register schema check and due-date report. [gate]
 *
 * Purpose: validate `docs/upstream/pins.json` and the COF pin table in
 * `docs/upstream/cof.md`. Without `--date` this is the deterministic schema
 * gate; with `--date` it reports pins whose next review is before the supplied
 * date (`--gate` turns overdue or malformed into exit 1). Offline: no clock,
 * no network.
 *
 * Usage: npx tsx scripts/check-upstream-pins.ts [--date YYYY-MM-DD] [--gate] [--json]
 * Exit codes: 0 = pass, 1 = malformed/overdue gate failure or bad arguments,
 * 2 = fatal missing or unreadable required file.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runCheckCli } from "./lib/upstream-pins.js";

const root = join(import.meta.dirname, "..");

const result = runCheckCli(process.argv.slice(2), (path) => {
  try {
    return readFileSync(join(root, path), "utf-8");
  } catch {
    // A missing or unreadable file is reported by the CLI contract as exit 2.
    return null;
  }
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
process.exit(result.exitCode);
