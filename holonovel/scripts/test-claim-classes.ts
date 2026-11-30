#!/usr/bin/env node
/**
 * test-claim-classes.ts — claim-class completeness and ruleset-kind derivation
 * (REQ-196h). [gate]
 *
 * Enumerates every registered host action from the live tool schemas and
 * asserts each carries a declared claim class in `src/core/claim-classes.ts`.
 * A live action with no declaration fails by name; a declaration with no live
 * action is stale and also fails. Also asserts the ruleset-derived kind map
 * (`lookup`/`search`/`info`/`table`/`roll` → none, `create` → server) and the
 * drain's separate Novel claim (plan condition C-1).
 *
 * Usage: npx tsx scripts/test-claim-classes.ts
 * Exit codes: 0 = pass, 1 = a check failed, 2 = fatal (server boot failed).
 *
 * REQ citations: REQ-196h (state-claim fidelity), REQ-042g/REQ-379/REQ-430
 * (ruleset-derived tools and their kinds).
 */

import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  CLAIM_CLASSES,
  RULESET_CLAIM_BY_KIND,
  RULESET_DRAIN_CLAIM,
  claimClassCounts,
  claimClassFor,
  claimClassForRulesetKind,
  declaredClaimKeys,
} from "../src/core/claim-classes.js";
import { packageDrainClaimClass, packageToolClaimClass } from "../src/tools/ruleset-surface.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";

installHarnessGuard();

const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-claim-classes-"));
process.env.TTRPG_DATA_DIR = DATA_DIR;
process.env.TTRPG_STARTER_NOVEL = "off";

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assert(cond: boolean, msg: string): void { if (!cond) throw new Error(msg); }

/** The action values a tool's live schema exposes, or [] when it has none. */
function liveActions(inputSchema: unknown): string[] {
  const s: any = inputSchema;
  const shape = s?.shape ?? s?._def?.shape ?? s?.def?.shape ?? {};
  const a: any = shape.action;
  if (Array.isArray(a?.options)) return a.options;
  if (a?.def?.entries) return Object.keys(a.def.entries);
  return [];
}

async function main(): Promise<void> {
  console.log("Claim-class completeness (REQ-196h)\n");
  const { createEngine } = await import("../src/engine.js");
  const engine = await createEngine();
  try {
    const tools = engine.tools.list();
    const liveKeys = new Set<string>();
    const actionTools: string[] = [];
    const plainTools: string[] = [];
    for (const tool of tools) {
      const actions = liveActions(tool.inputSchema);
      if (actions.length > 0) {
        actionTools.push(tool.name);
        for (const action of actions) liveKeys.add(`${tool.name}.${action}`);
      } else {
        plainTools.push(tool.name);
        liveKeys.add(`${tool.name}.*`);
      }
    }

    await test(`every live host action is declared (${liveKeys.size} entries / ${tools.length} tools)`, () => {
      const missing = [...liveKeys].filter((key) => {
        if (key.endsWith(".*")) return claimClassFor(key.slice(0, -2)) === null;
        const i = key.indexOf(".");
        return claimClassFor(key.slice(0, i), key.slice(i + 1)) === null;
      });
      assert(missing.length === 0, `undeclared host action(s): ${missing.join(", ")}`);
    });

    await test("every declaration resolves to a live action (no stale entry)", () => {
      const stale = declaredClaimKeys().filter((key) => !liveKeys.has(key));
      assert(stale.length === 0, `stale declaration(s) with no live action: ${stale.join(", ")}`);
    });

    await test("declared counts cover every class and sum to the declaration", () => {
      const counts = claimClassCounts();
      const total = counts.novel + counts.server + counts.session + counts.none;
      assert(total === declaredClaimKeys().length, `counts ${total} != declared ${declaredClaimKeys().length}`);
      for (const cls of CLAIM_CLASSES) assert(counts[cls] >= 0, `missing class count for ${cls}`);
      console.log(`  claim classes: novel ${counts.novel}, server ${counts.server}, session ${counts.session}, none ${counts.none}`);
    });

    await test("all five read kinds and create derive their class through the package surface", () => {
      const expected: Record<string, string> = {
        lookup: "none", search: "none", info: "none", table: "none", roll: "none", create: "server",
      };
      assert(Object.keys(RULESET_CLAIM_BY_KIND).length === Object.keys(expected).length, "ruleset kind map size changed");
      for (const [kind, cls] of Object.entries(expected)) {
        assert(claimClassForRulesetKind(kind) === cls, `kind '${kind}' derived ${claimClassForRulesetKind(kind)}, expected ${cls}`);
        assert(packageToolClaimClass(kind) === cls, `surface kind '${kind}' derived ${packageToolClaimClass(kind)}, expected ${cls}`);
      }
      for (const kind of ["lookup", "search", "info", "table", "roll"]) {
        assert(packageToolClaimClass(kind) === "none", `read kind '${kind}' must claim nothing`);
      }
      assert(packageToolClaimClass("not-a-kind") === null, "an unknown kind must derive null");
    });

    await test("the package drain claims Novel state separately from the server-tier create (C-1)", () => {
      assert(RULESET_DRAIN_CLAIM === "novel", `drain claim is ${RULESET_DRAIN_CLAIM}, expected novel`);
      assert(packageDrainClaimClass() === "novel", `surface drain claim is ${packageDrainClaimClass()}, expected novel`);
      assert(RULESET_CLAIM_BY_KIND.create === "server", "create must stay server-tier");
    });

    console.log(`  ${actionTools.length} action tools, ${plainTools.length} tool-level declarations`);
  } finally {
    engine.close();
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  harnessComplete();
}

main()
  .catch((e) => { console.error(`FATAL: ${e?.message ?? e}`); process.exitCode = 2; })
  .finally(() => {
    try { rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
    process.exit(process.exitCode ?? (failed > 0 ? 1 : 0));
  });
