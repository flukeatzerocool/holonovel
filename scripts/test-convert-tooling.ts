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
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { dirname, join } from "node:path";
import { hashFile, sha256 } from "./lib/hash.js";
import { withTempRoot } from "./lib/temp.js";
import { readingOrderScore, validateConversionRecord } from "./lib/convert-pdf.js";
import {
  annotateWebSnapshot,
  extractDeclaredLicense,
  fetchWebSource,
  htmlToMarkdown,
  readWebSnapshot,
  renderWebDecisions,
  stageWebAnnotation,
  writeWebSnapshot,
} from "./lib/convert-web.js";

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

async function testAsync(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`  FAIL ${name}: ${(error as Error).message}`);
  }
}

function startFixtureServer(handler: (url: string, reqCount: number) => { status?: number; headers?: Record<string, string>; body?: string; location?: string }): Promise<{ server: Server; base: string; counts: Map<string, number>; close: () => Promise<void> }> {
  return new Promise((resolve) => {
    const counts = new Map<string, number>();
    const server = createServer((req, res) => {
      const url = req.url ?? "/";
      const count = (counts.get(url) ?? 0) + 1;
      counts.set(url, count);
      const reply = handler(url, count);
      const headers: Record<string, string> = { "content-type": "text/html; charset=utf-8", ...(reply.headers ?? {}) };
      if (reply.location) headers.location = reply.location;
      res.writeHead(reply.status ?? 200, headers);
      res.end(reply.body ?? "");
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({
        server,
        base: `http://127.0.0.1:${port}`,
        counts,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });
}

const FILLER = "This synthetic rule page carries enough mechanical prose to clear the dynamic content floor with room to spare and keeps the fixture deterministic. ".repeat(4);
const BOILERPLATE = "Boilerplate footer text repeated everywhere across the synthetic pages.";
function fixturePage(title: string, body: string, options: { license?: string; author?: string; chrome?: boolean } = {}): string {
  const license = options.license ? `<link rel="license" href="${options.license}">` : "";
  const author = options.author ? `<meta name="author" content="${options.author}">` : "";
  return `<!doctype html><html><head><title>${title}</title>${license}${author}</head><body>` +
    (options.chrome === false ? "" : `<nav><a href="/">Home</a><a href="/login">Login</a></nav><header>Site header</header>`) +
    `<main>${body}</main>` +
    (options.chrome === false ? "" : `<footer>Site footer</footer>`) +
    `</body></html>`;
}
const FIXTURE_PAGES: Record<string, { status?: number; headers?: Record<string, string>; body?: string; location?: string }> = {
  "/robots.txt": { headers: { "content-type": "text/plain" }, body: "User-agent: *\nDisallow: /private\n" },
  "/": {
    body: fixturePage("Synthetic SRD", `<h1>Combat</h1><p>${FILLER}</p><p>${BOILERPLATE}</p>` +
      `<table><tr><th>Roll</th><th>Result</th></tr><tr><td>1</td><td>Miss</td></tr><tr><td>20</td><td>Critical &amp; hit</td></tr></table>` +
      `<p><strong>Difficulty Class:</strong> 15</p><ol><li>Attack</li><li>Damage</li></ol>` +
      `<p>See <a href="/combat">combat rules</a>, <a href="/spells">spells</a>, <a href="/js">script page</a>, ` +
      `<a href="/indexonly">index page</a>, <a href="/private/secret">private</a>, <a href="/login">login</a>, ` +
      `<a href="/file.pdf">pdf</a>, <a href="/redir">redirect</a>, <a href="https://other.example/x">external</a>.</p>`,
      { license: "CC BY 4.0 test declaration", author: "Synthetic Author" }),
  },
  "/combat": {
    body: fixturePage("Combat Rules", `<h1>Combat</h1><h2>Attack Roll</h2><p>${FILLER}</p><p>${BOILERPLATE}</p>` +
      `<table><tr><th>d20</th><th>Outcome</th></tr><tr><td>1</td><td>Miss</td></tr></table>` +
      `<p>Roll <code>1d20</code> and add <em>modifiers</em>. See <a href="/spells">spells</a>.</p>` +
      `<pre>roll = d20 + mod</pre><blockquote><p>Keep it fair.</p></blockquote>`),
  },
  "/spells": {
    body: fixturePage("Spell List", `<h1>Spells</h1><h2>Attack Roll</h2><p>${FILLER}</p><p>${BOILERPLATE}</p>` +
      `<table><tr><th>Spell</th><th>Level</th></tr><tr><td>Light</td><td>0</td></tr></table>`),
  },
  "/js": { body: "<!doctype html><html><body><div id=\"app\"></div><script>document.write('rules')</script></body></html>" },
  "/indexonly": { body: fixturePage("Index", `<h1>Index</h1><p>${FILLER}</p><p>${BOILERPLATE}</p><p>Links only, no mechanics.</p>`) },
  "/private/secret": { body: fixturePage("Secret", `<h1>Secret</h1><p>${FILLER}</p><p><strong>DC:</strong> 10</p>`) },
  "/login": { body: fixturePage("Login", `<h1>Login</h1><p>${FILLER}</p>`) },
  "/file.pdf": { headers: { "content-type": "application/pdf" }, body: "%PDF-1.4" },
  "/redir": { status: 302, location: "/combat" },
  "/missing": { status: 404, body: "not found" },
};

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

  // ── REQ-676 / T831 — web source fetch, snapshot, and HTML conversion ────
  await testAsync("T831/REQ-676: fetch crawls same-origin mechanics, applies G.4 skips, and records provenance", async () => {
    const srv = await startFixtureServer((url) => FIXTURE_PAGES[url] ?? { status: 404, body: "missing" });
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 1, timeoutMs: 2000 });
      const mechanical = result.snapshot.pages.filter((page) => page.classification === "mechanical").map((page) => new URL(page.url).pathname);
      assert(mechanical.includes("/") && mechanical.includes("/combat") && mechanical.includes("/spells"), `mechanical pages wrong: ${mechanical.join(",")}`);
      assert(!mechanical.includes("/js") && !mechanical.includes("/private/secret") && !mechanical.includes("/login") && !mechanical.includes("/file.pdf"), `skipped URL converted: ${mechanical.join(",")}`);
      const reasons = new Set(result.snapshot.skipped.map((skip) => `${new URL(skip.url).pathname}:${skip.reason.split(":")[0]}`));
      assert(reasons.has("/js:js-dependent"), `js-dependent not recorded: ${[...reasons].join(",")}`);
      assert(reasons.has("/indexonly:non-mechanical"), `non-mechanical not recorded: ${[...reasons].join(",")}`);
      assert(reasons.has("/private/secret:robots-disallowed"), `robots skip not recorded: ${[...reasons].join(",")}`);
      assert(result.snapshot.declared_license === "CC BY 4.0 test declaration", `declared license not recorded: ${result.snapshot.declared_license}`);
      assert(result.snapshot.attribution === "Synthetic Author", `attribution not recorded: ${result.snapshot.attribution}`);
      assert(result.snapshot.pages.some((page) => page.url.endsWith("/combat") && page.sha256.length === 64), "per-page hash missing");
      assert(result.snapshot.snapshot_sha256.length === 64, "snapshot hash missing");
    } finally {
      await srv.close();
    }
  });

  await testAsync("T831/REQ-676: fetch enforces rate delay, retries with backoff, timeout, and page budget", async () => {
    const flaky = await startFixtureServer((url, count) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") {
        return { body: fixturePage("Flaky", `<h1>Flaky</h1><p>${FILLER}</p><p><a href="/flaky">next</a></p><p><strong>DC:</strong> 10</p>`) };
      }
      if (url === "/flaky") {
        if (count === 1) return { status: 503, body: "retry" };
        return { body: fixturePage("Flaky Page", `<h1>Flaky Page</h1><p>${FILLER}</p><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>`) };
      }
      return { status: 404, body: "missing" };
    });
    try {
      const sleeps: number[] = [];
      const result = await fetchWebSource(flaky.base + "/", {
        delayMs: 50,
        retries: 2,
        timeoutMs: 2000,
        sleep: async (ms: number) => { sleeps.push(ms); },
      });
      const flakyPage = result.snapshot.pages.find((page) => page.url.endsWith("/flaky"));
      assert(flakyPage?.classification === "mechanical", `retry did not recover page: ${JSON.stringify(flakyPage)}`);
      assert(sleeps.some((ms) => ms === 50), `rate delay not applied: ${sleeps.join(",")}`);
      assert(sleeps.some((ms) => ms === 2000), `backoff not applied: ${sleeps.join(",")}`);
      const budget = await fetchWebSource(flaky.base + "/", { delayMs: 0, retries: 0, maxPages: 1, timeoutMs: 2000 });
      assert(budget.snapshot.page_budget_exhausted && budget.snapshot.skipped.some((skip) => skip.reason === "page-budget-exhausted"), "page budget exhaustion not recorded");
    } finally {
      await flaky.close();
    }
    const failing = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      return { status: 500, body: "err" };
    });
    try {
      const result = await fetchWebSource(failing.base + "/", { delayMs: 0, retries: 0, timeoutMs: 1000 });
      const errors = result.snapshot.pages.filter((page) => page.classification === "error");
      assert(errors.length >= 1 && errors.every((page) => page.skipped_reason?.startsWith("http-") || page.skipped_reason?.startsWith("fetch-failed")), "page failures not recorded");
    } finally {
      await failing.close();
    }
  });

  await testAsync("T831/REQ-676: snapshot round-trips, refuses tamper, and annotates offline", async () => {
    const srv = await startFixtureServer((url) => FIXTURE_PAGES[url] ?? { status: 404, body: "missing" });
    const dir = join(TMP, "web-snapshot");
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      writeWebSnapshot(dir, result);
    } finally {
      await srv.close();
    }
    const reread = readWebSnapshot(dir);
    assert(reread.snapshot.snapshot_sha256 === sha256(JSON.stringify(reread.snapshot.pages.map((page) => ({ url: page.url, sha256: page.sha256 })))), "snapshot hash not reproducible");
    const annotated = annotateWebSnapshot(dir);
    const markdown = readFileSync(annotated.output_path, "utf-8");
    assert(annotated.page_count === 3, `expected 3 mechanical pages, got ${annotated.page_count}`);
    assert(markdown.includes("<!-- source: ") && /sha256:[0-9a-f]{64}/.test(markdown), "page provenance comments missing");
    assert(markdown.includes("| Roll | Result |") && markdown.includes("| 20 | Critical & hit |"), `table not converted:\n${markdown}`);
    assert(markdown.includes("**Difficulty Class:** 15"), "strong inline text missing");
    assert(markdown.includes("`1d20`") && markdown.includes("*modifiers*"), "inline code/emphasis missing");
    assert(markdown.includes("```\nroll = d20 + mod\n```"), "pre fence missing");
    assert(markdown.includes("> Keep it fair."), "blockquote missing");
    assert(markdown.includes("1. Attack") && markdown.includes("2. Damage"), `ordered list missing:\n${markdown}`);
    assert(markdown.includes("#### Combat {#combat}" ) || markdown.includes("# Combat {#combat}"), "heading anchor missing");
    assert(markdown.includes("{#attack-roll}") && markdown.includes("{#attack-roll-1}"), `duplicate heading anchors not made unique:\n${markdown}`);
    assert(!markdown.includes("Site header") && !markdown.includes("Site footer") && !markdown.includes(BOILERPLATE), `chrome or boilerplate leaked:\n${markdown}`);
    assert(annotated.chrome_stripped_elements.nav >= 1 && annotated.chrome_stripped_elements.footer >= 1, `stripped elements not counted: ${JSON.stringify(annotated.chrome_stripped_elements)}`);
    assert(annotated.boilerplate_line_count >= 1, "boilerplate line count missing");
    const decisions = readFileSync(annotated.decisions_path, "utf-8");
    assert(decisions.includes("Stripped chrome element types") && decisions.includes("nav") && decisions.includes("footer"), "DECISIONS (2) stripped types missing");
    assert(decisions.includes("[js-dependent]") && decisions.includes("/js"), "DECISIONS (6) js-dependent missing");
    assert(decisions.includes("[page-budget-exhausted]"), "DECISIONS (6) budget marker missing");
    assert(decisions.includes("Per-page scrape log") && decisions.includes("| URL | Status | Bytes | Content-Type | Classification |"), "DECISIONS (6) scrape log missing");
    assert(decisions.includes("Skipped pages") && decisions.includes("/indexonly") && decisions.includes("/private/secret"), "DECISIONS (6) skipped log missing");
    const body = readFileSync(join(dir, reread.snapshot.pages.find((page) => page.classification === "mechanical")!.path), "utf-8");
    writeFileSync(join(dir, reread.snapshot.pages.find((page) => page.classification === "mechanical")!.path), body + "tamper");
    let tamperMessage = "";
    try {
      readWebSnapshot(dir);
    } catch (error) {
      tamperMessage = (error as Error).message;
    }
    assert(tamperMessage.includes("hash mismatch"), `tampered body not refused: ${tamperMessage}`);
  });

  await testAsync("T831/REQ-676: repeated table rows, separators, and index lists survive boilerplate stripping", async () => {
    const sharedNote = "The same site note appears on every synthetic page.";
    const page = (name: string, link: string) =>
      fixturePage(
        name,
        `<h1>${name}</h1><p>${FILLER}</p><p>${sharedNote}</p>` +
          `<table><tr><th>Key</th><th>Value</th></tr><tr><td>Shared</td><td>Row</td></tr></table>` +
          `<ol><li>Index Entry</li></ol>${link}`,
        { chrome: false },
      );
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") return { body: page("First Page", `<p><a href="/two">two</a></p>`) };
      if (url === "/two") return { body: page("Second Page", `<p><a href="/three">three</a></p>`) };
      if (url === "/three") return { body: page("Third Page", "") };
      return { status: 404, body: "missing" };
    });
    const dir = join(TMP, "web-repeated-content");
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      assert(result.snapshot.pages.filter((p) => p.classification === "mechanical").length === 3, "expected 3 mechanical pages");
      writeWebSnapshot(dir, result);
    } finally {
      await srv.close();
    }
    const annotated = annotateWebSnapshot(dir);
    const markdown = readFileSync(annotated.output_path, "utf-8");
    assert(annotated.boilerplate_line_count >= 3, `repeated paragraph not counted as boilerplate: ${annotated.boilerplate_line_count}`);
    assert(!markdown.includes(sharedNote), `boilerplate paragraph leaked:\n${markdown}`);
    assert((markdown.match(/\| Key \| Value \|/g) ?? []).length === 3, `repeated table headers lost:\n${markdown}`);
    assert((markdown.match(/\| --- \| --- \|/g) ?? []).length === 3, `repeated table separators lost:\n${markdown}`);
    assert((markdown.match(/\| Shared \| Row \|/g) ?? []).length === 3, `repeated table rows lost:\n${markdown}`);
    assert((markdown.match(/1\. Index Entry/g) ?? []).length === 3, `repeated index list entries lost:\n${markdown}`);
  });

  await testAsync("T831/REQ-676: div/ol/ul chrome patterns strip without losing content", async () => {
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") {
        return {
          body:
            `<!doctype html><html><head><title>Chrome</title></head><body>` +
            `<div class="site-nav"><a href="/nav">NavLink</a></div>` +
            `<ol class="breadcrumb"><li>CrumbOne</li></ol>` +
            `<ul class="menu"><li>MenuLink</li></ul>` +
            `<div class="rules-content"><h1>Rules</h1><p>${FILLER}</p>` +
            `<p><strong>DC:</strong> 10</p><ol class="rules-list"><li>KeepMe</li></ol>` +
            `<div class="note-box"><p>KeepDivContent.</p></div></div></body></html>`,
        };
      }
      return { status: 404, body: "missing" };
    });
    const dir = join(TMP, "web-chrome-patterns");
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      writeWebSnapshot(dir, result);
    } finally {
      await srv.close();
    }
    const annotated = annotateWebSnapshot(dir);
    const markdown = readFileSync(annotated.output_path, "utf-8");
    assert(markdown.includes("KeepMe") && markdown.includes("KeepDivContent."), `content lost during chrome stripping:\n${markdown}`);
    assert(!markdown.includes("NavLink") && !markdown.includes("CrumbOne") && !markdown.includes("MenuLink"), `pattern chrome leaked:\n${markdown}`);
    assert((annotated.chrome_stripped_elements.div ?? 0) >= 1 && (annotated.chrome_stripped_elements.ol ?? 0) >= 1 && (annotated.chrome_stripped_elements.ul ?? 0) >= 1, `pattern chrome not counted: ${JSON.stringify(annotated.chrome_stripped_elements)}`);
  });

  await testAsync("T831/REQ-676: short mechanical pages survive and genuine JS shells stay js-dependent", async () => {
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") {
        return {
          body:
            `<!doctype html><html><head><title>Quick</title></head><body><main>` +
            `<h1>Quick Rules</h1><p><strong>DC:</strong> 12</p>` +
            `<table><tr><th>Key</th><th>Value</th></tr><tr><td>AC</td><td>14</td></tr></table>` +
            `<p>See <a href="/shell">the app</a>.</p></main></body></html>`,
        };
      }
      if (url === "/shell") {
        return {
          body:
            `<!doctype html><html><head><title>Shell</title></head><body>` +
            `<div id="app"></div><script>window.__DATA = "rule text"; document.write("rules");</script></body></html>`,
        };
      }
      return { status: 404, body: "missing" };
    });
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      const root = result.snapshot.pages.find((page) => new URL(page.url).pathname === "/");
      const shell = result.snapshot.pages.find((page) => new URL(page.url).pathname === "/shell");
      assert(root?.classification === "mechanical", `short mechanical page misclassified: ${JSON.stringify(root)}`);
      assert((root?.mechanical_indicators ?? 0) > 0, "short mechanical page lacks indicators");
      assert(shell?.classification === "js-dependent" && shell.js_dependent, `genuine JS shell misclassified: ${JSON.stringify(shell)}`);
    } finally {
      await srv.close();
    }
  });

  await testAsync("T831/REQ-676: twenty-line chrome fingerprints deduplicate and absent license stays null", async () => {
    const shared = Array.from({ length: 20 }, (_, i) => `<p>Shared header line ${i + 1} of the synthetic fixture.</p>`).join("");
    const page = (name: string, table: string) =>
      `<!doctype html><html><head><title>${name}</title></head><body><main>${shared}` +
      `<h1>${name}</h1><p>${table}</p>` +
      `<table><tr><th>Key</th><th>Value</th></tr><tr><td>${name}</td><td>Unique</td></tr></table>` +
      `</main></body></html>`;
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") return { body: page("First", `<a href="/second">second</a> ${FILLER}`) };
      if (url === "/second") return { body: page("Second", "second page") };
      return { status: 404, body: "missing" };
    });
    const dir = join(TMP, "web-dedupe");
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      assert(result.snapshot.declared_license === null && result.snapshot.attribution === null, "absent license/attribution must be null");
      writeWebSnapshot(dir, result);
    } finally {
      await srv.close();
    }
    const annotated = annotateWebSnapshot(dir);
    assert(annotated.chrome_dedup_line_count >= 20, `expected 20-line fingerprint dedup, got ${annotated.chrome_dedup_line_count}`);
    const markdown = readFileSync(annotated.output_path, "utf-8");
    const occurrences = markdown.split("Shared header line 1 of the synthetic fixture.").length - 1;
    assert(occurrences === 1, `deduplicated header block should appear once, got ${occurrences}`);
  });

  await testAsync("T831/REQ-676: htmlToMarkdown resolves links and entities and derives anchors", async () => {
    const anchors = new Set<string>();
    const md = htmlToMarkdown(
      `<h1>Conditions &amp; Effects</h1><p>Use <a href="/combat">the rules</a> &lt;now&gt;.</p><ul><li>One</li><li>Two</li></ul>`,
      "https://example.test/spells",
      anchors,
    );
    assert(md.includes("# Conditions & Effects {#conditions-effects}"), `entity/heading conversion wrong:\n${md}`);
    assert(md.includes("[the rules](https://example.test/combat)"), `link not resolved:\n${md}`);
    assert(md.includes("- One") && md.includes("- Two"), `unordered list wrong:\n${md}`);
  });

  test("T831/REQ-676: convert-source fetch validates flags and missing URL without network", () => {
    const unknown = runConvert(["fetch", "https://example.test/", "--out", join(TMP, "x"), "--bogus"], { root: TMP, stubs: [], config: {} });
    assert(unknown.code === 1 && unknown.out.includes("--bogus") && unknown.out.includes("unknown"), `unknown flag not refused: ${unknown.out}`);
    const missing = runConvert(["fetch", "--out", join(TMP, "x")], { root: TMP, stubs: [], config: {} });
    assert(missing.code === 1 && missing.out.includes("<url>"), `missing URL not named: ${missing.out}`);
    const badUrl = runConvert(["fetch", "ftp://example.test/", "--out", join(TMP, "x")], { root: TMP, stubs: [], config: {} });
    assert(badUrl.code === 1 && badUrl.out.includes("http(s)"), `non-http URL not refused: ${badUrl.out}`);
    const noOut = runConvert(["fetch", "https://example.test/"], { root: TMP, stubs: [], config: {} });
    assert(noOut.code === 1 && noOut.out.includes("--out"), `missing --out not named: ${noOut.out}`);
  });

  await testAsync("T831/REQ-676: crawl reports discovered, visited, not-requested, and unvisited buckets", async () => {
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { headers: { "content-type": "text/plain" }, body: "User-agent: *\nDisallow: /blocked\n" };
      if (url === "/") {
        return {
          body: fixturePage(
            "Root",
            `<h1>Root</h1><p>${FILLER}</p><p><strong>DC:</strong> 10</p>` +
              `<p><a href="/blocked">blocked</a> <a href="/js">js</a> <a href="/second">second</a> <a href="/third">third</a></p>`,
          ),
        };
      }
      if (url === "/js") return { body: "<!doctype html><html><body><div id=\"app\"></div><script>document.write('x')</script></body></html>" };
      if (url === "/second") return { body: fixturePage("Second", `<h1>Second</h1><p>${FILLER}</p><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>`) };
      if (url === "/third") return { body: fixturePage("Third", `<h1>Third</h1><p>${FILLER}</p>`) };
      return { status: 404, body: "missing" };
    });
    try {
      const result = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0, maxPages: 2 });
      const crawl = result.snapshot.crawl;
      assert(Boolean(crawl), "crawl accounting missing from snapshot");
      const path = (url: string) => new URL(url).pathname;
      assert(crawl!.discovered.map(path).includes("/blocked") && crawl!.discovered.map(path).includes("/third"), `discovered bucket incomplete: ${crawl!.discovered.join(",")}`);
      assert(crawl!.visited.map(path).includes("/") && crawl!.visited.map(path).includes("/js") && crawl!.visited.map(path).includes("/second"), `visited bucket wrong: ${crawl!.visited.join(",")}`);
      assert(!crawl!.visited.map(path).includes("/third"), "unvisited URL was visited");
      assert(crawl!.not_requested.some((entry) => path(entry.url) === "/blocked" && entry.reason === "robots-disallowed"), `not_requested bucket wrong: ${JSON.stringify(crawl!.not_requested)}`);
      assert(crawl!.unvisited.map(path).includes("/third"), `unvisited bucket wrong: ${crawl!.unvisited.join(",")}`);
      assert(crawl!.mechanical_pages_visited === 2 && crawl!.page_budget === 2 && crawl!.page_budget_exhausted, `mechanical-page budget semantics wrong: ${JSON.stringify(crawl)}`);
      assert(result.snapshot.total_pages_available === crawl!.discovered.length, "total_pages_available should count discovered URLs");
      const decisions = renderWebDecisions(result.snapshot);
      assert(decisions.includes("Crawl buckets") && decisions.includes("Mechanical-page budget"), `crawl buckets not rendered:\n${decisions}`);
    } finally {
      await srv.close();
    }
  });

  test("T831/REQ-676: license extraction is line-bounded and records its source line", () => {
    const multiline = `<a\n rel="license"\n href="https://example.test/license">CC BY 4.0</a>\n<meta name="license" content="CC BY 4.0">`;
    const meta = extractDeclaredLicense(multiline);
    assert(meta.declared_license === "CC BY 4.0" && meta.source === "meta" && meta.line === 4 && meta.line_bounded, `multiline anchor was not line-bounded: ${JSON.stringify(meta)}`);
    const link = extractDeclaredLicense(`<head>\n<link rel="license" href="https://example.test/license">\n</head>`);
    assert(link.declared_license === "https://example.test/license" && link.source === "link" && link.line === 2, `link extraction provenance wrong: ${JSON.stringify(link)}`);
    const unclosed = extractDeclaredLicense(`<a rel="license" href="x">CC BY 4.0 <span>more</span>`);
    assert(unclosed.declared_license === null && unclosed.source === null, `unclosed anchor crossed lines: ${JSON.stringify(unclosed)}`);
  });

  await testAsync("T831/REQ-676: source selection fallback is recorded in the snapshot and decisions", async () => {
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") return { body: fixturePage("Selected", `<h1>Selected</h1><p>${FILLER}</p><p><strong>DC:</strong> 10</p>`) };
      return { status: 404, body: "missing" };
    });
    try {
      const fetched = await fetchWebSource(srv.base + "/", {
        delayMs: 0,
        retries: 0,
        sourceSelection: { primary: "https://primary.example/", reason: "primary served a JavaScript-only shell" },
      });
      const selection = fetched.snapshot.source_selection;
      assert(selection?.primary === "https://primary.example/" && selection.selected === srv.base + "/", `source selection wrong: ${JSON.stringify(selection)}`);
      if (!selection) throw new Error("source selection missing");
      assert(selection.fallback_used && selection.reason.includes("JavaScript-only"), `fallback not recorded: ${JSON.stringify(selection)}`);
      assert(fetched.snapshot.license_extraction?.line_bounded === true && fetched.snapshot.license_extraction.source === null, "license extraction metadata missing");
      const decisions = renderWebDecisions(fetched.snapshot);
      assert(decisions.includes("Source selection: primary https://primary.example/") && decisions.includes("fallback_used=true"), `source selection not rendered:\n${decisions}`);
    } finally {
      await srv.close();
    }
  });

  await testAsync("T831/REQ-676: snapshot annotation stages to a derived writable directory with trusted freshness and atomic swap", async () => {
    const srv = await startFixtureServer((url) => {
      if (url === "/robots.txt") return { status: 404 };
      if (url === "/") return { body: fixturePage("Pinned", `<h1>Pinned</h1><p>${FILLER}</p><p><strong>DC:</strong> 10</p>`) };
      return { status: 404, body: "missing" };
    });
    const sourceDir = join(TMP, "pinned-source");
    const targetDir = join(TMP, "derived-annotation");
    try {
      const fetched = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      writeWebSnapshot(sourceDir, fetched);
      const snapshotBefore = readFileSync(join(sourceDir, "web-snapshot.json"), "utf-8");
      const pageBefore = readFileSync(join(sourceDir, fetched.snapshot.pages.find((p) => p.path)!.path), "utf-8");
      const first = stageWebAnnotation(sourceDir, targetDir, { slug: "pinned-fixture" });
      assert(!first.reused && /^[0-9a-f]{64}$/.test(first.annotation_freshness_sha256), `first staging result wrong: ${JSON.stringify(first)}`);
      assert(existsSync(join(targetDir, "source", "pinned-fixture.md")) && existsSync(join(targetDir, "DECISIONS.web.md")) && existsSync(join(targetDir, "annotation_manifest.json")), "derived annotation outputs missing");
      assert(readFileSync(join(sourceDir, "web-snapshot.json"), "utf-8") === snapshotBefore, "source snapshot metadata mutated");
      assert(readFileSync(join(sourceDir, fetched.snapshot.pages.find((p) => p.path)!.path), "utf-8") === pageBefore, "source page mutated");
      assert(!existsSync(join(sourceDir, "source")) && !existsSync(join(sourceDir, "DECISIONS.web.md")), "source snapshot received annotation files");
      const reused = stageWebAnnotation(sourceDir, targetDir, { slug: "pinned-fixture" });
      assert(reused.reused && reused.annotation_freshness_sha256 === first.annotation_freshness_sha256, "trusted freshness hash did not reuse the fresh target");
      writeFileSync(join(targetDir, "source", "pinned-fixture.md"), "tampered\n");
      const restaged = stageWebAnnotation(sourceDir, targetDir, { slug: "pinned-fixture" });
      assert(!restaged.reused && restaged.markdown.includes("Pinned"), "tampered derived annotation was not restaged");
      assert(readFileSync(join(targetDir, "source", "pinned-fixture.md"), "utf-8") === first.markdown, "restaged markdown differs");
      assert(readFileSync(join(sourceDir, "web-snapshot.json"), "utf-8") === snapshotBefore, "source snapshot changed during restage");

      // Swap failure restores the prior derived directory.
      const oldMarkdown = readFileSync(join(targetDir, "source", "pinned-fixture.md"), "utf-8");
      writeFileSync(join(sourceDir, "ruleset.json"), "{\"name\":\"Pinned Fixture\"}\n");
      let calls = 0;
      let swapError = "";
      try {
        stageWebAnnotation(sourceDir, targetDir, {
          slug: "pinned-fixture",
          copyFiles: ["ruleset.json"],
          renameImpl: (from, to) => {
            calls++;
            if (from.includes(".staging-")) throw new Error("simulated swap failure");
            renameSync(from, to);
          },
        });
      } catch (error) {
        swapError = (error as Error).message;
      }
      assert(calls >= 2 && swapError.includes("simulated swap failure"), `swap failure not exercised: calls=${calls} error=${swapError}`);
      assert(readFileSync(join(targetDir, "source", "pinned-fixture.md"), "utf-8") === oldMarkdown, "swap failure did not restore the prior target");
    } finally {
      await srv.close();
    }
  });

  await testAsync("T831/REQ-676: snapshot intake refuses invalid slugs, traversal paths, and symlinked pages", async () => {
    const makeSnapshot = (dir: string, pagePath: string, pageBody: string, slug = "safe-slug") => {
      mkdirSync(join(dir, "pages"), { recursive: true });
      const pageHash = sha256(pageBody);
      const pages = [{ url: "https://example.test/", path: pagePath, status: 200, bytes: pageBody.length, content_type: "text/html", classification: "mechanical", mechanical_indicators: 1, sha256: pageHash, js_dependent: false, skipped_reason: null, title: "T" }];
      const snapshot = {
        schema_version: 1, source_url: "https://example.test/", slug, fetched_at: "2026-01-01T00:00:00.000Z", crawler: "test",
        protocol: { delay_ms: 0, max_retries: 0, backoff_ms: [], timeout_ms: 1000, max_depth: 1, max_pages: 1, max_bytes: 1000, dynamic_text_floor: 500, consecutive_failure_limit: 3, chrome_fingerprint_lines: 20 },
        pages, skipped: [], declared_license: null, attribution: null, chrome_stripped_elements: {}, chrome_dedup_line_count: 0, boilerplate_line_count: 0,
        page_budget_exhausted: false, total_pages_available: 1, snapshot_sha256: sha256(JSON.stringify(pages.map((p) => ({ url: p.url, sha256: p.sha256 })))),
      };
      writeFileSync(join(dir, "web-snapshot.json"), JSON.stringify(snapshot, null, 2) + "\n");
    };
    const traversal = join(TMP, "bad-traversal");
    makeSnapshot(traversal, "../outside.html", "outside");
    let traversalMessage = "";
    try { readWebSnapshot(traversal); } catch (error) { traversalMessage = (error as Error).message; }
    assert(traversalMessage.includes("escapes the snapshot directory"), `traversal not refused: ${traversalMessage}`);

    const symlinkDir = join(TMP, "bad-symlink");
    const outsideFile = join(TMP, "outside-page.html");
    writeFileSync(outsideFile, "outside page body");
    makeSnapshot(symlinkDir, "pages/0000.html", "outside page body");
    symlinkSync(outsideFile, join(symlinkDir, "pages", "0000.html"));
    let symlinkMessage = "";
    try { readWebSnapshot(symlinkDir); } catch (error) { symlinkMessage = (error as Error).message; }
    assert(symlinkMessage.includes("symbolic link"), `symlink not refused: ${symlinkMessage}`);

    const valid = join(TMP, "valid-slug-source");
    makeSnapshot(valid, "pages/0000.html", "body");
    writeFileSync(join(valid, "pages", "0000.html"), "body");
    let slugMessage = "";
    try { await stageWebAnnotation(valid, join(TMP, "bad-slug-target"), { slug: "Bad_Slug" }); } catch (error) { slugMessage = (error as Error).message; }
    assert(slugMessage.includes("invalid web slug"), `invalid slug not refused: ${slugMessage}`);
  });

  await testAsync("T831/REQ-676: convert-source fetch CLI writes snapshot, markdown, and DECISIONS.web.md", async () => {
    const srv = await startFixtureServer((url) => FIXTURE_PAGES[url] ?? { status: 404, body: "missing" });
    const outDir = join(TMP, "web-cli");
    try {
      const r = await new Promise<{ code: number; out: string }>((resolve) => {
        const child = spawn(process.execPath, [TSX_CLI, CONVERT_SOURCE, "fetch", srv.base + "/", "--out", outDir, "--slug", "synthetic-srd", "--delay-ms", "0", "--retries", "0", "--timeout-ms", "2000"], {
          env: { ...process.env, TMPDIR: join(TMP, "cli-tmp") },
        });
        let out = "";
        child.stdout.on("data", (chunk) => { out += String(chunk); });
        child.stderr.on("data", (chunk) => { out += String(chunk); });
        child.on("close", (code) => resolve({ code: code ?? -1, out }));
      });
      assert(r.code === 0, `fetch CLI failed: ${r.out}`);
      assert(r.out.includes("fetched 3 page(s)"), `summary missing: ${r.out}`);
      assert(existsSync(join(outDir, "web-snapshot.json")), "snapshot missing");
      assert(existsSync(join(outDir, "source", "synthetic-srd.md")), "annotated markdown missing");
      assert(existsSync(join(outDir, "DECISIONS.web.md")), "DECISIONS.web.md missing");
      const markdown = readFileSync(join(outDir, "source", "synthetic-srd.md"), "utf-8");
      assert(markdown.includes("# Combat {#combat}"), `markdown heading missing:\n${markdown}`);
    } finally {
      await srv.close();
    }
  });

  test("T831/REQ-676: convert-source fetch CLI failure names the URL and writes no snapshot", () => {
    const outDir = join(TMP, "web-cli-fail");
    const r = runConvert(["fetch", "http://127.0.0.1:1/", "--out", outDir, "--delay-ms", "0", "--retries", "0", "--timeout-ms", "500"], {
      root: TMP,
      stubs: [],
      config: {},
    });
    assert(r.code === 1, `unreachable URL must exit 1: ${r.code} ${r.out}`);
    assert(r.out.includes("http://127.0.0.1:1/") && r.out.includes("no mechanical pages"), `failure not named: ${r.out}`);
    assert(!existsSync(join(outDir, "source")), "failed fetch wrote markdown output");
  });
  await testAsync("T831/REQ-676: web-fidelity emits report-only metrics and refuses missing/tampered inputs", async () => {
    const srv = await startFixtureServer((url) => FIXTURE_PAGES[url] ?? { status: 404, body: "missing" });
    const dir = join(TMP, "web-fidelity-snapshot");
    try {
      const fetched = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0 });
      writeWebSnapshot(dir, fetched);
    } finally {
      await srv.close();
    }
    const annotated = annotateWebSnapshot(dir);
    const out = join(TMP, "web-fidelity.json");
    const missing = runConvert(["web-fidelity", dir, "--converted", join(TMP, "nope.md"), "--out", out], { root: TMP, stubs: [], config: {} });
    assert(missing.code === 2 && missing.out.includes("cannot read converted Markdown"), `missing converted not named: ${missing.code} ${missing.out}`);
    const unknown = runConvert(["web-fidelity", dir, "--converted", annotated.output_path, "--out", out, "--bogus"], { root: TMP, stubs: [], config: {} });
    assert(unknown.code === 1 && unknown.out.includes("--bogus"), `unknown flag not refused: ${unknown.out}`);
    const ok = runConvert(["web-fidelity", dir, "--converted", annotated.output_path, "--out", out], { root: TMP, stubs: [], config: {} });
    assert(ok.code === 0, `web-fidelity failed: ${ok.out}`);
    const report = JSON.parse(readFileSync(out, "utf-8"));
    assert(report.schema_version === 1 && report.report_only === true, `report header wrong: ${JSON.stringify(report)}`);
    assert(report.source_url.startsWith("http://127.0.0.1:"), `source_url: ${report.source_url}`);
    assert(report.snapshot_sha256.length === 64, "snapshot hash missing");
    assert(typeof report.content_fidelity === "number" && typeof report.table_structure_fidelity === "object" && typeof report.table_structure_fidelity.fidelity === "number", `fidelity metrics missing: ${JSON.stringify(report)}`);
    assert(
      report.table_structure_fidelity.source_tables === 3 && report.table_structure_fidelity.converted_tables === 3,
      `HTML tables not counted: ${JSON.stringify(report.table_structure_fidelity)}`,
    );
    assert(report.table_structure_fidelity.fidelity === 100, `table fidelity not perfect for intact conversion: ${JSON.stringify(report.table_structure_fidelity)}`);
    const noTables = join(TMP, "web-fidelity-no-tables.md");
    writeFileSync(
      noTables,
      readFileSync(annotated.output_path, "utf-8")
        .split("\n")
        .filter((line) => !line.trim().startsWith("|"))
        .join("\n"),
    );
    const damagedOut = join(TMP, "web-fidelity-damaged.json");
    const damaged = runConvert(["web-fidelity", dir, "--converted", noTables, "--out", damagedOut], { root: TMP, stubs: [], config: {} });
    assert(damaged.code === 0, `damaged fidelity run failed: ${damaged.out}`);
    const damagedReport = JSON.parse(readFileSync(damagedOut, "utf-8"));
    assert(
      damagedReport.table_structure_fidelity.source_tables === 3 &&
        damagedReport.table_structure_fidelity.converted_tables === 0 &&
        damagedReport.table_structure_fidelity.fidelity < 100,
      `table fidelity is vacuous on damaged conversion: ${JSON.stringify(damagedReport.table_structure_fidelity)}`,
    );
    assert(report.page_count === 3 && report.skipped_count >= 3, `counts wrong: ${JSON.stringify(report)}`);
    assert(report.source_headings >= 4 && report.converted_headings >= 4, `heading counts wrong: ${JSON.stringify(report)}`);
    assert(report.internal_links > 0 && report.unresolved_internal_links === 0, `same-origin link metrics wrong: internal=${report.internal_links} unresolved=${report.unresolved_internal_links}`);
    assert(Array.isArray(report.page_diagnostics) && report.page_diagnostics.length >= 6, `per-page diagnostics missing: ${JSON.stringify(report.page_diagnostics)}`);
    assert(report.page_diagnostics.some((entry: any) => entry.classification === "mechanical" && entry.converted === true && entry.source_tables >= 0), "mechanical page diagnostic missing");
    assert(report.page_diagnostics.some((entry: any) => entry.classification === "js-dependent" && entry.diagnostics.some((d: string) => d.includes("js-dependent"))), "js-dependent page diagnostic missing");
    assert(report.artifact_producers?.["web-fidelity.json"]?.includes("convert-source web-fidelity"), `artifact producer rules missing: ${JSON.stringify(report.artifact_producers)}`);
    const unknownLinkMd = join(TMP, "web-fidelity-unknown-link.md");
    writeFileSync(unknownLinkMd, `${readFileSync(annotated.output_path, "utf-8")}\nSee [missing](${new URL('/not-in-snapshot', report.source_url).toString()}).\n`);
    const unknownOut = join(TMP, "web-fidelity-unknown-link.json");
    const unknownRun = runConvert(["web-fidelity", dir, "--converted", unknownLinkMd, "--out", unknownOut], { root: TMP, stubs: [], config: {} });
    assert(unknownRun.code === 0, `unknown-link fidelity run failed: ${unknownRun.out}`);
    const unknownReport = JSON.parse(readFileSync(unknownOut, "utf-8"));
    assert(unknownReport.unresolved_internal_links === report.unresolved_internal_links + 1, `unknown link not counted unresolved: ${unknownReport.unresolved_internal_links}`);
    assert(Array.isArray(report.js_dependent_pages) && report.js_dependent_pages.some((url: string) => url.endsWith("/js")), "js-dependent list missing");
    assert(report.declared_license === "CC BY 4.0 test declaration", `declared license missing: ${report.declared_license}`);
    assert(!("pass" in report) && !("verdict" in report) && !("threshold" in report), "report must be report-only");
    const snapshotPath = join(dir, "web-snapshot.json");
    const snapshot = JSON.parse(readFileSync(snapshotPath, "utf-8"));
    const bodyFile = join(dir, snapshot.pages.find((page: any) => page.classification === "mechanical").path);
    writeFileSync(bodyFile, readFileSync(bodyFile, "utf-8") + "tamper");
    const tampered = runConvert(["web-fidelity", dir, "--converted", annotated.output_path, "--out", join(TMP, "tampered.json")], { root: TMP, stubs: [], config: {} });
    assert(tampered.code === 2 && tampered.out.includes("hash mismatch"), `tampered snapshot not refused: ${tampered.code} ${tampered.out}`);
  });
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
