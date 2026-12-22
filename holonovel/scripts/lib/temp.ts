// temp.ts — registered temp roots for holonovel/scripts harnesses.
//
// Every prefix here is mirrored in scripts/lib/temp.ts so the root reaper can
// clean stale harness directories. New harness temp roots must use these
// helpers instead of calling mkdtempSync directly.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const TEMP_PREFIXES = [
  "holonovel-upgrade-",
  "holonovel-empty-results-",
  "holonovel-empty-disabled-",
  "holonovel-empty-rules-",
  "holonovel-responsiveness-",
  "holonovel-play-quality-",
  "holonovel-session-benchmark-",
] as const;

export type LocalTempPrefix = (typeof TEMP_PREFIXES)[number];
const PREFIX_SET = new Set<string>(TEMP_PREFIXES);

export function mkTempRoot(prefix: LocalTempPrefix, suffix = ""): string {
  if (!PREFIX_SET.has(prefix)) throw new Error(`unregistered local temp prefix '${prefix}'`);
  return mkdtempSync(join(tmpdir(), prefix + suffix));
}

export async function withTempRoot<T>(prefix: LocalTempPrefix, fn: (dir: string) => T | Promise<T>): Promise<T> {
  const root = mkTempRoot(prefix);
  try {
    return await fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
