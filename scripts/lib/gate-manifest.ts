// gate-manifest.ts — the single gate manifest.
//
// One source of truth for scripts/run-gates.ts (execution),
// scripts/check-gate-table.ts (AGENTS.md drift check), and
// scripts/gate-cost-report.ts (retirement candidates). A gate declares its
// description, its fast/full commands, and an advisory flag used by the
// retirement policy.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Mode = "fast" | "full";

export interface Gate {
  name: string;
  description: string;
  fast: string[] | null;
  full: string[];
  // A gate downgraded by the retirement policy does not fail the run.
  advisory?: boolean;
  // A gate whose blocking status is contractual (a spec workflow or the
  // increment contract). The retirement policy must not downgrade it.
  protected?: boolean;
  // Gates that fail on the same finding class as this one. The retirement
  // policy downgrades a gate only when a declared cover still blocks the run,
  // so a green streak alone can never retire a safeguard. Each entry must name
  // another gate in this manifest; a gate name that does not resolve makes the
  // cover inert (scripts/lib/gate-retirement.ts).
  coveredBy?: string[];
}

export const npm = (script: string, ...extra: string[]): string[] =>
  extra.length > 0 ? ["npm", "run", script, "--", ...extra] : ["npm", "run", script];

const RAW_GATES: Gate[] = [
  {
    name: "lint",
    description: "Markdown style rules on the assembled spec and README",
    fast: npm("lint"),
    full: npm("lint"),
  },
  {
    name: "validate",
    description: "REQ integrity, shape, ambiguity, cross-references, coverage audit",
    fast: npm("validate:fast"),
    full: npm("validate:sdd"),
  },
  {
    name: "test:validators",
    description: "Self-tests for the REQ validator checks",
    fast: npm("test:validators"),
    full: npm("test:validators"),
  },
  {
    name: "check-goal-evidence",
    description: "§1 goal-evidence matrix, README claim audit, and §7.6 default parity",
    fast: npm("check-goal-evidence"),
    full: npm("check-goal-evidence"),
  },
  {
    name: "test:goal-evidence",
    description: "Self-tests for the goal-evidence gate",
    fast: npm("test:goal-evidence"),
    full: npm("test:goal-evidence"),
  },
  {
    name: "check-upgrade-compat",
    description: "Previous-release surface and format compatibility",
    fast: npm("check-upgrade-compat"),
    full: npm("check-upgrade-compat"),
  },
  {
    name: "test:upgrade-compat",
    description: "Self-tests for the upgrade compatibility gate",
    fast: npm("test:upgrade-compat"),
    full: npm("test:upgrade-compat"),
  },
  {
    name: "test:session-audit",
    description: "Self-tests for the read-only session-log audit",
    fast: npm("test:session-audit"),
    full: npm("test:session-audit"),
  },
  {
    name: "test:clean-tmp",
    description: "Self-tests for the root-script temp-root reaper",
    fast: npm("test:clean-tmp"),
    full: npm("test:clean-tmp"),
  },
  {
    name: "check-context-audit",
    description: "Context audit table and generated page match the requireNovel() call sites (REQ-661)",
    fast: npm("check-context-audit"),
    full: npm("check-context-audit"),
  },
  {
    name: "test:spec-tooling",
    description: "Self-tests for spec-delta and assembly tooling",
    fast: npm("test:spec-tooling"),
    full: npm("test:spec-tooling"),
  },
  {
    name: "test:script-tooling",
    description: "Self-tests for the script discipline and quality detectors",
    fast: npm("test:script-tooling"),
    full: npm("test:script-tooling"),
  },
  {
    name: "lint:ts",
    description: "Biome correctness and suspicious lint over scripts and the whole server",
    fast: npm("lint:ts"),
    full: npm("lint:ts"),
  },
  {
    name: "test:gate-red-proofs",
    description: "Deliberate-failure fixtures for four baseline-backed gates",
    fast: npm("test:gate-red-proofs"),
    full: npm("test:gate-red-proofs"),
  },
  {
    name: "test:coverage",
    description: "Self-tests for the coverage ratchet arithmetic",
    fast: npm("test:coverage"),
    full: npm("test:coverage"),
  },
  {
    name: "test:plan-prune",
    description: "Self-tests for the local increment retention decisions",
    fast: npm("test:plan-prune"),
    full: npm("test:plan-prune"),
  },
  {
    name: "test:plan-blast-radius",
    description: "Self-tests for the plan Files-expected derived-surface checker",
    fast: npm("test:plan-blast-radius"),
    full: npm("test:plan-blast-radius"),
  },
  {
    name: "check-aar-performance",
    description: "AARs dated 2026-11-29+ carry a Session performance section and planning-intervention line",
    fast: npm("check-aar-performance"),
    full: npm("check-aar-performance"),
  },
  {
    name: "test:workflows",
    description: "Self-tests for the CI workflow pin and job-hygiene detectors",
    fast: npm("test:workflows"),
    full: npm("test:workflows"),
  },
  {
    name: "test:commit-plan",
    description: "Self-tests for the session commit planner and subject hook",
    fast: npm("test:commit-plan"),
    full: npm("test:commit-plan"),
  },
  {
    name: "test:ruleset-gates",
    description: "Self-tests for the ruleset package gates",
    fast: npm("test:ruleset-gates"),
    full: npm("test:ruleset-gates"),
  },
  {
    name: "test:ruleset-reload",
    description: "Ruleset reload action classification and live verification (REQ-672)",
    fast: npm("test:ruleset-reload"),
    full: npm("test:ruleset-reload"),
  },
  {
    name: "test:convert-tooling",
    description: "Self-tests for generic Convert PDF tooling and conversion record validation (REQ-670)",
    fast: npm("test:convert-tooling"),
    full: npm("test:convert-tooling"),
  },
  {
    name: "test:convert-build-pipeline",
    description: "End-to-end durable-parts emit, gate, install, reload, and build-record harness (REQ-671)",
    fast: npm("test:convert-build-pipeline"),
    full: npm("test:convert-build-pipeline"),
  },
  {
    name: "test:world-provider",
    description: "Gate the world://kinds provider payload",
    fast: npm("test:world-provider"),
    full: npm("test:world-provider"),
  },
  {
    name: "test:data-dir",
    description: "Portable data directory and in-work-tree state warning (REQ-397/REQ-613)",
    fast: npm("test:data-dir"),
    full: npm("test:data-dir"),
  },
  {
    name: "check-server-manifest",
    description: "Registry manifest schema validation (REQ-428)",
    fast: npm("check-server-manifest"),
    full: npm("check-server-manifest"),
  },
  {
    name: "check-container-image",
    description: "Container image builds and starts the host (REQ-428)",
    fast: null,
    full: npm("check-container-image"),
  },
  {
    name: "check-world-provider",
    description: "Generated world-provider document freshness",
    fast: npm("check-world-provider"),
    full: npm("check-world-provider"),
  },
  {
    name: "check-g7-attestation",
    description: "G7 §5.12 disposition table and attested-parent data freshness",
    fast: npm("check-g7-attestation"),
    full: npm("check-g7-attestation"),
  },
  {
    name: "check-adventure-index",
    description: "Adventure module index and DECISIONS table freshness",
    fast: npm("check-adventure-index"),
    full: npm("check-adventure-index"),
  },
  {
    name: "validate-readme",
    description: "README structure, voice, links, and comparison table",
    fast: npm("validate-readme"),
    full: npm("validate-readme"),
  },
  {
    name: "test:validate-readme",
    description: "Self-tests for live-surface README validation",
    fast: npm("test:validate-readme"),
    full: npm("test:validate-readme"),
  },
  {
    name: "check-script-discipline",
    description: "Script shebang, role header, exit codes, path and shell rules",
    fast: npm("check-script-discipline"),
    full: npm("check-script-discipline"),
  },
  {
    name: "check-script-quality",
    description: "Reachability, duplicate helpers, repeated parses, parser bypass",
    fast: npm("check-script-quality"),
    full: npm("check-script-quality"),
  },
  {
    name: "check-workflows",
    description: "CI workflow hygiene rules",
    fast: npm("check-workflows"),
    full: npm("check-workflows"),
  },
  {
    name: "check-upstream-pins",
    description: "Upstream pin register schema and COF pin-table parseability",
    fast: npm("check-upstream-pins"),
    full: npm("check-upstream-pins"),
  },
  {
    name: "check-roadmap",
    description: "ROADMAP.md holds scheduled work only; the Non-goals pointer resolves",
    fast: npm("check-roadmap"),
    full: npm("check-roadmap"),
  },
  {
    name: "test:roadmap-export",
    description: "Self-tests for the roadmap parser, export, and byte-stable hash",
    fast: npm("test:roadmap-export"),
    full: npm("test:roadmap-export"),
  },
  {
    name: "check-traceability",
    description: "DECISIONS.md register drift against registered tools",
    fast: npm("check-traceability"),
    full: npm("check-traceability"),
  },
  {
    name: "check-req-index",
    description: "DECISIONS.md requirement index covers every Appendix E REQ exactly once (T29; spec §9 item 3)",
    fast: npm("check-req-index"),
    full: npm("check-req-index"),
    protected: true,
  },
  {
    name: "check-markers",
    description: "README @spec: marker freshness",
    fast: npm("check-markers"),
    full: npm("check-markers"),
  },
  {
    name: "check-wiki",
    description: "Wiki markers, tool catalog, links, labels, citations, and install parity match server facts",
    fast: npm("check-wiki"),
    full: npm("check-wiki"),
  },
  {
    name: "test:wiki-gate",
    description: "Self-tests for the wiki checks, property extractor, and tool catalog renderer",
    fast: npm("test:wiki-gate"),
    full: npm("test:wiki-gate"),
  },
  {
    name: "check-registers",
    description: "Review and proofread register structure and dispositions",
    fast: npm("check-registers"),
    full: npm("check-registers:strict"),
  },
  {
    name: "check-fingerprint-sync",
    description: "Committed contract fingerprints match the spec",
    fast: npm("check-fingerprint-sync"),
    full: npm("check-fingerprint-sync"),
  },
  {
    name: "check-tool-definitions-sync",
    description: "Generated tool definitions match their source",
    fast: npm("check-tool-definitions-sync"),
    full: npm("check-tool-definitions-sync"),
  },
  {
    name: "tool-definitions-lint",
    description: "Tool description quality rules",
    fast: npm("tool-definitions-lint"),
    full: npm("tool-definitions-lint"),
  },
  {
    name: "check-tool-surface",
    description: "Tool surface counts match the documented surface",
    fast: npm("check-tool-surface"),
    full: npm("check-tool-surface"),
  },
  {
    name: "surface-budget",
    description: "Tool surface stays inside the declared budget",
    fast: npm("surface-budget"),
    full: npm("surface-budget"),
  },
  {
    name: "surface-replay",
    description: "Recorded surface replays still resolve",
    fast: npm("surface-replay"),
    full: npm("surface-replay"),
  },
  {
    name: "check-performance-record",
    description: "Performance record freshness",
    fast: npm("check-performance-record"),
    full: npm("check-performance-record"),
  },
  {
    name: "check-tdqs-scoreboard",
    description: "TDQS scoreboard consistency",
    fast: npm("check-tdqs-scoreboard"),
    full: npm("check-tdqs-scoreboard"),
  },
  {
    name: "tool-citation-check",
    description: "Tool citations resolve to spec identifiers",
    fast: npm("tool-citation-check"),
    full: npm("tool-citation-check"),
  },
  {
    name: "check-reference-server-cleanliness",
    description: "Reference server stays inside the content boundary",
    fast: npm("check-reference-server-cleanliness"),
    full: npm("check-reference-server-cleanliness"),
  },
  {
    name: "check-vendor-manifest",
    description: "Vendored content hashes match the manifest",
    fast: ["npm", "--prefix", "holonovel", "run", "check:vendor"],
    full: ["npm", "--prefix", "holonovel", "run", "check:vendor"],
  },
  {
    name: "check-starter-freshness",
    description: "Starter Novel artifacts are current",
    fast: npm("check-starter-freshness"),
    full: npm("check-starter-freshness"),
  },
  {
    name: "check-content-integrity",
    description: "Starter Novel references, clocks, hazards, and state agree",
    fast: npm("check-content-integrity"),
    full: npm("check-content-integrity"),
  },
  {
    name: "check-prose-quality",
    description: "Starter Novel prose metrics, promise recall, and room POV",
    fast: npm("check-prose-quality"),
    full: npm("check-prose-quality"),
  },
  {
    name: "test:content-integrity",
    description: "Self-tests for the content-integrity gate",
    fast: npm("test:content-integrity"),
    full: npm("test:content-integrity"),
  },
  {
    name: "test:prose-quality",
    description: "Self-tests for the prose-quality gate",
    fast: npm("test:prose-quality"),
    full: npm("test:prose-quality"),
  },
  {
    name: "check-play-quality",
    description: "Deterministic play-quality metrics against the committed baseline",
    fast: npm("check-play-quality"),
    full: npm("check-play-quality"),
  },
  {
    name: "test:play-quality",
    description: "Self-tests for the play-quality baseline gate",
    fast: npm("test:play-quality"),
    full: npm("test:play-quality"),
  },
  {
    name: "check-fixture-emitter",
    description: "Covered reference package re-emits byte-identically",
    fast: npm("check-fixture-emitter"),
    full: npm("check-fixture-emitter"),
  },
  {
    name: "test:conformance",
    description: "G0b MCP conformance (Appendix D) against the Appendix W fixture",
    fast: ["npm", "--prefix", "holonovel", "run", "test:conformance"],
    full: ["npm", "--prefix", "holonovel", "run", "test:conformance"],
  },
  {
    name: "test:artifact-registry",
    description: "Artifact admission, registry, and the refusal corpus",
    fast: ["npm", "--prefix", "holonovel", "run", "test:artifact-registry"],
    full: ["npm", "--prefix", "holonovel", "run", "test:artifact-registry"],
  },
  // Full-gate only: runs the whole server harness suite (63 commands, ~3 min at
  // 4-way concurrency). Subsumes the former playability gate via
  // test:playability and the CI server steps. Protected: §8 G5 makes the
  // Pattern Buffer blocking, so the retirement policy must not downgrade it.
  {
    name: "test:all",
    description: "Server harness suite: 67 commands incl. the Pattern Buffer, harness guard, and G0b conformance",
    fast: null,
    full: npm("test:all"),
    protected: true,
  },
  // Contract-critical and cheap: the self-test for the increment contract that
  // session:close depends on.
  {
    name: "test:loop-artifacts",
    description: "Self-tests for the increment artifact contract",
    fast: npm("test:loop-artifacts"),
    full: npm("test:loop-artifacts"),
    protected: true,
  },
  // Visibility-only: the method audit is report-only by §8 and always exits 0,
  // so the gate publishes its catch rate without ever blocking.
  {
    name: "test:holosuite-mutation",
    description: "Holosuite mutation-audit catch rate (report-only)",
    fast: npm("test:holosuite-mutation"),
    full: npm("test:holosuite-mutation"),
    advisory: true,
    protected: true,
  },
  {
    name: "check-package-manifest",
    description: "Published package manifest assertions",
    fast: npm("check-package-manifest"),
    full: npm("check-package-manifest"),
  },
  {
    name: "test:package-manifest",
    description: "Self-tests for the package manifest gate",
    fast: npm("test:package-manifest"),
    full: npm("test:package-manifest"),
  },
  {
    name: "check:conformance",
    description: "Spec-to-code bundle dependence",
    fast: npm("check:conformance"),
    full: npm("check:conformance"),
  },
  {
    name: "action-conflicts",
    description: "Action contract conflicts across tools",
    fast: npm("action-conflicts", "--check"),
    full: npm("action-conflicts", "--check"),
  },
  {
    name: "check-gate-table",
    description: "AGENTS.md gate table matches the manifest",
    fast: npm("check-gate-table"),
    full: npm("check-gate-table"),
  },
  {
    name: "check-loop-artifacts",
    description: "Increment plan/tasks/AAR contract in the local store and archive",
    fast: npm("check-loop-artifacts", "--lenient"),
    full: npm("check-loop-artifacts"),
  },
  {
    name: "check-spec-copy",
    description: "The untracked package spec copy matches the assembled spec",
    fast: null,
    full: npm("check-spec-copy"),
  },
  // Full-tier only: builds scratch repositories, too slow for check:fast.
  {
    name: "test:pipeline",
    description: "Hermetic publication-pipeline harness",
    fast: null,
    full: npm("test:pipeline"),
  },
  {
    name: "check-anchors",
    description: "Evidence anchors resolve by identity; fix-anchors repaths a move declared by --offset",
    fast: npm("check-anchors"),
    full: npm("check-anchors"),
  },
  {
    name: "test:anchor-tooling",
    description: "Self-tests for the anchor resolver and refresh-predicates",
    fast: npm("test:anchor-tooling"),
    full: npm("test:anchor-tooling"),
  },
  {
    name: "typecheck",
    description: "TypeScript type checking",
    fast: npm("typecheck"),
    full: npm("typecheck"),
  },
];

// A gate the retirement policy has downgraded. The decision lives in a
// tracked file so it is reviewable and reversible, and so the manifest stays
// the single source of truth for which gates block a run.
const RETIREMENT_FILE = join(import.meta.dirname, "..", "..", "spec", "audit", "gate-retirement.json");

function retiredGates(): Set<string> {
  if (!existsSync(RETIREMENT_FILE)) return new Set();
  try {
    const parsed = JSON.parse(readFileSync(RETIREMENT_FILE, "utf-8")) as { advisory?: string[] };
    const requested = new Set(parsed.advisory ?? []);
    // A protected gate blocks a contract (a spec workflow or the increment
    // contract), so a retirement entry for it is ignored with a warning rather
    // than silently converting a blocking gate into advice.
    const guarded = new Set(RAW_GATES.filter((gate) => gate.protected).map((gate) => gate.name));
    for (const name of requested) {
      if (guarded.has(name)) console.error(`gate-manifest: "${name}" is protected — its retirement entry is ignored`);
    }
    return new Set([...requested].filter((name) => !guarded.has(name)));
  } catch {
    // A corrupt retirement file must not silently disable gates: treat it as
    // empty so every gate keeps blocking.
    return new Set();
  }
}

const RETIRED = retiredGates();
export const GATES: Gate[] = RAW_GATES.map((gate) => (RETIRED.has(gate.name) ? { ...gate, advisory: true } : gate));

// Markdown table consumed by AGENTS.md and by `run-gates --list --format=md`.
// Kept here so the doc and the runner cannot render it differently.
export function renderMarkdownTable(): string {
  const lines = ["| Gate | fast | full | What it checks |", "|---|---|---|---|"];
  for (const gate of GATES) {
    const advisory = gate.advisory ? " (advisory)" : "";
    lines.push(`| \`${gate.name}\`${advisory} | ${gate.fast ? "yes" : "no"} | yes | ${gate.description} |`);
  }
  return lines.join("\n");
}
