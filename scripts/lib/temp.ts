// temp.ts — shared registry-backed temp roots for root scripts.
//
// Every root-script temp directory uses a registered prefix; the reaper and the
// tests rely on the registry so broad server-side prefixes (such as
// `holonovel-`) are out of scope.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const TEMP_PREFIXES = [
  "plan-prune-test-",
  "roadmap-export-",
  "commit-msg-",
  "spec-delta-fixture-",
  "perf-record-",
  "tdqs-score-",
  "spec-copy-",
  "pipeline-stage-",
  "version-currency-",
  "session-close-typecheck-",
  "holonovel-anchor-",
  "loop-artifacts-",
  "benchmark-host-",
  "play-quality-test-",
  "session-audit-",
  "clean-tmp-test-",
  "validate-readme-fixture-",
  "wiki-gate-fixture-",
  "holonovel-upgrade-",
  "holonovel-empty-results-",
  "holonovel-empty-disabled-",
  "holonovel-empty-rules-",
  "holonovel-responsiveness-",
  "holonovel-play-quality-",
  "holonovel-session-benchmark-",
  "convert-tooling-",
  "convert-extract-cache-",
] as const;

export type PrefixName = (typeof TEMP_PREFIXES)[number];

export function isContained(candidateRealPath: string, rootRealPath: string): boolean {
  return candidateRealPath.startsWith(rootRealPath + (process.platform === "win32" ? "\\" : "/"));
}

export function isRegisteredPrefix(prefix: string): prefix is PrefixName {
  return (TEMP_PREFIXES as readonly string[]).includes(prefix);
}

export function mkTempRoot(prefix: PrefixName, suffix?: string): string {
  if (!isRegisteredPrefix(prefix)) {
    throw new Error(`temp prefix '${prefix}' is not registered in scripts/lib/temp.ts`);
  }
  return mkdtempSync(join(tmpdir(), prefix + (suffix ?? "")));
}

export async function withTempRoot<T>(prefix: PrefixName, fn: (dir: string) => T | Promise<T>): Promise<T> {
  const dir = mkTempRoot(prefix);
  const cleanup = (): void => {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup: a missing temp root is already clean.
    }
  };
  process.once("exit", cleanup);
  try {
    return await fn(dir);
  } finally {
    process.off("exit", cleanup);
    cleanup();
  }
}
