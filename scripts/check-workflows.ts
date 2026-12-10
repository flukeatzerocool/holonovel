#!/usr/bin/env npx tsx
/**
 * check-workflows.ts — guardrail for GitHub Actions workflow hygiene. [gate]
 *
 * Static, offline checks over .github/workflows/. It guards the recurrence of
 * two demonstrated failure modes: a Node-runtime action pinned below the
 * Node-24-capable major (the deprecated-runtime warning), and the publish
 * workflow reading MCP Registry state through the eventually-consistent
 * `?search=` listing endpoint — or embedding its own presence probe instead of
 * the shared freshness script — which produced the spurious-republish failure
 * (REQ-428). The two Node-runtime actions must be pinned to a full commit SHA
 * with a `# vN` comment; a mutable major ref is a regression.
 *
 * It also reconciles every `run:` step in ci.yml against the gate manifest, the
 * setup/build-tool classes, and the `AGENTS.md` CI-only table, so an unclassified
 * CI step (or a stale table row) fails here rather than being discovered as a
 * green-local/red-CI split.
 *
 * Usage: npx tsx scripts/check-workflows.ts [--help]
 *
 * Exit codes: 0 = all checks pass, 1 = one or more violations, 2 = unexpected
 * fatal error.
 */
import { readdirSync, readFileSync, type Dirent } from "node:fs";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { handleHelp } from "./lib/args.js";
import { jobHygiene, parseActionPin, reconcileCiSteps } from "./lib/workflow-hygiene.js";
import { GATES } from "./lib/gate-manifest.js";

const USAGE = `Usage: npx tsx scripts/check-workflows.ts [--help]

Exit codes: 0 = all checks pass, 1 = one or more violations, 2 = unexpected
fatal error.
`;

handleHelp(process.argv, USAGE);

const root = join(import.meta.dirname, "..");
const workflowsDir = join(root, ".github", "workflows");

// Actions whose major version selects the Node.js runtime GitHub forces them
// to run on. v5 targets Node 24; v4 targets the deprecated Node 20.
const MIN_ACTION_MAJOR: Record<string, number> = {
  "actions/checkout": 5,
  "actions/setup-node": 5,
};

// The Node-runtime actions must be immutable: a 40-hex SHA plus a `# vN`
// comment. A mutable `@vN` ref is a regression.
const PIN_REQUIRED = new Set(["actions/checkout", "actions/setup-node"]);

// The publish workflow must read MCP Registry presence through
// scripts/check-registry-publish.ts (deterministic per-server versions
// endpoint), never the eventually-consistent `?search=` listing endpoint.
const REGISTRY_SEARCH_LITERAL = "/v0/servers?search=";
const REGISTRY_SCRIPT = "scripts/check-registry-publish.ts";
const MIN_NODE_MAJOR = 24;

const issues: string[] = [];

function listWorkflows(): string[] {
  const out: string[] = [];
  let entries: Dirent[];
  try {
    entries = readdirSync(workflowsDir, { withFileTypes: true });
  } catch {
    // No workflows directory: nothing to check. Safely ignored — the guard is
    // scoped to whatever workflows exist.
    return out;
  }
  for (const e of entries) {
    if (e.isFile() && /\.ya?ml$/.test(e.name)) out.push(join(workflowsDir, e.name));
  }
  return out.sort();
}

function actionMajor(ref: string): number | null {
  const m = ref.match(/@v?(\d+)(?:\.|$)/);
  return m ? Number(m[1]) : null;
}

function checkFile(file: string): void {
  const rel = file.slice(root.length + 1);
  const content = readFileSync(file, "utf-8");

  for (const line of content.split("\n")) {
    const pin = parseActionPin(line);
    if (pin) {
      const min = MIN_ACTION_MAJOR[pin.name];
      if (PIN_REQUIRED.has(pin.name)) {
        if (!pin.sha) {
          issues.push(
            `${rel}: ${pin.ref} must be pinned to a full commit SHA with a '# vN' comment (Node 24 runtime)`,
          );
        } else if (pin.major === null) {
          issues.push(
            `${rel}: ${pin.ref} has no '# vN' version comment; a SHA pin cannot be checked for the Node-24 runtime`,
          );
        } else if (min !== undefined && pin.major < min) {
          issues.push(
            `${rel}: ${pin.ref} is below the required major; use a v${min}+ SHA with a '# vN' comment`,
          );
        }
      } else if (min !== undefined) {
        const major = pin.major ?? actionMajor(pin.ref);
        if (major === null) {
          issues.push(`${rel}: ${pin.ref} is not a version pin; use ${pin.name}@v${min}+`);
        } else if (major < min) {
          issues.push(`${rel}: ${pin.ref} is below the required major; use ${pin.name}@v${min}+`);
        }
      }
    }

    const nodeVer = line.match(/^\s*node-version:\s*["']?(\d+)/);
    if (nodeVer) {
      const major = Number(nodeVer[1]);
      if (major < MIN_NODE_MAJOR) {
        issues.push(`${rel}: node-version ${major} is below the required Node ${MIN_NODE_MAJOR}`);
      }
    }
  }

  if (rel.endsWith("publish.yml")) {
    if (content.includes(REGISTRY_SEARCH_LITERAL)) {
      issues.push(
        `${rel}: uses the eventually-consistent MCP Registry '${REGISTRY_SEARCH_LITERAL}' listing endpoint; delegate to ${REGISTRY_SCRIPT}`,
      );
    }
    if (!content.includes(REGISTRY_SCRIPT)) {
      issues.push(
        `${rel}: does not delegate registry presence to ${REGISTRY_SCRIPT} (single source of truth)`,
      );
    }
    const verify = jobBlock(content, "verify");
    const publish = jobBlock(content, "publish");
    if (!verify) {
      issues.push(`${rel}: missing the 'verify' job that gates publication`);
    } else if (!verify.includes("test:package-smoke")) {
      issues.push(`${rel}: the 'verify' job must run test:package-smoke (REQ-614)`);
    }
    if (!publish) {
      issues.push(`${rel}: missing the 'publish' job`);
    } else if (!/^\s+needs:\s*verify\s*$/m.test(publish)) {
      issues.push(`${rel}: the 'publish' job must declare needs: verify`);
    }
  }

  // Every job that runs a gate must check out full history and install the
  // server dependencies before the gate boots the server (workflow-hygiene).
  for (const jobName of jobNames(content)) {
    const block = jobBlock(content, jobName);
    if (block) issues.push(...jobHygiene(rel, jobName, block));
  }
}

/** Top-level job names from the `jobs:` section, in file order. */
function jobNames(content: string): string[] {
  const names: string[] = [];
  const lines = content.split("\n");
  const start = lines.findIndex((line) => /^jobs:\s*$/.test(line));
  if (start < 0) return names;
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break; // next top-level key ends the section
    const m = /^  ([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) names.push(m[1]!);
  }
  return names;
}

function jobBlock(content: string, name: string): string | null {
  const lines = content.split("\n");
  const start = lines.findIndex((line) => new RegExp(`^  ${name}:\\s*$`).test(line));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^  [A-Za-z0-9_-]+:\s*$/.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n");
}

const files = listWorkflows();
if (files.length === 0) {
  issues.push("no workflow files found under .github/workflows/");
}
for (const file of files) checkFile(file);

// Every ci.yml step must be manifest-backed, setup, a build tool, or listed in
// AGENTS.md § CI-only checks: a green local gate then implies a classified CI.
const manifestCommands = new Set<string>();
for (const gate of GATES) for (const cmd of [...(gate.fast ?? []), ...gate.full]) manifestCommands.add(cmd);
const ciPath = join(workflowsDir, "ci.yml");
if (existsSync(ciPath)) {
  issues.push(...reconcileCiSteps(readFileSync(ciPath, "utf-8"), readFileSync(join(root, "AGENTS.md"), "utf-8"), manifestCommands));
}

if (issues.length > 0) {
  for (const issue of issues) console.error(`FAIL: ${issue}`);
  console.error(`\n${issues.length} workflow-hygiene violation(s)`);
  process.exit(1);
}

console.log(`PASS: workflow hygiene — ${files.length} workflow file(s), no violations`);
process.exit(0);
