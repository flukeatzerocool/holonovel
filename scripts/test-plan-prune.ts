#!/usr/bin/env npx tsx
/**
 * test-plan-prune.ts — self-tests for the retention decisions. [gate]
 *
 * Guards `scripts/lib/plan-prune.ts`: a 31-day record is eligible, a 29-day
 * record is not, and a cited record or one without a dated CHANGELOG heading is
 * refused. Deterministic; no filesystem or clock. Wired into `check` and
 * `check:fast`.
 *
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { ageDays, incrementDate, pruneDecision } from "./lib/plan-prune.js";

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) {
    passed++;
    console.log(`  PASS ${label}`);
  } else {
    failed++;
    console.error(`  FAIL ${label}`);
  }
}

function main(): void {
  check(incrementDate("2026-11-09-sample") === "2026-11-09", "the directory date is read");
  check(ageDays("2026-11-09-sample", "2026-12-10") === 31, "31 days is 31");
  check(ageDays("2026-11-10-sample", "2026-12-10") === 30, "30 days is 30");
  check(ageDays("scratch", "2026-12-10") === null, "an undated directory has no age");

  check(
    pruneDecision("2026-11-09-sample", "2026-12-10", 30, false, true).eligible,
    "31 days, uncited, dated CHANGELOG is eligible",
  );
  check(
    !pruneDecision("2026-11-11-sample", "2026-12-10", 30, false, true).eligible,
    "29 days is kept",
  );
  check(
    !pruneDecision("2026-11-09-sample", "2026-12-10", 30, true, true).eligible,
    "a cited record is kept",
  );
  check(
    !pruneDecision("2026-11-09-sample", "2026-12-10", 30, false, false).eligible,
    "a record with no dated CHANGELOG heading is kept",
  );
  check(
    !pruneDecision("scratch", "2026-12-10", 30, false, true).eligible,
    "an undated directory is kept",
  );

  // CR-2 — the apply path creates the date directory before the rename. A
  // record dated 2026-11-30 (a real CHANGELOG heading) is 31 days old on
  // 2026-12-31 and must move into a trash directory that does not exist yet.
  const root = mkdtempSync(join(tmpdir(), "plan-prune-test-"));
  try {
    const plans = join(root, "plans");
    const trash = join(root, "trash");
    mkdirSync(join(plans, "2026-11-30-old"), { recursive: true });
    writeFileSync(join(plans, "2026-11-30-old", "plan.md"), "# plan\n");
    const run = spawnSync(
      "npx",
      ["tsx", "scripts/plan-prune.ts", "--apply", "--today", "2026-12-31", "--days", "30"],
      {
        cwd: join(import.meta.dirname, ".."),
        env: { ...process.env, HOLONOVEL_PLANS_DIR: plans, HOLONOVEL_PLANS_TRASH: trash },
        encoding: "utf8",
      },
    );
    check(run.status === 0, `apply exits 0 (got ${run.status}: ${run.stderr.trim().slice(0, 160)})`);
    check(existsSync(join(trash, "2026-12-31", "2026-11-30-old")), "the record moved into the dated trash directory");
    check(!existsSync(join(plans, "2026-11-30-old")), "the record left the local store");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }

  console.log(`\nplan-prune self-tests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

try {
  main();
} catch (error) {
  console.error(`test-plan-prune: fatal: ${(error as Error).message}`);
  process.exit(2);
}
