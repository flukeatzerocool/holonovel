#!/usr/bin/env npx tsx
/**
 * plan-prune.ts — prune old local increment records. [build tool]
 *
 * Purpose: new working papers live in `.holonovel-state/plans/` and are pruned
 * after 30 days. A record is removed only when it is old enough, is not cited
 * from `spec/`, `AGENTS.md`, or `README.md`, and has a dated CHANGELOG heading.
 * `--dry-run` is the default; `--apply` moves eligible records to a seven-day
 * trash, and a later run deletes trash older than seven days.
 *
 * Usage: npx tsx scripts/plan-prune.ts [--dry-run] [--apply] [--days N] [--today YYYY-MM-DD] [--json] [--help]
 * Exit codes: 0 = report produced, 1 = usage error, 2 = fatal.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { plansDirs } from "./lib/loop-artifacts.js";
import { ageDays, incrementDate, pruneDecision, type PruneDecision } from "./lib/plan-prune.js";
import { walkFiles } from "./lib/walk.js";

const ROOT = join(import.meta.dirname, "..");
const TRASH = resolve(ROOT, process.env.HOLONOVEL_PLANS_TRASH?.trim() || join(".holonovel-state", "plans-trash"));
const TRASH_DAYS = 7;

const USAGE = `Usage: npx tsx scripts/plan-prune.ts [--dry-run] [--apply] [--days N] [--today YYYY-MM-DD] [--json]

  --dry-run           Report only (default).
  --apply             Move eligible records to the seven-day trash.
  --days N            Retention window in days (default 30).
  --today YYYY-MM-DD  Override the clock for a deterministic run.
  --json              Emit the decisions as JSON.
  --help              Show this message.
`;

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function citedText(): string {
  const files = [join(ROOT, "AGENTS.md"), join(ROOT, "README.md"), ...walkFiles(join(ROOT, "spec"), ".md")];
  return files.filter((file) => existsSync(file)).map((file) => readFileSync(file, "utf-8")).join("\n");
}

function changelogDates(): Set<string> {
  const text = existsSync(join(ROOT, "CHANGELOG.md")) ? readFileSync(join(ROOT, "CHANGELOG.md"), "utf-8") : "";
  return new Set([...text.matchAll(/^## (\d{4}-\d{2}-\d{2})\b/gm)].map((match) => match[1]!));
}

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--dry-run", "--apply", "--days", "--today", "--json", "--help", "-h"]), USAGE);
  const apply = parseFlag(argv, "--apply");
  const dryRun = parseFlag(argv, "--dry-run");
  if (apply && dryRun) {
    console.error("plan-prune: --apply and --dry-run are mutually exclusive");
    process.exit(1);
  }
  const json = parseFlag(argv, "--json");
  const days = Number(parseValueFlag(argv, "--days") ?? "30");
  const today = parseValueFlag(argv, "--today") ?? localToday();
  if (!Number.isInteger(days) || days < 1) {
    console.error("plan-prune: --days must be a positive integer");
    process.exit(1);
  }

  const local = plansDirs(ROOT)[0]!;
  const cited = citedText();
  const dates = changelogDates();
  const decisions: PruneDecision[] = [];
  if (existsSync(local)) {
    for (const entry of readdirSync(local, { withFileTypes: true }).filter((item) => item.isDirectory())) {
      const date = incrementDate(entry.name);
      decisions.push(
        pruneDecision(entry.name, today, days, cited.includes(entry.name), date !== null && dates.has(date)),
      );
      if (apply && decisions.at(-1)!.eligible) {
        const target = join(TRASH, today, entry.name);
        mkdirSync(dirname(target), { recursive: true });
        renameSync(join(local, entry.name), target);
      }
    }
  }

  if (apply && existsSync(TRASH)) {
    for (const entry of readdirSync(TRASH, { withFileTypes: true }).filter((item) => item.isDirectory())) {
      const age = ageDays(`${entry.name}-x`, today);
      if (age !== null && age > TRASH_DAYS) rmSync(join(TRASH, entry.name), { recursive: true, force: true });
    }
  }

  const eligible = decisions.filter((decision) => decision.eligible);
  if (json) {
    process.stdout.write(`${JSON.stringify({ today, days, applied: apply, eligible, decisions }, null, 2)}\n`);
  } else {
    for (const decision of decisions) {
      console.log(`  ${decision.eligible ? "ELIGIBLE" : "keep"} ${decision.name} — ${decision.reason}`);
    }
    console.log(`plan-prune: ${eligible.length} eligible of ${decisions.length} local record(s)${apply ? " (moved to trash)" : " (dry run)"}`);
  }
}

try {
  main();
} catch (error) {
  console.error(`plan-prune: fatal: ${(error as Error).message}`);
  process.exit(2);
}
