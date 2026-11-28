# G0b MCP conformance — REQ-022b resources, capabilities, and `run_workflow` intent

**Status:** plan, awaiting review
**Date:** 2026-11-28
**Card:** AIP task 30, "MCP conformance follow-up (G0b) — 2026-11-25 (P1)"
**Roadmap:** retires the `## MCP conformance follow-up (G0b) — 2026-11-25 (P1)` section
**Register:** resolves F-IV-2 (`spec/audit/review-register.md:3186`)
**Base:** `38a3eb51145fbba41698ef0518ea5662bc48220e`
**Gate:** `npm run check:fast` (measured green at base: 49 passed, 0 failed)
**Fixture:** Appendix W.1/W.3 (`spec/appendices-fixtures.md`), the ruleset-free fixture
fixed by the G2 increment

## Context

The independent verification of 2026-11-25 scored **nine** G0b conformance failures
out of 81 checks (`spec/audit/independent-verification-2026-11-25-verifier.md:32`,
`:42-60`). Each one is reproducible in the tree at base:

1. `initialize` advertises `listChanged: true` for **tools, resources, and prompts**
   (`holonovel/src/index.ts:189-204` creates the server and registers the MCP Apps
   extension; the SDK's `McpServer` sets `listChanged: true` at first registration —
   `holonovel/node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js:112-116`,
   `:393-397`, `:457-461` — and nothing unsets it). A live probe returned
   `{"extensions":{…},"resources":{"listChanged":true},"prompts":{"listChanged":true},"tools":{"listChanged":true}}`.
2. `ui://` is advertised without negotiation. The `ui-*` registrations
   (`holonovel/src/index.ts:13995-14033`) feed `resources/list`; the only list wrapper
   (`:16501-16515`) filters GM-only entries, not `ui://`. A no-Novel probe listed
   `ui://novel/current` plus three `ui://` templates to a client that never declared
   `io.modelcontextprotocol/ui`.
3. `entity://current` returns a bare JSON object (`holonovel/src/index.ts:12913-12917`).
4. The same read carries no source header; no resource handler emits one
   (`grep -n "source header" holonovel/src` is empty).
5. 46 of 47 resources in a no-Novel `resources/list` declare no `mimeType`; the only
   declared type is `holonovel://tool-groups` (`application/json`). REQ-022b's
   acceptance criterion requires every resource to declare a media type and title.
6. `audit://novel` (`holonovel/src/index.ts:13173`) is Markdown but carries no header.
7. `prompts/list` declares no arguments for `run_workflow`
   (`holonovel/src/index.ts:15133-15135`); `prompts/get` without an intent succeeds
   today.

The normative sources are REQ-022b (`spec/02-requirements.md:703`: "`resources/read`
returns Markdown with a source header"; acceptance: "each resource declares a media type
and title"), Appendix D (`spec/appendices-reference.md:53-96`), REQ-426c
(`spec/02-requirements.md:728`), REQ-015 (`:409`), REQ-023b (`:737`), and REQ-149
(`:1430`, T184 at `spec/appendices-reference.md:1699`). The card rules the remedy:
full REQ-022b conformance — every resource read returns Markdown with a source header,
every resource declares a media type, `ui://` stays hidden until negotiated, and
`run_workflow` declares a required `intent` argument.

The previous session deferred this work by name: G0b is "the whole resource surface plus
about sixty assertions — a session of its own"
(`docs/plans/2026-11-26-g2-golden-replay/plan.md:32-33`). This card is that session.
`ROADMAP.md:27-36` carries the item; `F-IV-2` is the register row; no builder-side G0b
record exists yet, and REQ-149 requires one.

## What changes

- Every `resources/read` whose artifact is not a `ui://` view returns
  `text/markdown` whose first or second line is a small source header naming the URI.
  A JSON payload is rendered as a Markdown document; the exact structured payload
  stays available on request with the catalog's `json` selector
  (`?format=json`), which the catalog already mandates (REQ-425a/T.1).
- Every entry in `resources/list` and `resources/templates/list` declares a `title`
  and a `mimeType`. `ui://` entries and templates are absent to a client that does not
  negotiate the MCP Apps extension, and present (with `text/html;profile=mcp-app`) to
  one that does.
- `initialize` advertises exactly `tools`, `resources`, `prompts`, and the MCP Apps
  `extensions` block, with no `listChanged` on any of the three and no
  `resources.subscribe`.
- `prompts/list` declares `run_workflow`'s required `intent` argument with a
  description; `prompts/get` without it is `-32602`; with it, the prompt names the
  tools the live registry associates with that intent and still prints the full derived
  mapping.
- A new runnable gate, `npm --prefix holonovel run test:conformance`, executes the
  Appendix D checklist against the Appendix W fixture and becomes part of
  `check:fast`, the gate manifest, and `test:all` (59 → 60 commands).
- `ROADMAP.md` retires the G0b section, F-IV-2 becomes `Resolved`, and
  `holonovel/DECISIONS.md` gains a dated G0b evidence block enumerating each Appendix D
  row (REQ-149).

No tool is added or renamed, no Novel state shape changes, and no migration runs.

## Files expected

- `docs/plans/2026-11-28-g0b-mcp-conformance/plan.md`
- `docs/plans/2026-11-28-g0b-mcp-conformance/tasks.md`
- `docs/plans/2026-11-28-g0b-mcp-conformance/aar.md`
- `holonovel/src/core/resource-markdown.ts`
- `holonovel/src/core/prompt-composition.ts`
- `holonovel/src/index.ts`
- `holonovel/scripts/lib/transcript-replay.ts`
- `holonovel/scripts/test-conformance.ts`
- `holonovel/package.json`
- `holonovel/scripts/run-test-suite.ts`
- `scripts/lib/gate-manifest.ts`
- `AGENTS.md`
- `holonovel/AGENTS.md`
- `ROADMAP.md`
- `spec/audit/review-register.md`
- `holonovel/DECISIONS.md`
- `CHANGELOG.md`
- `holonovel/scripts/test-output-contracts.ts`
- `holonovel/scripts/test-backfill.ts`
- `holonovel/scripts/test-briefing.ts`
- `holonovel/scripts/test-narrative.ts`
- `holonovel/scripts/test-competitive-gaps.ts`
- `holonovel/scripts/test-limits.ts`
- `holonovel/scripts/test-memory-recall.ts`
- `holonovel/scripts/test-identity.ts`
- `holonovel/scripts/test-causal.ts`
- `holonovel/scripts/test-tool-surface.ts`
- `holonovel/scripts/test-surface-guards.ts`
- `holonovel/scripts/test-adventure.ts`
- `holonovel/scripts/test-artifact-registry.ts`
- `holonovel/scripts/test-fate.ts`
- `holonovel/scripts/test-security.ts`
- `holonovel/scripts/test-persistence-guardrails.ts`
- `holonovel/scripts/test-ruleset-nonovel.ts`
- `holonovel/scripts/test-selection.ts`
- `holonovel/scripts/test-appendix-w.ts`
- `holonovel/scripts/run_pattern_buffer.ts`
- `holonovel/scripts/run_ruleset_pattern_buffer.ts`
- `spec/audit/performance-record.json` (only if a gate reports its prompt footprint stale)
- `holonovel/scripts/smoke-package.ts` (only if the `spec://build` length assertion moves)

The harness files after test-output-contracts.ts are listed because the read-text
change can reach their assertions. Edit one only where test:all fails, and only by
appending the json format selector to a URI whose text the test parses. Never weaken an
assertion, and never assert on rendered Markdown wording.

## Steps

**Step 0 — Baseline.** Run `npm run check:fast` un-piped. Expected: trailing line
`check:fast: PASS` and `49 passed, 0 failed` (planner measured this at base). If it is
FAIL, stop and report a red baseline; do not fold a baseline fix into this increment.
No derived chain or validity window is added by this card; the red test is the
failing-first conformance harness in Step 1.

**Step 1 — Write the conformance harness red (T184, REQ-149).** Create
`holonovel/scripts/test-conformance.ts` ([gate]; shebang `#!/usr/bin/env node`, JSDoc
header naming the role, exit codes 0/1/2, and REQ-022b, REQ-023b, REQ-426c, REQ-015,
REQ-149, REQ-425a). Add `"test:conformance": "tsx scripts/test-conformance.ts"` to
`holonovel/package.json`. Extend `holonovel/scripts/lib/transcript-replay.ts` additively:
`ReplayClient` gains `send(method, params)` (the raw RPC) and `capabilities` (the
`initialize` result), and `BootOptions` gains `capabilities?: Record<string, unknown>`
so the Apps client can negotiate. The existing W/B/N/X replays must not change. The
harness must:

1. read the W.1 fenced block out of `spec/appendices-fixtures.md` with
   `fencedBlockAfter(…, "### W.1", …)` and boot `src/index.ts` through
   `bootReplayClient` with an isolated `TTRPG_DATA_DIR`;
2. create the Novel and convert the W.1 fixture (`manage_world (action: convert)`),
   then create the character and one NPC, room, thing, lore entry, countdown, and scene
   so every listed template yields an instance;
3. collect pass/fail cases (do not stop at the first failure) and exit 1 when any case
   fails, printing the standard `N passed, M failed` summary;
4. install `installHarnessGuard()` / `harnessComplete()`.

The cases are the G0b checklist, named `T184/<REQ>`:
(a) initialize capabilities are exactly `tools`, `resources`, `prompts`, `extensions`;
no `listChanged` on any surface, no `resources.subscribe`;
(b) `tools/list` names are unique and every tool carries an `outputSchema` (REQ-548b);
(c) `manage_character (action: sheet, entity_id: "missing")` is a `result` with
`isError: true` and `[ERROR] [NOT_FOUND]`, not a JSON-RPC error (REQ-001);
(d) every `resources/list` entry carries `title` and `mimeType`, and every non-`ui://`
entry is `text/markdown`; no `ui://` entry appears;
(e) every `resources/templates/list` entry carries `title` and `mimeType`; no `ui://`
template appears;
(f) every listed non-`ui://` resource reads as `text/markdown`, its source header
appears within the first two lines, and its text does not parse as a JSON value;
(g) `entity://current` is Markdown with a header, and
`entity://current?format=json` is `application/json` that parses (REQ-425a);
(h) `audit://novel` is Markdown with a header;
(i) `prompts/list` shows `run_workflow` with one required `intent` argument carrying a
description; `intro`, `badge_briefing`, `narrate`, `session_zero`, and `novel_setup`
declare none;
(j) `prompts/get {name:"run_workflow"}` without arguments is a `-32602` error;
with `{intent:"create a character"}` it returns exactly one user message naming the
intent and `manage_character`, and with `{intent:"draw a map of the world"}` it names
`manage_world` and differs from the first (REQ-023b, REQ-015, T155);
(k) badge gating: a Player `resources/list` omits `spec://build` and a GM list restores
it (REQ-032);
(l) after the first client closes, a second client on the same data directory resumes
the Novel, initializes with `capabilities.extensions["io.modelcontextprotocol/ui"]`,
sees `ui://` entries in `resources/list`, and reads `ui://character-sheet/<id>` as
`text/html;profile=mcp-app` (REQ-426a/c).

Networking-disabled operation (REQ-051) is not re-run here: it needs a namespaced
network off, is already covered by `smoke-package`, and the evidence block records it
as covered elsewhere, not as a G0b pass.
Verification: `npm --prefix holonovel run test:conformance`. Expected: exit 1, at least
eight FAIL lines spanning (a), (d), (e), (f), (g), (h), (j), and (l); case (a) reports
the three `listChanged` checks and case (f) the `entity://current`/`audit://novel`
reads, so all nine recorded failures are represented. If it exits 0 on the base tree,
the harness is not testing the base surface — stop and fix the harness.

**Step 2 — Add the Markdown renderer (REQ-022b).** Create
`holonovel/src/core/resource-markdown.ts` exporting exactly:
`sourceHeader(uri: string): string` → ``> **Source:** `<uri>` ``;
`insertSourceHeader(text: string, uri: string): string` — insert the header immediately
after the first line when that line is an ATX H1 (`/^#\s/`) or a status token
(`/^\[[A-Z_]+\]/`), followed by one blank line and the remaining body; otherwise place
the header first, followed by one blank line and the body; and
`jsonToMarkdown(value: unknown): string` — a deterministic recursive renderer:
primitives inline, objects as `**key:** value` lines with nested objects as `### key`
sections, arrays of scalars as bullets, arrays of objects as bullet blocks, depth cap
4 with a fenced JSON fallback beyond it, insertion order preserved.
Verification: `npm --prefix holonovel run typecheck`. Expected: exit 0, no diagnostics.

**Step 3 — Capabilities and list surfaces (Appendix D: capabilities, list, gated
states).** In `holonovel/src/index.ts`:
1. add `installConformantCapabilities()` calling
   `server.server.registerCapabilities({tools:{listChanged:false},resources:{listChanged:false},prompts:{listChanged:false}})` and call it in `main()` immediately before
   `server.connect(transport)` (after all module-level registrations, before a transport
   exists);
2. extend `installBadgeFilteredResourceList()` so every returned resource gains
   `mimeType: "text/markdown"` (or `text/html;profile=mcp-app` for `ui://`) and
   `ui://` entries are removed when `!appsNegotiated()`;
3. add `installConformantResourceTemplates()` over
   `ListResourceTemplatesRequestSchema` (import it) with the same two rules;
4. keep package-declared resources (`pkg:` registrations) at their declared mime type
   by tracking their URIs in a `Set` populated by `registerPackageResources` and cleared
   by `deregisterPackageResources` (REQ-389c).
Verification: `npm --prefix holonovel run test:conformance`. Expected: cases (a), (d),
(e), (l) PASS; (f), (g), (h), (j) still FAIL.

**Step 4 — Conformant resource reads (Appendix D: `resources/list` and
`resources/read`; REQ-022b).** In `holonovel/src/index.ts` add
`installConformantResourceRead()` over `ReadResourceRequestSchema` (import it),
installed in `main()` after the badge and surface wrappers:
1. parse `req.params.uri`; if it is not a URL, delegate unchanged;
2. resolve dispatch: when the URI has a query, its fixed registration exists in
   `(server as any).server._registeredResources`, and the query-free URI differs,
   dispatch the query-free URI (fixed resources otherwise fail `-32602` for
   `?format=json`); otherwise dispatch the URI as given (templates keep their existing
   `?format=` handling);
3. `format = url.searchParams.get("format") ?? "markdown"`;
4. `format === "json"`: pass an `application/json` result through unchanged; return
   `[ERROR] [INVALID_INPUT] Format 'json' is not supported for <uri>. Supported: …`
   when the handler's result is not JSON;
5. `format === "html"`: pass `text/html*` through; otherwise wrap the text with the
   existing `toHtml`;
6. default: `text/markdown` bodies get `insertSourceHeader`; `application/json` bodies
   get `jsonToMarkdown` then the header; `text/plain` bodies get `insertSourceHeader`;
   output MIME `text/markdown`;
7. exempt `ui://` URIs and package-declared URIs from the transform.
Verification: `npm --prefix holonovel run test:conformance`. Expected: (f), (g), (h)
PASS; (j) still FAIL.

**Step 5 — `run_workflow` intent (Appendix D: `prompts/list` and `prompts/get`;
REQ-023b, REQ-015).** In
`holonovel/src/core/prompt-composition.ts` add `intent?: string` to
`RunWorkflowContext` and an exported deterministic
`selectToolsForIntent(intent, categories, toolNames)` that tokenizes lowercase
`[a-z0-9]+`, drops a fixed stopword list (`the a an my i want to of in on for and or
with please how do`), scores each tool `+2` for an exact token in a snake_case name
segment, `+1` for a token of length ≥4 that prefixes a name segment, and `+1` for a
category-token match; stable sort score desc then name asc; top 5. Render a
`## Selected Tools for Intent` section (intent verbatim, selected tools with their
category) before the existing `## Intent to Tool Mapping`; when nothing matches, say
so and keep the full mapping. In `holonovel/src/index.ts`:
1. `server.prompt("run_workflow", "Map Intent to Tools", { intent: z.string().describe("Natural-language player intent to map to registered tools.") }, async ({ intent }) => promptMessage(renderRunWorkflowPrompt(intent).served))`;
2. `renderRunWorkflowPrompt(intent?: string)` and `renderHostPromptText` pass the intent
   through; when health measures the prompt, use the fixed probe intent
   `"look around the room"` so `spec_health.prompt_health` stays stable (REQ-138);
3. update `holonovel/scripts/test-output-contracts.ts` call sites at the budget loop
   (line ~263), the T155 case (~656), the Player leak case (~911), and the T22
   all-prompts loop (~2774) to pass `arguments: { intent: "look around the room" }` for
   `run_workflow`, and update the "host prompts declare no arguments" comment.
Verification: `npm --prefix holonovel run test:conformance`. Expected: every case PASS,
summary `N passed, 0 failed`, exit 0.

**Step 6 — Prove the prompt change against the existing contract.** Run
`npm --prefix holonovel run test:output-contracts`. Expected: exit 0, 0 failed,
including T123 (truncation), T155 (derived mapping), T22 (prompt lifecycle), and
T507/T508 (Apps surface).

**Step 7 — Move machine readers to the catalog selector.** In the harnesses listed in
Files expected, append `?format=json` to every resource URI whose text is passed to
`JSON.parse` or compared as JSON (the shared readers in `test-backfill.ts`,
`test-briefing.ts`, `test-narrative.ts`, `test-competitive-gaps.ts`, `test-limits.ts`,
`test-memory-recall.ts`, `test-identity.ts`, and `test-causal.ts`, plus the local
helpers in `test-tool-surface.ts`, `test-surface-guards.ts`, and the `proto` reads in
`test-output-contracts.ts`). Leave assertions and expectations untouched; the JSON is
byte-identical, only the URI moved. Verification:
`npm --prefix holonovel run test:all`. Expected: `59 commands — 59 passed, 0 failed`
(the suite list is still 59 at this step). Fix any residual Markdown-text assertion by
moving it to `?format=json`, never by relaxing it.

**Step 8 — Wire the gate and the suite (59 → 60).** Add the manifest row in
`scripts/lib/gate-manifest.ts` (`name: "test:conformance"`,
`description: "G0b MCP conformance (Appendix D) against the Appendix W fixture"`,
`fast: ["npm","--prefix","holonovel","run","test:conformance"]`, same for `full`), add
`"test:conformance"` to `TESTS` in `holonovel/scripts/run-test-suite.ts`, and update the
`test:all` count in the manifest comment/description and in `AGENTS.md` (table row and
the prose at line ~380) from 59 to 60. Regenerate the AGENTS gate table with
`npm run gates -- --list --format=md` and replace the block between
`<!-- gate-manifest:start` and `<!-- gate-manifest:end -->` verbatim. Add one sentence
to `holonovel/AGENTS.md` recording that non-`ui://` resources read as
`text/markdown` with a source header and that `?format=json` is the structured selector.
Verification: `npm run check-gate-table`. Expected: PASS, no table drift.

**Step 9 — Prove the larger suite.** Run `npm --prefix holonovel run test:all`.
Expected: `60 commands — 60 passed, 0 failed`, including `test:conformance`.

**Step 10 — Bookkeeping.** In `ROADMAP.md` remove the G0b section. In
`spec/audit/review-register.md:3186` move F-IV-2 to the Resolved material as
`Resolved 2026-11-28`, naming the conformance harness as the predicate. In
`holonovel/DECISIONS.md` add a dated `### G0b MCP conformance — 2026-11-28` block with
pins (Node v24.18.0, linux x64, protocol 2025-06-18, spec hash
`1e59bf4a6ec0c7cb6f6fd77cf2f9ef55344b9c393fe63ee49d170bc1c35b930b`, the W.1 fixture),
a row per Appendix D check with its verdict, the recorded delegated coverage for
REQ-051 (smoke-package), and the exact command and summary line (REQ-149).
Verification: `npm run check:fast`. Expected: `check:fast: PASS`, 50 passed, 0 failed
(the new gate adds one). A `check-registers` or `check-roadmap` finding is a stop, not a
warning to suppress.

**Step 11 — AAR.** Write `docs/plans/2026-11-28-g0b-mcp-conformance/aar.md`
against this plan's Done-bar, including the `## Changelog entry` block, and end with
`LOOP PAUSED` (zero new action items) or `LOOP OPEN` with the item scheduled. Run
`npm run check-loop-artifacts`. Expected: PASS.

**Step 12 — Close.** Run `npm run session:close` (no push). Expected: the fast gates
pass and one dated commit is created; report its SHA. Do not push; the dispatcher owns
the transition.

## Done-bar

- `npm --prefix holonovel run test:conformance` exits 0 with every T184 case PASS and
  the run converted from the W.1 fixture.
- `npm --prefix holonovel run test:all` is 60 commands, 0 failed.
- `npm run check:fast` is PASS with the new gate present (50 gates).
- `npm --prefix holonovel run typecheck` is 0 errors.
- The nine scored G0b failures are gone by observable predicate: no `listChanged` on
  the wire; no `ui://` without negotiation; every read `text/markdown` with a header;
  every list entry typed; `run_workflow` requires `intent`.
- `ROADMAP.md` no longer carries the G0b section; F-IV-2 is Resolved; the G0b evidence
  block exists in `holonovel/DECISIONS.md` and enumerates each Appendix D row.
- `aar.md` ends with a terminal loop token and `session:close` commits.

## Risks and case-against

- **Case against.** Converting every resource read is a wide diff for a nine-check
  finding; a narrower fix (header on `entity://current` and `audit://novel`, media type
  on the list) would pass a literal re-run of the recorded checks. It is rejected
  because the card's ruling is full REQ-022b and Appendix D states the read contract
  generally; a narrow fix leaves `novel://current` and `scene://current` returning bare
  JSON to the same verifier.
- **Rendered Markdown is lossy for machine readers.** Guard: `?format=json` returns the
  handler's JSON byte-for-byte (no header), and every harness that parses JSON moves to
  it. Assertions are never weakened.
- **The source header breaks a first-line assertion.** Only `test-backfill.ts` asserts
  `startsWith("# Holonovel")` on a resource; the insertion rule keeps the header after
  a leading H1, so the assertion still holds. Any other first-line assertion that fails
  is a stop to inspect, not to reword silently.
- **Fixed URIs with a query are not dispatchable.** The SDK matches fixed registrations
  on the full string; the wrapper resolves the query-free registration explicitly.
  Guard: the conformance case (g) reads `entity://current?format=json`.
- **Capability override timing.** `registerCapabilities` throws after a transport
  connects; the call is placed in `main()` before `connect`. Live package registration
  does not re-register capabilities (the SDK guards it), and the notifications remain
  legal because the capability blocks still exist.
- **Gate and count drift.** Adding a gate changes the generated AGENTS table and the
  suite count; both are verified by `check-gate-table` and the 60-command run.
- **Rollback.** The increment is one commit. `git revert <sha>` restores the previous
  resource, prompt, and gate surfaces. No persisted Novel format changes, no migration
  runs, and no data is rewritten.

## Decisions

1. **Markdown by default, `?format=json` for machines.** Proposed answer: adopt the
   catalog default (REQ-425a/T.1) rather than inventing a channel. *Reversible:* the
   wrapper and the harness suffix are local.
2. **Header placement after a leading H1 or status token.** Proposed answer: keep
   `[ERROR]`/`[FORBIDDEN]` and `# Holonovel` first while still carrying the header in the
   first two lines. *Reversible:* one string rule in `resource-markdown.ts`.
3. **Package-declared resources keep their declared mime and text.** Proposed answer:
   REQ-389c owns those declarations; the conformance check scopes to the server's own
   catalog. *Reversible:* drop the `Set` exemption.
4. **Do not advertise `listChanged`; keep the notifications.** Proposed answer: Appendix
   D forbids the advertisement; dynamic package surfaces still work because the
   capability blocks remain. *Reversible:* one `registerCapabilities` call.
5. **Hide `ui://` from both list surfaces without negotiation.** Proposed answer:
   Appendix D and REQ-426c say "sees no `ui://` resources", which covers templates.
   *Reversible:* the filter is one predicate.
6. **Intent selection is token overlap, not keyword tables.** Proposed answer: derive
   from registered names and categories (REQ-015/T155), keep the full mapping, and use a
   fixed health probe intent. *Reversible:* `selectToolsForIntent` is pure.
7. **A dedicated `test:conformance` gate in `check:fast` and `test:all`.** Proposed
   answer: G0b is a blocking §8 workflow and needs a runnable artifact, not a one-off
   audit. *Reversible:* remove the manifest row and the suite entry.
8. **Convert state resources too.** Proposed answer: the ruling says every read; a
   state resource is where the recorded failure actually was (`entity://current`).
   *Reversible:* the exemption list can grow in a later increment.
9. **Do not expand REQ-425c's `html` render to every surface in this card.** Proposed
   answer: the nine checks do not include it, and inventing HTML for every state
   payload is a separate review. *Reversible:* the wrapper already has the branch point.
10. **One commit; no push.** Proposed answer: the harness is red until the fixture and
    server agree, and the operator's routine owns publication. *Reversible:* the
    commit can be split only if the first part is independently green, which it is not.
