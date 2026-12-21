#!/usr/bin/env npx tsx
/**
 * test-validate-readme.ts — self-tests for live-surface README validation. [gate]
 *
 * Proves the prose tool-name rule derives its token set from
 * holonovel/tool-definitions.json: a plain-prose current tool name fails, while
 * the same name inside a code span is allowed.
 *
 * Exit codes: 0 = all cases pass, 1 = a case fails, 2 = fatal.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

function fixture(insert: string): string {
  return `<!--
Product principle. Keep the engine self-contained.
Voice. Direct and plain.
Plain English. No jargon in the main narrative.
Structure. One short section per idea.
Audience split. Operators run servers; evaluators read the contract.
No repetition.
-->
# Holonovel

Holonovel serves tabletop rules and narrative state.

## Table of contents

- [Run a server](#run-a-server)
- [How it works](#how-it-works)
- [How it compares](#how-it-compares)
- [Contributing](#contributing)
- [License](#license)

## Run a server

Start a server and connect a client. ${insert}

## How it works

The server reads the ruleset and exposes tools and resources.

## How it compares

| Category | What you're used to | How Holonovel differs |
|---|---|---|
| Rules | Static PDFs | Served rules |
| State | Spreadsheets | Savable novel state |
| Checks | Manual | Checked contracts |

## Contributing

See the repository guide for contribution rules.

## License

MIT.
`;
}

function runValidator(readmePath: string, defsPath?: string): { status: number; output: string } {
  const args = ["tsx", "scripts/validate-readme.ts", "--readme", readmePath];
  if (defsPath) args.push("--defs", defsPath);
  const result = spawnSync("npx", args, { cwd: root, encoding: "utf-8" });
  return { status: result.status ?? -1, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

const fixtures: string[] = [];
function writeFixture(name: string, content: string, extension = "md"): string {
  const path = join(tmpdir(), `validate-readme-fixture-${process.pid}-${name}.${extension}`);
  writeFileSync(path, content);
  fixtures.push(path);
  return path;
}

let passed = 0;
let failed = 0;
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

try {
  test("a backticked current tool name passes in a code span", () => {
    const path = writeFixture("positive", fixture("Use `manage_world` to inspect the world."));
    const result = runValidator(path);
    assert.equal(result.status, 0, `expected pass, got exit ${result.status}\n${result.output}`);
  });

  test("a current tool name in plain prose fails", () => {
    const path = writeFixture("negative", fixture("Use manage_world to inspect the world."));
    const result = runValidator(path);
    assert.equal(result.status, 1, `expected failure, got exit ${result.status}\n${result.output}`);
    assert.match(result.output, /Tool name 'manage_world' in prose/);
  });

  test("the --defs flag loads surface tools and hidden aliases as prose signs", () => {
    const defsPath = writeFixture(
      "defs",
      JSON.stringify({
        surface_names: { tools: ["demo_probe"] },
        hidden_aliases: [{ name: "demo_probe.retired" }],
      }),
      "json",
    );
    const path = writeFixture("custom", fixture("Use demo_probe and demo_probe.retired in prose."));
    const result = runValidator(path, defsPath);
    assert.equal(result.status, 1, `expected failure, got exit ${result.status}\n${result.output}`);
    assert.match(result.output, /Tool name 'demo_probe' in prose/);
    assert.match(result.output, /Tool name 'demo_probe\.retired' in prose/);
  });
} finally {
  for (const path of fixtures) rmSync(path, { force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
