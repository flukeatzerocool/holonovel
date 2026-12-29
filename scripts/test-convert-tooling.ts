#!/usr/bin/env npx tsx
/**
 * test-convert-tooling.ts — self-tests for the generic Convert PDF tooling
 * (`scripts/convert-source.ts`, `scripts/lib/convert-pdf.ts`) and the shared
 * structured conversion-record validator (REQ-670, T825). [gate]
 *
 * The tests are hermetic: minimal handwritten PDF fixtures exercise source
 * integrity while PATH-shadowed utility stubs supply deterministic poppler,
 * OCR, and PyMuPDF responses. No external PDF tool or Python package is
 * required to run the suite.
 *
 * Exit codes: 0 = every case passed, 1 = a case failed.
 */
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { hashFile, sha256 } from "./lib/hash.js";
import { withTempRoot } from "./lib/temp.js";
import { readingOrderScore, validateConversionRecord } from "./lib/convert-pdf.js";

const ROOT = join(import.meta.dirname, "..");
const TSX_CLI = join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const CONVERT_SOURCE = join(ROOT, "scripts", "convert-source.ts");
const NODE_BIN_DIR = dirname(process.execPath);

let passed = 0;
let failed = 0;
let runCounter = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`  FAIL ${name}: ${(error as Error).message}`);
  }
}

function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}

function writeMinimalPdf(path: string): string {
  const stream = "BT /F1 18 Tf 20 150 Td (Combat) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let content = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(content.length);
    content += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefStart = content.length;
  content += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) content += `${String(offset).padStart(10, "0")} 00000 n \n`;
  content += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  writeFileSync(path, content);
  return content;
}

function stubBody(tool: string): string {
  return `#!${process.execPath}
const fs = require("node:fs");
const cfgPath = process.env.CONVERT_STUB_CONFIG;
const cfg = cfgPath && fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {};
const args = process.argv.slice(2);
const tool = ${JSON.stringify(tool)};
if (cfg.callLog) fs.appendFileSync(cfg.callLog, tool + " " + args.join(" ") + "\\n");
if (tool === "pdftotext") {
  if (args.includes("-v")) {
    process.stderr.write("pdftotext version " + (cfg.version || "26.08.0") + "\\n");
    process.exit(0);
  }
  process.stdout.write(args.includes("-layout") ? (cfg.layout || cfg.plain || "") : (cfg.plain || cfg.layout || ""));
  process.exit(0);
}
if (tool === "pdftohtml") {
  process.stdout.write(args.includes("-hidden") ? (cfg.xmlHidden || cfg.xml || "") : (cfg.xml || ""));
  process.exit(0);
}
if (tool === "pdfinfo") {
  process.stdout.write(cfg.info || "Pages: 1\\nEncrypted: no\\n");
  process.exit(0);
}
if (tool === "pdftoppm") {
  const prefix = args[args.length - 1];
  const fIdx = args.indexOf("-f");
  const page = fIdx >= 0 ? args[fIdx + 1] : "1";
  fs.writeFileSync(prefix + "-" + page + ".png", "PNG");
  process.exit(0);
}
if (tool === "tesseract") {
  const image = args[0];
  if (!image || !fs.existsSync(image)) process.exit(1);
  process.stdout.write(cfg.tesseractTsv || "level\\tpage_num\\tblock_num\\tpar_num\\tline_num\\tword_num\\tleft\\ttop\\twidth\\theight\\tconf\\ttext\\n");
  process.exit(0);
}
if (tool === "python3") {
  if (cfg.fitz === false) process.exit(1);
  const cIdx = args.indexOf("-c");
  const code = cIdx >= 0 ? args[cIdx + 1] : "";
  if (cIdx >= 0 && args.length > cIdx + 2) {
    if (code && code.includes("get_text")) {
      process.stdout.write(JSON.stringify(cfg.fitzPages || {}));
      process.exit(0);
    }
    if (code && code.includes("find_tables")) {
      process.stdout.write(JSON.stringify(cfg.fitzTables || []));
      process.exit(0);
    }
    process.stdout.write(JSON.stringify(cfg.toc || []));
    process.exit(0);
  }
  if (code && code.includes("fitz")) process.exit(0);
  process.exit(1);
}
process.exit(0);
`;
}

interface StubRunOptions {
  root: string;
  stubs: string[];
  config?: Record<string, unknown>;
  tmpdir?: string;
}

function writeStubs(dir: string, tools: string[]): void {
  mkdirSync(dir, { recursive: true });
  for (const tool of tools) {
    const file = join(dir, tool);
    writeFileSync(file, stubBody(tool));
    chmodSync(file, 0o755);
  }
}

function runConvert(args: string[], options: StubRunOptions): { code: number; stdout: string; stderr: string; out: string } {
  const work = join(options.root, `run-${++runCounter}`);
  const bin = join(work, "bin");
  writeStubs(bin, options.stubs);
  const cfgPath = join(work, "config.json");
  writeFileSync(cfgPath, JSON.stringify(options.config ?? {}));
  const tempRoot = options.tmpdir ?? join(work, "tmp");
  mkdirSync(tempRoot, { recursive: true });
  const r = spawnSync(process.execPath, [TSX_CLI, CONVERT_SOURCE, ...args], {
    encoding: "utf-8",
    env: {
      ...process.env,
      PATH: `${bin}:${NODE_BIN_DIR}`,
      CONVERT_STUB_CONFIG: cfgPath,
      TMPDIR: tempRoot,
    },
  });
  const stdout = r.stdout ?? "";
  const stderr = r.stderr ?? "";
  return { code: r.status ?? -1, stdout, stderr, out: `${stdout}${stderr}` };
}

function longText(): string {
  return "This page carries enough mechanical rules text to clear the two hundred character scan floor with room to spare. ".repeat(4);
}

function validRecord(): any {
  return {
    schema_version: 1,
    source_workflow: "convert",
    provenance: "tool",
    justification: "",
    converter: { name: "poppler", version: "26.08.0" },
    source: { path: "source.pdf", sha256: "a".repeat(64) },
    phase1: { page: 1, fidelity: 88 },
    reading_order: { score: 62, metric: "lcs-block-sequence" },
    ocr: { used: false, confidence: null, mean_chars_per_page: 1200 },
    pages: [
      { page: 1, content_type: "phase-1 trial", fidelity: 88, artifacts: [], disposition: "none" },
      { page: 2, content_type: "table", fidelity: 94, artifacts: ["1 merged cell expanded"], disposition: "waived" },
    ],
    artifacts: [{ page: 2, kind: "table", description: "1 merged cell expanded", disposition: "waived" }],
    cross_converter: {
      comparisons: [{ page: 1, converter: "pymupdf", disagreements: 0, disposition: "none" }],
      single_converter_justification: "",
    },
  };
}

await withTempRoot("convert-tooling-", async (TMP) => {
  const pdf = join(TMP, "fixture.pdf");
  writeMinimalPdf(pdf);

  test("T825/REQ-670: probe detects hidden text, columns, tables, encryption, scan need, and bookmarks", () => {
    const page = [
      "Left column rules prose one               Right column rules prose one",
      "Left column rules prose two               Right column rules prose two",
      "| Name | Value |",
      "| Might | 4 |",
      longText(),
    ].join("\n");
    const layout = `${page}\f\n${longText()}`;
    const xml = `<pdf2xml><page number="1">${"<text>Visible body text</text>".repeat(4)}<text>| Name | Value |</text><text>| Might | 4 |</text></page><page number="2"><text>More visible body text</text></page></pdf2xml>`;
    const xmlHidden = xml.replace("</pdf2xml>", "<text>Hidden layer words</text></pdf2xml>");
    const r = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo", "python3"],
      config: {
        version: "26.08.0",
        info: "Pages: 2\nEncrypted: yes\n",
        layout,
        plain: layout,
        xml,
        xmlHidden,
        toc: [
          { level: 1, title: "Combat", page: 1 },
          { level: 2, title: "Tables", page: 2 },
        ],
      },
    });
    assert(r.code === 0, `probe failed: ${r.out}`);
    const probe = JSON.parse(r.stdout);
    assert(probe.page_count === 2, `page_count wrong: ${probe.page_count}`);
    assert(probe.encrypted === true, "encryption not detected");
    assert(probe.hidden_text_layer?.detected === true, `hidden layer not detected: ${JSON.stringify(probe.hidden_text_layer)}`);
    assert(probe.columns?.count >= 2 && probe.columns?.multi_column === true, `columns not detected: ${JSON.stringify(probe.columns)}`);
    assert(Array.isArray(probe.tables) && probe.tables.length >= 1, `tables not detected: ${JSON.stringify(probe.tables)}`);
    assert(probe.tables[0].page === 1 && probe.tables[0].rows === 2 && probe.tables[0].columns === 2, `table shape wrong: ${JSON.stringify(probe.tables[0])}`);
    assert(probe.scan_ocr_needed === false, `unexpected scan need: ${probe.scan_ocr_needed}`);
    assert(probe.toc_bookmarks?.available === true && probe.toc_bookmarks?.count === 2, `bookmarks wrong: ${JSON.stringify(probe.toc_bookmarks)}`);
  });

  test("T825/REQ-670: probe flags scan/OCR need below the 200-character floor", () => {
    const r = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo", "pdftoppm", "tesseract"],
      config: {
        info: "Pages: 1\nEncrypted: no\n",
        layout: "Short",
        plain: "Short",
        xml: "<pdf2xml><page number=\"1\"><text>Short</text></page></pdf2xml>",
      },
    });
    assert(r.code === 0, `probe failed: ${r.out}`);
    const probe = JSON.parse(r.stdout);
    assert(probe.scan_ocr_needed === true, "short text must flag scan/OCR need");
    assert(probe.mean_chars_per_page < 200, `mean chars wrong: ${probe.mean_chars_per_page}`);
  });

  test("T825/REQ-670: mandatory utilities are checked in fixed order and named when missing", () => {
    const config = {
      info: "Pages: 1\nEncrypted: no\n",
      layout: "Short",
      plain: "Short",
      xml: "<pdf2xml><page number=\"1\"><text>Short</text></page></pdf2xml>",
    };
    const cases: Array<[string[], string]> = [
      [[], "pdftotext"],
      [["pdftotext"], "pdftohtml"],
      [["pdftotext", "pdftohtml"], "pdfinfo"],
      [["pdftotext", "pdftohtml", "pdfinfo"], "pdftoppm"],
      [["pdftotext", "pdftohtml", "pdfinfo", "pdftoppm"], "tesseract"],
    ];
    for (const [stubs, missing] of cases) {
      const r = runConvert(["probe", pdf], { root: TMP, stubs, config });
      assert(r.code === 1, `missing ${missing} must exit 1, got ${r.code}: ${r.out}`);
      assert(r.out.includes(missing), `missing utility not named: expected ${missing} in ${r.out}`);
      if (stubs.length === 0) assert(r.out.includes("pdftotext"), "first missing must be pdftotext");
    }
  });

  test("T825/REQ-670: absent PyMuPDF falls back to poppler and records bookmarks unavailable", () => {
    const text = longText();
    const r = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: {
        info: "Pages: 1\nEncrypted: no\n",
        layout: text,
        plain: text,
        xml: `<pdf2xml><page number="1"><text>${text}</text></page></pdf2xml>`,
      },
    });
    assert(r.code === 0, `probe fallback failed: ${r.out}`);
    const probe = JSON.parse(r.stdout);
    assert(probe.toc_bookmarks?.available === false, `bookmarks should be unavailable: ${JSON.stringify(probe.toc_bookmarks)}`);
    assert(typeof probe.toc_bookmarks?.reason === "string" && probe.toc_bookmarks.reason.length > 0, "unavailable bookmarks must carry a reason");
    assert(probe.page_count === 1, `poppler fallback page count wrong: ${probe.page_count}`);
  });

  test("T825/REQ-670: annotate writes ATX headings, page comments, derived anchors, front-matter exclusion, and table candidates without changing the source", () => {
    const beforeHash = hashFile(pdf);
    const beforeText = readFileSync(pdf, "utf-8");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<fontspec id="1" size="18" family="Times" color="#000000"/>
<fontspec id="2" size="14" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="100" height="20" font="1">Credits</text>
<text top="35" left="10" width="100" height="12" font="0">ISBN 0-916211-00-0</text>
<text top="60" left="10" width="200" height="20" font="1">Table of Contents</text>
<text top="85" left="10" width="100" height="14" font="0">Combat Overview</text>
<text top="110" left="10" width="150" height="20" font="1">Combat</text>
<text top="135" left="10" width="120" height="16" font="2">Combat</text>
<text top="160" left="10" width="200" height="14" font="0">Roll a die and add the modifier.</text>
<text top="180" left="10" width="200" height="14" font="0">| Name | Value |</text>
<text top="195" left="10" width="200" height="14" font="0">| Might | 4 |</text>
</page>
<page number="2">
<text top="10" left="10" width="150" height="20" font="1">Resolution</text>
<text top="35" left="10" width="120" height="16" font="2">Combat</text>
<text top="60" left="10" width="200" height="14" font="0">Resolve the check.</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "annotated.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: {
        info: "Pages: 2\nEncrypted: no\n",
        layout: "Combat\nRoll a die and add the modifier.\n\f\nResolution\nResolve the check.\n",
        plain: "Combat\nRoll a die and add the modifier.\n\f\nResolution\nResolve the check.\n",
        xml,
      },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(markdown.includes("<!-- page 1 -->"), "page 1 comment missing");
    assert(markdown.includes("<!-- page 2 -->"), "page 2 comment missing");
    assert(markdown.includes("# Combat {#combat}"), `missing first derived anchor: ${markdown}`);
    assert(markdown.includes("## Combat {#combat-1}"), `collision anchor missing: ${markdown}`);
    assert(markdown.includes("## Combat {#combat-2}"), `cross-page collision anchor missing: ${markdown}`);
    assert(markdown.includes("# Resolution {#resolution}"), `missing page 2 heading: ${markdown}`);
    assert(markdown.includes("<!-- table-candidate page=1 rows=2 columns=2 -->"), `table candidate missing: ${markdown}`);
    assert(markdown.includes("Roll a die and add the modifier."), "body text missing");
    assert(!markdown.includes("Credits"), "front-matter heading not excluded");
    assert(!markdown.includes("ISBN"), "front-matter body not excluded");
    assert(!markdown.includes("Table of Contents"), "generated TOC heading not excluded");
    assert(!markdown.includes("Combat Overview"), "TOC body not excluded");
    assert(hashFile(pdf) === beforeHash && readFileSync(pdf, "utf-8") === beforeText, "annotate modified the source PDF");
  });

  test("T825/REQ-670: fidelity computes order-insensitive content fidelity and separate reading order", () => {
    const block1 =
      "Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega one two three four five six seven eight nine ten.";
    const block2 =
      "Red orange yellow green blue indigo violet crimson amber azure beige coral denim emerald fuchsia gold hazel ivory jade khaki lilac magenta navy olive peach quartz rose silver bronze copper.";
    const source = `${block1}\n${block2}\n`;
    const reversed = join(TMP, "reversed.md");
    writeFileSync(reversed, `${block2}\n\n${block1}\n`);
    const commonConfig = {
      version: "26.08.0",
      info: "Pages: 1\nEncrypted: no\n",
      layout: source,
      plain: source,
      xml: `<pdf2xml><page number="1"><text>${source}</text></page></pdf2xml>`,
    };
    const out1 = join(TMP, "fidelity-reversed.json");
    const r1 = runConvert(
      ["fidelity", pdf, "--converted", reversed, "--out", out1, "--single-converter-justification", "only poppler is available"],
      { root: TMP, stubs: ["pdftotext", "pdftohtml", "pdfinfo"], config: commonConfig },
    );
    assert(r1.code === 0, `fidelity failed: ${r1.out}`);
    const record1 = JSON.parse(readFileSync(out1, "utf-8"));
    assert(record1.pages[0].fidelity === 100, `order-insensitive fidelity should be 100: ${record1.pages[0].fidelity}`);
    assert(record1.reading_order.score < 100, `reading order should be separate and low: ${record1.reading_order.score}`);
    assert(record1.reading_order.metric && record1.reading_order.metric.length > 0, "reading-order metric missing");
    assert(record1.schema_version === 1, "schema_version wrong");
    assert(record1.source_workflow === "convert", "default source_workflow wrong");
    assert(record1.provenance === "tool", "default provenance wrong");
    assert(record1.converter.name === "poppler" && record1.converter.version === "26.08.0", `converter wrong: ${JSON.stringify(record1.converter)}`);
    assert(record1.source.sha256 === sha256(readFileSync(pdf)), "source sha256 mismatch");
    assert(record1.ocr.used === false && record1.ocr.confidence === null, `OCR should be unused: ${JSON.stringify(record1.ocr)}`);
    assert(record1.cross_converter.single_converter_justification.includes("poppler"), "single-converter justification missing");
    assert(validateConversionRecord(record1).length === 0, `emitted record does not validate: ${validateConversionRecord(record1).join("; ")}`);

    const dropped = join(TMP, "dropped.md");
    writeFileSync(dropped, `${block1.replace(" omega one", " one")}\n${block2}\n`);
    const out2 = join(TMP, "fidelity-dropped.json");
    const r2 = runConvert(
      ["fidelity", pdf, "--converted", dropped, "--out", out2, "--single-converter-justification", "only poppler is available"],
      { root: TMP, stubs: ["pdftotext", "pdftohtml", "pdfinfo"], config: commonConfig },
    );
    assert(r2.code === 0, `fidelity dropped-token run failed: ${r2.out}`);
    const record2 = JSON.parse(readFileSync(out2, "utf-8"));
    assert(record2.pages[0].fidelity < 100 && record2.pages[0].fidelity >= 90, `dropped token should lower fidelity below 100: ${record2.pages[0].fidelity}`);
  });

  test("T825/REQ-670: OCR path records tesseract confidence after rendering", () => {
    const out = join(TMP, "fidelity-ocr.json");
    const converted = join(TMP, "ocr.md");
    writeFileSync(converted, "Hello world\n");
    const tsv = [
      "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext",
      "5\t1\t1\t1\t1\t1\t0\t0\t10\t10\t80\tHello",
      "5\t1\t1\t1\t1\t2\t10\t0\t10\t10\t90\tworld",
      "",
    ].join("\n");
    const r = runConvert(
      ["fidelity", pdf, "--converted", converted, "--out", out, "--single-converter-justification", "single poppler path"],
      {
        root: TMP,
        stubs: ["pdftotext", "pdftohtml", "pdfinfo", "pdftoppm", "tesseract"],
        config: {
          version: "26.08.0",
          info: "Pages: 1\nEncrypted: no\n",
          layout: "Hello world",
          plain: "Hello world",
          xml: "<pdf2xml><page number=\"1\"><text>Hello world</text></page></pdf2xml>",
          tesseractTsv: tsv,
        },
      },
    );
    assert(r.code === 0, `OCR fidelity failed: ${r.out}`);
    const record = JSON.parse(readFileSync(out, "utf-8"));
    assert(record.ocr.used === true, "OCR not recorded as used");
    assert(record.ocr.confidence === 85, `OCR confidence wrong: ${record.ocr.confidence}`);
    assert(record.ocr.mean_chars_per_page < 200, "OCR mean chars wrong");
  });

  test("T825/REQ-670: fidelity records comparisons, artifacts, provenance, source_workflow, and refuses missing inputs", () => {
    const source =
      "**Might:** roll a die and add four to the result when the check is made during combat. ".repeat(3) + "\n";
    const converted = join(TMP, "compare.md");
    writeFileSync(converted, source);
    const out = join(TMP, "fidelity-compare.json");
    const r = runConvert(
      [
        "fidelity",
        pdf,
        "--converted",
        converted,
        "--out",
        out,
        "--comparison",
        "1:pymupdf:2:waived",
        "--artifact",
        "1:table:fixed:merged cell expanded",
        "--provenance",
        "hand-authored",
        "--justification",
        "manual table repair",
        "--source-workflow",
        "markdown",
      ],
      {
        root: TMP,
        stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
        config: {
          version: "26.08.0",
          info: "Pages: 1\nEncrypted: no\n",
          layout: source,
          plain: source,
          xml: `<pdf2xml><page number="1"><text>${source}</text></page></pdf2xml>`,
        },
      },
    );
    assert(r.code === 0, `fidelity compare run failed: ${r.out}`);
    const record = JSON.parse(readFileSync(out, "utf-8"));
    assert(record.provenance === "hand-authored" && record.justification === "manual table repair", "provenance/justification not recorded");
    assert(record.source_workflow === "markdown", `source_workflow wrong: ${record.source_workflow}`);
    const comparison = record.cross_converter.comparisons[0];
    assert(comparison?.page === 1 && comparison?.converter === "pymupdf" && comparison?.disagreements === 2 && comparison?.disposition === "waived", `comparison wrong: ${JSON.stringify(comparison)}`);
    const artifact = record.artifacts[0];
    assert(artifact?.page === 1 && artifact?.kind === "table" && artifact?.disposition === "fixed" && artifact?.description === "merged cell expanded", `artifact wrong: ${JSON.stringify(artifact)}`);
    assert(record.pages[0].artifacts.includes("merged cell expanded"), "page row omits artifact description");
    assert(validateConversionRecord(record).length === 0, `compare record invalid: ${validateConversionRecord(record).join("; ")}`);

    const baseConfig = {
      version: "26.08.0",
      info: "Pages: 1\nEncrypted: no\n",
      layout: source,
      plain: source,
      xml: `<pdf2xml><page number="1"><text>${source}</text></page></pdf2xml>`,
    };
    const missingCross = runConvert(["fidelity", pdf, "--converted", converted, "--out", join(TMP, "none.json")], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: baseConfig,
    });
    assert(missingCross.code === 1, `no comparison or justification must exit 1: ${missingCross.out}`);
    assert(missingCross.out.includes("single-converter") || missingCross.out.includes("--comparison"), `missing input not named: ${missingCross.out}`);

    const missingJustification = runConvert(
      [
        "fidelity",
        pdf,
        "--converted",
        converted,
        "--out",
        join(TMP, "none-hand.json"),
        "--comparison",
        "1:pymupdf:0:none",
        "--provenance",
        "hand-authored",
      ],
      { root: TMP, stubs: ["pdftotext", "pdftohtml", "pdfinfo"], config: baseConfig },
    );
    assert(missingJustification.code === 1, `hand-authored without justification must exit 1: ${missingJustification.out}`);
    assert(missingJustification.out.includes("--justification"), `missing justification not named: ${missingJustification.out}`);
  });

  test("T825/REQ-670: structured record validation rejects invalid shapes and independent thresholds", () => {
    const good = validRecord();
    assert(validateConversionRecord(good).length === 0, `valid record rejected: ${validateConversionRecord(good).join("; ")}`);

    const missingPages = validRecord();
    delete missingPages.pages;
    assert(validateConversionRecord(missingPages).some((e: string) => e.includes("pages")), "missing pages not reported");

    const emptyPages = validRecord();
    emptyPages.pages = [];
    assert(validateConversionRecord(emptyPages).some((e: string) => e.includes("pages")), "empty pages not reported");

    const noCross = validRecord();
    noCross.cross_converter = { comparisons: [], single_converter_justification: "" };
    assert(validateConversionRecord(noCross).some((e: string) => e.includes("comparison") || e.includes("single_converter")), "empty comparisons not reported");

    const pending = validRecord();
    pending.pages[1].disposition = "pending";
    assert(validateConversionRecord(pending).some((e: string) => e.includes("disposition") || e.includes("pending")), "pending disposition not reported");

    const lowFidelity = validRecord();
    lowFidelity.pages[1].fidelity = 85;
    assert(validateConversionRecord(lowFidelity).some((e: string) => e.includes("fidelity") || e.includes("90")), "low content fidelity not reported");

    const lowPhase1 = validRecord();
    lowPhase1.phase1.fidelity = 60;
    assert(validateConversionRecord(lowPhase1).some((e: string) => e.includes("phase1") || e.includes("70")), "low phase-1 fidelity not reported");

    const handAuthored = validRecord();
    handAuthored.provenance = "hand-authored";
    handAuthored.justification = "";
    assert(validateConversionRecord(handAuthored).some((e: string) => e.includes("justification")), "hand-authored justification not reported");

    const wrongType = validRecord();
    wrongType.converter = "poppler";
    assert(validateConversionRecord(wrongType).some((e: string) => e.includes("converter")), "wrong converter type not reported");

    const lowReadingOrder = validRecord();
    lowReadingOrder.reading_order.score = 5;
    assert(validateConversionRecord(lowReadingOrder).length === 0, "reading-order score must not be compared to fidelity thresholds");
  });

  test("T825/REQ-670: missing input files and required flags fail named", () => {
    const config = { info: "Pages: 1\nEncrypted: no\n", layout: "Short", plain: "Short", xml: "<pdf2xml/>" };
    const missingFile = runConvert(["probe", join(TMP, "nope.pdf")], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo", "pdftoppm", "tesseract"],
      config,
    });
    assert(missingFile.code !== 0 && missingFile.out.includes("nope.pdf"), `missing input not named: ${missingFile.out}`);

    const noOut = runConvert(["annotate", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
    });
    assert(noOut.code === 1 && noOut.out.includes("--out"), `missing --out not named: ${noOut.out}`);

    const noOutFidelity = runConvert(["fidelity", pdf, "--converted", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
    });
    assert(noOutFidelity.code === 1 && noOutFidelity.out.includes("--out"), `fidelity missing --out not named: ${noOutFidelity.out}`);
  });

  test("T825/REQ-670: CBR2-R1 two-column page keeps column order across same-y lines", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<fontspec id="1" size="18" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="420" height="20" font="1">Layout</text>
<text top="40" left="10" width="180" height="12" font="0">Left column first line</text>
<text top="40" left="260" width="180" height="12" font="0">Right column first line</text>
<text top="55" left="10" width="180" height="12" font="0">Left column second line</text>
<text top="55" left="260" width="180" height="12" font="0">Right column second line</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "columns.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: { info: "Pages: 1\nEncrypted: no\n", layout: "", plain: "", xml },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(markdown.includes("# Layout {#layout}"), `full-width heading missing: ${markdown}`);
    const leftFirst = markdown.indexOf("Left column first line");
    const leftSecond = markdown.indexOf("Left column second line");
    const rightFirst = markdown.indexOf("Right column first line");
    const rightSecond = markdown.indexOf("Right column second line");
    assert(
      leftFirst >= 0 && leftSecond > leftFirst && rightFirst > leftSecond && rightSecond > rightFirst,
      `columns interleaved or merged:\n${markdown}`,
    );
    assert(!markdown.includes("Left column first line Right column first line"), "same-y column lines were merged");
  });

  test("T825/REQ-670: CBR2-R1 font hierarchy confirms headings and rejects all-caps table labels", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<fontspec id="1" size="18" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="200" height="20" font="1">Combat</text>
<text top="35" left="10" width="200" height="12" font="0">DAMAGE BONUS</text>
<text top="50" left="10" width="200" height="12" font="0">Roll a die and add the modifier.</text>
<text top="70" left="10" width="200" height="12" font="0"><b>Gear</b></text>
<text top="85" left="10" width="200" height="12" font="0">Carry the listed equipment.</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "headings.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: { info: "Pages: 1\nEncrypted: no\n", layout: "", plain: "", xml },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(markdown.includes("# Combat {#combat}"), `large-font heading missing: ${markdown}`);
    assert(!markdown.includes("# DAMAGE BONUS") && !markdown.includes("## DAMAGE BONUS"), `all-caps label promoted to heading:\n${markdown}`);
    assert(markdown.includes("DAMAGE BONUS"), `all-caps label dropped:\n${markdown}`);
    assert(markdown.includes("Gear {#gear") && /^#+ Gear \{#gear/m.test(markdown), `bold heading missing:\n${markdown}`);
  });

  test("T825/REQ-670: CBR2-R2 sheet with a CREDITS field is kept and records the excluded page", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<fontspec id="1" size="18" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="200" height="20" font="1">Credits</text>
<text top="35" left="10" width="200" height="12" font="0">ISBN 978-0-000000-00-0</text>
<text top="50" left="10" width="200" height="12" font="0">Ninth Printing</text>
</page>
<page number="2">
<text top="10" left="10" width="200" height="12" font="0">CREDITS: 500</text>
<text top="25" left="10" width="200" height="12" font="0">ALIAS: V</text>
<text top="40" left="10" width="200" height="12" font="0">ROLE: Solo</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "sheet.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: { info: "Pages: 2\nEncrypted: no\n", layout: "", plain: "", xml },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(markdown.includes("CREDITS: 500"), `sheet CREDITS field dropped:\n${markdown}`);
    assert(markdown.includes("ALIAS: V") && markdown.includes("ROLE: Solo"), `sheet fields dropped:\n${markdown}`);
    assert(!markdown.includes("ISBN"), `front-matter ISBN not excluded:\n${markdown}`);
    assert(markdown.includes("<!-- front-matter excluded pages: 1 -->"), `excluded page range comment missing:\n${markdown}`);
    assert(markdown.includes("<!-- front-matter excluded page=1"), `per-page disposition comment missing:\n${markdown}`);
  });

  test("T825/REQ-670: CBR2-R2 rules page headed CREDITS after the boundary and CONDITIONS heading are kept", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<fontspec id="1" size="18" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="200" height="20" font="1">Credits</text>
<text top="35" left="10" width="200" height="12" font="0">ISBN 978-0-000000-00-0</text>
</page>
<page number="2">
<text top="10" left="10" width="200" height="20" font="1">Combat</text>
<text top="35" left="10" width="200" height="12" font="0">Roll a die and add the modifier.</text>
</page>
<page number="3">
<text top="10" left="10" width="200" height="20" font="1">CREDITS</text>
<text top="35" left="10" width="240" height="12" font="0">Starting credits determine the gear a character can buy.</text>
<text top="60" left="10" width="200" height="20" font="1">CONDITIONS</text>
<text top="85" left="10" width="240" height="12" font="0">Apply these conditions after the roll.</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "rules-credits.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo", "python3"],
      config: {
        info: "Pages: 3\nEncrypted: no\n",
        layout: "",
        plain: "",
        xml,
        toc: [
          { level: 1, title: "Credits", page: 1 },
          { level: 1, title: "Combat", page: 2 },
        ],
      },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(markdown.includes("CREDITS {#credits"), `rules page CREDITS heading dropped:\n${markdown}`);
    assert(markdown.includes("Starting credits determine the gear a character can buy."), `rules page body dropped:\n${markdown}`);
    assert(markdown.includes("CONDITIONS {#conditions"), `CONDITIONS heading dropped:\n${markdown}`);
    assert(markdown.includes("Apply these conditions after the roll."), `CONDITIONS body dropped:\n${markdown}`);
    assert(!markdown.includes("ISBN"), `front-matter page not excluded:\n${markdown}`);
  });

  test("T825/REQ-670: CBR2-R3 probe and annotate report the same XML-layout table candidates", () => {
    const filler = longText();
    const layout = `Name       Might       Edge\nAlice      4           2\nBob        3           1\n${filler}`;
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="80" height="12" font="0">Name</text>
<text top="10" left="150" width="80" height="12" font="0">Might</text>
<text top="10" left="300" width="80" height="12" font="0">Edge</text>
<text top="25" left="10" width="80" height="12" font="0">Alice</text>
<text top="25" left="150" width="80" height="12" font="0">4</text>
<text top="25" left="300" width="80" height="12" font="0">2</text>
<text top="40" left="10" width="80" height="12" font="0">Bob</text>
<text top="40" left="150" width="80" height="12" font="0">3</text>
<text top="40" left="300" width="80" height="12" font="0">1</text>
<text top="55" left="10" width="400" height="12" font="0">${filler}</text>
</page>
</pdf2xml>`;
    const config = { info: "Pages: 1\nEncrypted: no\n", layout, plain: layout, xml };
    const probeRun = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
    });
    assert(probeRun.code === 0, `probe failed: ${probeRun.out}`);
    const probe = JSON.parse(probeRun.stdout);
    assert(
      probe.tables.length === 1 && probe.tables[0].rows === 3 && probe.tables[0].columns === 3,
      `probe table candidates wrong: ${JSON.stringify(probe.tables)}`,
    );
    const outPath = join(TMP, "table-parity.md");
    const annotateRun = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
    });
    assert(annotateRun.code === 0, `annotate failed: ${annotateRun.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    assert(
      markdown.includes("<!-- table-candidate page=1 rows=3 columns=3 -->"),
      `annotate table candidate mismatch:\n${markdown}`,
    );
    assert(markdown.includes("| Name | Might | Edge |"), `pipe table header missing:\n${markdown}`);
    assert(markdown.includes("| Alice | 4 | 2 |") && markdown.includes("| Bob | 3 | 1 |"), `pipe table rows missing:\n${markdown}`);
  });

  test("T825/REQ-670: CBR2-R3 multi-page continuation table reassembles once through the pipe renderer", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<pdf2xml>
<fontspec id="0" size="10" family="Times" color="#000000"/>
<page number="1">
<text top="10" left="10" width="200" height="12" font="0">| Name | Value |</text>
<text top="25" left="10" width="200" height="12" font="0">| Alice | 4 |</text>
</page>
<page number="2">
<text top="10" left="10" width="200" height="12" font="0">| Name | Value |</text>
<text top="25" left="10" width="200" height="12" font="0">| Bob | 3 |</text>
</page>
</pdf2xml>`;
    const outPath = join(TMP, "multipage-table.md");
    const r = runConvert(["annotate", pdf, "--out", outPath], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config: { info: "Pages: 2\nEncrypted: no\n", layout: "", plain: "", xml },
    });
    assert(r.code === 0, `annotate failed: ${r.out}`);
    const markdown = readFileSync(outPath, "utf-8");
    const candidates = markdown.match(/<!-- table-candidate/g) ?? [];
    assert(candidates.length === 1, `multi-page table should render once:\n${markdown}`);
    assert(
      markdown.includes("<!-- table-candidate page=1 pages=1-2 rows=3 columns=2 -->"),
      `merged table comment wrong:\n${markdown}`,
    );
    assert(markdown.includes("| Alice | 4 |") && markdown.includes("| Bob | 3 |"), `merged rows missing:\n${markdown}`);
    assert((markdown.match(/\| Name \| Value \|/g) ?? []).length === 1, `continuation header duplicated:\n${markdown}`);
  });

  test("T825/REQ-670: CBR2-R4 sampled fidelity passes when a non-sampled page is low and writes diagnostics", () => {
    const pageText =
      "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen " +
      longText();
    const xml = `<pdf2xml><page number="1"><text top="10" left="10" width="200">${pageText}</text></page><page number="2"><text top="10" left="10" width="200">${pageText}</text></page><page number="3"><text top="10" left="10" width="200">${pageText}</text></page></pdf2xml>`;
    const layout = `${pageText}\f${pageText}\f${pageText}`;
    const converted = join(TMP, "sampled.md");
    const low = pageText.split(" ").slice(0, 5).join(" ");
    writeFileSync(converted, `<!-- page 1 -->\n${pageText}\n<!-- page 2 -->\n${pageText}\n<!-- page 3 -->\n${low}\n`);
    const out = join(TMP, "sampled.json");
    const r = runConvert(
      ["fidelity", pdf, "--converted", converted, "--out", out, "--single-converter-justification", "poppler only"],
      {
        root: TMP,
        stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
        config: { version: "26.08.0", info: "Pages: 3\nEncrypted: no\n", layout, plain: layout, xml },
      },
    );
    assert(r.code === 0, `sampled fidelity refused: ${r.out}`);
    const record = JSON.parse(readFileSync(out, "utf-8"));
    assert(record.pages.some((row: any) => row.content_type === "phase-1 trial"), "phase-1 trial sample row missing");
    assert(!record.pages.some((row: any) => row.page === 3), `non-sampled page should not gate: ${JSON.stringify(record.pages)}`);
    assert(record.diagnostics?.pages?.length === 3, `diagnostics pages wrong: ${JSON.stringify(record.diagnostics)}`);
    assert(record.diagnostics.pages[2].fidelity < 90, `diagnostics should keep the low page metric: ${JSON.stringify(record.diagnostics.pages[2])}`);
    const diagPath = out.replace(/\.json$/, ".diagnostics.json");
    assert(existsSync(diagPath), "diagnostics sidecar was not written");
    const sidecar = JSON.parse(readFileSync(diagPath, "utf-8"));
    assert(sidecar.pages.length === 3 && sidecar.pages[2].fidelity < 90, "diagnostics sidecar content wrong");
    assert(validateConversionRecord(record).length === 0, `sample record invalid: ${validateConversionRecord(record).join("; ")}`);
  });

  test("T825/REQ-670: CBR2-R4 fidelity writes diagnostics even when the sample fails validation", () => {
    const pageText =
      "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen " +
      longText();
    const xml = `<pdf2xml><page number="1"><text top="10" left="10" width="200">${pageText}</text></page></pdf2xml>`;
    const converted = join(TMP, "low-sample.md");
    writeFileSync(converted, "alpha beta gamma delta epsilon\n");
    const out = join(TMP, "low-sample.json");
    const r = runConvert(
      ["fidelity", pdf, "--converted", converted, "--out", out, "--single-converter-justification", "poppler only"],
      {
        root: TMP,
        stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
        config: { version: "26.08.0", info: "Pages: 1\nEncrypted: no\n", layout: pageText, plain: pageText, xml },
      },
    );
    assert(r.code === 1, `low sample should refuse: ${r.out}`);
    assert(r.out.includes("record validation") || r.out.includes("refusing"), `refusal not named: ${r.out}`);
    const diagPath = out.replace(/\.json$/, ".diagnostics.json");
    assert(existsSync(diagPath), "diagnostics sidecar missing on refusal");
    const sidecar = JSON.parse(readFileSync(diagPath, "utf-8"));
    assert(sidecar.pages.length === 1 && sidecar.pages[0].fidelity < 90, `refusal diagnostics wrong: ${JSON.stringify(sidecar)}`);
  });

  test("T825/REQ-670: CBR2-R4 validator requires sampled rows and rejects missing dispositions", () => {
    const missingTrial = validRecord();
    missingTrial.pages = missingTrial.pages.filter((row: any) => row.content_type !== "phase-1 trial");
    assert(
      validateConversionRecord(missingTrial).some((error: string) => error.includes("phase-1 trial")),
      "missing phase-1 trial row not reported",
    );
    const missingContent = validRecord();
    missingContent.pages = [missingContent.pages[0]];
    assert(
      validateConversionRecord(missingContent).some((error: string) => error.includes("content-type") || error.includes("representative")),
      "missing representative content-type sample not reported",
    );
    const missingDisposition = validRecord();
    delete missingDisposition.pages[1].disposition;
    assert(
      validateConversionRecord(missingDisposition).some((error: string) => error.includes("disposition")),
      "missing page disposition not reported",
    );
  });

  test("T825/REQ-670: CBR2-R5 large block sequence uses linear memory under default heap", () => {
    const childPath = join(TMP, "reading-order-child.ts");
    const modulePath = join(ROOT, "scripts", "lib", "convert-pdf.ts");
    writeFileSync(
      childPath,
      `import { readingOrderScore } from ${JSON.stringify(modulePath)};\n` +
        `const n = 10000;\n` +
        `const lines = Array.from({ length: n }, (_, i) => \`Block \${i} semantic content for reading order\`);\n` +
        `const source = lines.join("\\n");\n` +
        `const converted = lines.map((line, i) => (i % 997 === 0 ? line + " edited" : line)).join("\\n");\n` +
        `const before = process.memoryUsage().heapUsed;\n` +
        `const score = readingOrderScore(source, converted);\n` +
        `const heapDelta = process.memoryUsage().heapUsed - before;\n` +
        `console.log(JSON.stringify({ score, heapDelta }));\n`,
    );
    const result = spawnSync(process.execPath, [TSX_CLI, childPath], {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 120_000,
      env: { ...process.env },
    });
    assert(result.status === 0, `10k reading-order child failed (status ${result.status}): ${result.stderr ?? ""}`);
    const parsed = JSON.parse((result.stdout ?? "").trim().split("\n").pop() ?? "{}");
    assert(parsed.score > 90, `reading-order score too low: ${JSON.stringify(parsed)}`);
    assert(parsed.heapDelta < 256 * 1024 * 1024, `reading order used quadratic memory: ${parsed.heapDelta}`);
  });

  test("T825/REQ-670: CBR2-R5 reading order aggregates per page when page comments exist", () => {
    const source = "<!-- page 1 -->\nA B C\n<!-- page 2 -->\nD E F\n";
    const converted = "<!-- page 1 -->\nD E F\n<!-- page 2 -->\nA B C\n";
    assert(readingOrderScore(source, converted) === 0, `per-page aggregation not applied: ${readingOrderScore(source, converted)}`);
  });

  test("T825/REQ-670: CBR2-R6 probe reuses the shared extraction cache across runs", () => {
    const filler = longText();
    const config = {
      info: "Pages: 1\nEncrypted: no\n",
      layout: filler,
      plain: filler,
      xml: `<pdf2xml><page number="1"><text top="10" left="10" width="400">${filler}</text></page></pdf2xml>`,
      callLog: join(TMP, "cache-calls.log"),
    };
    const cacheEnv = join(TMP, "cache-env");
    mkdirSync(cacheEnv, { recursive: true });
    const first = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
      tmpdir: cacheEnv,
    });
    assert(first.code === 0, `first probe failed: ${first.out}`);
    const callsAfterFirst = readFileSync(config.callLog, "utf-8")
      .split("\n")
      .filter((line) => line.startsWith("pdftohtml ")).length;
    assert(callsAfterFirst === 2, `expected two pdftohtml calls on cold probe, got ${callsAfterFirst}`);
    const second = runConvert(["probe", pdf], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo"],
      config,
      tmpdir: cacheEnv,
    });
    assert(second.code === 0, `second probe failed: ${second.out}`);
    const callsAfterSecond = readFileSync(config.callLog, "utf-8")
      .split("\n")
      .filter((line) => line.startsWith("pdftohtml ")).length;
    assert(callsAfterSecond === callsAfterFirst, `probe re-extracted instead of caching: ${callsAfterFirst} -> ${callsAfterSecond}`);
  });

  test("T825/REQ-670: CBR2-R7 fidelity --auto-compare emits PyMuPDF comparison rows", () => {
    const pageText = `Combat overview ${longText()}`;
    const converted = join(TMP, "auto-compare.md");
    writeFileSync(converted, pageText);
    const out = join(TMP, "auto-compare.json");
    const r = runConvert(["fidelity", pdf, "--converted", converted, "--out", out, "--auto-compare"], {
      root: TMP,
      stubs: ["pdftotext", "pdftohtml", "pdfinfo", "python3"],
      config: {
        version: "26.08.0",
        info: "Pages: 1\nEncrypted: no\n",
        layout: pageText,
        plain: pageText,
        xml: `<pdf2xml><page number="1"><text top="10" left="10" width="400">${pageText}</text></page></pdf2xml>`,
        fitzPages: { "1": `${pageText} extra` },
      },
    });
    assert(r.code === 0, `auto-compare failed: ${r.out}`);
    const record = JSON.parse(readFileSync(out, "utf-8"));
    const comparison = record.cross_converter.comparisons.find((row: any) => row.converter === "pymupdf");
    assert(
      comparison && comparison.page === 1 && comparison.disagreements >= 1 && comparison.disposition === "waived",
      `auto comparison row wrong: ${JSON.stringify(record.cross_converter)}`,
    );
    assert(validateConversionRecord(record).length === 0, `auto-compare record invalid: ${validateConversionRecord(record).join("; ")}`);
  });

  test("T825/REQ-670: CBR2-R7 fidelity --auto-compare falls back with a named notice when PyMuPDF is absent", () => {
    const pageText = `Combat overview ${longText()}`;
    const converted = join(TMP, "auto-compare-absent.md");
    writeFileSync(converted, pageText);
    const out = join(TMP, "auto-compare-absent.json");
    const config = {
      version: "26.08.0",
      fitz: false,
      info: "Pages: 1\nEncrypted: no\n",
      layout: pageText,
      plain: pageText,
      xml: `<pdf2xml><page number="1"><text top="10" left="10" width="400">${pageText}</text></page></pdf2xml>`,
    };
    const r = runConvert(
      [
        "fidelity",
        pdf,
        "--converted",
        converted,
        "--out",
        out,
        "--auto-compare",
        "--single-converter-justification",
        "poppler only",
      ],
      { root: TMP, stubs: ["pdftotext", "pdftohtml", "pdfinfo", "python3"], config },
    );
    assert(r.code === 0, `auto-compare fallback failed: ${r.out}`);
    assert(r.out.includes("--auto-compare") && /PyMuPDF/i.test(r.out), `named notice missing: ${r.out}`);
    const record = JSON.parse(readFileSync(out, "utf-8"));
    assert(
      record.cross_converter.comparisons.length === 0 &&
        record.cross_converter.single_converter_justification === "poppler only",
      `fallback justification not preserved: ${JSON.stringify(record.cross_converter)}`,
    );
    const noJustification = runConvert(
      ["fidelity", pdf, "--converted", converted, "--out", join(TMP, "auto-absent-nojust.json"), "--auto-compare"],
      { root: TMP, stubs: ["pdftotext", "pdftohtml", "pdfinfo", "python3"], config },
    );
    assert(noJustification.code === 1, `absent auto-compare without justification must exit 1: ${noJustification.out}`);
    assert(
      noJustification.out.includes("--comparison") || noJustification.out.includes("single-converter"),
      `missing comparison/justification not named: ${noJustification.out}`,
    );
  });

  test("T825/REQ-670: CBR2-R10 combine prefixes anchors/links safely and rejects duplicate labels", () => {
    const a = join(TMP, "book-a.md");
    const b = join(TMP, "book-b.md");
    const out = join(TMP, "combined.md");
    writeFileSync(
      a,
      "<!-- page 1 -->\n# Content Warning {#content-warning}\nSee [the warning](#content-warning) and [web](https://example.com/#content-warning).\nInline `{#content-warning}` and `[code](#content-warning)` stay.\n```md\n# Fenced {#content-warning}\n[fenced](#content-warning)\n```\n",
    );
    writeFileSync(
      b,
      "<!-- page 2 -->\n# Content Warning {#content-warning}\nSee [other](#content-warning).\n",
    );
    const ok = runConvert(["combine", "--out", out, `psg=${a}`, `wom=${b}`], {
      root: TMP,
      stubs: [],
      config: {},
    });
    assert(ok.code === 0, `combine failed: ${ok.out}`);
    const combined = readFileSync(out, "utf-8");
    assert(combined.includes("<!-- page 1 -->") && combined.includes("<!-- page 2 -->"), "page comments lost");
    assert(combined.includes("# Content Warning {#psg-content-warning}"), `psg anchor not prefixed:\n${combined}`);
    assert(combined.includes("# Content Warning {#wom-content-warning}"), `wom anchor not prefixed:\n${combined}`);
    assert(combined.includes("[the warning](#psg-content-warning)"), `psg link target not prefixed:\n${combined}`);
    assert(combined.includes("[other](#wom-content-warning)"), `wom link target not prefixed:\n${combined}`);
    assert(combined.includes("https://example.com/#content-warning"), "external URL fragment was rewritten");
    assert(combined.includes("`{#content-warning}`") && combined.includes("`[code](#content-warning)`"), "inline code was rewritten");
    assert(combined.includes("# Fenced {#content-warning}") && combined.includes("[fenced](#content-warning)"), "fenced code was rewritten");
    assert(combined.includes("source begin label=psg") && combined.includes("source begin label=wom"), "provenance comments missing");

    const duplicate = runConvert(["combine", "--out", join(TMP, "dup.md"), `psg=${a}`, `psg=${b}`], {
      root: TMP,
      stubs: [],
      config: {},
    });
    assert(duplicate.code === 1, `duplicate label must exit 1, got ${duplicate.code}: ${duplicate.out}`);
    assert(duplicate.out.includes("duplicate label") && duplicate.out.includes("psg"), `duplicate label not named: ${duplicate.out}`);
    assert(!existsSync(join(TMP, "dup.md")), "duplicate-label combine wrote output");

    const badLabel = runConvert(["combine", "--out", join(TMP, "bad-label.md"), `Bad_Label=${a}`], {
      root: TMP,
      stubs: [],
      config: {},
    });
    assert(badLabel.code === 1 && badLabel.out.includes("label"), `invalid label not refused: ${badLabel.out}`);
  });
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
