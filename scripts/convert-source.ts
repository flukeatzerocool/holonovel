#!/usr/bin/env npx tsx
/**
 * convert-source.ts — generic Convert entry point for PDF sources. [entry point]
 *
 * Purpose: give ruleset conversions one reusable command for the Appendix G
 * workflow (REQ-670). `probe` reports hidden text layers, columns, tables,
 * encryption, scan/OCR need, and TOC bookmarks; `annotate` writes ATX
 * Markdown with page comments, derived unique anchors, front-matter exclusion,
 * and table candidates without touching the source; `fidelity` computes
 * order-insensitive content fidelity, separate reading order, and OCR
 * confidence, then emits the Appendix G.5 structured record.
 *
 * Mandatory utilities are checked in fixed order: pdftotext, pdftohtml,
 * pdfinfo (the OCR path also checks pdftoppm and tesseract). A missing utility
 * exits 1 naming it. Optional PyMuPDF falls back to poppler.
 *
 * Usage: npx tsx scripts/convert-source.ts <probe|annotate|fetch|web-fidelity|fidelity> ...
 * Exit codes: 0 = success, 1 = usage/validation/missing-utility failure,
 * 2 = fatal unreadable input or unexpected error.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { handleHelp, parseValueFlag, rejectUnknown } from "./lib/args.js";
import {
  MissingUtilityError,
  annotatePdf,
  autoComparisonRows,
  buildConversionRecord,
  defaultConverter,
  probePdf,
  validateConversionRecord,
  type ConversionArtifactRow,
  type ConversionComparison,
} from "./lib/convert-pdf.js";
import { sha256 } from "./lib/hash.js";
import {
  annotateWebSnapshot,
  computeWebFidelity,
  defaultWebSlug,
  fetchWebSource,
  writeWebSnapshot,
} from "./lib/convert-web.js";
import { mkTempRoot } from "./lib/temp.js";

const USAGE = `Usage: npx tsx scripts/convert-source.ts <command> [options]

Commands:
  probe <pdf>                                  Print PDF capability probe JSON.
  annotate <pdf> --out <md>                    Write annotated ATX Markdown.
  combine --out <combined.md> <label=md>...    Combine annotated Markdown with prefixed anchors.
  fetch <url> --out <dir>                      Download an HTML source snapshot and annotated Markdown.
  web-fidelity <snapshot> --converted <md> --out <json>  Emit report-only HTML fidelity.
  fidelity <pdf> --converted <md> --out <json> Emit the Appendix G.5 record.

Fetch options (Appendix G.4 defaults):
  --slug <slug>        Output file name under source/ (default derived from URL).
  --max-pages <n>      Page budget (default 200).
  --max-depth <n>      Crawl depth (default 3).
  --delay-ms <n>       Minimum delay between requests (default 1000).
  --timeout-ms <n>     Per-page timeout (default 30000).
  --retries <n>        Retries per failed page (default 3).
  --max-bytes <n>      Per-page byte cap (default 5000000).

Fidelity options:
  --comparison <page>:<converter>:<disagreements>:<disposition>  (repeatable)
  --auto-compare                               Compare sampled pages against PyMuPDF
  --artifact <page>:<kind>:<disposition>:<description>           (repeatable)
  --single-converter-justification <text>
  --provenance tool|hand-authored              (default: tool)
  --justification <text>                       (required for hand-authored)
  --source-workflow convert|markdown           (default: convert)
  --converter <name>                           (default: poppler)
  --converter-version <version>                (default: detected poppler version)
  --help, -h                                   Show this message.
`;

const VALUE_FLAGS = new Set([
  "--out",
  "--converted",
  "--comparison",
  "--artifact",
  "--single-converter-justification",
  "--provenance",
  "--justification",
  "--source-workflow",
  "--converter",
  "--converter-version",
  "--slug",
  "--max-pages",
  "--max-depth",
  "--delay-ms",
  "--timeout-ms",
  "--retries",
  "--max-bytes",
]);

class CliError extends Error {
  readonly code: number;

  constructor(message: string, code = 1) {
    super(message);
    this.name = "CliError";
    this.code = code;
  }
}

function fail(message: string, code = 1): never {
  throw new CliError(message, code);
}

function firstPositional(args: string[]): string | null {
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (VALUE_FLAGS.has(arg)) {
      index++;
      continue;
    }
    if (arg.startsWith("-")) continue;
    return arg;
  }
  return null;
}

function flagValue(args: string[], flag: string): string | null {
  const value = parseValueFlag(args, flag);
  if (args.includes(flag) && (value === null || value.trim() === "")) fail(`${flag} requires a value`);
  return value;
}

function collectFlagValues(args: string[], flag: string): string[] {
  const values: string[] = [];
  for (let index = 0; index < args.length; index++) {
    if (args[index] !== flag) continue;
    const value = args[index + 1];
    if (!value || value.startsWith("--")) fail(`${flag} requires a value`);
    values.push(value);
    index++;
  }
  return values;
}

function requireInput(path: string, label: string): void {
  if (!existsSync(path)) fail(`cannot read ${label} ${path}`, 2);
}

function parseComparison(raw: string): ConversionComparison {
  const parts = raw.split(":");
  if (parts.length < 4) {
    fail(`invalid --comparison '${raw}' (expected <page>:<converter>:<disagreements>:<disposition>)`);
  }
  const [pageRaw, converter, disagreementsRaw, ...rest] = parts;
  const page = Number.parseInt(pageRaw!, 10);
  const disagreements = Number.parseInt(disagreementsRaw!, 10);
  const disposition = rest.join(":");
  if (!Number.isInteger(page) || page < 1 || !converter || !Number.isInteger(disagreements) || disagreements < 0 || !disposition) {
    fail(`invalid --comparison '${raw}' (expected <page>:<converter>:<disagreements>:<disposition>)`);
  }
  return { page, converter, disagreements, disposition };
}

function parseArtifact(raw: string): ConversionArtifactRow {
  const parts = raw.split(":");
  if (parts.length < 4) {
    fail(`invalid --artifact '${raw}' (expected <page>:<kind>:<disposition>:<description>)`);
  }
  const [pageRaw, kind, disposition, ...rest] = parts;
  const page = Number.parseInt(pageRaw!, 10);
  const description = rest.join(":");
  if (!Number.isInteger(page) || page < 1 || !kind || !disposition || !description) {
    fail(`invalid --artifact '${raw}' (expected <page>:<kind>:<disposition>:<description>)`);
  }
  return { page, kind, disposition, description };
}

function parseIntegerFlag(args: string[], flag: string, fallback: number): number {
  const raw = flagValue(args, flag);
  if (raw === null) return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 0) fail(`${flag} must be a non-negative integer`);
  return value;
}

function runWebFidelity(args: string[]): number {
  rejectUnknown(args, new Set(["--converted", "--out", "--help", "-h"]), USAGE, new Set(["--converted", "--out"]));
  const snapshot = firstPositional(args);
  if (!snapshot) fail("web-fidelity: missing <snapshot>");
  if (!existsSync(snapshot)) fail(`cannot read snapshot directory ${snapshot}`, 2);
  const converted = flagValue(args, "--converted");
  if (!converted) fail("web-fidelity: --converted is required");
  const out = flagValue(args, "--out");
  if (!out) fail("web-fidelity: --out is required");
  if (!existsSync(converted)) fail(`cannot read converted Markdown ${converted}`, 2);
  const report = computeWebFidelity(snapshot, converted);
  writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  console.log(`wrote report-only HTML fidelity → ${out}`);
  return 0;
}

async function runFetch(args: string[]): Promise<number> {
  rejectUnknown(
    args,
    new Set([
      "--out", "--slug", "--max-pages", "--max-depth", "--delay-ms",
      "--timeout-ms", "--retries", "--max-bytes", "--help", "-h",
    ]),
    USAGE,
    new Set([
      "--out", "--slug", "--max-pages", "--max-depth", "--delay-ms",
      "--timeout-ms", "--retries", "--max-bytes",
    ]),
  );
  const url = firstPositional(args);
  if (!url) fail("fetch: missing <url>");
  if (!/^https?:\/\//i.test(url)) fail(`fetch: invalid URL '${url}' (expected http(s)://)`);
  const out = flagValue(args, "--out");
  if (!out) fail("fetch: --out is required");
  const slug = flagValue(args, "--slug") ?? undefined;
  if (slug !== undefined && !/^[a-z0-9-]+$/.test(slug)) {
    fail(`fetch: invalid --slug '${slug}' (expected [a-z0-9-]+)`);
  }
  const result = await fetchWebSource(url, {
    slug: slug ?? defaultWebSlug(url),
    maxPages: parseIntegerFlag(args, "--max-pages", 200),
    maxDepth: parseIntegerFlag(args, "--max-depth", 3),
    delayMs: parseIntegerFlag(args, "--delay-ms", 1000),
    timeoutMs: parseIntegerFlag(args, "--timeout-ms", 30000),
    retries: parseIntegerFlag(args, "--retries", 3),
    maxBytes: parseIntegerFlag(args, "--max-bytes", 5_000_000),
  });
  writeWebSnapshot(out, result);
  const mechanical = result.snapshot.pages.filter((page) => page.classification === "mechanical");
  if (mechanical.length === 0) {
    const reasons = result.snapshot.skipped.map((skip) => `${skip.url}: ${skip.reason}`).join("; ");
    fail(`fetch: no mechanical pages fetched for ${url}${reasons ? ` (${reasons})` : ""}`);
  }
  const annotated = annotateWebSnapshot(out, { slug: result.snapshot.slug });
  console.log(
    `fetched ${mechanical.length} page(s), skipped ${annotated.skipped_count} → ${out} ` +
      `(snapshot ${result.snapshot.snapshot_sha256.slice(0, 12)}…, markdown ${annotated.page_count} page(s))`,
  );
  return 0;
}

function runProbe(args: string[]): number {
  rejectUnknown(args, new Set(["--help", "-h"]), USAGE);
  const pdf = firstPositional(args);
  if (!pdf) fail("probe: missing <pdf>");
  requireInput(pdf, "PDF");
  const result = probePdf(pdf);
  console.log(JSON.stringify(result, null, 2));
  return 0;
}

function runAnnotate(args: string[]): number {
  rejectUnknown(
    args,
    new Set(["--out", "--help", "-h"]),
    USAGE,
    new Set(["--out"]),
  );
  const pdf = firstPositional(args);
  if (!pdf) fail("annotate: missing <pdf>");
  const out = flagValue(args, "--out");
  if (!out) fail("annotate: --out is required");
  requireInput(pdf, "PDF");
  const result = annotatePdf(pdf);
  writeFileSync(out, result.markdown);
  console.log(`annotated ${result.page_count} page(s) → ${out}`);
  return 0;
}

function rewriteCombinedLine(line: string, label: string): string {
  return line
    .split(/(`[^`]*`)/g)
    .map((segment) => {
      if (segment.length >= 2 && segment.startsWith("`") && segment.endsWith("`")) return segment;
      return segment
        .replace(/\{#([^}\s]+)\}/g, (_match, id: string) => `{#${label}-${id}}`)
        .replace(/\]\(#([^)\s]+)([^)]*)\)/g, (_match, id: string, rest: string) => `](#${label}-${id}${rest})`)
        .replace(/^(\s*\[[^\]]+\]:\s*)#(\S+)(.*)$/, (_match, prefix: string, id: string, rest: string) => `${prefix}#${label}-${id}${rest}`);
    })
    .join("");
}

function rewriteCombinedMarkdown(markdown: string, label: string): string {
  let inFence = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^\s*(?:```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return rewriteCombinedLine(line, label);
    })
    .join("\n");
}

function runCombine(args: string[]): number {
  rejectUnknown(args, new Set(["--out", "--help", "-h"]), USAGE, new Set(["--out"]));
  const out = flagValue(args, "--out");
  if (!out) fail("combine: --out is required");
  const specs: string[] = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === "--out") {
      index++;
      continue;
    }
    if (arg.startsWith("-")) continue;
    specs.push(arg);
  }
  if (specs.length === 0) fail("combine: provide at least one <label>=<md> input");
  const seen = new Set<string>();
  const inputs: Array<{ label: string; path: string; content: string }> = [];
  for (const spec of specs) {
    const equals = spec.indexOf("=");
    if (equals <= 0 || equals === spec.length - 1) {
      fail(`combine: invalid input '${spec}' (expected <label>=<md>)`);
    }
    const label = spec.slice(0, equals);
    const inputPath = spec.slice(equals + 1);
    if (!/^[a-z0-9-]+$/.test(label)) {
      fail(`combine: invalid label '${label}' (expected [a-z0-9-]+)`);
    }
    if (seen.has(label)) fail(`combine: duplicate label '${label}'`);
    seen.add(label);
    requireInput(inputPath, `Markdown input for '${label}'`);
    inputs.push({ label, path: inputPath, content: readFileSync(inputPath, "utf-8") });
  }
  const parts: string[] = [`<!-- combined sources: ${inputs.map((input) => input.label).join(", ")} -->`];
  for (const input of inputs) {
    const rewritten = rewriteCombinedMarkdown(input.content, input.label).replace(/\n+$/, "");
    parts.push(
      `<!-- source begin label=${input.label} path=${basename(input.path)} sha256=${sha256(input.content)} -->`,
    );
    parts.push(rewritten);
    parts.push(`<!-- source end label=${input.label} -->`);
  }
  parts.push("");
  writeFileSync(out, parts.join("\n"));
  console.log(`combined ${inputs.length} source(s) → ${out}`);
  return 0;
}

function runFidelity(args: string[]): number {
  rejectUnknown(
    args,
    new Set([
      "--out",
      "--converted",
      "--comparison",
      "--auto-compare",
      "--artifact",
      "--single-converter-justification",
      "--provenance",
      "--justification",
      "--source-workflow",
      "--converter",
      "--converter-version",
      "--help",
      "-h",
    ]),
    USAGE,
    VALUE_FLAGS,
  );
  const pdf = firstPositional(args);
  if (!pdf) fail("fidelity: missing <pdf>");
  const converted = flagValue(args, "--converted");
  if (!converted) fail("fidelity: --converted is required");
  const out = flagValue(args, "--out");
  if (!out) fail("fidelity: --out is required");
  requireInput(pdf, "PDF");
  requireInput(converted, "converted Markdown");

  const comparisons = collectFlagValues(args, "--comparison").map(parseComparison);
  const autoCompare = args.includes("--auto-compare");
  const artifacts = collectFlagValues(args, "--artifact").map(parseArtifact);
  const singleJustification = flagValue(args, "--single-converter-justification") ?? "";
  const provenanceRaw = flagValue(args, "--provenance") ?? "tool";
  if (provenanceRaw !== "tool" && provenanceRaw !== "hand-authored") {
    fail("--provenance must be 'tool' or 'hand-authored'");
  }
  const justification = flagValue(args, "--justification") ?? "";
  if (provenanceRaw === "hand-authored" && justification.trim().length === 0) {
    fail("--justification is required for --provenance hand-authored");
  }
  const sourceWorkflowRaw = flagValue(args, "--source-workflow") ?? "convert";
  if (sourceWorkflowRaw !== "convert" && sourceWorkflowRaw !== "markdown") {
    fail("--source-workflow must be 'convert' or 'markdown'");
  }
  const converterName = flagValue(args, "--converter") ?? "poppler";
  const converterVersion = flagValue(args, "--converter-version") ?? defaultConverter().version;

  const workDir = mkTempRoot("convert-tooling-");
  try {
    const record = buildConversionRecord({
      pdfPath: pdf,
      convertedPath: converted,
      comparisons,
      singleConverterJustification: singleJustification,
      artifacts,
      provenance: provenanceRaw,
      justification,
      sourceWorkflow: sourceWorkflowRaw,
      converter: { name: converterName, version: converterVersion },
      workDir,
    });
    if (autoCompare) {
      const samplePages = [...new Set(record.pages.map((row) => row.page))];
      const autoRows = autoComparisonRows(pdf, samplePages, readFileSync(converted, "utf-8"));
      if (autoRows === null) {
        console.error(
          "--auto-compare: PyMuPDF unavailable; retaining the supplied comparisons or --single-converter-justification path.",
        );
      } else {
        const merged = [...record.cross_converter.comparisons];
        for (const row of autoRows) {
          const existing = merged.some((item) => item.page === row.page && item.converter === row.converter);
          if (!existing) merged.push(row);
        }
        record.cross_converter.comparisons = merged;
      }
    }
    if (record.cross_converter.comparisons.length === 0 && singleJustification.trim().length === 0) {
      fail(
        "fidelity: provide at least one --comparison, --auto-compare with PyMuPDF, or a non-empty --single-converter-justification",
      );
    }
    const diagnosticsPath = out.endsWith(".json")
      ? out.replace(/\.json$/, ".diagnostics.json")
      : `${out}.diagnostics.json`;
    writeFileSync(
      diagnosticsPath,
      `${JSON.stringify(record.diagnostics ?? { pages: [], excluded_pages: [] }, null, 2)}\n`,
    );
    const errors = validateConversionRecord(record);
    if (errors.length > 0) {
      for (const error of errors) console.error(`record validation: ${error}`);
      fail("fidelity: refusing to emit an invalid Appendix G.5 record");
    }
    writeFileSync(out, `${JSON.stringify(record, null, 2)}\n`);
    console.log(`wrote Appendix G.5 record → ${out}`);
    return 0;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  if (handleHelp(argv, USAGE)) return 0;
  const command = argv[0];
  if (!command) {
    console.error(USAGE);
    return 1;
  }
  const args = argv.slice(1);
  if (command === "probe") return runProbe(args);
  if (command === "annotate") return runAnnotate(args);
  if (command === "fetch") return runFetch(args);
  if (command === "web-fidelity") return runWebFidelity(args);
  if (command === "combine") return runCombine(args);
  if (command === "fidelity") return runFidelity(args);
  console.error(`unknown command: ${command}`);
  console.error(USAGE);
  return 1;
}

try {
  process.exit(await main());
} catch (error) {
  if (error instanceof CliError) {
    console.error(error.message);
    process.exit(error.code);
  }
  if (error instanceof MissingUtilityError) {
    console.error(error.message);
    process.exit(1);
  }
  console.error(`convert-source: fatal: ${(error as Error).message}`);
  process.exit(2);
}
