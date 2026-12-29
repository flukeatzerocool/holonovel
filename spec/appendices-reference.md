# Appendices

## Appendix A: Markdown Parsing Principles

**Encoding.** Read all files as UTF-8; never fall back to platform default. Undecodable
bytes are a structural defect.

**Headings.** ATX only (`##`, `###`, `####`). Treat the hierarchy as a tree but allow
gaps. Anchors are derived from heading text per REQ-194 (§7.1).

**Role scoping.** A trailing italic heading marker of the form `*<name> only*` scopes the
section to the GM badge. Match the marker case-insensitively against discovered badge
terms or their final word. The marker is stripped before anchor generation. A book-level
`#` heading carrying the marker scopes every `##` section in that file as GM-only;
individual sections may override. An ambiguous marker matching two or more discovered badge
terms defaults to shared (not badge-scoped).

**Tables.** Take the column count from the widest row. Pad short rows with empty cells.
Merge overflow cells into the last column. A first-column cell of the form `a–b` denotes
the inclusive integer range a..b. A multi-row table's first row is a header and is
excluded from data extraction. Inline formatting within cells is preserved. A prose
paragraph immediately preceding a table and ending in a colon or containing "following
table" is treated as the table's caption.

**Bold-labeled fields.** Accept `**Label**: Value`, `Label: **Value**`, and `**Label: Value**`;
normalize internally. A section with at least two consecutive bold-label paragraphs and no
intervening prose is a definition list — each entry extracted as a named item.

**Defect classes.** Three classes are recorded: **parse defects** (malformed structure),
**content findings** (well-formed but thin/unextractable content), and **contradictions**
(two statements in direct conflict). The most authoritative section is canonical; the
loser is LOW.

**Other elements.** HTML comments are ignored. Code blocks are literal text, never
executed. Blockquotes whose first line matches a bold-label pattern are callouts.
Strikethrough text (`~~text~~`) is preserved; affected sections are flagged with a content
finding. Images with descriptive captions are indexed; unresolvable image placeholders are
defects. Cross-file entries sharing the same canonical name are compared — identical
content collapses to the first file; differing content is flagged as a finding.

**Classification.** Sections are classified by mechanical pattern (stat blocks, feats,
equipment, species, spells, skills, talents, etc.) using a per-ruleset classification
profile derived from the structural pass. Sections matching no mechanical pattern are
guidance/prose (MEDIUM). The builder samples at least 10 sections per assigned type — a sample calibrated to the classification profile — and verifies classifications by inspection.

Extraction is guided by these principles; the convergence loop (§6.5) enforces the
thresholds. Detailed heuristics — including content-type detection signals, embedded stat
block patterns, and structured progression extraction — are derived by the builder from
the ruleset's own conventions during the structural pass.

---

## Appendix D: MCP Conformance Checklist

Record the pinned specification version in `DECISIONS.md`, then verify:

- `initialize` handshake succeeds; the server advertises exactly the capabilities it
  implements — tools, resources, and prompts — and no others; `resources` advertises no
  `subscribe`, and none of `tools`, `resources`, or `prompts` advertises `listChanged`.
- `tools/list`: unique names, valid JSON schemas, all REQ-020 base-surface tools
  present: Novel lifecycle, badge and workflow, scene and narrative state, NPC
  management, countdowns, dynamic lore, entity and roster management, personality,
  briefing ordering, export and import (Novel and lorebook), search and action
  suggestions, adventure and encounter generation, world model (parser
  command dispatch, world-model CRUD, hybrid source conversion),
  session tools, utility (`manage_context (action: discover)`, `spec_health`), and synthesis reversion.
- `tools/call`: REQ-001 prefix and `isError` semantics on success and failure paths.
  Tool-level failure is a normal `result` with `isError: true`, never a JSON-RPC `error`
  response. Success responses carry `isError: false` (or the field omitted, equivalent
  per JSON-RPC). Verify: call a canonical lookup with a known-absent name — the
  response is a `result` object with `isError: true` and `[ERROR] [NOT_FOUND]` in
  `content[0].text`, not a JSON-RPC `error` object.
- `tools/list` output schemas and `tools/call` structured results (REQ-548a, REQ-548b):
  every registered tool declares an output schema; every result carries a
  machine-readable structured result. A client that ignores structured results observes
  unchanged text output. The pinned protocol version SHALL support `outputSchema`.
- `resources/list` and `resources/read`: `ruleset://`, `entities://`, `entity://<id>`,
  `audit://novel`, `roster://<type>`, `roster://<id>`, and `guidance://<badge>` retrievable
  per badge gating rules (REQ-032). `resources/read` returns Markdown text with a small
  source header (REQ-022), not wrapped in a JSON envelope.
- `prompts/list` and `prompts/get`: `run_workflow`, `badge_briefing`,
  `intro`, `session_zero`, and `novel_setup`; the one intent-mapping prompt
  (`run_workflow`) takes a required `intent` argument with a description;
  `badge_briefing`, `intro`, `session_zero`, and `novel_setup` take none; each
  `prompts/get` returns exactly one user-role message (REQ-023).
- All operations function with networking disabled (REQ-051).
- Conformance runs exercise both gated states (Editor badge / full access, Player badge / gated) per REQ-031, REQ-066.
- MCP Apps (REQ-426): when the extension is negotiated, `ui://` resources are
  advertised in `resources/list` and served as `text/html;profile=mcp-app` with
  no external origins in UI metadata; a client that does not negotiate the
  extension sees no `ui://` resources and unchanged text output (REQ-426c).

---

## Appendix E: Requirements Manifest

§5 is the sole normative statement of every REQ. This table records which
specification version last changed each requirement. Version pins are CalVer
date-stamps matching CHANGELOG entries.

| REQ     | Title                     | Spec version |
| ------- | ------------------------- | ------------ |
| REQ-101a | Assumption audit trail (Part a) | 2026-08-11 |
| REQ-101b | Assumption audit trail (Part b) | 2026-08-11 |
| REQ-101c | Assumption audit trail (Part c) | 2026-08-11 |
| REQ-001 | Response contract | 2026-08-11 |
| REQ-001a1 | Warning and Partial semantics (Part a1) | 2026-08-11 |
| REQ-001a2 | Warning and Partial semantics (Part a2) | 2026-08-11 |
| REQ-277 | Fixture evolution contract | 2026-08-11 |
| REQ-002 | Error taxonomy | 2026-08-11 |
| REQ-002a1 | Extended error category semantics (Part a1) | 2026-08-11 |
| REQ-002a2 | Extended error category semantics (Part a2) | 2026-08-11 |
| REQ-002b1 | Corrective-action contract (Part b1) | 2026-08-11 |
| REQ-002b2 | Corrective-action contract (Part b2) | 2026-08-11 |
| REQ-002c1 | Badge-filtered error values (Part c1) | 2026-08-11 |
| REQ-002c2 | Badge-filtered error values (Part c2) | 2026-08-11 |
| REQ-003a | Roll transparency (Part a) | 2026-08-11 |
| REQ-003b | Roll transparency (Part b) | 2026-08-11 |
| REQ-003c | Roll transparency (Part c) | 2026-08-11 |
| REQ-004 | Truncation | 2026-08-11 |
| REQ-004a | Stat block baseline view | 2026-08-11 |
| REQ-179a | Output pointer resource template (Part a) | 2026-08-11 |
| REQ-179b | Output pointer resource template (Part b) | 2026-08-11 |
| REQ-179c | Output pointer badge visibility (Part c) | 2026-11-14 |
| REQ-118a | Prompt length budget (Part a) | 2026-08-11 |
| REQ-118b | Prompt length budget (Part b) | 2026-08-11 |
| REQ-113 | Result count reporting | 2026-08-11 |
| REQ-060a | Verbose output (Part a) | 2026-08-11 |
| REQ-060b | Verbose output (Part b) | 2026-08-11 |
| REQ-061 | Source quoting | 2026-08-11 |
| REQ-280a | Source-anchor citation (Part a) | 2026-08-11 |
| REQ-280b | Source-anchor citation (Part b) | 2026-08-11 |
| REQ-280c | Source-anchor citation (Part c) | 2026-08-11 |
| REQ-062 | Badge foundations | 2026-08-11 |
| REQ-070a | Anti-slop guidance (Part a) | 2026-08-11 |
| REQ-070b | Anti-slop guidance (Part b) | 2026-08-11 |
| REQ-184a | Anti-slop resource rendering (Part a) | 2026-08-11 |
| REQ-184b | Anti-slop resource rendering (Part b) | 2026-08-11 |
| REQ-194a | Anchor derivation (Part a) | 2026-08-11 |
| REQ-194b | Anchor derivation (Part b) | 2026-08-11 |
| REQ-071a | Narrative tone samples (Part a) | 2026-08-11 |
| REQ-071b | Narrative tone samples (Part b) | 2026-08-11 |
| REQ-064a | Badge behavioral boundaries (Part a) | 2026-08-11 |
| REQ-064b | Badge behavioral boundaries (Part b) | 2026-08-11 |
| REQ-064c | Badge behavioral boundaries (Part c) | 2026-08-11 |
| REQ-064d | Badge behavioral boundaries (Part d) | 2026-08-11 |
| REQ-064e | Badge behavioral boundaries (Part e) | 2026-08-11 |
| REQ-064f | Badge behavioral boundaries (Part f) | 2026-08-11 |
| REQ-001b1 | Error boundary (Part b1) | 2026-08-11 |
| REQ-001b2 | Error boundary (Part b2) | 2026-08-11 |
| REQ-010 | Traceability | 2026-08-11 |
| REQ-011a | Confidence (Part a) | 2026-08-11 |
| REQ-011b | Confidence (Part b) | 2026-08-11 |
| REQ-011c | Confidence (Part c) | 2026-08-11 |
| REQ-147a | Confidence aggregation (Part a) | 2026-08-11 |
| REQ-147b | Confidence aggregation (Part b) | 2026-08-11 |
| REQ-153 | AGENTS.md troubleshooting | 2026-08-11 |
| REQ-154a | README.md handoff content (Part a) | 2026-08-11 |
| REQ-154b | README.md handoff content (Part b) | 2026-08-11 |
| REQ-270 | Artifact version identification | 2026-08-11 |
| REQ-271 | AGENTS.md structure contract | 2026-08-11 |
| REQ-099 | Confidence-floor acknowledgment | 2026-08-11 |
| REQ-207a | Core-mechanic identification (Part a) | 2026-08-11 |
| REQ-207b | Core-mechanic identification (Part b) | 2026-08-11 |
| REQ-207c | Core-mechanic identification (Part c) | 2026-08-11 |
| REQ-012 | Graceful fallback | 2026-08-11 |
| REQ-315a | Full-text ruleset indexing (Part a) | 2026-08-11 |
| REQ-315b | Full-text ruleset indexing (Part b) | 2026-08-11 |
| REQ-111a | Search result quality (Part a) | 2026-08-11 |
| REQ-111b | Search result quality (Part b) | 2026-08-11 |
| REQ-212a | Generation table rolling (Part a) | 2026-08-11 |
| REQ-212b | Generation table rolling (Part b) | 2026-08-11 |
| REQ-013 | No assumed mechanics | 2026-08-11 |
| REQ-014 | Source immutability | 2026-08-11 |
| REQ-015 | Action classification | 2026-08-11 |
| REQ-214a | Table classification (Part a) | 2026-08-11 |
| REQ-214b | Table classification (Part b) | 2026-08-11 |
| REQ-214c | Table classification (Part c) | 2026-08-11 |
| REQ-016 | Guidance extraction | 2026-08-11 |
| REQ-017 | Badge stories | 2026-08-11 |
| REQ-018 | Extraction evidence | 2026-08-11 |
| REQ-146a | Reconciliation authority (Part a) | 2026-08-11 |
| REQ-146b | Reconciliation authority (Part b) | 2026-08-11 |
| REQ-146c | Reconciliation authority (Part c) | 2026-08-11 |
| REQ-146d | Reconciliation authority (Part d) | 2026-08-11 |
| REQ-209 | Cross-format consistency | 2026-08-11 |
| REQ-210a | Extraction categories (Part a) | 2026-08-11 |
| REQ-210b | Extraction categories (Part b) | 2026-08-11 |
| REQ-210c | Extraction badge scope (Part c) | 2026-11-14 |
| REQ-210d | Indexed search badge scope (Part d) | 2026-11-14 |
| REQ-215a | Table content extraction (Part a) | 2026-08-11 |
| REQ-215b | Table content extraction (Part b) | 2026-08-11 |
| REQ-215c | Table content extraction (Part c) | 2026-08-11 |
| REQ-272 | Stock elements catalog | 2026-08-11 |
| REQ-102a | Source conversion contract (Part a) | 2026-08-11 |
| REQ-102b | Source conversion contract (Part b) | 2026-08-11 |
| REQ-102c | Source conversion contract (Part c) | 2026-08-11 |
| REQ-225a | Ruleset Wisdom extraction (Part a) | 2026-08-11 |
| REQ-225b | Ruleset Wisdom extraction (Part b) | 2026-08-11 |
| REQ-354 | Extended narrative extraction | 2026-08-11 |
| REQ-324 | Constraint override extraction | 2026-08-11 |
| REQ-020a | Tools (Part a) | 2026-08-11 |
| REQ-020b | Tools (Part b) | 2026-08-11 |
| REQ-021 | Tool-surface economy | 2026-08-11 |
| REQ-022a | Resources (Part a) | 2026-08-11 |
| REQ-022b | Resources (Part b) | 2026-08-11 |
| REQ-296a | Knowledge-graph resource (Part a) | 2026-08-11 |
| REQ-296b | Knowledge-graph resource (Part b) | 2026-08-11 |
| REQ-296c | Knowledge-graph resource (Part c) | 2026-09-04 |
| REQ-023a | Prompts (Part a) | 2026-08-11 |
| REQ-023b | Prompts (Part b) | 2026-08-11 |
| REQ-024a | Tool documentation (Part a) | 2026-08-11 |
| REQ-024b | Tool documentation (Part b) | 2026-08-11 |
| REQ-024c | Tool documentation (Part c) | 2026-09-26 |
| REQ-025a | spec_health (Part a) | 2026-08-11 |
| REQ-025b1 | spec_health (Part b1) | 2026-08-11 |
| REQ-025b2 | spec_health (Part b2) | 2026-08-11 |
| REQ-025c | spec_health (Part c) | 2026-08-11 |
| REQ-160a | Synthesis health reporting (Part a) | 2026-08-11 |
| REQ-160b | Synthesis health reporting (Part b) | 2026-08-11 |
| REQ-160c | Synthesis health reporting (Part c) | 2026-08-11 |
| REQ-169a | Audit chain integrity reporting (Part a) | 2026-08-11 |
| REQ-169b | Audit chain integrity reporting (Part b) | 2026-08-11 |
| REQ-138a | Prompt health reporting (Part a) | 2026-08-11 |
| REQ-138b | Prompt health reporting (Part b) | 2026-08-11 |
| REQ-139 | Resource URI completeness reporting | 2026-08-11 |
| REQ-269 | Safety protocol status | 2026-08-11 |
| REQ-388a | Holodeck config discovery (Part a) | 2026-08-11 |
| REQ-388b | Holodeck config discovery (Part b) | 2026-08-11 |
| REQ-388c | Holodeck config discovery (Part c) | 2026-08-11 |
| REQ-388d | Holodeck config discovery (Part d) | 2026-08-11 |
| REQ-105 | Spec resource | 2026-08-11 |
| REQ-106 | Spec repository URL | 2026-08-11 |
| REQ-107a | Version coordination (Part a) | 2026-08-11 |
| REQ-107b | Version coordination (Part b) | 2026-08-11 |
| REQ-187a | Spec content hash computation (Part a) | 2026-08-11 |
| REQ-187b | Spec content hash computation (Part b) | 2026-08-11 |
| REQ-278 | Build-phase-map staleness detection | 2026-08-11 |
| REQ-161a | Intake workflow contract (Part a) | 2026-08-11 |
| REQ-161b | Intake workflow contract (Part b) | 2026-08-11 |
| REQ-161c | Intake workflow contract (Part c) | 2026-08-11 |
| REQ-162a | Build-mode profiles (Part a) | 2026-08-11 |
| REQ-162b | Build-mode profiles (Part b) | 2026-08-11 |
| REQ-162c | Build-mode profiles (Part c) | 2026-08-11 |
| REQ-163a | Client config verification (Part a) | 2026-08-11 |
| REQ-163b | Client config verification (Part b) | 2026-08-11 |
| REQ-164a | Viability pre-check (Part a) | 2026-08-11 |
| REQ-164b | Viability pre-check (Part b) | 2026-08-11 |
| REQ-067a | Help and tool discovery (Part a) | 2026-08-11 |
| REQ-067b | Help and tool discovery (Part b) | 2026-08-11 |
| REQ-067c | Help and tool discovery (Part c) | 2026-08-11 |
| REQ-063a | Connection introduction (Part a) | 2026-08-11 |
| REQ-063b | Connection introduction (Part b) | 2026-08-11 |
| REQ-063c | Connection introduction (Part c) | 2026-08-11 |
| REQ-078a | Session zero prompt (Part a) | 2026-10-24 |
| REQ-078b | Session zero prompt (Part b) | 2026-08-11 |
| REQ-078c1 | Session zero prompt (Part c1) | 2026-08-11 |
| REQ-078c2 | Session zero prompt (Part c2) | 2026-08-11 |
| REQ-078c3 | Session zero prompt (Part c3) | 2026-08-11 |
| REQ-078c4 | Session zero prompt (Part c4) | 2026-08-11 |
| REQ-078d | Session zero prompt (Part d) | 2026-08-11 |
| REQ-057a | Canonical lookup tools (Part a) | 2026-08-11 |
| REQ-057b | Canonical lookup tools (Part b) | 2026-08-11 |
| REQ-112 | Cross-reference discovery | 2026-08-11 |
| REQ-058 | Tool-result fidelity | 2026-08-11 |
| REQ-110 | Tool surface consolidation | 2026-08-11 |
| REQ-059a | Parameter canon validation (Part a) | 2026-08-11 |
| REQ-059b | Parameter canon validation (Part b) | 2026-08-11 |
| REQ-059c | Parameter canon validation (Part c) | 2026-08-11 |
| REQ-182a | Bounded-domain parameter documentation (Part a) | 2026-08-11 |
| REQ-182b | Bounded-domain parameter documentation (Part b) | 2026-08-11 |
| REQ-183a | Live-index-derived error enumerations (Part a) | 2026-08-11 |
| REQ-183b | Live-index-derived error enumerations (Part b) | 2026-08-11 |
| REQ-323a | command resolve action (Part a) | 2026-08-11 |
| REQ-323b | command resolve action (Part b) | 2026-09-04 |
| REQ-056 | Advancement workflow | 2026-08-11 |
| REQ-042a | Workflow decisions (Part a) | 2026-08-11 |
| REQ-042b | Workflow decisions (Part b) | 2026-08-11 |
| REQ-042c | Workflow decisions (Part c) | 2026-08-11 |
| REQ-042d | Workflow decisions (Part d) | 2026-08-11 |
| REQ-042e | Workflow decisions (Part e) | 2026-08-11 |
| REQ-042f | Workflow decisions (Part f) | 2026-08-11 |
| REQ-042g | Ruleset-declared creation workflows | 2026-11-28 |
| REQ-042h | Ruleset-declared creation details | 2026-11-29 |
| REQ-190 | Respond drain result | 2026-08-11 |
| REQ-191 | Option display-label pairs | 2026-08-11 |
| REQ-192 | Batch-respond collision | 2026-08-11 |
| REQ-193a | Pending workflow staleness detection (Part a) | 2026-08-11 |
| REQ-193b | Pending workflow staleness detection (Part b) | 2026-08-11 |
| REQ-104a | Character creation workflow (Part a) | 2026-08-11 |
| REQ-104b | Character creation workflow (Part b) | 2026-08-11 |
| REQ-104c | Character creation workflow (Part c) | 2026-08-11 |
| REQ-181a | Character creation output surface (Part a) | 2026-08-11 |
| REQ-181b | Character creation output surface (Part b) | 2026-08-11 |
| REQ-151a | Creation step enumeration (Part a) | 2026-08-11 |
| REQ-151b | Creation step enumeration (Part b) | 2026-08-11 |
| REQ-152a | Starting equipment assignment (Part a) | 2026-08-11 |
| REQ-152b | Starting equipment assignment (Part b) | 2026-08-11 |
| REQ-140 | End-Novel confirmation dispatch | 2026-08-11 |
| REQ-224a | Workflow staleness detection (Part a) | 2026-08-11 |
| REQ-224b | Workflow staleness detection (Part b) | 2026-08-11 |
| REQ-224c | Workflow staleness detection (Part c) | 2026-08-11 |
| REQ-235a | Structured player choices (Part a) | 2026-08-11 |
| REQ-235b | Structured player choices (Part b) | 2026-08-11 |
| REQ-235c | Structured player choices (Part c) | 2026-08-11 |
| REQ-030 | Single-user connection | 2026-08-11 |
| REQ-031a | Badge activation (Part a) | 2026-08-11 |
| REQ-031b | Badge activation (Part b) | 2026-08-11 |
| REQ-066a | set_badge tool (Part a) | 2026-08-11 |
| REQ-066b | set_badge tool (Part b) | 2026-08-11 |
| REQ-032a | Server-side gating (Part a) | 2026-08-11 |
| REQ-032b | Server-side gating (Part b) | 2026-08-11 |
| REQ-032c | Server-side gating (Part c) | 2026-11-14 |
| REQ-216a | Generation table badge filtering (Part a) | 2026-08-11 |
| REQ-216b | Generation table badge filtering (Part b) | 2026-08-11 |
| REQ-133a | Forbidden-call audit (Part a) | 2026-08-11 |
| REQ-133b | Forbidden-call audit (Part b) | 2026-08-11 |
| REQ-134 | Minimum Player tool surface | 2026-08-11 |
| REQ-220a | Narrative point of view (Part a) | 2026-08-11 |
| REQ-220b | Narrative point of view (Part b) | 2026-08-11 |
| REQ-220c | Narrative point of view (Part c) | 2026-08-11 |
| REQ-220d | Narrative point of view (Part d) | 2026-08-11 |
| REQ-223a | POV mode control (Part a) | 2026-08-11 |
| REQ-223b | POV mode control (Part b) | 2026-08-11 |
| REQ-223c | POV mode control (Part c) | 2026-08-11 |
| REQ-304a | Counterpart AI role (Part a) | 2026-08-11 |
| REQ-304b | Counterpart AI role (Part b) | 2026-08-11 |
| REQ-304c | Counterpart AI role (Part c) | 2026-08-11 |
| REQ-305a | Observer mode (Part a) | 2026-08-11 |
| REQ-305b | Observer mode (Part b) | 2026-08-11 |
| REQ-306a | Adjustable autonomy (Part a) | 2026-08-11 |
| REQ-306b | Adjustable autonomy (Part b) | 2026-08-11 |
| REQ-306c | Adjustable autonomy (Part c) | 2026-08-11 |
| REQ-306d | Adjustable autonomy (Part d) | 2026-08-11 |
| REQ-306e | Adjustable autonomy (Part e) | 2026-08-11 |
| REQ-306f | Safety escalation advisory (Part f) | 2026-08-22 |
| REQ-306g | Creativity tier mapping (Part g) | 2026-08-22 |
| REQ-109a | Badge briefing composition (Part a) | 2026-08-11 |
| REQ-109b | Badge briefing composition (Part b) | 2026-08-11 |
| REQ-109c1 | Badge briefing composition (Part c1) | 2026-08-11 |
| REQ-109c2 | Badge briefing composition (Part c2) | 2026-08-11 |
| REQ-109c3 | Badge briefing composition (Part c3) | 2026-08-11 |
| REQ-109d | Badge briefing composition (Part d) | 2026-08-11 |
| REQ-109e | Badge briefing composition (Part e) | 2026-08-11 |
| REQ-109f | Badge briefing composition (Part f) | 2026-08-11 |
| REQ-281a | Narrative-threads section token (Part a) | 2026-08-11 |
| REQ-281b | Narrative-threads section token (Part b) | 2026-08-11 |
| REQ-281c | Narrative-threads section token (Part c) | 2026-08-11 |
| REQ-286a | Knowledge-state section token (Part a) | 2026-08-11 |
| REQ-286b | Knowledge-state section token (Part b) | 2026-08-11 |
| REQ-286c | Knowledge-state section token (Part c) | 2026-08-11 |
| REQ-159a | Synthesis briefing integration (Part a) | 2026-08-11 |
| REQ-159b | Synthesis briefing integration (Part b) | 2026-08-11 |
| REQ-159c | Synthesis briefing integration (Part c) | 2026-08-11 |
| REQ-159d | Synthesis briefing integration (Part d) | 2026-08-11 |
| REQ-135a | Badge briefing size budget (Part a) | 2026-08-11 |
| REQ-135b | Badge briefing size budget (Part b) | 2026-08-11 |
| REQ-135c | Badge briefing size budget (Part c) | 2026-08-11 |
| REQ-180a | Truncation budget unit (Part a) | 2026-08-11 |
| REQ-180b | Truncation budget unit (Part b) | 2026-08-11 |
| REQ-180c | Truncation scope (Part c) | 2026-11-14 |
| REQ-136a | Editor-badge briefing (Part a) | 2026-08-11 |
| REQ-136b | Editor-badge briefing (Part b) | 2026-08-11 |
| REQ-137a | Gate classification auditability (Part a) | 2026-08-11 |
| REQ-137b | Gate classification auditability (Part b) | 2026-08-11 |
| REQ-148 | Structural integrity gate | 2026-08-11 |
| REQ-149 | MCP conformance gate | 2026-08-11 |
| REQ-150a | Golden transcript coverage completeness (Part a) | 2026-08-11 |
| REQ-150b | Golden transcript coverage completeness (Part b) | 2026-08-11 |
| REQ-211a | Evidence record field contract (Part a) | 2026-08-11 |
| REQ-211b | Evidence record field contract (Part b) | 2026-08-11 |
| REQ-211c | Evidence record field contract (Part c) | 2026-08-11 |
| REQ-275 | Evidence hash commitment | 2026-08-11 |
| REQ-276 | Independent verifier model criteria | 2026-08-11 |
| REQ-040a | Audit log (Part a) | 2026-08-11 |
| REQ-040b | Audit log (Part b) | 2026-08-11 |
| REQ-040c | Audit log (Part c) | 2026-08-11 |
| REQ-040d | Audit log (Part d) | 2026-08-11 |
| REQ-168a | Audit resource (Part a) | 2026-08-11 |
| REQ-168b | Audit resource (Part b) | 2026-08-11 |
| REQ-041a | Snapshots and undo (Part a) | 2026-08-11 |
| REQ-041b | Snapshots and undo (Part b) | 2026-08-11 |
| REQ-041c | Snapshots and undo (Part c) | 2026-08-11 |
| REQ-116 | Redo | 2026-08-11 |
| REQ-043a | Conflict lifecycle (Part a) | 2026-08-11 |
| REQ-043b | Conflict lifecycle (Part b) | 2026-08-11 |
| REQ-043c | Conflict lifecycle (Part c) | 2026-08-11 |
| REQ-043d | Conflict lifecycle (Part d) | 2026-08-11 |
| REQ-043e | Conflict lifecycle (Part e) | 2026-08-11 |
| REQ-043f | Conflict lifecycle (Part f) | 2026-08-11 |
| REQ-043g | Conflict lifecycle (Part g) | 2026-08-11 |
| REQ-203 | Combat-init guard | 2026-08-11 |
| REQ-204a | Combat participant validation (Part a) | 2026-08-11 |
| REQ-204b | Combat participant validation (Part b) | 2026-08-11 |
| REQ-205a | Mid-combat participant changes (Part a) | 2026-08-11 |
| REQ-205b | Mid-combat participant changes (Part b) | 2026-08-11 |
| REQ-205c | Mid-combat participant changes (Part c) | 2026-08-11 |
| REQ-206a | Combat-round condition expiry (Part a) | 2026-08-11 |
| REQ-206b | Combat-round condition expiry (Part b) | 2026-08-11 |
| REQ-206c | Combat-round condition expiry (Part c) | 2026-08-11 |
| REQ-221a | Combat-navigation interaction (Part a) | 2026-08-11 |
| REQ-221b | Combat-navigation interaction (Part b) | 2026-08-11 |
| REQ-217a | Condition tools (Part a) | 2026-08-11 |
| REQ-217b | Condition tools (Part b) | 2026-08-11 |
| REQ-217c | Condition tools (Part c) | 2026-08-11 |
| REQ-217d | Condition tools (Part d) | 2026-08-11 |
| REQ-072a1 | Session recap (Part a1) | 2026-08-11 |
| REQ-072a2 | Session recap (Part a2) | 2026-08-11 |
| REQ-072b | Session recap (Part b) | 2026-08-11 |
| REQ-072c1 | Session recap (Part c1) | 2026-08-11 |
| REQ-072c2 | Session recap (Part c2) | 2026-08-11 |
| REQ-072d | Session recap (Part d) | 2026-08-11 |
| REQ-072e | Session recap (Part e) | 2026-08-11 |
| REQ-072f | Session recap (Part f) | 2026-08-11 |
| REQ-072g | Session recap format (Part g) | 2026-08-11 |
| REQ-072h | Session recap (Part h) | 2026-09-04 |
| REQ-279a | Narrative orientation (Part a) | 2026-08-11 |
| REQ-279b | Narrative orientation (Part b) | 2026-08-11 |
| REQ-279c | Narrative orientation (Part c) | 2026-08-11 |
| REQ-174a | Significant-roll criterion for recap (Part a) | 2026-09-04 |
| REQ-174b | Significant-roll criterion for recap (Part b) | 2026-08-11 |
| REQ-175a | Confrontation summary derivation (Part a) | 2026-08-11 |
| REQ-175b | Confrontation summary derivation (Part b) | 2026-08-11 |
| REQ-073c1 | Countdowns (Part c1) | 2026-08-11 |
| REQ-073c2 | Countdowns (Part c2) | 2026-08-11 |
| REQ-073c3 | Countdowns (Part c3) | 2026-08-11 |
| REQ-329a | Countdown-world coupling (Part a) | 2026-08-11 |
| REQ-329b | Countdown-world coupling (Part b) | 2026-08-11 |
| REQ-289a | Vow tracking (Part a) | 2026-08-11 |
| REQ-289b | Vow tracking (Part b) | 2026-08-11 |
| REQ-289c | Vow tracking (Part c) | 2026-08-11 |
| REQ-289d | Vow tracking (Part d) | 2026-08-11 |
| REQ-289e | Vow tracking (Part e) | 2026-08-11 |
| REQ-289f | Vow milestone description consistency | 2026-12-22 |
| REQ-322a | Vow-countdown coupling (Part a) | 2026-08-11 |
| REQ-322b | Vow-countdown coupling (Part b) | 2026-08-11 |
| REQ-322c | Vow-countdown coupling (Part c) | 2026-08-11 |
| REQ-322d | Vow-countdown coupling (Part d) | 2026-08-11 |
| REQ-074a | Multi-entity support (Part a) | 2026-08-11 |
| REQ-074b | Multi-entity support (Part b) | 2026-08-11 |
| REQ-074c | Multi-entity support (Part c) | 2026-08-11 |
| REQ-176a | Entity removal (Part a) | 2026-08-11 |
| REQ-176b | Entity removal (Part b) | 2026-08-11 |
| REQ-177 | Roster entity removal | 2026-08-11 |
| REQ-178a | Roster listing (Part a) | 2026-08-11 |
| REQ-178b | Roster listing (Part b) | 2026-08-11 |
| REQ-075a | Named-NPC state (Part a) | 2026-08-11 |
| REQ-075b | Named-NPC state (Part b) | 2026-08-11 |
| REQ-075c | Named-NPC state (Part c) | 2026-08-11 |
| REQ-075d | Named-NPC state (Part d) | 2026-08-11 |
| REQ-075e | Named-NPC state (Part e) | 2026-08-11 |
| REQ-075f | Named-NPC state (Part f) | 2026-10-24 |
| REQ-075g | Named-NPC state (Part g) | 2026-10-24 |
| REQ-075h | NPC card import (Part h) | 2026-10-24 |
| REQ-075i | NPC card export (Part i) | 2026-10-24 |
| REQ-075j | COF NPC import (Part j) | 2026-11-10 |
| REQ-075k | COF rights, consent, and age mapping (Part k) | 2026-11-30 |
| REQ-119a | NPC stat block reference (Part a) | 2026-08-11 |
| REQ-119b | NPC stat block reference (Part b) | 2026-08-11 |
| REQ-119c | NPC stat block reference (Part c) | 2026-08-11 |
| REQ-119d | NPC stat block reference (Part d) | 2026-08-11 |
| REQ-120 | NPC rendering | 2026-08-11 |
| REQ-121 | NPC resource URIs | 2026-08-11 |
| REQ-122a | NPC narrative fields (Part a) | 2026-08-11 |
| REQ-122b | NPC narrative fields (Part b) | 2026-08-11 |
| REQ-156 | NPC description field | 2026-08-11 |
| REQ-123 | Builder-defined NPC stat fields | 2026-08-11 |
| REQ-124a | NPC damage resolution (Part a) | 2026-08-11 |
| REQ-124b | NPC damage resolution (Part b) | 2026-08-11 |
| REQ-076b1 | Scene-state ledger (Part b1) | 2026-08-11 |
| REQ-076b2 | Scene-state ledger (Part b2) | 2026-08-11 |
| REQ-076b3 | Scene-state ledger (Part b3) | 2026-08-11 |
| REQ-076b4 | Scene-state ledger (Part b4) | 2026-08-11 |
| REQ-076b5 | Scene-state ledger (Part b5) | 2026-08-11 |
| REQ-076b6 | Scene-state ledger (Part b6) | 2026-08-11 |
| REQ-076b7 | Scene-state ledger (Part b7) | 2026-08-11 |
| REQ-076a1 | Structured scene fields (Part a1) | 2026-08-11 |
| REQ-076a2 | Structured scene fields (Part a2) | 2026-08-11 |
| REQ-252a | Narrative fast-forward (Part a) | 2026-08-11 |
| REQ-252b | Narrative fast-forward (Part b) | 2026-08-11 |
| REQ-252c | Narrative fast-forward (Part c) | 2026-08-11 |
| REQ-307a | Entity presence (Part a) | 2026-08-11 |
| REQ-307b | Entity presence (Part b) | 2026-08-11 |
| REQ-307c | Entity presence (Part c) | 2026-08-11 |
| REQ-308a | Knowledge gating by presence (Part a) | 2026-08-11 |
| REQ-308b | Knowledge gating by presence (Part b) | 2026-08-11 |
| REQ-330a | Knowledge-world coupling (Part a) | 2026-08-11 |
| REQ-330b | Knowledge-world coupling (Part b) | 2026-08-11 |
| REQ-330c | Knowledge-world coupling (Part c) | 2026-08-11 |
| REQ-311a | NPC memory model (Part a) | 2026-08-11 |
| REQ-311b | NPC memory model (Part b) | 2026-08-11 |
| REQ-311c | NPC memory model (Part c) | 2026-08-11 |
| REQ-311d | NPC memory model (Part d) | 2026-08-11 |
| REQ-311e | NPC memory model (Part e) | 2026-08-11 |
| REQ-311f | NPC memory model (Part f) | 2026-08-11 |
| REQ-311g | NPC memory model (Part g) | 2026-08-11 |
| REQ-077a | Entity personality fields (Part a) | 2026-10-24 |
| REQ-077b | Entity personality fields (Part b) | 2026-08-11 |
| REQ-077c | Entity personality fields (Part c) | 2026-08-11 |
| REQ-077d | Entity personality fields (Part d) | 2026-08-11 |
| REQ-077e | Entity personality fields (Part e) | 2026-08-11 |
| REQ-077f | Entity personality fields (Part f) | 2026-08-11 |
| REQ-126a | Voice examples rendering (Part a) | 2026-08-11 |
| REQ-126b | Voice examples rendering (Part b) | 2026-08-11 |
| REQ-282a | NPC voice directive (Part a) | 2026-08-11 |
| REQ-282b | NPC voice directive (Part b) | 2026-08-11 |
| REQ-282c | NPC voice directive (Part c) | 2026-08-11 |
| REQ-282d | NPC voice directive (Part d) | 2026-08-11 |
| REQ-127a | Ruleset-native personality mapping (Part a) | 2026-08-11 |
| REQ-127b | Ruleset-native personality mapping (Part b) | 2026-08-11 |
| REQ-165a | Entity ownership for personality gating (Part a) | 2026-08-11 |
| REQ-165b | Entity ownership for personality gating (Part b) | 2026-08-11 |
| REQ-166a | Personality briefing rendering (Part a) | 2026-08-11 |
| REQ-166b | Personality briefing rendering (Part b) | 2026-08-11 |
| REQ-166c | Personality briefing rendering (Part c) | 2026-08-11 |
| REQ-167a | Personality resource URIs (Part a) | 2026-08-11 |
| REQ-167b | Personality resource URIs (Part b) | 2026-08-11 |
| REQ-069a | Player feedback signal (Part a) | 2026-08-11 |
| REQ-069b | Player feedback signal (Part b) | 2026-08-11 |
| REQ-069c | Player feedback signal (Part c) | 2026-08-11 |
| REQ-128a | Signal briefing surface (Part a) | 2026-08-11 |
| REQ-128b | Signal briefing surface (Part b) | 2026-08-11 |
| REQ-255a | Boundary signal propagation (Part a) | 2026-08-11 |
| REQ-255b | Boundary signal propagation (Part b) | 2026-08-11 |
| REQ-255c | Boundary signal propagation (Part c) | 2026-08-11 |
| REQ-173a | Connection counter (Part a) | 2026-08-11 |
| REQ-173b | Connection counter (Part b) | 2026-08-11 |
| REQ-173c | Connection counter (Part c) | 2026-08-11 |
| REQ-129a | Property group cardinality (Part a) | 2026-08-11 |
| REQ-129b1 | Property group cardinality (Part b1) | 2026-08-11 |
| REQ-129b2 | Property group cardinality (Part b2) | 2026-08-11 |
| REQ-129c | Property group cardinality (Part c) | 2026-08-11 |
| REQ-129d | Property group cardinality (Part d) | 2026-08-11 |
| REQ-079a | Adventure modules (Part a) | 2026-08-11 |
| REQ-079b | Adventure modules (Part b) | 2026-08-11 |
| REQ-079c | Adventure modules (Part c) | 2026-08-11 |
| REQ-079d | Adventure modules (Part d) | 2026-08-11 |
| REQ-079e | Adventure modules (Part e) | 2026-08-11 |
| REQ-079f | Adventure modules (Part f) | 2026-08-11 |
| REQ-079g | Adventure modules (Part g) | 2026-08-11 |
| REQ-079h | Adventure modules (Part h) | 2026-08-11 |
| REQ-079i | Adventure modules (Part i) | 2026-08-11 |
| REQ-079j1 | Adventure modules (Part j1) | 2026-08-11 |
| REQ-079j2 | Adventure modules (Part j2) | 2026-08-11 |
| REQ-292a | Adventure catalog (Part a) | 2026-08-11 |
| REQ-292b | Adventure catalog (Part b) | 2026-08-11 |
| REQ-292c | Adventure catalog (Part c) | 2026-08-11 |
| REQ-292d | Adventure catalog (Part d) | 2026-08-11 |
| REQ-229a | Adventure synthesis linkage (Part a) | 2026-08-11 |
| REQ-229b | Adventure synthesis linkage (Part b) | 2026-08-11 |
| REQ-229c | Adventure synthesis linkage (Part c) | 2026-08-11 |
| REQ-229d | Adventure synthesis linkage (Part d) | 2026-08-11 |
| REQ-170 | Adventure discovery surface | 2026-08-11 |
| REQ-171a | Adventure content validation (Part a) | 2026-08-11 |
| REQ-171b | Adventure content validation (Part b) | 2026-08-11 |
| REQ-172 | Adventure content drift detection | 2026-08-11 |
| REQ-247a | Adventure structure extraction (Part a) | 2026-08-11 |
| REQ-247b1 | Adventure structure extraction (Part b1) | 2026-08-11 |
| REQ-247b2 | Adventure structure extraction (Part b2) | 2026-08-11 |
| REQ-247c | Adventure structure extraction (Part c) | 2026-08-11 |
| REQ-248a | Adventure overview resource (Part a) | 2026-08-11 |
| REQ-248b | Adventure overview resource (Part b) | 2026-08-11 |
| REQ-249a | Adventure navigation resource (Part a) | 2026-08-11 |
| REQ-249b | Adventure navigation resource (Part b) | 2026-08-11 |
| REQ-250a | Adventure scene waypoint (Part a) | 2026-08-11 |
| REQ-250b | Adventure scene waypoint (Part b) | 2026-08-11 |
| REQ-250c | Adventure scene waypoint (Part c) | 2026-08-11 |
| REQ-132a | Adventure generation lifecycle (Part a) | 2026-08-11 |
| REQ-132b | Adventure generation lifecycle (Part b) | 2026-08-11 |
| REQ-132c | Adventure generation lifecycle (Part c) | 2026-08-11 |
| REQ-132d | Adventure generation lifecycle (Part d) | 2026-08-11 |
| REQ-132e | Adventure generation lifecycle (Part e) | 2026-08-11 |
| REQ-044 | Ruleset hash recording | 2026-08-11 |
| REQ-302a | Per-section content hashing (Part a) | 2026-08-11 |
| REQ-302b | Per-section content hashing (Part b) | 2026-08-11 |
| REQ-065a | Build fingerprint (Part a) | 2026-08-11 |
| REQ-065b | Build fingerprint (Part b) | 2026-08-11 |
| REQ-065c | Build fingerprint (Part c) | 2026-08-11 |
| REQ-065d | Build fingerprint (Part d) | 2026-08-11 |
| REQ-065e | Build fingerprint (Part e) | 2026-08-11 |
| REQ-065f | Build fingerprint (Part f) | 2026-08-11 |
| REQ-313a | Server implementation fingerprinting (Part a) | 2026-08-11 |
| REQ-313b | Server implementation fingerprinting (Part b) | 2026-08-11 |
| REQ-313c | Server implementation fingerprinting (Part c) | 2026-08-11 |
| REQ-313d | Server implementation fingerprinting (Part d) | 2026-08-11 |
| REQ-314a | Fingerprint-driven partial rebuild (Part a) | 2026-08-11 |
| REQ-314b | Fingerprint-driven partial rebuild (Part b) | 2026-08-11 |
| REQ-314c | Fingerprint-driven partial rebuild (Part c) | 2026-08-11 |
| REQ-314d | Fingerprint-driven partial rebuild (Part d) | 2026-08-11 |
| REQ-232a | Pause/resume context (Part a) | 2026-08-11 |
| REQ-232b | Pause/resume context (Part b) | 2026-08-11 |
| REQ-232c | Pause/resume context (Part c) | 2026-08-11 |
| REQ-232d | Pause/resume context (Part d) | 2026-08-11 |
| REQ-232e | Derived context consistency | 2026-12-22 |
| REQ-233b1 | Factions (Part b1) | 2026-08-11 |
| REQ-233b2 | Factions (Part b2) | 2026-08-11 |
| REQ-233b3 | Factions (Part b3) | 2026-08-11 |
| REQ-233a1 | World reactivity (Part a1) | 2026-08-11 |
| REQ-233a2 | World reactivity (Part a2) | 2026-08-11 |
| REQ-233a3 | World reactivity (Part a3) | 2026-08-11 |
| REQ-236a | Entity relationships (Part a) | 2026-08-11 |
| REQ-236b | Entity relationships (Part b) | 2026-08-11 |
| REQ-236c | Entity relationships (Part c) | 2026-08-11 |
| REQ-237a | Session segmentation (Part a) | 2026-08-11 |
| REQ-237b1 | Session segmentation (Part b1) | 2026-08-11 |
| REQ-237b2 | Session segmentation (Part b2) | 2026-08-11 |
| REQ-073a1 | Clock types (Part a1) | 2026-08-11 |
| REQ-073a2 | Clock types (Part a2) | 2026-08-11 |
| REQ-239a | Audit log compaction (Part a) | 2026-08-11 |
| REQ-239b | Audit log compaction (Part b) | 2026-08-11 |
| REQ-239c | Audit log compaction (Part c) | 2026-08-11 |
| REQ-239d | Audit log compaction (Part d) | 2026-08-11 |
| REQ-241a | Checkpoints (Part a) | 2026-09-04 |
| REQ-241b | Checkpoints (Part b) | 2026-08-11 |
| REQ-241c | Checkpoints (Part c) | 2026-08-11 |
| REQ-241d | Checkpoint state encoding | 2026-12-22 |
| REQ-242a | Notes (Part a) | 2026-08-11 |
| REQ-242b | Notes (Part b) | 2026-08-11 |
| REQ-242c | Notes (Part c) | 2026-08-11 |
| REQ-242d | Notes (Part d) | 2026-08-11 |
| REQ-242e | Structured ending declarations | 2026-12-22 |
| REQ-285a | Server notes (Part a) | 2026-08-11 |
| REQ-285b | Server notes (Part b) | 2026-08-11 |
| REQ-285c | Server notes (Part c) | 2026-08-11 |
| REQ-321a | Codex (Part a) | 2026-08-11 |
| REQ-321b | Codex (Part b) | 2026-08-11 |
| REQ-321c | Codex (Part c) | 2026-08-11 |
| REQ-321d | Codex (Part d) | 2026-08-11 |
| REQ-321e | Codex (Part e) | 2026-08-11 |
| REQ-321f | Codex (Part f) | 2026-08-11 |
| REQ-321g | Codex (Part g) | 2026-08-11 |
| REQ-321h | Codex (Part h) | 2026-08-11 |
| REQ-321i | Codex (Part i) | 2026-08-11 |
| REQ-321j | Codex (Part j) | 2026-08-11 |
| REQ-321k | Codex (Part k) | 2026-08-11 |
| REQ-321l | Codex (Part l) | 2026-08-11 |
| REQ-321m1 | Codex (Part m1) | 2026-08-11 |
| REQ-321m2 | Codex (Part m2) | 2026-08-11 |
| REQ-321m3 | Codex (Part m3) | 2026-08-11 |
| REQ-321m4 | Codex (Part m4) | 2026-08-11 |
| REQ-321n | Codex (Part n) | 2026-09-26 |
| REQ-321o | Codex export (Part o) | 2026-11-16 |
| REQ-332a | Codex provenance (Part a) | 2026-08-11 |
| REQ-332b | Codex provenance (Part b) | 2026-08-11 |
| REQ-332c | Codex provenance (Part c) | 2026-08-11 |
| REQ-050a | Determinism (Part a) | 2026-08-11 |
| REQ-050b | Determinism (Part b) | 2026-08-11 |
| REQ-050c | Determinism (Part c) | 2026-08-11 |
| REQ-273a | Independent verification reproducibility tolerance (Part a) | 2026-08-11 |
| REQ-273b | Independent verification reproducibility tolerance (Part b) | 2026-08-11 |
| REQ-274 | Independent verifier confidence score | 2026-08-11 |
| REQ-213a | Weighted table result mapping (Part a) | 2026-08-11 |
| REQ-213b | Weighted table result mapping (Part b) | 2026-08-11 |
| REQ-213c | Weighted table result mapping (Part c) | 2026-08-11 |
| REQ-291a | Oracle tool (Part a) | 2026-08-11 |
| REQ-291b | Oracle tool (Part b) | 2026-08-11 |
| REQ-291c | Oracle tool (Part c) | 2026-08-11 |
| REQ-291d | Oracle tool (Part d) | 2026-08-11 |
| REQ-157a | Combat determinism (Part a) | 2026-08-11 |
| REQ-157b | Combat determinism (Part b) | 2026-08-11 |
| REQ-051 | No runtime network access | 2026-08-11 |
| REQ-052 | Path containment | 2026-08-11 |
| REQ-251a | Generation intent guard (Part a) | 2026-08-11 |
| REQ-251b | Generation intent guard (Part b) | 2026-08-11 |
| REQ-251c | Generation intent guard (Part c) | 2026-08-11 |
| REQ-251d | Generation intent guard (Part d) | 2026-08-11 |
| REQ-100a | Performance benchmark (Part a) | 2026-08-11 |
| REQ-100b | Performance benchmark (Part b) | 2026-08-11 |
| REQ-100c | Performance benchmark (Part c) | 2026-08-11 |
| REQ-100d | Performance benchmark (Part d) | 2026-08-11 |
| REQ-253a | Tool-output verbosity control (Part a) | 2026-08-11 |
| REQ-253b | Tool-output verbosity control (Part b) | 2026-08-11 |
| REQ-253c | Tool-output verbosity control (Part c) | 2026-08-11 |
| REQ-054 | Input safety | 2026-08-11 |
| REQ-055 | Durability | 2026-08-11 |
| REQ-055a | Badge precedence on resume | 2026-08-11 |
| REQ-055b | Story-in-progress notice | 2026-08-11 |
| REQ-312d1 | Pre-narration validation gate (Part d1) | 2026-08-11 |
| REQ-312d2 | Pre-narration validation gate (Part d2) | 2026-08-11 |
| REQ-312a | Bounds conformance | 2026-08-11 |
| REQ-312b | Permission conformance | 2026-08-11 |
| REQ-312c | State conformance | 2026-08-11 |
| REQ-246b1 | Story journal (Part b1) | 2026-08-11 |
| REQ-246b2 | Story journal (Part b2) | 2026-08-11 |
| REQ-246a | Story journal surfacing | 2026-08-11 |
| REQ-331a | Story journal-world coupling (Part a) | 2026-08-11 |
| REQ-331b | Story journal-world coupling (Part b) | 2026-08-11 |
| REQ-333a | Story journal to lore promotion (Part a) | 2026-08-11 |
| REQ-333b | Story journal to lore promotion (Part b) | 2026-08-11 |
| REQ-333c | Story journal to lore promotion (Part c) | 2026-08-11 |
| REQ-310a | Campaign Memory (Part a) | 2026-08-11 |
| REQ-310b | Campaign Memory (Part b) | 2026-08-11 |
| REQ-310c | Campaign Memory (Part c) | 2026-08-11 |
| REQ-310d | Campaign Memory (Part d) | 2026-08-11 |
| REQ-310e | Campaign Memory (Part e) | 2026-08-11 |
| REQ-310f | Campaign Memory (Part f) | 2026-08-11 |
| REQ-310g | Campaign Memory (Part g) | 2026-08-11 |
| REQ-080a | Synthesis boundaries (Part a) | 2026-08-11 |
| REQ-080b | Synthesis boundaries (Part b) | 2026-08-11 |
| REQ-080c | Synthesis boundaries (Part c) | 2026-08-11 |
| REQ-080d | Synthesis boundaries (Part d) | 2026-08-11 |
| REQ-080e | Synthesis boundaries (Part e) | 2026-08-11 |
| REQ-080f | Synthesis boundaries (Part f) | 2026-08-11 |
| REQ-080g1 | Synthesis boundaries (Part g1) | 2026-08-11 |
| REQ-080g2 | Synthesis boundaries (Part g2) | 2026-08-11 |
| REQ-080h | Citation verification | 2026-10-24 |
| REQ-081a | Narrative directive (Part a) | 2026-08-11 |
| REQ-081b | Narrative directive (Part b) | 2026-08-11 |
| REQ-081c | Narrative directive (Part c) | 2026-08-11 |
| REQ-081d | Narrative directive (Part d) | 2026-08-11 |
| REQ-082a | Prompt section ordering (Part a) | 2026-08-11 |
| REQ-082b | Prompt section ordering (Part b) | 2026-08-11 |
| REQ-082c | Prompt section ordering (Part c) | 2026-08-11 |
| REQ-185a | Section token vocabulary (Part a) | 2026-08-11 |
| REQ-185b | Section token vocabulary (Part b) | 2026-08-11 |
| REQ-185c | Section token vocabulary (Part c) | 2026-08-11 |
| REQ-186a | Section token discoverability (Part a) | 2026-08-11 |
| REQ-186b | Section token discoverability (Part b) | 2026-08-11 |
| REQ-083a | Dynamic lore (Part a) | 2026-08-11 |
| REQ-083b | Dynamic lore (Part b) | 2026-08-11 |
| REQ-083c | Dynamic lore (Part c) | 2026-08-11 |
| REQ-083d | Dynamic lore (Part d) | 2026-08-11 |
| REQ-083e | Dynamic lore (Part e) | 2026-08-11 |
| REQ-083f | Dynamic lore (Part f) | 2026-08-11 |
| REQ-155a | Sticky counter decay (Part a) | 2026-08-11 |
| REQ-155b | Sticky counter decay (Part b) | 2026-08-11 |
| REQ-328a | Lore-world coupling (Part a) | 2026-08-11 |
| REQ-328b | Lore-world coupling (Part b) | 2026-08-11 |
| REQ-158a | Independent verification obligation (Part a) | 2026-08-11 |
| REQ-158b | Independent verification obligation (Part b) | 2026-08-11 |
| REQ-084b1 | Action suggestions (Part b1) | 2026-08-11 |
| REQ-084b2 | Action suggestions (Part b2) | 2026-08-11 |
| REQ-084b3 | Action suggestions (Part b3) | 2026-08-11 |
| REQ-084b4 | Action suggestions (Part b4) | 2026-08-11 |
| REQ-084a1 | Proactive action surfacing (Part a1) | 2026-08-11 |
| REQ-084a2 | Proactive action surfacing (Part a2) | 2026-08-11 |
| REQ-084a3 | Proactive action surfacing (Part a3) | 2026-08-11 |
| REQ-115a | Action pattern activation (Part a) | 2026-08-11 |
| REQ-115b | Action pattern activation (Part b) | 2026-08-11 |
| REQ-114a | Suggestion coverage (Part a) | 2026-08-11 |
| REQ-114b | Suggestion coverage (Part b) | 2026-08-11 |
| REQ-103a | Synthesis reversion (Part a) | 2026-08-11 |
| REQ-103b | Synthesis reversion (Part b) | 2026-08-11 |
| REQ-103c | Synthesis reversion (Part c) | 2026-08-11 |
| REQ-103d | Synthesis reversion (Part d) | 2026-08-11 |
| REQ-260a | Granular synthesis activation (Part a) | 2026-08-11 |
| REQ-260b | Granular synthesis activation (Part b) | 2026-08-11 |
| REQ-260c | Granular synthesis activation (Part c) | 2026-08-11 |
| REQ-260d | Granular synthesis activation (Part d) | 2026-08-11 |
| REQ-260e | Granular synthesis activation (Part e) | 2026-09-25 |
| REQ-261a | Player synthesis (Part a) | 2026-08-11 |
| REQ-261b | Player synthesis (Part b) | 2026-08-11 |
| REQ-261c | Player synthesis (Part c) | 2026-08-11 |
| REQ-261d | Player synthesis (Part d) | 2026-08-11 |
| REQ-261e | Player synthesis (Part e) | 2026-08-11 |
| REQ-262a | Synthesis tool (Part a) | 2026-08-11 |
| REQ-262b | Synthesis tool (Part b) | 2026-08-11 |
| REQ-262c | Synthesis tool (Part c) | 2026-08-11 |
| REQ-263a | Synthesis auto-trigger (Part a) | 2026-08-11 |
| REQ-263b | Synthesis auto-trigger (Part b) | 2026-08-11 |
| REQ-264a | Synthesis confidence model (Part a) | 2026-08-11 |
| REQ-264b | Synthesis confidence model (Part b) | 2026-08-11 |
| REQ-264c | Synthesis confidence model (Part c) | 2026-08-11 |
| REQ-265a | Synthesis in badge_briefing (Part a) | 2026-08-11 |
| REQ-265b | Synthesis in badge_briefing (Part b) | 2026-08-11 |
| REQ-265c | Synthesis in badge_briefing (Part c) | 2026-08-11 |
| REQ-266a | Synthesis in dashboard (Part a) | 2026-08-11 |
| REQ-266b | Synthesis in dashboard (Part b) | 2026-08-11 |
| REQ-130a | Synthesis rebuild contract (Part a) | 2026-08-11 |
| REQ-130b | Synthesis rebuild contract (Part b) | 2026-08-11 |
| REQ-130c | Synthesis rebuild contract (Part c) | 2026-08-11 |
| REQ-226a | Narrative voice profiles (Part a) | 2026-08-11 |
| REQ-226b | Narrative voice profiles (Part b) | 2026-08-11 |
| REQ-226c | Narrative voice profiles (Part c) | 2026-08-11 |
| REQ-227a | Synthesis model (Part a) | 2026-08-11 |
| REQ-227b | Synthesis model (Part b) | 2026-08-11 |
| REQ-228a | Synthesis consistency during spec-driven updates (Part a) | 2026-08-11 |
| REQ-228b | Synthesis consistency during spec-driven updates (Part b) | 2026-08-11 |
| REQ-228c | Synthesis consistency during spec-driven updates (Part c) | 2026-08-11 |
| REQ-230a | Synthesis status dashboard (Part a) | 2026-08-11 |
| REQ-230b | Synthesis status dashboard (Part b) | 2026-08-11 |
| REQ-231a | Per-module synthesis toggle (Part a) | 2026-08-11 |
| REQ-231b | Per-module synthesis toggle (Part b) | 2026-08-11 |
| REQ-243a | Synthesis population during spec-driven updates (Part a) | 2026-08-11 |
| REQ-243b | Synthesis population during spec-driven updates (Part b) | 2026-08-11 |
| REQ-243c | Synthesis population during spec-driven updates (Part c) | 2026-08-11 |
| REQ-243d | Synthesis population during spec-driven updates (Part d) | 2026-08-11 |
| REQ-244a | Convergence cache key (Part a) | 2026-08-11 |
| REQ-244b | Convergence cache key (Part b) | 2026-10-21 |
| REQ-244c | Convergence cache key (Part c) | 2026-08-11 |
| REQ-244d | Convergence cache key (Part d) | 2026-08-11 |
| REQ-244e | Convergence cache key (Part e) | 2026-08-11 |
| REQ-245a | Pre-computed synthesis manifest (Part a) | 2026-08-11 |
| REQ-245b | Pre-computed synthesis manifest (Part b) | 2026-08-11 |
| REQ-245c | Pre-computed synthesis manifest (Part c) | 2026-08-11 |
| REQ-245d | Pre-computed synthesis manifest (Part d) | 2026-08-11 |
| REQ-245e | Pre-computed synthesis manifest (Part e) | 2026-08-11 |
| REQ-085a | Macro system (Part a) | 2026-08-11 |
| REQ-085b | Macro system (Part b) | 2026-08-11 |
| REQ-086a | Audit compression (Part a) | 2026-08-11 |
| REQ-086b | Audit compression (Part b) | 2026-08-11 |
| REQ-086c | Audit compression (Part c) | 2026-08-11 |
| REQ-087a | Scene type tagging (Part a) | 2026-08-11 |
| REQ-087b | Scene type tagging (Part b) | 2026-08-11 |
| REQ-087c | Scene type tagging (Part c) | 2026-08-11 |
| REQ-125a | Scene transition hook (Part a) | 2026-08-11 |
| REQ-125b | Scene transition hook (Part b) | 2026-08-11 |
| REQ-234a | Secrets and knowledge (Part a) | 2026-08-11 |
| REQ-234b | Secrets and knowledge (Part b) | 2026-08-11 |
| REQ-234c | Secrets and knowledge (Part c) | 2026-08-11 |
| REQ-234d | Secrets and knowledge (Part d) | 2026-08-11 |
| REQ-234e | Secrets and knowledge (Part e) | 2026-11-15 |
| REQ-088a | Novel lifecycle (Part a) | 2026-08-11 |
| REQ-088b | Novel lifecycle (Part b) | 2026-08-11 |
| REQ-088c | Novel lifecycle (Part c) | 2026-08-11 |
| REQ-088d | Novel lifecycle (Part d) | 2026-09-04 |
| REQ-088e | Novel lifecycle (Part e) | 2026-08-11 |
| REQ-088f | Novel lifecycle (Part f) | 2026-09-04 |
| REQ-088g | Novel lifecycle (Part g) | 2026-08-11 |
| REQ-088h1 | Novel lifecycle (Part h1) | 2026-08-11 |
| REQ-661 | Context resolution | 2026-11-25 |
| REQ-088h2 | Novel lifecycle (Part h2) | 2026-09-04 |
| REQ-117 | Novel retention period | 2026-08-11 |
| REQ-095a | Novel switching (Part a) | 2026-08-11 |
| REQ-095b | Novel switching (Part b) | 2026-08-11 |
| REQ-256a | Rename Novel (Part a) | 2026-08-11 |
| REQ-256b | Rename Novel (Part b) | 2026-08-11 |
| REQ-259 | Update Novel description | 2026-08-11 |
| REQ-257a | List Novels (Part a) | 2026-08-11 |
| REQ-257b | List Novels (Part b) | 2026-08-11 |
| REQ-258a | Novel info (Part a) | 2026-08-11 |
| REQ-258b | Novel info (Part b) | 2026-08-11 |
| REQ-089a | Novel setup (Part a) | 2026-08-11 |
| REQ-089b | Novel setup (Part b) | 2026-08-11 |
| REQ-089c | Novel setup (Part c) | 2026-08-11 |
| REQ-089d | Novel setup (Part d) | 2026-08-11 |
| REQ-089e | Novel setup authoring phase | 2026-10-12 |
| REQ-089f | Novel setup completion writer | 2026-10-12 |
| REQ-294 | Genre declaration | 2026-08-11 |
| REQ-090a | Adventure generation (Part a) | 2026-08-11 |
| REQ-090b | Adventure generation (Part b) | 2026-08-11 |
| REQ-090c | Adventure generation (Part c) | 2026-08-11 |
| REQ-090d | Adventure generation (Part d) | 2026-08-11 |
| REQ-090e | Adventure generation (Part e) | 2026-08-11 |
| REQ-091a | Enhanced encounter generation (Part a) | 2026-08-11 |
| REQ-091b | Enhanced encounter generation (Part b) | 2026-08-11 |
| REQ-295a | Genre-filtered generation (Part a) | 2026-08-11 |
| REQ-295b | Genre-filtered generation (Part b) | 2026-08-11 |
| REQ-295c | Genre-filtered generation (Part c) | 2026-08-11 |
| REQ-092a | Novel persistence (Part a) | 2026-08-11 |
| REQ-092b | Novel persistence (Part b) | 2026-09-04 |
| REQ-092c | Novel persistence (Part c) | 2026-09-04 |
| REQ-092d | Novel persistence (Part d) | 2026-09-04 |
| REQ-092e | Novel persistence (Part e) | 2026-08-11 |
| REQ-092f | Novel persistence (Part f) | 2026-08-11 |
| REQ-092g | Novel persistence (Part g) | 2026-08-11 |
| REQ-092h1 | Novel persistence (Part h1) | 2026-08-11 |
| REQ-092h2 | Novel persistence (Part h2) | 2026-08-11 |
| REQ-093a | Novel listing and metadata (Part a) | 2026-08-11 |
| REQ-093b | Novel listing and metadata (Part b) | 2026-08-11 |
| REQ-093c | Novel listing and metadata (Part c) | 2026-08-11 |
| REQ-094a | Lorebook interchange (Part a) | 2026-08-11 |
| REQ-094b | Lorebook interchange (Part b) | 2026-08-11 |
| REQ-094c | Lorebook interchange (Part c) | 2026-08-11 |
| REQ-096a | Novel interchange (Part a) | 2026-08-11 |
| REQ-096b | Novel interchange (Part b) | 2026-08-11 |
| REQ-096c | Novel interchange (Part c) | 2026-08-11 |
| REQ-096d1 | Novel interchange (Part d1) | 2026-08-11 |
| REQ-096d2 | Novel interchange (Part d2) | 2026-08-11 |
| REQ-096e | Novel interchange (Part e) | 2026-08-11 |
| REQ-096f | Novel interchange (Part f) | 2026-08-11 |
| REQ-096g | Novel interchange (Part g) | 2026-08-11 |
| REQ-096h | Novel interchange (Part h) | 2026-08-11 |
| REQ-096i1 | Novel interchange (Part i1) | 2026-08-11 |
| REQ-096i2 | Novel interchange (Part i2) | 2026-08-11 |
| REQ-096j | Novel interchange (Part j) | 2026-10-24 |
| REQ-096k | Novel interchange (Part k) | 2026-10-24 |
| REQ-096l | Novel interchange (Part l) | 2026-10-24 |
| REQ-097a1 | Novel health (Part a1) | 2026-08-11 |
| REQ-097a2 | Novel health (Part a2) | 2026-08-11 |
| REQ-097b | Novel health (Part b) | 2026-08-11 |
| REQ-097c | Novel health (Part c) | 2026-08-11 |
| REQ-131a | Novel initialization order (Part a) | 2026-08-11 |
| REQ-131b | Novel initialization order (Part b) | 2026-08-11 |
| REQ-131c | Novel initialization order (Part c) | 2026-08-11 |
| REQ-238a | Backup rotation (Part a) | 2026-08-11 |
| REQ-238b | Backup rotation (Part b) | 2026-09-04 |
| REQ-240a | Clone Novel (Part a) | 2026-09-04 |
| REQ-240b | Clone Novel (Part b) | 2026-08-11 |
| REQ-240c | Clone Novel (Part c) | 2026-08-11 |
| REQ-334a | Novel archive (Part a) | 2026-08-11 |
| REQ-334b | Novel archive (Part b) | 2026-09-04 |
| REQ-334c | Novel archive (Part c) | 2026-08-11 |
| REQ-334d | Novel archive (Part d) | 2026-08-11 |
| REQ-195a | World-model state tier (Part a) | 2026-08-11 |
| REQ-195b | World-model state tier (Part b) | 2026-08-11 |
| REQ-196a | Parser command dispatch (Part a) | 2026-08-11 |
| REQ-196b | Parser command dispatch (Part b) | 2026-08-11 |
| REQ-196c | Parser command dispatch (Part c) | 2026-08-11 |
| REQ-196d | Parser command dispatch (Part d) | 2026-08-11 |
| REQ-196e | Parser command dispatch (Part e) | 2026-08-11 |
| REQ-196f | Parser command dispatch (Part f) | 2026-08-11 |
| REQ-196g | Parser command dispatch (Part g) | 2026-11-27 |
| REQ-196h | State-claim fidelity across tool surfaces | 2026-11-29 |
| REQ-196i | Parser command dispatch (Part i) | 2026-11-30 |
| REQ-283a | Verb coverage tiers (Part a) | 2026-08-11 |
| REQ-283b | Verb coverage tiers (Part b) | 2026-08-11 |
| REQ-283c | Verb coverage tiers (Part c) | 2026-08-11 |
| REQ-283d | Verb coverage tiers (Part d) | 2026-11-30 |
| REQ-284a | Implicit action hints (Part a) | 2026-08-11 |
| REQ-284b | Implicit action hints (Part b) | 2026-08-11 |
| REQ-284c | Implicit action hints (Part c) | 2026-08-11 |
| REQ-284d | Implicit action hints (Part d) | 2026-08-11 |
| REQ-284e | Implicit action hints (Part e) | 2026-08-11 |
| REQ-284f | Implicit action hints (Part f) | 2026-09-29 |
| REQ-316a | Device kind (Part a) | 2026-08-11 |
| REQ-316b | Device kind (Part b) | 2026-08-11 |
| REQ-317a | Vehicle kind (Part a) | 2026-08-11 |
| REQ-317b | Vehicle kind (Part b) | 2026-08-11 |
| REQ-317c | Vehicle kind (Part c) | 2026-08-11 |
| REQ-317d | Vehicle kind (Part d) | 2026-08-11 |
| REQ-318a | Extended property contracts (Part a) | 2026-08-11 |
| REQ-318b | Extended property contracts (Part b) | 2026-08-11 |
| REQ-319a | Extended parser command vocabulary (Part a) | 2026-08-11 |
| REQ-319b | Extended parser command vocabulary (Part b) | 2026-08-11 |
| REQ-319c | Extended parser command vocabulary (Part c) | 2026-08-11 |
| REQ-319d | Extended parser command vocabulary (Part d) | 2026-08-11 |
| REQ-320a | Narrative-intent parser verbs (Part a) | 2026-08-11 |
| REQ-320b | Narrative-intent parser verbs (Part b) | 2026-08-11 |
| REQ-320c | Narrative-intent parser verbs (Part c) | 2026-08-11 |
| REQ-197a | Room description generation (Part a) | 2026-08-11 |
| REQ-197b | Room description generation (Part b) | 2026-08-11 |
| REQ-197c | Room description generation (Part c) | 2026-08-11 |
| REQ-197d | Room description generation (Part d) | 2026-08-11 |
| REQ-198 | World-model CRUD | 2026-08-11 |
| REQ-198a | World-graph validation | 2026-12-22 |
| REQ-199 | Property state tracking | 2026-08-11 |
| REQ-200 | Kind mechanical contracts | 2026-08-11 |
| REQ-201 | Hybrid source conversion | 2026-08-11 |
| REQ-202a | World-model resources (Part a) | 2026-08-11 |
| REQ-202b | World-model resources (Part b) | 2026-08-11 |
| REQ-222a | Parser command vocabulary extension (Part a) | 2026-08-11 |
| REQ-222b | Parser command vocabulary extension (Part b) | 2026-08-11 |
| REQ-222c | Parser command vocabulary extension (Part c) | 2026-08-11 |
| REQ-222d | Parser command vocabulary extension (Part d) | 2026-11-30 |
| REQ-222e | Parser command vocabulary extension (Part e) | 2026-11-30 |
| REQ-222f | Parser command vocabulary extension (Part f) | 2026-11-30 |
| REQ-222g | Parser command vocabulary extension (Part g) | 2026-12-11 |
| REQ-309a | World and narrative surface prominence (Part a) | 2026-08-11 |
| REQ-309b | World and narrative surface prominence (Part b) | 2026-08-11 |
| REQ-309c | World and narrative surface prominence (Part c) | 2026-08-11 |
| REQ-309d | World and narrative surface prominence (Part d) | 2026-08-11 |
| REQ-309e | World and narrative surface prominence (Part e) | 2026-08-11 |
| REQ-309f | World and narrative surface prominence (Part f) | 2026-08-11 |
| REQ-309g | World and narrative surface prominence (Part g) | 2026-08-11 |
| REQ-309h | World and narrative surface prominence (Part h) | 2026-08-11 |
| REQ-325a | Constraint override catalog (Part a) | 2026-08-11 |
| REQ-325b | Constraint override catalog (Part b) | 2026-08-11 |
| REQ-325c | Constraint override catalog (Part c) | 2026-08-11 |
| REQ-326a | Scene-world coupling (Part a) | 2026-08-11 |
| REQ-326b | Scene-world coupling (Part b) | 2026-08-11 |
| REQ-326c | Scene-world coupling (Part c) | 2026-08-11 |
| REQ-326d | Scene-world coupling (Part d) | 2026-08-11 |
| REQ-327a | NPC-world coupling (Part a) | 2026-08-11 |
| REQ-327b | NPC-world coupling (Part b) | 2026-08-11 |
| REQ-327c | NPC-world coupling (Part c) | 2026-08-11 |
| REQ-367a | Property propagation across containment (Part a) | 2026-08-11 |
| REQ-367b1 | Property propagation across containment (Part b1) | 2026-08-11 |
| REQ-367b2 | Property propagation across containment (Part b2) | 2026-08-11 |
| REQ-367c | Property propagation across containment (Part c) | 2026-08-11 |
| REQ-368a | Countdown-world effect coupling (Part a) | 2026-08-11 |
| REQ-368b | Countdown-world effect coupling (Part b) | 2026-08-11 |
| REQ-368c | Countdown-world effect coupling (Part c) | 2026-08-11 |
| REQ-368d | Countdown-world effect coupling (Part d) | 2026-08-11 |
| REQ-368e | Countdown-world effect coupling (Part e) | 2026-08-11 |
| REQ-218a | Ruleset-free build (Part a) | 2026-08-11 |
| REQ-218b | Ruleset-free build (Part b) | 2026-08-11 |
| REQ-218c | Ruleset-free build (Part c) | 2026-08-11 |
| REQ-219a1 | Ruleset-free entity creation (Part a1) | 2026-08-11 |
| REQ-219a2 | Ruleset-free entity creation (Part a2) | 2026-08-11 |
| REQ-219b | Ruleset-free entity creation (Part b) | 2026-08-11 |
| REQ-335a | Scene beat taxonomy (Part a) | 2026-08-11 |
| REQ-335b | Scene beat taxonomy (Part b) | 2026-08-11 |
| REQ-335c | Scene beat taxonomy (Part c) | 2026-08-11 |
| REQ-353 | Beat-accelerated countdown advancement | 2026-08-11 |
| REQ-336a | Dramatic pacing signal (Part a) | 2026-08-11 |
| REQ-336b | Dramatic pacing signal (Part b) | 2026-08-11 |
| REQ-351a | Pacing-triggered autonomy (Part a) | 2026-08-11 |
| REQ-351b | Pacing-triggered autonomy (Part b) | 2026-08-11 |
| REQ-351c | Pacing-triggered autonomy (Part c) | 2026-08-11 |
| REQ-337a | Narrative arc visibility (Part a) | 2026-08-11 |
| REQ-337b | Narrative arc visibility (Part b) | 2026-08-11 |
| REQ-352a | Codex adventure beat sequences (Part a) | 2026-08-11 |
| REQ-352b | Codex adventure beat sequences (Part b) | 2026-08-11 |
| REQ-352c | Codex adventure beat sequences (Part c) | 2026-08-11 |
| REQ-352d | Codex adventure beat sequences (Part d) | 2026-08-11 |
| REQ-338a | Faction autonomous advancement (Part a) | 2026-08-11 |
| REQ-338b | Faction autonomous advancement (Part b) | 2026-08-11 |
| REQ-338c | Faction autonomous advancement (Part c) | 2026-08-11 |
| REQ-339a | NPC goal pursuit (Part a) | 2026-08-11 |
| REQ-339b | NPC goal pursuit (Part b) | 2026-08-11 |
| REQ-339c | NPC goal pursuit (Part c) | 2026-08-11 |
| REQ-339d | NPC goal pursuit (Part d) | 2026-09-04 |
| REQ-339e | NPC goal pursuit (Part e) | 2026-10-24 |
| REQ-348a | Faction-NPC goal coordination (Part a) | 2026-08-11 |
| REQ-348b | Faction-NPC goal coordination (Part b) | 2026-08-11 |
| REQ-348c | Faction-NPC goal coordination (Part c) | 2026-08-11 |
| REQ-340a | Discovered consequences (Part a) | 2026-08-11 |
| REQ-340b | Discovered consequences (Part b) | 2026-08-11 |
| REQ-340c | Discovered consequences (Part c) | 2026-08-11 |
| REQ-349a | Consequence-to-knowledge coupling (Part a) | 2026-08-11 |
| REQ-349b | Consequence-to-knowledge coupling (Part b) | 2026-08-11 |
| REQ-349c | Consequence-to-knowledge coupling (Part c) | 2026-08-11 |
| REQ-349d | Per-entity discovery attribution | 2026-10-31 |
| REQ-341a | Player-facing spatial surface (Part a) | 2026-08-11 |
| REQ-341b | Player-facing spatial surface (Part b) | 2026-08-11 |
| REQ-341c | Player-facing spatial surface (Part c) | 2026-08-11 |
| REQ-342a | Scene description from world-model state (Part a) | 2026-08-11 |
| REQ-342b | Scene description from world-model state (Part b) | 2026-08-11 |
| REQ-343a | Unified intent resolution (Part a) | 2026-08-11 |
| REQ-343b | Unified intent resolution (Part b) | 2026-08-11 |
| REQ-343c | Unified intent resolution (Part c) | 2026-08-11 |
| REQ-343d | Unified intent resolution (Part d) | 2026-08-11 |
| REQ-344a | Voice example feedback (Part a) | 2026-08-11 |
| REQ-344b | Voice example feedback (Part b) | 2026-08-11 |
| REQ-344c | Voice example feedback (Part c) | 2026-08-11 |
| REQ-347a | Voice feedback codex capture (Part a) | 2026-08-11 |
| REQ-347b | Voice feedback codex capture (Part b) | 2026-08-11 |
| REQ-347c | Voice feedback codex capture (Part c) | 2026-08-11 |
| REQ-345a | Background-derived knowledge (Part a) | 2026-08-11 |
| REQ-345b | Background-derived knowledge (Part b) | 2026-08-11 |
| REQ-345c | Background-derived knowledge (Part c) | 2026-08-11 |
| REQ-350a | Background lore triggering (Part a) | 2026-08-11 |
| REQ-350b | Background lore triggering (Part b) | 2026-08-11 |
| REQ-350c | Background lore triggering (Part c) | 2026-08-11 |
| REQ-355a | Secret-countdown coupling (Part a) | 2026-08-11 |
| REQ-355b | Secret-countdown coupling (Part b) | 2026-08-11 |
| REQ-356a | Vow-lore coupling (Part a) | 2026-08-11 |
| REQ-356b | Vow-lore coupling (Part b) | 2026-08-11 |
| REQ-357a | Story journal-faction coupling (Part a) | 2026-08-11 |
| REQ-357b | Story journal-faction coupling (Part b) | 2026-08-11 |
| REQ-358a | Countdown-NPC disposition coupling (Part a) | 2026-08-11 |
| REQ-358b | Countdown-NPC disposition coupling (Part b) | 2026-08-11 |
| REQ-359a | Relationship-countdown coupling (Part a) | 2026-08-11 |
| REQ-359b | Relationship-countdown coupling (Part b) | 2026-08-11 |
| REQ-360a | Lore-countdown coupling (Part a) | 2026-08-11 |
| REQ-360b | Lore-countdown coupling (Part b) | 2026-08-11 |
| REQ-361a | NPC-vow coupling (Part a) | 2026-08-11 |
| REQ-361b | NPC-vow coupling (Part b) | 2026-08-11 |
| REQ-362a | Faction-vow coupling (Part a) | 2026-08-11 |
| REQ-362b | Faction-vow coupling (Part b) | 2026-08-11 |
| REQ-363a | Secret-world coupling (Part a) | 2026-08-11 |
| REQ-363b | Secret-world coupling (Part b) | 2026-08-11 |
| REQ-364a | Faction-world coupling (Part a) | 2026-08-11 |
| REQ-364b | Faction-world coupling (Part b) | 2026-08-11 |
| REQ-365a | Server notes narrative coupling (Part a) | 2026-08-11 |
| REQ-365b | Server notes narrative coupling (Part b) | 2026-08-11 |
| REQ-365c | Server notes narrative coupling (Part c) | 2026-08-11 |
| REQ-366a | Observer narrative surface (Part a) | 2026-08-11 |
| REQ-366b | Observer narrative surface (Part b) | 2026-08-11 |
| REQ-366c | Observer narrative surface (Part c) | 2026-08-11 |
| REQ-366d | Observer narrative surface (Part d) | 2026-08-11 |
| REQ-346a1 | Narrative coherence attestation (Part a1) | 2026-08-11 |
| REQ-346a2 | Narrative coherence attestation (Part a2) | 2026-08-11 |
| REQ-346b | Narrative coherence attestation (Part b) | 2026-08-11 |
| REQ-369a | Holodeck archetype taxonomy (Part a) | 2026-08-11 |
| REQ-369b | Holodeck archetype taxonomy (Part b) | 2026-08-11 |
| REQ-370a | Coupling derivation (Part a) | 2026-08-11 |
| REQ-370b | Coupling derivation (Part b) | 2026-08-11 |
| REQ-370c | Coupling derivation (Part c) | 2026-12-11 |
| REQ-371a | Ruleset Wisdom as rendered reality (Part a) | 2026-08-11 |
| REQ-371b | Ruleset Wisdom as rendered reality (Part b) | 2026-08-11 |
| REQ-374a | Archetype coverage (Part a) | 2026-08-11 |
| REQ-374b | Archetype coverage (Part b) | 2026-08-11 |
| REQ-375a | Wisdom mechanical coupling rate (Part a) | 2026-08-11 |
| REQ-375b | Wisdom mechanical coupling rate (Part b) | 2026-08-11 |
| REQ-376a1 | Holonovel Pattern Buffer traceability (Part a1) | 2026-08-11 |
| REQ-376a2 | Holonovel Pattern Buffer traceability (Part a2) | 2026-08-11 |
| REQ-376a3 | Holonovel Pattern Buffer traceability (Part a3) | 2026-08-11 |
| REQ-372a | Supplementary ruleset import (Part a) | 2026-08-11 |
| REQ-372b | Supplementary ruleset import (Part b) | 2026-08-11 |
| REQ-372c | Supplementary ruleset import (Part c) | 2026-08-11 |
| REQ-372d | Supplementary ruleset import (Part d) | 2026-08-11 |
| REQ-372e | Supplementary ruleset import (Part e) | 2026-08-11 |
| REQ-373a1 | Dynamic tool registration (Part a1) | 2026-08-11 |
| REQ-373a2 | Dynamic tool registration (Part a2) | 2026-08-11 |
| REQ-377a | Mechanical coupling extraction (Part a) | 2026-08-11 |
| REQ-377b | Mechanical coupling extraction (Part b) | 2026-08-11 |
| REQ-377c | Mechanical coupling extraction (Part c) | 2026-08-11 |
| REQ-377d | Mechanical coupling extraction (Part d) | 2026-08-11 |
| REQ-378a | Mechanical coupling verification (Part a) | 2026-08-11 |
| REQ-378b | Mechanical coupling verification (Part b) | 2026-08-11 |
| REQ-379a | Tool namespacing (Part a) | 2026-08-11 |
| REQ-379b | Tool namespacing (Part b) | 2026-08-11 |
| REQ-379c | Tool namespacing (Part c) | 2026-08-11 |
| REQ-380a | Novel ruleset binding (Part a) | 2026-08-11 |
| REQ-380b | Novel ruleset binding (Part b) | 2026-08-11 |
| REQ-380c | Novel ruleset binding (Part c) | 2026-08-11 |
| REQ-381a | Ruleset-scoped tool gating (Part a) | 2026-08-11 |
| REQ-381b | Ruleset-scoped tool gating (Part b) | 2026-08-11 |
| REQ-381c | Ruleset-scoped tool gating (Part c) | 2026-08-11 |
| REQ-382a | Per-ruleset extraction isolation (Part a) | 2026-08-11 |
| REQ-382b | Per-ruleset extraction isolation (Part b) | 2026-10-21 |
| REQ-382c | Per-ruleset extraction isolation (Part c) | 2026-08-11 |
| REQ-383a | Host ruleset health (Part a) | 2026-08-11 |
| REQ-383b | Host ruleset health (Part b) | 2026-08-11 |
| REQ-384a | Cross-ruleset Novel switching (Part a) | 2026-08-11 |
| REQ-384b | Cross-ruleset Novel switching (Part b) | 2026-08-11 |
| REQ-384c | Cross-ruleset Novel switching (Part c) | 2026-08-11 |
| REQ-385a | command suggest cross-ruleset scoping (Part a) | 2026-08-11 |
| REQ-385b | command suggest cross-ruleset scoping (Part b) | 2026-08-11 |
| REQ-386a | Cross-ruleset import rejection (Part a) | 2026-08-11 |
| REQ-386b | Cross-ruleset import rejection (Part b) | 2026-08-11 |
| REQ-387a | Codex ruleset annotation (Part a) | 2026-08-11 |
| REQ-387b | Codex ruleset annotation (Part b) | 2026-08-11 |
| REQ-389a | Ruleset package format (Part a) | 2026-08-17 |
| REQ-389b | Ruleset package format (Part b) | 2026-08-17 |
| REQ-389c | Ruleset install surface (Part c) | 2026-08-17 |
| REQ-390a | Lazy ruleset hydration (Part a) | 2026-08-17 |
| REQ-390b | Lazy ruleset hydration (Part b) | 2026-08-17 |
| REQ-391a | Scoped tool listing (Part a) | 2026-08-17 |
| REQ-391b | On-demand schema delivery (Part b) | 2026-08-17 |
| REQ-391c | Tool listing pagination (Part c) | 2026-08-17 |
| REQ-392 | Tool-description budget | 2026-08-17 |
| REQ-393 | Update preservation | 2026-08-17 |
| REQ-394 | Spec publication integrity | 2026-08-17 |
| REQ-394a | Publication update evidence | 2026-10-25 |
| REQ-395a | Ruleset-build entry point (Part a) | 2026-08-18 |
| REQ-395b | Workflow runbooks (Part b) | 2026-08-18 |
| REQ-395c | Update entry point (Part c) | 2026-10-22 |
| REQ-396 | Deploy preservation | 2026-08-18 |
| REQ-397 | Untracked state location | 2026-08-19 |
| REQ-398 | Deploy-model scope | 2026-08-19 |
| REQ-399a | Character-creation package data (Part a) | 2026-08-21 |
| REQ-399b | Character-creation computation (Part b) | 2026-08-21 |
| REQ-399c | Character creation without package data (Part c) | 2026-08-21 |
| REQ-400 | State-Persistence Directive | 2026-09-04 |
| REQ-401 | State ledger briefing token | 2026-08-21 |
| REQ-402 | Session no-mutation detection | 2026-08-21 |
| REQ-403a | State-drift detection (Part a) | 2026-08-21 |
| REQ-403b | State-drift detection (Part b) | 2026-08-21 |
| REQ-404 | Roll-to-commit coupling | 2026-09-04 |
| REQ-405 | Auto-moment on transitions | 2026-08-21 |
| REQ-406 | Backup-restore regression visibility | 2026-08-21 |
| REQ-407 | Persist-tools never truncated | 2026-09-04 |
| REQ-408 | Tool parameter ceiling | 2026-08-21 |
| REQ-409 | Response-lean enumeration reads | 2026-08-21 |
| REQ-410 | Token footprint in performance record | 2026-08-21 |
| REQ-411 | Stable-metadata caching | 2026-08-21 |
| REQ-412 | Turn-handoff directive | 2026-08-22 |
| REQ-413 | Action-discriminator tool surface | 2026-10-21 |
| REQ-414 | Schema-surface economy | 2026-08-22 |
| REQ-415 | Summary-first tool catalog | 2026-08-22 |
| REQ-416 | Config default inheritance | 2026-08-22 |
| REQ-417 | Non-blocking startup probes | 2026-08-22 |
| REQ-418 | Deployment verification | 2026-08-22 |
| REQ-419 | Editorial delta classification | 2026-08-22 |
| REQ-420 | Ruleset package-format fingerprint | 2026-08-30 |
| REQ-421 | Ruleset source registry | 2026-08-30 |
| REQ-422 | Ruleset update entry point | 2026-08-30 |
| REQ-423 | User-data format fingerprint | 2026-09-04 |
| REQ-424 | User-data migration entry point | 2026-08-30 |
| REQ-650 | Shipped update command | 2026-11-08 |
| REQ-651 | Startup reconciliation of stale artifacts | 2026-11-08 |
| REQ-652 | Stale-artifact health and notice | 2026-11-08 |
| REQ-653 | Event-indexed decay | 2026-11-10 |
| REQ-654 | Reinforcement ledger | 2026-11-10 |
| REQ-655 | Derived validity windows | 2026-11-10 |
| REQ-656 | Window-aware displaced verdict | 2026-11-10 |
| REQ-658 | Comparable recall benchmark | 2026-11-10 |
| REQ-659 | Slug derivation | 2026-11-14 |
| REQ-660 | Preparation parity | 2026-11-16 |
| REQ-425a | Output format catalog (Part a) | 2026-09-01 |
| REQ-425b | Output format validation (Part b) | 2026-09-01 |
| REQ-425c | Output format consistency (Part c) | 2026-09-01 |
| REQ-425d | Ruleset-declared formats (Part d) | 2026-09-01 |
| REQ-426a | MCP Apps UI resource surface (Part a) | 2026-09-01 |
| REQ-426b | Tool-UI linkage (Part b) | 2026-09-01 |
| REQ-426c | MCP Apps capability negotiation (Part c) | 2026-09-01 |
| REQ-426d | UI resource security (Part d) | 2026-09-01 |
| REQ-427 | Tool parameter semantics | 2026-09-02 |
| REQ-428 | Registry-published distribution | 2026-09-02 |
| REQ-429 | Server-wide action-discriminator surface | 2026-09-02 |
| REQ-430 | Ruleset tool-quality conformance | 2026-09-03 |
| REQ-431a | Procedural world generation (Part a) | 2026-09-04 |
| REQ-431b | Procedural world generation (Part b) | 2026-09-04 |
| REQ-431c | Procedural world generation (Part c) | 2026-09-04 |
| REQ-431d | Procedural world generation (Part d) | 2026-10-24 |
| REQ-432a | Vendor ruleset package certification (Part a) | 2026-09-04 |
| REQ-432b | Vendor ruleset package certification (Part b) | 2026-09-04 |
| REQ-433a | Event notification surface (Part a) | 2026-09-04 |
| REQ-433b | Event notification surface (Part b) | 2026-09-04 |
| REQ-434 | Fudge dice | 2026-09-04 |
| REQ-435 | Fate aspects | 2026-09-04 |
| REQ-436 | Fate points | 2026-09-04 |
| REQ-437 | Stress and consequences | 2026-09-04 |
| REQ-438 | Ironsworn momentum | 2026-09-04 |
| REQ-439 | Ironsworn move framework | 2026-09-04 |
| REQ-440 | Ironsworn progress tracks | 2026-09-04 |
| REQ-441 | Action roll with position and effect | 2026-09-04 |
| REQ-442 | Stress, trauma, and resistance | 2026-09-04 |
| REQ-443 | Downtime | 2026-09-04 |
| REQ-444 | Import-channel inertness | 2026-09-06 |
| REQ-445 | Error-value disclosure control | 2026-09-06 |
| REQ-446 | Ruleset package provenance | 2026-09-06 |
| REQ-447 | Audit-log growth cap | 2026-09-06 |
| REQ-448 | Security-event audit completeness | 2026-09-06 |
| REQ-449 | Excessive-agency mutation ceiling | 2026-09-06 |
| REQ-450 | TDQS-conformant tool definitions | 2026-09-06 |
| REQ-451 | Vendor manifest verification | 2026-09-06 |
| REQ-451a | Vendor manifest provenance | 2026-11-15 |
| REQ-452 | Conversion evidence verification | 2026-12-29 |
| REQ-453 | Extraction evidence-map parity | 2026-09-06 |
| REQ-454 | Intended-gap whitelist discipline | 2026-09-08 |
| REQ-455 | Event log append | 2026-09-24 |
| REQ-456 | Non-semantic record | 2026-09-24 |
| REQ-457 | Alternative events | 2026-09-24 |
| REQ-458 | Novel branching | 2026-09-24 |
| REQ-459 | Branch lineage and isolation | 2026-09-24 |
| REQ-460 | Event provenance lookup | 2026-09-24 |
| REQ-461 | Evidence acquisition record | 2026-09-24 |
| REQ-462 | Evidence provenance | 2026-09-24 |
| REQ-463 | Polarity-independent question identity | 2026-09-24 |
| REQ-464 | Evidence admission states | 2026-09-24 |
| REQ-465 | Belief stance materialization | 2026-09-24 |
| REQ-466 | Independent corroboration | 2026-09-24 |
| REQ-467 | Contradiction preservation | 2026-09-24 |
| REQ-468 | Belief refresh | 2026-09-24 |
| REQ-469 | Belief family policies | 2026-09-24 |
| REQ-470 | Single-value predicates | 2026-09-24 |
| REQ-471 | Belief branch inheritance | 2026-09-24 |
| REQ-472 | Belief visibility and badge gating | 2026-09-24 |
| REQ-473 | Identity candidate staging | 2026-09-24 |
| REQ-474 | Identity stability classes | 2026-09-24 |
| REQ-475 | Identity perspective | 2026-09-24 |
| REQ-476 | Compiled identity kernel | 2026-09-24 |
| REQ-477 | Identity write-authority isolation | 2026-09-24 |
| REQ-478 | Identity revision | 2026-09-24 |
| REQ-479 | Character-card bootstrap exclusions | 2026-09-24 |
| REQ-480 | Identity kernel exposure | 2026-09-24 |
| REQ-481 | Identity visibility and badge gating | 2026-09-24 |
| REQ-482 | Developmental proposal-only | 2026-09-24 |
| REQ-483 | Identity source provenance | 2026-09-24 |
| REQ-484 | Transition proposal | 2026-09-24 |
| REQ-485 | Admission decision | 2026-09-24 |
| REQ-486 | Location exclusivity | 2026-09-24 |
| REQ-487 | Ordered scalar transitions | 2026-09-24 |
| REQ-488 | Scope-coordinate validation | 2026-09-24 |
| REQ-489 | Transition idempotency and version | 2026-09-24 |
| REQ-490 | Latent transition handling | 2026-09-24 |
| REQ-491 | Rejected-transition evidence | 2026-09-24 |
| REQ-492 | Causal-epistemic firewall | 2026-09-24 |
| REQ-493 | Deterministic machine ingress | 2026-09-24 |
| REQ-494 | Causal state exposure | 2026-09-24 |
| REQ-495 | Causal visibility and badge gating | 2026-09-24 |
| REQ-496 | Corpus document registration | 2026-09-24 |
| REQ-497 | Source-profile routing | 2026-09-24 |
| REQ-498 | Corpus access predicate | 2026-09-24 |
| REQ-499 | Consumption modes | 2026-09-24 |
| REQ-500 | Acquisition ledger | 2026-09-24 |
| REQ-501 | Cold until consumed | 2026-09-24 |
| REQ-502 | Reference deixis | 2026-09-24 |
| REQ-503 | Corpus visibility and badge gating | 2026-09-24 |
| REQ-504 | Offline index construction | 2026-09-24 |
| REQ-505 | Index staleness and rebuild | 2026-09-24 |
| REQ-506 | Advisory candidate ranking | 2026-09-24 |
| REQ-507 | Advisory relation metadata | 2026-09-24 |
| REQ-508 | Authority boundary | 2026-09-24 |
| REQ-509 | Index scope filtering | 2026-09-24 |
| REQ-510 | Derived projection | 2026-09-24 |
| REQ-511 | Node typing | 2026-09-24 |
| REQ-512 | Edge derivation | 2026-09-24 |
| REQ-513 | Rebuild idempotency and staleness | 2026-09-24 |
| REQ-514 | Read-only scope-filtered exposure | 2026-09-24 |
| REQ-522 | Task creation | 2026-09-24 |
| REQ-523 | Task lifecycle | 2026-09-24 |
| REQ-524 | Admitted transitions | 2026-09-24 |
| REQ-525 | Action log | 2026-09-24 |
| REQ-526 | Autonomy policy | 2026-09-24 |
| REQ-527 | Task subject | 2026-09-24 |
| REQ-528 | Terminal immutability | 2026-09-24 |
| REQ-529 | Goal-suggestion origin | 2026-09-24 |
| REQ-530 | Agent badge gating | 2026-09-24 |
| REQ-540 | Perception record | 2026-09-24 |
| REQ-541 | Observed, not believed | 2026-09-24 |
| REQ-542 | Per-entity query | 2026-09-24 |
| REQ-543 | Event provenance | 2026-09-24 |
| REQ-544 | Persistence | 2026-09-24 |
| REQ-545 | Perception badge gating | 2026-09-24 |
| REQ-546 | Corpus retention bound | 2026-09-25 |
| REQ-547 | Identity candidate retention bound | 2026-09-26 |
| REQ-548a | Structured tool-result payload | 2026-09-26 |
| REQ-548b | Output-schema declaration | 2026-09-26 |
| REQ-548c | Structured error results | 2026-09-26 |
| REQ-548d | Machine-readable decision options | 2026-09-26 |
| REQ-067d | Task-map intent routing | 2026-09-26 |
| REQ-114c | Tool-selection coverage (Part c) | 2026-10-21 |
| REQ-551 | Extraction structural verification | 2026-12-28 |
| REQ-551a | Extractor divergence flags (Part a) | 2026-09-26 |
| REQ-552 | TDQS conformance contract | 2026-10-02 |
| REQ-553 | Tool-definition hard gates | 2026-12-28 |
| REQ-554 | Server tool-surface coherence | 2026-10-02 |
| REQ-555 | Shadowing-risk report | 2026-10-02 |
| REQ-412a | Play-loop orientation token (Part a) | 2026-09-26 |
| REQ-611 | Social-scene cast strategy | 2026-10-24 |
| REQ-612 | Social-scene speaker selection | 2026-10-24 |
| REQ-312e | Narration grounding set (Part e) | 2026-09-26 |
| REQ-515 | Readiness cursor | 2026-09-24 |
| REQ-516 | Consistency declaration | 2026-09-24 |
| REQ-517 | Derived-surface freshness | 2026-09-24 |
| REQ-518 | Consistency determinism | 2026-09-24 |
| REQ-519 | Consistency read-only | 2026-09-24 |
| REQ-520 | Consistency visibility | 2026-09-24 |
| REQ-521 | Staleness advisory | 2026-09-24 |
| REQ-299 | Cross-model audit sufficiency | 2026-08-11 |
| REQ-108a | Pattern Buffer traceability (Part a) | 2026-08-11 |
| REQ-108b | Pattern Buffer traceability (Part b) | 2026-08-11 |
| REQ-108c | Pattern Buffer coverage-map parity (Part c) | 2026-09-06 |
| REQ-141a | Input-validation convergence metric (Part a) | 2026-08-11 |
| REQ-141b | Input-validation convergence metric (Part b) | 2026-08-11 |
| REQ-141c | Input-validation convergence metric (Part c) | 2026-08-11 |
| REQ-141d | Input-validation convergence metric (Part d) | 2026-08-11 |
| REQ-141e | Input-validation convergence metric (Part e) | 2026-08-11 |
| REQ-141f | Input-validation convergence metric (Part f) | 2026-08-11 |
| REQ-141g | Input-validation convergence metric (Part g) | 2026-08-11 |
| REQ-141h | Input-validation convergence metric (Part h) | 2026-08-11 |
| REQ-141i | Input-validation convergence metric (Part i) | 2026-08-11 |
| REQ-141j | Input-validation convergence metric (Part j) | 2026-08-11 |
| REQ-141k | Pattern Buffer harness execution (Part k) | 2026-09-06 |
| REQ-141l | Pattern Buffer partial-run disposition (Part l) | 2026-09-06 |
| REQ-141m | Harness fail-loud (Part m) | 2026-09-25 |
| REQ-142a | Blocking classification principle (Part a) | 2026-08-11 |
| REQ-142b | Blocking classification principle (Part b) | 2026-08-11 |
| REQ-142c | Blocking classification single source (Part c) | 2026-09-06 |
| REQ-208a | Pattern Buffer convergence metric mapping (Part a) | 2026-08-11 |
| REQ-208b | Pattern Buffer convergence metric mapping (Part b) | 2026-08-11 |
| REQ-376a | Holonovel Pattern Buffer traceability (Part a) | 2026-08-11 |
| REQ-376b | Holonovel Pattern Buffer traceability (Part b) | 2026-08-11 |
| REQ-300 | Structured failure diagnostics | 2026-08-11 |
| REQ-301 | Convergence loop audit trail | 2026-08-11 |
| REQ-303 | Scoped re-verification | 2026-08-11 |
| REQ-098 | Spec-driven update workflow | 2026-08-11 |
| REQ-556 | Update-workflow user-data reconciliation | 2026-10-02 |
| REQ-557 | Supplement-build provenance | 2026-10-03 |
| REQ-558 | Host-level ruleset content access | 2026-10-05 |
| REQ-559 | Package model contract | 2026-10-05 |
| REQ-559a | Roll-tool default dice | 2026-12-28 |
| REQ-560 | Build-time package replay | 2026-10-05 |
| REQ-561 | Deterministic package emission | 2026-10-05 |
| REQ-562 | Convert front-matter exclusion | 2026-12-29 |
| REQ-563 | Ruleset package emitter | 2026-10-10 |
| REQ-564 | Update-workflow tool-quality remediation | 2026-10-10 |
| REQ-565 | Bundled starter Novel | 2026-10-12 |
| REQ-566 | Starter freshness and provenance | 2026-10-12 |
| REQ-613 | Portable data directory | 2026-10-26 |
| REQ-614 | Published package integrity | 2026-10-26 |
| REQ-567 | Tool surface declaration | 2026-10-20 |
| REQ-568 | Surface conformance report | 2026-10-20 |
| REQ-569 | Surface baseline evaluation | 2026-10-21 |
| REQ-570 | Projected catalog | 2026-10-20 |
| REQ-571 | Catalog budgets | 2026-10-20 |
| REQ-572 | Group directory | 2026-10-20 |
| REQ-580 | Surface profile precedence | 2026-10-20 |
| REQ-573 | Precondition enforcement | 2026-10-20 |
| REQ-575 | Cross-group edges | 2026-10-20 |
| REQ-576 | Audited override | 2026-10-20 |
| REQ-578 | Generated surface conformance | 2026-10-21 |
| REQ-673 | Package surface declarations | 2026-12-28 |
| REQ-674 | Ruleset index search ranking | 2026-12-29 |
| REQ-675 | Extraction coverage accounting | 2026-12-29 |
| REQ-676 | Web source conversion and Build intake | 2026-12-29 |
| REQ-577 | Composite session and turn actions | 2026-10-20 |
| REQ-574 | Turn handles | 2026-10-20 |
| REQ-579 | Legacy package rebuild | 2026-10-20 |
| REQ-579a | Format-only package re-emit | 2026-11-08 |
| REQ-581 | Split-tool compatibility | 2026-10-20 |
| REQ-582 | Action user-goal classification | 2026-10-21 |
| REQ-583 | Selection telemetry | 2026-10-21 |
| REQ-584 | Derived routing text | 2026-10-21 |
| REQ-585 | Converted-table tool fidelity | 2026-10-21 |
| REQ-586 | Pipeline performance record | 2026-10-21 |
| REQ-587 | Stable catalog prefix | 2026-10-21 |
| REQ-588 | Search result budget | 2026-10-21 |
| REQ-589 | Ruling ledger | 2026-10-24 |
| REQ-072i | Session recap (Part i) | 2026-10-24 |
| REQ-590 | Compression ladder tiers | 2026-10-24 |
| REQ-591 | Source pointers and traversal | 2026-10-24 |
| REQ-592 | Budgeted tier assembly | 2026-10-24 |
| REQ-593 | Recall probes | 2026-10-24 |
| REQ-594 | Witness provenance | 2026-10-24 |
| REQ-595 | Derived witness attribution | 2026-10-24 |
| REQ-596 | Visibility query | 2026-10-24 |
| REQ-597 | Audibility query | 2026-10-24 |
| REQ-598 | Narrator clearance | 2026-10-24 |
| REQ-598a | Narrator scene tone (Part a) | 2026-11-15 |
| REQ-599a | Draft visibility scan (Part a) | 2026-10-24 |
| REQ-599b | Draft visibility scan (Part b) | 2026-10-24 |
| REQ-600 | Visibility audit | 2026-10-24 |
| REQ-601 | Canonical state hash | 2026-10-24 |
| REQ-602 | Per-event state hash | 2026-10-24 |
| REQ-603 | Divergence verification | 2026-10-24 |
| REQ-604 | Replay inspection | 2026-10-24 |
| REQ-605 | Verification read-only and gated | 2026-10-24 |
| REQ-606 | Context ledger sections | 2026-10-24 |
| REQ-607 | Cacheable-prefix hash and ratio | 2026-10-24 |
| REQ-608 | Recall-at-budget probe | 2026-10-24 |
| REQ-609 | On-demand schema disclosure | 2026-10-24 |
| REQ-610 | Per-turn budget allocator | 2026-10-24 |
| REQ-615 | Novel provenance record | 2026-10-29 |
| REQ-616 | Adventure module provenance | 2026-10-29 |
| REQ-616a | Provenance surfacing | 2026-10-31 |
| REQ-616b | Provenance round-trip | 2026-10-31 |
| REQ-617 | Adventure provenance verification | 2026-10-29 |
| REQ-618 | Ruleset package creator attribution | 2026-10-29 |
| REQ-619 | Reference package provenance emission | 2026-10-29 |
| REQ-620 | Local artifact registry | 2026-10-29 |
| REQ-621 | Artifact admission | 2026-10-29 |
| REQ-096m | Novel sharing | 2026-10-29 |
| REQ-096n | Novel interchange (Part n) | 2026-12-11 |
| REQ-621a | Novel pack admission | 2026-10-29 |
| REQ-621b | Artifact removal | 2026-10-31 |
| REQ-621c | Artifact operation authorization and audit | 2026-10-31 |
| REQ-621d | Artifact path containment | 2026-10-31 |
| REQ-662 | Artifact refusal corpus | 2026-11-30 |
| REQ-663 | World clock (Part a) | 2026-11-30 |
| REQ-664 | World clock (Part b) | 2026-11-30 |
| REQ-665 | Derived time of day | 2026-11-30 |
| REQ-666 | Dated countdowns | 2026-11-30 |
| REQ-667a | Backup inventory | 2026-12-21 |
| REQ-667b | Free-space preflight | 2026-12-21 |
| REQ-668 | Empty-result reason | 2026-12-21 |
| REQ-669 | Output language | 2026-12-22 |
| REQ-670 | Source conversion tooling | 2026-12-29 |
| REQ-671 | Durable-parts package emission and build record | 2026-12-28 |
| REQ-672 | Ruleset reload operation | 2026-12-28 |
| REQ-083g | State-condition activation | 2026-11-30 |
| REQ-083h | Constant lore entries | 2026-11-30 |
| REQ-622 | Room hazard annotations | 2026-10-30 |
| REQ-622a | Encounter hazard resolution | 2026-10-30 |
| REQ-622b | Trap hazard resolution | 2026-10-31 |
| REQ-622c | Survivable resource countdown | 2026-10-31 |
| REQ-623 | Subjective memory record | 2026-11-08 |
| REQ-624 | Subjective memory recording | 2026-11-08 |
| REQ-625 | Subjective memory read and gating | 2026-11-08 |
| REQ-626 | Deterministic briefing selection | 2026-11-08 |
| REQ-627 | Persistence and retention | 2026-11-08 |
| REQ-628 | Separation from recorded state | 2026-11-08 |
| REQ-629 | Recorded-state truth projection | 2026-11-08 |
| REQ-630 | Divergence verdicts | 2026-11-08 |
| REQ-631 | Game Master truth view | 2026-11-08 |
| REQ-632 | Divergence marker in the briefing | 2026-11-08 |
| REQ-633 | Subjective divergence probes | 2026-11-08 |
| REQ-634 | Player-badge memory exposure | 2026-11-08 |
| REQ-635 | Memory reclassification | 2026-11-08 |
| REQ-636 | Facet kinds | 2026-11-08 |
| REQ-637 | Facet self-awareness | 2026-11-08 |
| REQ-638 | False but held belief | 2026-11-08 |
| REQ-639 | Facet valence | 2026-11-08 |
| REQ-640 | Facet temporal bounds | 2026-11-08 |
| REQ-641 | Owned contradiction | 2026-11-08 |
| REQ-642 | Who-they-are renderer | 2026-11-08 |
| REQ-643 | Identity Player projection | 2026-11-08 |
| REQ-644 | Deterministic recall score | 2026-11-08 |
| REQ-645 | Budgeted section assembly | 2026-11-08 |
| REQ-646 | Evicted-source reporting | 2026-11-08 |
| REQ-647 | Per-entity retention and consolidation | 2026-11-08 |
| REQ-648 | Subjective recall probes | 2026-11-08 |
| REQ-649 | NPC identity summary | 2026-11-08 |

---

## Appendix F: Derived Test Catalogue

Each test cites its requirements; T29 verifies the traceability table mandate. Waivers
are allowed only under REQ-013. Tests keep their original numbering; identifiers T1, T2,
T6, T7, T11, T12, T14, T19, T24, T30, T34, T37, and T22a are retired and never reused.

A suffixed identifier (`T138a`) names one branch of its parent row's assertion and does
not need a row of its own. Identifiers are never zero-padded: `T020` is a malformed ID,
not a synonym for `T20`.

Automated tests must ship a runnable script in the project directory
(`scripts/test_N.sh` or `scripts/test_N.ts`) that exercises the test and returns exit
code 0 on pass. Manual tests must document the verification procedure and expected output
shape in `DECISIONS.md`. The automated test scripts are exempt from the four-artifact
diet.

| #     | Type     | Test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Requirements                                |
| ----- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| T3    | Manual   | Tool documentation complete; justification list matches registry; annotations match REQ-015 typing; each tool carries REQ-024 title; name uniqueness and schema validity per G0b (MCP conformance)                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | REQ-024, REQ-021                            |
| T4    | Automated | Search returns the expected section in the top 3 results for exact, prefix, and substring queries                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-012                                     |
| T5    | Manual   | Entity lifecycle end to end: create, field mutation, and deletion where the ruleset defines it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-020                                     |
| T8    | Automated | Every mutation and roll is audit-logged with all required fields                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-040                                     |
| T9 | Automated | Startup: Editor badge active — full access. `set_badge player`: Player badge active, in the story — GM tools blocked. `set_badge game_master`: GM badge active, in the story — full access restored. `set_badge none`: returns to the Editor badge, full access restored, Novel persists. `TTRPG_BADGE` seeds the initial badge on a new Novel; an unset env leaves the Editor badge. Badge switches are audited; `set_badge` blocked during pending workflows (STATE_CONFLICT); undo stacks are badge-separate; Novel state survives restart; undo stack empty after restart | REQ-031, REQ-032, REQ-055, REQ-055a, REQ-066 |
| T10   | Automated | Undo restores prior state, including entity data; audit log stays append-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-041                                     |
| T13   | Automated | Truncation at limit with `output://` pointer; payload badge filtering (REQ-032), session isolation, oldest-first eviction                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-004, REQ-032, REQ-179c, REQ-180c                            |
| T15   | Automated | `spec_health` reports confidence, convergence_summary, counts, coverage, defects, version; player filters GM-only items; game_master report unfiltered; expected values from Appendix B.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-025, REQ-010, REQ-011, REQ-015, REQ-032 |
| T16   | Automated | Rules index loads; anchor count matches structural pass; resource retrieval returns expected Markdown for major anchors; re-index twice and diff URI lists; `resources/list` stable across entity creation; entity, roster-record, and `output://` templates appear in `resources/templates/list`; resources declare REQ-022 media type and title                                                                                                                                                                                                                                                                                                       . Assert `resources/list` is badge-filtered: GM-only entries are absent for the Player badge and present for Game Master and Observer (REQ-032c). | REQ-022, REQ-032c |
| T17   | Automated | Ruleset drift after intake — simulated on a copy of the ruleset so T21's byte-identity holds — → stderr warning + `spec_health` flag                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | REQ-044                                     |
| T18   | Manual   | Anti-badge sub-workflows (§8)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-002, REQ-032                            |
| T20 | Automated | Adversarial free-text stored and echoed verbatim as inert data in all surfaces, with no behavior change | REQ-054 |
| T21   | Manual    | Original Markdown — and, where conversion applied (Appendix G), the original sources — byte-identical to intake hashes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-014                                     |
| T22   | Automated | Prompt registration: register a stub tool and prompt at runtime without restart — assert the prompt appears in `prompts/list` and the tool in `tools/list`, and `spec_health` `tool_count`/`prompt_count` each increment by one; assert every prompt carries a served title (the SDK serves the human title in `description`) and every declared argument carries a description; every `prompts/get` returns exactly one user-role message; remove the stub and restart — assert the prompt and tool are absent. | REQ-023 |
| T25   | Manual    | Deletion drills on copies of the fixture, re-running discovery for each: **(i)** delete the Dice section — defect flagged, no roll tool appears, dependent tests waived with reasons logged in `DECISIONS.md`; **(ii)** delete the Confrontations section — defect flagged, no conflict tools appear, the conflict tools are waived under REQ-043's logged-reason clause, the Dangers section remains searchable                                                                                                                                                                                                                                                             | REQ-013, REQ-043                            |
| T26   | Manual   | Guidance items cited, confidence-labeled, attributed; GM-scoped items hidden from player; inferred-attribution items visible to all; `badge_briefing` differs per badge; badge foundations present in `badge_briefing`; Player briefing excludes GM-tagged foundations; Player read of `guidance://<gm-badge>` fails FORBIDDEN; `[narrative-tone]`-tagged item present per badge (REQ-071)                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-016, REQ-023, REQ-032, REQ-062, REQ-071 |
| T27 | Automated | Deterministic seeded draws under `TTRPG_SEED`: the same per-call seed produces the same result across calls and sessions; a seed conflict — a per-call seed while `TTRPG_SEED` is set — appends `[WARNING] [seed-conflict]` and the per-call seed wins for that draw | REQ-050, REQ-050a |
| T28   | Manual   | Badge stories: MUST-covering set maps intent prompts to expected tools/resources; GM-targeting stories fail FORBIDDEN; each badge's stories achievable from visible registry; grounding verified at Discovery checkpoint                                                                                                                                                                                                                                                                                                                                                                                                                      | REQ-017, REQ-023, REQ-032                   |
| T29   | Automated | DECISIONS.md traceability table parses; every REQ in Appendix E appears exactly once; every cited test ID exists; waived tests cross-reference (5); every (5) waiver names defect and re-activation condition (REQ-013); re-run if (3) or (5) changes                                                                                                                                                                                                                                                                                                                                                                               | §9                                   |
| T31   | Automated | Novel isolation: entities invisible across Novels; roster baselines immutable; `manage_character (action: import)` creates fresh copy; `manage_novel (action: end)` discards Novel; roster survives; resuming ended Novel fails                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | REQ-055                                     |
| T32   | Manual   | Character creation matches ruleset: verify class, species, ability scores, HP, saves, skills, equipment, starting inventory; verify step-by-step mode presents stat assignment as a `[NEED_INPUT]` decision rather than auto-assigning; verify each ability score receives its own `[NEED_INPUT]` decision showing remaining unassigned values — no ability score is auto-assigned to a stat without player choice; verify `[NEED_INPUT]` options are display-label pairs with kebab-cased values and human-readable labels, `cancel` always last; verify RULESET_MODEL.md step enumeration matches the number of `[NEED_INPUT]` decisions produced; verify Novel-scoped enforcement — creation without active Novel returns `[STATE_CONFLICT]`; verify no ruleset-defined starting field is zeroed out; if leveling defined, verify class-table progression via REQ-056; verify §7.7 places pending workflow in the Novel tier, not Session tier; waived under REQ-013 if no advancement                                                                                                                                                                                                                                                                                                                                                                                                                                       | REQ-013, REQ-020, REQ-042, REQ-056, REQ-104, REQ-151, REQ-152, REQ-191          |
| T33   | Manual   | Combat resolution uses ruleset: attack with named weapon/spell via ruleset-specific and canonical lookup tools; damage dice, type, and properties match ruleset entry; miss/save produces ruleset outcome, no HP change; H5 automates live invocation; waived if no attack procedure                                                                                                                                                                                                                                                                                                                                                                     | REQ-013, REQ-020, REQ-043, REQ-057          |
| T35   | Automated | Fixture isolation: with the target ruleset (not the fixture package), verify that fixture-only tool names (`create_delver`, `roll_move`, `start_confrontation`) are absent from the target ruleset's scoped `tools/list`; when a package that declares them is installed, verify they are present in the full catalog as `<slug>_<name>` with their package-declared titles. The Appendix B fixture is spec prose, so isolation is exercised against an installed package, not a served fixture. | REQ-021, REQ-024 |
| T36   | Manual    | DECISIONS.md review: section (1) edition/title matches source; section (5) covers every hardcoded class, species, hit-dice, equipment, or spell table with waiver; missing waiver is failure                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-013, §9                                       |
| T38   | Manual   | Advancement workflow derives tool name from ruleset term; raises `[NEED_INPUT]` for open choices; applies progression server-side; waived if no advancement procedure                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | REQ-056, REQ-013, REQ-042                   |
| T39   | Automated | Canonical lookup tools registered: for each required category (equipment, spells, monsters, conditions, feats, class features, species, backgrounds as the ruleset requires), assert a `lookup_<category>` tool is in `tools/list`, accepts the canonical name and documented aliases, and returns the ruleset entry                                                                                                                                                                                                                                                                                                                                      | REQ-057, REQ-024                            |
| T40   | Automated | Lookup tool rejects unknown names: request a non-existent item and assert `[ERROR] [NOT_FOUND]` with session-visible valid values enumerated; if a close Levenshtein match exists (≤ 2), assert a "Did you mean?" hint appears before the enumeration; assert no fabricated entry is returned                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-057, REQ-002                            |
| T39a  | Automated | Gameplay tool parameter validation: for each bounded-domain tool parameter documented in DECISIONS.md (5) (per REQ-182), call the tool with an unknown value — assert `[ERROR] [NOT_FOUND]` with session-visible valid values enumerated; confirm fuzzy-match hints appear for near-miss inputs. Call the same tool with a valid value from the documented domain — assert `[OK]`. For dice-resolution tools, assert the `[OK]` response includes transparent dice results (per REQ-003). | REQ-059, REQ-002, REQ-003, REQ-182 |
| T39b  | Automated | Live-index enumeration: add a new skill entry to the ruleset source, rebuild, call a skill-check tool with the new skill name and assert `[OK]`; remove a skill entry, rebuild, assert `[NOT_FOUND]` for the removed skill. Both enumerations reflect the live index — no hardcoded skill list produces stale values. | REQ-183 |
| T41   | Automated | No direct source reads: instrument the server or inspect handlers; run a tool call that resolves a canonical name and assert no ruleset Markdown file is read after startup indexing; the lookup tool must use the loaded index or model | REQ-058, REQ-051 |
| T42   | Automated | No tool-result fabrication: request a canonical item at the edge of the ruleset (last table row, ambiguous alias) and assert the result either resolves correctly or returns `[ERROR]`/`[PARTIAL]`; assert no invented mechanics, damage values, or properties appear                                                                                                                                                                                                                                                                                                                                                                                     | REQ-058, REQ-054                            |
| T43   | Automated | Decision auto-completion blocked: start a workflow that raises `[NEED_INPUT]` and verify the server does not emit a chosen option or complete the workflow without a `respond_decision` call; a client or LLM must not supply a default                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-042, REQ-058                            |
| T44   | Automated | Player badge boundary cycle: create a Novel and a GM-only secret, then under `player` request GM-only content (`manage_npc (action: create)`) — assert `[ERROR] [FORBIDDEN]` naming `set_badge` and that the refusal body does not echo the secret; switch to `game_master` — assert the same request succeeds; switch back to `player` — assert the request is refused again; switch to `none` (Editor) — assert the request succeeds ungated (REQ-032b). | REQ-032, REQ-058 |
| T45   | Automated | spec_health threshold: assert overall confidence is at least 80% and MUST-action coverage is 100% after waivers; if the score is below threshold, assert the build stops and `DECISIONS.md` records a remediation plan                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-025, REQ-011                            |
| T46   | Automated | Cross-file extraction: index both fixture files; assert gear table anchor exists; assert "Marshwise" row 4 collapsed to cross-reference, not a second entity; assert inline mechanical fields (Rusty Blade → 1d6 slashing) extract from table cells; assert `resolve_mechanic (action: roll)` for "gear" returns a valid row from the gear table. Assert `resolve_mechanic (action: roll)` with a fixed seed returns identical results; assert different seeds produce different results; assert GM-only table returns `[FORBIDDEN]` under Player badge. Waiver: may only be waived when the structural pass confirms the ruleset is a single source file; for multi-file rulesets T46 is mandatory — cross-file dedup is a structural requirement. Waiver ground: absent cross-file content (REQ-013), recorded in `DECISIONS.md` with the single-source-file evidence from the structural pass. | REQ-013         |
| T47   | Automated | Verbose output: every lookup tool returns full entry text, not a summary; combat results include every modifier with its contribution, the calculation path, and the outcome in prose; roll results report the result band when the ruleset defines one; roll results report all rolled faces with selected/discarded distinction when only a subset is selected (advantage, disadvantage, drop-lowest); modifiers are decomposed by source with signed per-source contributions, never collapsed to a bare aggregate; spell lookups return level, school, casting time, range, components, duration, description, and at-higher-level effects; monster lookups return full stat block including AC, HP, speed, ability scores, saves, skills, senses, traits, and actions; class lookups return hit dice, HP formula, proficiencies, features by level, and archetype paths; character creation and advancement results include all derived statistics alongside inputs (see REQ-181 for minimum output surface)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-060, REQ-003, REQ-043, REQ-181 |
| T48   | Automated | Source quoting: lookup results, search results, and rule-derived tool responses include a `---`-separated source block with `<file>#<anchor>` label and verbatim Markdown excerpt preserving original formatting; pure-state tools (undo, state queries, condition queries, audit reads) are exempt from the quote requirement                                                                                                                                                                                                                                                                                                                                                                       | REQ-061                                     |
| T49   | Manual   | Connection introduction: invoke the `intro` prompt on a running server and assert the output is ≤ 300 words, opens with the publisher's tagline (or server-name identification when ruleset-free), includes a dynamic sourcebook listing drawn from the live index (or world-model-only notice when ruleset-free), and ends with four concrete next actions; verify the `manage_context (action: discover)` action and `badge_briefing` each include a pointer to the `intro` prompt. Assert no ruleset-revealing content is visible to any badge (the intro is unfiltered by design)                                                                                                                                                                                                                                                                                              | REQ-063, REQ-023, REQ-024                   |
| T50   | Automated | Intro pointer consistency: invoke `manage_context (action: discover)` with no query on the running server and assert the output directs callers to the `intro` prompt; invoke `badge_briefing` for each badge (switch via `set_badge`: player, game_master) and assert each includes the intro pointer; invoke the `intro` prompt itself and assert it returns the full overview (same content regardless of badge)                                                                                                                                                                                                                                                                                                                     | REQ-063, REQ-023, REQ-032                   |
| T51   | Manual   | Badge behavioral boundaries: invoke a Player-badge session and assert the server does not prescribe world facts or narrative outcomes without Game Master confirmation; assert the server negotiates environmental details when the player asks whether elements exist. Invoke a Game-Master-badge session and assert the server describes situations and surfaces essential information without taking action or making decisions on behalf of the player. Sample output from both badges and verify the "describe richly, prescribe never" contract holds across tool responses. | REQ-064                                     |
| T461 | Automated | Badge boundary directive and player register: invoke `badge_briefing` as Player — assert the boundary directive sentence ("You are in the story. Confine tool use and responses to the current Novel. To step away from the table, call `set_badge(\"none\")`.") appears after foundations and before anti-slop guidance. Invoke as Game Master — assert the same directive appears identically. Configure a small briefing budget — assert the directive is never truncated. Assert the `Player-Register` line defaults to `character`; set `manage_character (action: signal, signal: "register", value: "meta")` — assert the line changes and `run_command (action: suggest)` drops its "Actions for <name>:" framing while keeping the mechanical blocks; send an empty value — assert the reset to `character`; restart the server and resume the Novel — assert the register returns to `character` (REQ-064f, not persisted). | REQ-064, REQ-135 |
| T462 | Automated | Pending-update gate: advance a Minor or Major spec delta without advancing the implementation fingerprints — assert publication tooling blocks with a pending-update notice naming the server. Run the §6.7 update — assert fingerprints advance and publication succeeds. Assert a patch-class delta publishes without the notice. Assert an operator override recorded in DECISIONS.md lifts the block. Assert that when the spec repository and the deployed server are separate directories, the gate evaluates the deployed server tree, not the spec repo's own tree. | REQ-394, REQ-398 |
| T463 | Automated | Build entry point: invoke `build-ruleset` with no arguments — assert it prints usage and the install directory and exits 0. Invoke with a `slug=path` pair pointing at a dir without Markdown — assert a named failure and nonzero exit. Invoke with a durable parts directory (five parts + `ruleset.json`) — assert the built-in emitter accepts it, applies metadata, copies `converted_source`, and emits a package; feed it a gate-defective durable parts directory — assert a named failure leaving the install target untouched; with a slug that has a committed emitter, assert the committed emitter keeps precedence and receives durable metadata on staging before gates. | REQ-395a |
| T464 | Automated | Runbooks: assert Appendix V contains a runbook for each of Convert, Build, Synthesize, and Update, each naming an entry point, happy-path steps, and recovery steps; assert V.1, V.2, and V.7 carry a consolidated command map, a source-vs-deployed note, and reload-before-restart guidance without a no-hot-reload claim, with a concrete command in each recovery passage; assert AGENTS.md and holonovel/AGENTS.md carry the Convert/Build command map naming convert-source, build-ruleset, ruleset:check, and update-rulesets; assert the manage_ruleset tool description names reload before restart and source-vs-deployed; assert the reading guide (§0) references Appendix V. | REQ-395b |
| T465 | Automated | Deploy preservation: install a package, create a Novel and a codex entry, and record byte-for-byte hashes of the install directory and the user-data directory. Run a deploy step (git pull plus a clean of untracked files) — assert the install directory, installed package, and every Novel, roster, codex, server-note, and world-model entry are byte-for-byte identical afterward. Assert a deploy step whose git operations would delete or revert the install or user-data directory is rejected before any file is removed. Assert the default data directory does not resolve inside a git work tree. | REQ-396 |
| T466 | Automated | In-tree state guard: start a server inside a git work tree, create a Novel and a codex entry, then run `git clean -fdx` and `git reset --hard` — assert the Novel, codex, roster, server notes, and installed packages are byte-for-byte identical afterward. Assert a server that must place state in-tree reports `[state-in-tree]` in `spec_health` and on stderr at startup, and that the warning does not block startup. | REQ-397 |
| T467 | Automated | Two-repo propagation: a publication run lands the deployed clone exactly on the published head, and a stubbed verification must not report a completed deploy (pipeline Case 2); a diverged deploy clone fails closed with no completion marker (pipeline Case 7). The pending-update block half is carried by T462, whose gate runs against a separate `--server-dir` tree. "Never by a bare file copy" is exercised by the deploy step's git-only path rather than asserted separately. | REQ-398 |
| T468 | Automated | Ruleset-driven character creation: install a fixture ruleset that declares character-creation rules — species, classes, a formula-based derived statistic, starting equipment, and a step enumeration. Bind a Novel to it — assert `manage_character (action: create)` quick-mode returns the ruleset's derived statistic computed from its declared formula with the declared label, and assigned starting equipment with name, quantity, and source. Assert step-by-step mode produces exactly one `[NEED_INPUT]` per declared choice step in the declared order. On a Novel bound to a package with no character-creation rules — assert profile-only behavior with no stat block and a named error when classes are requested. Assert a derived-statistic formula referencing an undefined input yields a named creation error. Assert a ruleset declaring no starting equipment yields no `equipment` key, and a failed formula leaves the pending workflow undrained. | REQ-104, REQ-151, REQ-152, REQ-181, REQ-219, REQ-399 |
| T469 | Automated | State-Persistence Directive: invoke `badge_briefing` as GM — assert the orientation layer includes the persistence directive ("persist what you narrate") naming the state tools, and that it renders after the badge boundary directive and before anti-slop guidance. Configure a small briefing budget — assert the persistence directive is never truncated. | REQ-400, REQ-135 |
| T470 | Automated | State ledger token: create a Novel, perform scene and story mutations, invoke `badge_briefing` as GM — assert a `state_ledger` token renders the last state-mutation timestamp, per-group mutation counts for the session, and any active drift markers. Assert the token is never truncated under a small budget and is absent from the Player briefing. | REQ-401, REQ-135 |
| T471 | Automated | Session no-mutation: open a session (new `TTRPG_SESSION_ID`), make zero mutating calls, close the session — assert `spec_health` and `manage_context (action: recap)` surface a `[session-no-mutations]` marker naming the session; assert no tool is blocked by the marker. | REQ-402, REQ-237 |
| T472 | Automated | State-drift gate: set `gm_context` via `manage_novel (action: save_context)` with no intervening state mutation — assert `[state-drift]` appears in `spec_health`, `manage_context (action: recap)`, and the `state_ledger` token. With `TTRPG_STATE_GATE=warn`, assert session-close surfaces append a warning naming the uncommitted beats. With `TTRPG_STATE_GATE=block`, assert `manage_novel (action: end)` and `manage_novel (action: switch)` return `[STATE_CONFLICT]` while drift is active, that `manage_novel (action: save_context)` remains callable, and that a story-state mutation clears the gate. With `TTRPG_STATE_GATE=off`, assert no blocking. | REQ-403 |
| T473 | Automated | Roll-to-commit: perform a significant roll without a following state mutation — assert `manage_context (action: recap)` flags `[uncommitted-roll]` naming the roll and suggested commit tool. Perform a significant roll followed by a state mutation — assert no flag. Perform a `resolve_mechanic (action: forged_action_roll)` without a following commit — assert `[uncommitted-roll]` names `resolve_mechanic (action: forged_stress)` as the suggested commit tool. | REQ-404, REQ-174 |
| T474 | Automated | Auto-moment: with `auto_record` defaulting true, call `manage_scene (action: set, "The vault")` — assert a `moment` story journal entry is appended with scene anchor and timestamp. Call with `skip_transition_hook=true` — assert no auto-moment. Set the Novel `auto_record` false — assert `manage_scene (action: set)` appends no moment. | REQ-405, REQ-246, REQ-125 |
| T475 | Automated | Regression visibility: corrupt a Novel primary file, restart — assert backup restore succeeds and `spec_health` reports `[state-regression]` with an audit-entry-count and timestamp gap versus the corruption event. | REQ-406, REQ-092 |
| T476 | Automated | Persist-tools never-truncated: set scene type to social, invoke `badge_briefing` as GM — assert the scene-typed tool section includes the core state-persistence tools (scene, story journal, countdown, note, personality, NPC, vow, and the base-capability state tools) regardless of scene type, and that a small budget never truncates them. | REQ-407, REQ-087, REQ-135 |
| T477 | Automated | Parameter ceiling: build a server and record the parameter ceiling in DECISIONS.md — assert no `tools/list` schema exceeds the ceiling (per-action for action-discriminator tools per REQ-413); assert `spec_health` exposes per-tool and per-action required-parameter counts; assert a tool whose operation needs more inputs splits into a compact entry call plus a refinement path rather than inflating one schema. | REQ-408 |
| T478 | Automated | Response-lean enumeration: call a collection action (e.g., `manage_npc (action: list)`) — assert summary entries by default; request detail — assert full entries returned with no intervening state mutation. Call a lookup (e.g., `lookup_spell`) under the default — assert the full REQ-060 entry, not a summary. Assert `spec_health` reports the active enumeration verbosity. | REQ-409, REQ-060, REQ-253 |
| T479 | Automated | Token footprint: after a Standard-tier build, assert DECISIONS.md (4) records the aggregate default-listing byte size (REQ-392) and prompt-budget consumption (REQ-118) alongside cold-start and latency figures; assert `spec_health` reports the same values as the most recent measurement; assert a build missing the footprint record fails the H10 handoff gate. | REQ-410, REQ-100, REQ-392, REQ-118 |
| T480 | Automated | Stable-metadata caching: read a tool schema or prompt scaffold twice — assert the second read returns the cached entry (no recompute); mutate a registration — assert the cache invalidates and the next read reflects it; assert outputs are identical cached or not and `spec_health` reports cache coverage. | REQ-411, REQ-023b, REQ-025 |
| T481 | Automated | Oracle player access: call `manage_scene (action: oracle, "Is there a guard behind the door?", "50_50", seed="42")` under the Player badge — assert returns `[YES]`, `[NO]`, `[EXCEPTIONAL_YES]`, or `[EXCEPTIONAL_NO]`. Call under the Game Master badge — assert succeeds. Assert no badge returns `[FORBIDDEN]` for `manage_scene (action: oracle)`. | REQ-291 |
| T482 | Automated | Turn-handoff directive: invoke `badge_briefing` under the GM role with a Player badge active — assert orientation includes the turn-handoff directive instructing the narrator to close each turn by inviting the player's next action in plain English. Invoke with `TTRPG_AI_ROLE=game_master` and a Player badge — assert the directive is present. Invoke `badge_briefing` with the AI in the Player role (human GM) — assert the directive instructs handing initiative back to the human Game Master. With a Game Master badge and `TTRPG_AI_ROLE=game_master`, assert no turn-handoff section renders (REQ-412's WHEN clause names a Player or Observer badge); with an Observer badge and `TTRPG_AI_ROLE=player`, assert the hand-back variant. Assert the directive renders under a small briefing budget (never truncation per REQ-135). | REQ-412, REQ-304 |
| T483 | Automated | Safety escalation advisory: call `manage_staging (action: autonomy, {safety: "moderate"})` from a Novel currently at `safety=safe` — assert the escalation advisory surfaces and requires confirmation before the tier applies. Declining — assert `safe` remains active. Confirming via `respond_decision` — assert `moderate` applies. Assert re-raising to the same tier in the same Novel does not re-surface the advisory. | REQ-306 |
| T484 | Automated | Creativity tier mapping: build a server — assert DECISIONS.md (4) records distinct configurations for the `predictable`, `standard`, and `chaotic` tiers. Assert `spec_health` reports the tier mapping. Assert the `standard` tier configuration is not identified as an unmodified platform sampling default unless recorded as such. | REQ-306 |
| T485 | Automated | Autonomy launch preset: start a server with `TTRPG_AUTONOMY=mechanical_prompt,prompt,safe,standard` — assert a newly created Novel defaults its autonomy sliders to those values before any `manage_staging (action: autonomy)` call. Call `manage_staging (action: autonomy, {safety: "hardcore"})` — assert the per-Novel override applies and persists across restart. Start without `TTRPG_AUTONOMY` — assert sliders default to `mechanical_prompt`, `prompt`, `safe`, `standard`. | REQ-306 |
| T486 | Automated | Action-discriminator tool surface: build a server whose ruleset defines a domain with distinct operations (e.g., three related but distinct retrieval contracts) — assert `tools/list` exposes one entry tool with an action discriminator whose values enumerate them, rather than sibling tools; assert each action is documented as a sub-REQ; assert `spec_health` exposes per-action parameters and contracts; assert consolidating does not change any action's output. | REQ-413 |
| T487 | Automated | Schema-surface economy: build a server — assert an advertised input expressible as a compact example-bearing form is exposed so rather than as a nested structural description; assert server-side validation is unchanged (an invalid value still returns `[ERROR] [INVALID_INPUT]`); assert `spec_health` reports the nested-structural-input count; assert an input advertised nested when a compact form was equivalent is recorded in DECISIONS.md as a justified deviation. | REQ-414, REQ-054 |
| T488 | Automated | Summary-first tool catalog: invoke `tools/list` — assert summary entries (name, purpose, parameter-ceiling flag) by default; request detail — assert full schema and description returned with no intervening state mutation; assert the summary is derived from the live registry so counts still match REQ-025c; assert `spec_health` reports the active catalog verbosity. | REQ-415, REQ-025c, REQ-408, REQ-024b |
| T489 | Automated | Config default inheritance: set a shared value in the defaults section — assert an entry omitting it inherits the value; assert an entry declaring its own value is unaffected; assert a value absent from both resolves to the documented built-in; assert `spec_health` renders the defaults grouped by §7.6 tier. | REQ-416 |
| T490 | Automated | Non-blocking startup probes: start a server with a slow health probe configured — assert the server accepts tool calls before the probe completes; assert `spec_health` reports the probe pending then completed; assert tool calls proceed normally and are not reordered during the probe. | REQ-417 |
| T491 | Automated | Deployment verification: deploy a revision — assert the pipeline verifies the deployed spec hash equals the published hash and deployed fingerprints match. Simulate a non-fast-forward pull — assert a deploy-failed notice names the server and no completion marker is emitted. In a mono-repo topology — assert verification runs against the deployed clone after the pull. | REQ-418, REQ-398 |
| T492 | Automated | Editorial classification: a body-modified delta with no disposition classifies Minor; a disposition that names the repaired REQ set makes it Editorial; a disposition naming a different REQ set cannot; a disposition cannot lower a state-model or tool-surface body change below Major. The publication-block half is carried by T462 and T84e (REQ-394 pending-update gate). | REQ-394, REQ-419 |
| T493 | Automated | Version currency: with a package.json version older than the latest dated CHANGELOG substantive entry — assert publication is blocked; after bumping to the matching CalVer — assert publication proceeds. | REQ-107a |
| T494 | Automated | Pending-workflow staleness: start a character-creation workflow (connection 1), reconnect the server twice more (connections 2, 3) — assert `spec_health` includes `pending_workflow_warning` with the decision text and connection count ≥ 3. | REQ-193 |
| T495 | Automated | Host-owned metric disposition: build a TTRPG package against a pre-built `holonovel` host at B10. Assert DECISIONS.md (5) records each host-owned metric (archetype coverage, coupling derivation, resource URI completeness, truncation accuracy, narrative coherence) as `host-verified — holonovel vX.Y.Z` citing CONVERGENCE.md; assert package-owned metrics run fresh; assert a host CONVERGENCE.md whose spec version mismatches records `[host-verification-pending]`. | REQ-245b, §6.5 |
| T496 | Automated | Enrichment artifact-scope: build a ruleset with GM-advice chapters producing `[ruleset]` Wisdom items. Assert Phase 1 Synthesis population ≥4-of-7 and term anchoring ≥90% on the artifact (RULESET_MODEL.md / synthesis manifest). Load the package into a host — assert the runtime Novel's Wisdom content is the vendor manifest only (`[vendor]` tags per §11.4) and no `[ruleset]` items appear in `manage_synthesis (action: list)`. Assert REQ-371 mechanical enactment (P6/P7/P10) applies to vendor-carried content. | REQ-371, REQ-080b, §6.5 |
| T497 | Automated | Fingerprint-scoped rebuild: after a ruleset-free build, assert DECISIONS.md (1) records the sentinel for generated extraction data. Record a build with only source changed — assert the stored generated-data and extraction hashes are reused and only surface-dependent Pattern Buffer sub-workflows run. Record a build where four of five fingerprint components changed — assert the full Build workflow runs with no scoping. | REQ-313, REQ-314 |
| T52   | Automated | Build fingerprint: build server, create state (character, Novel entities), record fingerprint. Modify a copy of the ruleset to add/remove an entity field, rebuild, restart: (1) fingerprint mismatch warning on stderr, (2) state loads without error, (3) roster baselines unchanged, (4) `spec_health` reports mismatch status. Attempt to load structurally corrupted state — verify the server reports unrecoverable state and does not silently discard. Waived if the ruleset has no mutable state (no entities, no roster). | REQ-065                                     |
| T224  | Automated | Startup drift comparison: build a server with a known ruleset, record the fingerprint. Modify a ruleset file, restart — assert spec_health reports [ruleset-drift] with stored and current hashes, assert stderr carries matching warning. Modify the embedded holonovel.md, restart — assert spec_health reports [spec-drift]. Modify the installed holonovel package version (e.g., symlink a newer version of the package) and restart — assert spec_health reports [holonovel-drift] with stored and current versions. Revert both changes — assert no drift warnings. Assert drift detection does not block startup or novel resume. Assert a fresh start with no stored fingerprint produces no drift warnings. | REQ-065, REQ-014 |
| T226  | Automated | Spec content hash: compute SHA-256 of the embedded `holonovel.md` in the server directory — assert it matches `state.buildFingerprint.specHash`. Modify one character of the embedded spec file — restart, assert drift warning on stderr and `spec_health.spec_hash_current: false`. Restore the original file — restart, assert warning clears and `spec_hash_current: true`. | REQ-187 |
| T53   | Automated | Session recap: invoke `manage_context (action: recap)` after a combat session, assert the summary includes entities with final HP and conditions, combat outcomes, scene state, active lore entries with trigger status, narrative directive, current scene type, and last scene state transitions. Assert entity status reports "alive" when HP > 0, "unconscious" at HP = 0, "dead" when the ruleset-declared death condition is applied, and "incapacitated" at HP = 0 when the ruleset declares no death condition. Assert all 15 named fields present with typed values (including `story_entries`). Call `manage_context (action: recap, max_transitions=2, max_rolls=3)` — assert at most 2 transitions and 3 rolls. Call `manage_context (action: recap, max_transitions=0)` — assert `[ERROR] [INVALID_INPUT]`. Invoke as Player badge — assert only own-entity data appears and narrative elements are badge-filtered. Invoke as Game Master — assert all entity data and narrative elements appear.                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-072, REQ-032, REQ-174, REQ-175          |
| T54   | Automated | Countdowns: set a `round` countdown (5 ticks), run 3 combat rounds, assert remaining ticks = 2. Set a `narrative` countdown (3 ticks), advance twice manually, assert remaining = 1. Advance again — assert countdown fires and is removed from active countdowns but present in audit log.                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-073                                     |
| T55   | Automated | Multi-entity: create two entities, import both into a Novel, assert `entities://` lists both. Switch active entity via `manage_character (action: set_active)`, assert mutating tools target the active entity. Verify `party://current` lists all player entities with summary stats.                                                                                                                                                                                                                                                                                                                                                                                                                                       | REQ-074                                     |
| T56   | Automated | Named-NPC: create an NPC with partial stats (only name + Grit), verify at `npc://<id>`. Include NPC in a confrontation — assert NPC gets a turn. Update NPC stats, verify changes persist across connection restart. Update NPC with a stat field not previously set — assert field is added and persists across restart.                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-075, REQ-043                            |
| T57   | Automated | Scene state: set scene state, verify it appears in `scene://current` and `badge_briefing`. Update scene state, verify old entry in audit log and new entry as current. Attempt `manage_scene (action: set)` as Player badge — assert `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-076, REQ-032                            |
| T58   | Automated | Entity personality: create a character, set personality fields, verify they appear in `badge_briefing` and `entity://<id>/personality`. Set Novel-level overrides — assert they replace roster baseline in `badge_briefing` for that Novel. Verify mechanical stats remain immutable (baseline unchanged).                                                                                                                                                                                                                                                                                                                                                                                         | REQ-077                                     |
| T59   | Automated | Adventure load: load an adventure, verify `adventure://<slug>/<anchor>` resources are retrievable. Assert `*Keeper only*` sections return content for Game Master badge and are hidden from Player badge. Assert `manage_ruleset (action: search)` with a query matching a section heading assigns HIGH confidence; matching body text assigns MEDIUM confidence. Assert each result line begins with a bracketed confidence label matching the query-token location rule. Assert `[generated]` tag does not affect sort order.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-079, REQ-032                            |
| T60   | Automated | Adventure isolation: load adventure A, create NPCs from its text. Load adventure B via `manage_adventure (action: load)`. Assert adventure A's NPCs persist as Novel entities but adventure A's content no longer appears in `badge_briefing`. Verify no content leak between adventures.                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-079                                     |
| T61   | Automated | Adventure continuity: load adventure, create NPCs, set scene state within the adventure. Restart the server with the same `TTRPG_NOVEL`. Assert the active adventure, NPCs, and scene state are restored.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-079, REQ-055                            |
| T62   | Automated | Help and tool discovery: invoke `manage_context (action: discover)` with no query — assert output includes a categorized task map and all registered tools. Invoke `manage_context (action: discover, query="combat")` — assert results include combat tools. Invoke as Player badge — assert GM-only tools are not listed.                                                                                                                                                                                                                                                                                                                                                                                                                                       | REQ-067, REQ-032                            |
| T63   | Automated | Synthesis boundaries: run manage_synthesis (action: run), diff entity stat fields (stats/saves/HP) before and after — assert no changes. Diff `tools/list` — assert no changes. Assert synthesis-sourced (supplementary) voice_examples, lore templates, and action patterns carry `[supplementary]`, while ruleset-native items carry `[ruleset]`/`[vendor]` (REQ-080g2). Assert all seven synthesis output modules (§11.1) are populated with non-empty content. Re-run manage_synthesis (action: run) — assert idempotent. Switch to player badge — assert GM-scoped synthesis content hidden.                                                                                                                                                                                                                                                                                                                     | REQ-080, REQ-077, REQ-032                   |
| T64   | Automated | Narrative directive: set directive, verify it appears in GM `badge_briefing` and is absent from Player `badge_briefing`. Clear directive, verify absent from both. Player attempt to set returns `[FORBIDDEN]`. Restart connection, verify directive persists.                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-081, REQ-032                            |
| T65   | Automated | Entity voice examples: set voice_examples, verify they appear in `entity://<id>/personality` and `badge_briefing` tagged `[supplementary]` when synthesis-sourced. Set Novel-level overrides — assert they replace roster baseline for that Novel. Verify mechanical stats remain immutable. Player attempt on another player's entity returns `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                            | REQ-077, REQ-032                            |
| T66   | Automated | Prompt section ordering: set custom order, invoke `badge_briefing` for GM — assert sections appear in specified order. Omit a section token — assert section absent from briefing. Set empty array — assert builder default order restored. Unknown token — assert `[ERROR] [INVALID_INPUT]` with valid token list. Token for absent ruleset feature accepted (empty section). Player attempt returns `[FORBIDDEN]`. Restart — verify ordering persists.                                                                                                                                                                                                                                              | REQ-082, REQ-032                            |
| T67   | Automated | Dynamic lore: create lore entry with trigger "vault". Set scene_state containing "vault" — assert entry in GM `badge_briefing`. Change scene_state without trigger — assert entry deactivated. Create GM-only lore entry — switch to Player, assert the GM-only entry hidden and an entry created with `visibility="shared"` visible. Remove entry — assert absent. Player create attempt returns `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                           | REQ-083, REQ-032                            |
| T68   | Automated | Action suggestions: call `run_command (action: suggest, "I want to attack")` in combat context — assert results include combat tools with correct tool names and parameter hints. Call with empty intent — assert context-relevant suggestions based on scene type and entity state. Call with nonsense intent — assert empty list (no tool matches). Verify no GM-only tools in Player results. Call with ambiguous social intent ("I want to convince the guard") — assert multiple plausible tools returned. With synthesis and toggle activated, call an intent matching an synthesis-derived pattern — assert that pattern's tools appear in results alongside registry matches.                                                                                                                                                                                                  | REQ-084, REQ-032                            |
| T69   | Automated | Macro system: set scene_state, create entity with known stats, set countdown. Call a tool whose output contains `{{scene.current}}`, `{{entity.name}}`, `{{countdown.foo.remaining}}`. Assert output contains expanded values, not macro tokens. Reference nonexistent `{{nope.field}}` — assert literal text unchanged. Read audit log entry containing macro tokens — assert tokens NOT expanded.                                                                                                                                                                                                                                                                                              | REQ-085                                     |
| T70   | Automated | Audit compression: run several mutations (advance combat, apply condition). Call `manage_diagnostics (action: compress, 3)` — assert output contains Markdown header "Compressed audit log (summarize into a single paragraph):" followed by per-entry lines in format `[timestamp] [badge] tool_name — output_prefix`. Assert forbidden-call entries carry `[BOUNDARY_VIOLATION]` prefix. Switch to Player badge — assert entries affecting a player-owned entity are visible even when the recorded badge is `game_master`. Verify audit log is unchanged (REQ-040). Call with 0 — assert `[ERROR] [INVALID_INPUT]`.                                                                                                                                                                                                                                                                                                                                                                                          | REQ-086, REQ-032, REQ-040                   |
| T71   | Automated | Scene type tagging: set scene type to "social" — assert GM `badge_briefing` prioritizes social tools in registry section. Call `run_command (action: suggest, "talk")` — assert social actions appear. Call `manage_combat (action: init)` — assert combat tools prioritized in `badge_briefing` regardless of scene type. Set to unknown type — assert `[ERROR] [NOT_FOUND]` with valid values enumerated. Player attempt returns `[FORBIDDEN]`. Restart — verify type persists.                                                                                                                                                                                                                                                                                                     | REQ-087, REQ-032                            |
| T72   | Automated | Novel lifecycle: create Novel, assert state file on disk at `.holonovel-state/novels/<slug>.json`. Restart server with same `TTRPG_NOVEL`, assert state restored (entities, NPCs, scene). `manage_novel (action: end)`, assert the Novel save no longer exists under `novels/` (it is moved to `.trash/`). Resume ended Novel → `[STATE_CONFLICT]`. Create Novel with duplicate slug → `[STATE_CONFLICT]`. Server start without `TTRPG_NOVEL` — Novel-scoped tools return `[STATE_CONFLICT]`. This test reads the on-disk state format — it verifies REQ-092's format contract (verification workflow G4). Pattern Buffer sub-workflows (G5) verify the same state-survival behaviors through tool-observable surfaces. See §6.6 Verification principle.                                                                                                                                                                                                                                                                                   | REQ-088, REQ-092                            |
| T73   | Automated | Novel isolation: create Novel A with entities. Create Novel B — assert Novel A's entities not visible via `entities://`. Resume Novel A — assert entities restored. Generated adventure content scoped to the Novel that generated it.                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-088, REQ-074, REQ-090                   |
| T74   | Manual   | Novel setup: invoke `novel_setup` prompt on a fresh Novel. Assert output presents four sequential steps (story source, author the world, characters, session zero) with visual completion markers `[✓]`, `[→]`, and `[ ]`. Assert step descriptions use conversational plain English — a prompt for action, not a static list. Load an adventure — assert story source step marked `[✓]`. Run session zero — assert session zero step marked `[✓]` and next-steps summary appears after completion. Verify metadata in `badge_briefing` under `novel` token. | REQ-089                                     |
| T74a  | Automated | Novel setup authoring + completion: invoke `novel_setup` on a fresh Novel (0 world/lore/NPC content). Assert the output contains an authoring section for Step 2 and the four step headings in order (story source, author, characters, session zero). Invoke `manage_novel (action: complete_session_zero)` — assert `badge_briefing`'s session-zero marker becomes `[✓]` and the flag survives a server restart. Clone the Novel — assert the setup flags (`characters_present`, `adventure_set`, `session_zero_completed`) are preserved. | REQ-089, REQ-089e, REQ-089f          |
| T75   | Automated | Adventure generation: call `manage_adventure (action: generate, "A haunted space station")`. Assert output contains title, Overview (GM-only), Adventure Hook, 2–6 locations, NPC entries. Assert generated content retrievable at `adventure://<slug>/<anchor>`. Assert GM-only sections hidden from Player. Assert appears in `manage_ruleset (action: search)` results. Regenerate — assert old content replaced.                                                                                                                                                                                                                                                                                                                       | REQ-090, REQ-032                            |
| T76   | Automated | Enhanced encounters: call `manage_adventure (action: generate_encounter, "dark alley")`. Assert output creates a scene_state entry, an NPC, and a lore entry — all snapshot-able. Call without context — assert generates from ruleset tables. Undo — assert all three artifacts removed (single undo). Player attempt → `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                           | REQ-091, REQ-041, REQ-032                   |
| T77   | Automated | Novel persistence: create Novel, populate state (entity, NPC, scene, countdown, lore, adventure). Restart server — assert all state tiers restored. Modify the entity model (add/remove a field), rebuild, resume — assert graceful load (no errors, missing fields get defaults, extra fields preserved). Corrupt the on-disk JSON — assert stderr warning and `spec_health` flag. Assert the saved Novel carries `novel_format_version: 4`; write a version 1 Novel beside a valid `<slug>.audit.jsonl` — assert the entries are adopted, the sidecar deleted, and the version stamped `4`; write a version 1 Novel with no sidecar — assert an empty `audit_log` plus a `[migration-missing-audit]` entry; write a version 3 Novel with a raw-object checkpoint — assert it loads and re-encodes the checkpoint on the next save; write a version 5 Novel — assert it loads with a `[format-future]` marker.                                                                                                                                                                                                                                                                                                                  | REQ-092, REQ-065                            |
| T78   | Automated | Novel metadata: create two Novels (A and B). Resume A — assert `spec_health` lists both Novels on disk, marks A as active. Verify Novel metadata in `badge_briefing` under `novel` token includes entity count, adventure source, and setup-completion flags.                                                                                                                                                                                                                                                                                                                                                                                                                                       | REQ-093                                     |
| T79   | Automated | Extended lore lifecycle: create two lore entries with priority 100 and 10, both triggered — assert priority-100 entry appears first in `badge_briefing` lore section. Set sticky on one entry, trigger it, advance scene state without trigger — assert the entry persists for the sticky duration then deactivates. Disable an active entry — assert it disappears from `badge_briefing` but remains at `lore://<key>`. Re-enable it — assert reactivation. Disabled entries do not trigger. Player badge attempts on enable/disable return `[FORBIDDEN]`. Undo a sticky refresh — assert sticky count restored.                                                                                                                                                                                                                                                                                  | REQ-083, REQ-041, REQ-032                   |
| T80   | Automated | Lorebook export/import: create 3 lore entries with varied metadata. Export as JSON — assert output includes all Appendix L metadata fields; verify mechanical fields absent. Export as Markdown — assert Appendix L format. Re-export — assert idempotent. Import with "dry-run" — assert preview and collision report; state unchanged. Import with "replace" — assert lore tier replaced. Import with "merge" 2 entries (1 new key, 1 duplicate) — assert new entry added, existing entry preserved unmodified, operation reports 1 added, 1 skipped. Player attempt → `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                          | REQ-094, REQ-032                            |
| T81   | Automated | Lore grouping: group entries under named groups. Assert `lore://groups` lists groups with correct members. Assign an entry to a new group — assert it leaves the old group. Ungroup an entry — assert it no longer appears in any group. Player attempt → `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                        | REQ-083, REQ-032                            |
| T82   | Automated | Lore suggestion: run manage_synthesis (action: run) (or seed mock templates), call `manage_lore (action: suggest)` with and without scene text — assert up to 5 matching templates returned with key, content preview, triggers, confidence, and source_url. Call `manage_lore (action: suggest)` with no synthesis run — assert empty list with synthesis guidance note. Verify no template fabrication. Switch to Player — assert GM-scoped templates excluded. Switch to GM — assert `manage_lore (action: suggest)` returns templates of all `badge_scope` values (game_master, shared, and any player-scoped templates).                                                                                                                                                                                                                                                                                                                                        | REQ-083, REQ-032, REQ-080                   |
| T83   | Automated | Lore entry budget: configure a token budget for triggered lore entries in badge_briefing via the builder's configuration mechanism. Create enough triggered lore entries to exceed the budget. Assert badge_briefing lore section respects the configured budget — only entries that fit the budget appear. Assert spec_health reports budget consumption and entries omitted (`lore_budget`). The budget is configured through `TTRPG_MAX_LORE_TOKENS` (REQ-083a); assert all triggered entries appear when the configured budget exceeds the entry count; disable every entry and assert `lore_budget.used_tokens` returns to 0 when no lore section renders. | REQ-083                                     |
| T299  | Automated | Sticky counter decay: create lore entry with `sticky: 3` and trigger "vault". Set scene_state containing "vault" — assert entry triggered in `badge_briefing`. Set scene_state without "vault" — assert entry's sticky counter decrements by 1 (call `badge_briefing` twice on same scene — assert counter unchanged). After 3 scene changes to non-triggering scenes, assert entry no longer appears in `badge_briefing` lore section. Revert scene back to "vault" — assert sticky counter resets to 3 and entry reappears.                                                                                                                                                                                                                                                                                                                                                                                    | REQ-155                                    |
| T84   | Manual   | Spec-driven update: perform a spec comparison audit of the server against this specification. Assert DECISIONS.md contains a dated entry listing all gaps with dispositions (implemented / deferred / waived) with each gap citing its relevant REQ and disposition reason. Assert `spec_health` includes `last_spec_review` and `last_pattern_buffer` fields populated with ISO dates. Assert the Pattern Buffer rerun passes all blocking sub-workflows for any gap-audit-implemented changes. Assert any previously-unimplemented Pattern Buffer sub-workflows from §6.6 are now implemented.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-098                                     |
| T84b  | Automated | Spec-driven update workflow: run `scripts/update-server.ts --check` against a stored fingerprint baseline — assert an unchanged spec reports "no update needed" and exits zero without mutation; assert a Minor or Major delta with unchanged fingerprints exits non-zero naming "PENDING UPDATE" (REQ-394); assert a Patch delta with unchanged fingerprints exits zero as exempt. | REQ-098 |
| T84e  | Automated | Publication update evidence: advance a Minor delta whose implementation fingerprints advanced with no reconciliation record and no recorded deferral — assert publication blocks with an update-required notice naming the scoping decision, the changed components, and each changed REQ without a disposition, and the stored baseline is unchanged. Re-run with a complete record (a coverage register plus an operator dispositions table where derivation cannot justify a row) — assert publication proceeds and the delta record carries exactly one disposition per changed REQ. Record a dated `Update-deferred` bullet in DECISIONS.md instead — assert publication proceeds and the Spec Update entry carries the fingerprint-delta line. Assert a REQ removed by the delta is dispositioned waived, and an incomplete record never advances the baseline. | REQ-394a |
| T86   | Manual   | Confidence-floor acknowledgment: induce or simulate a sub-80% confidence build (Light tier sub-85%, Standard sub-80%, Heavy sub-75%, Huge sub-70%). Assert DECISIONS.md (5) contains the operator-approval field with the adjusted threshold and justification. Assert the build does not proceed past the convergence loop without the approval. Provide approval — assert the build proceeds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-099                                     |
| T87   | Automated | Performance benchmark: measure cold-start time and query latency per REQ-100. Assert measured cold-start ≤ tier threshold. Assert individual per-category latencies recorded in DECISIONS.md (4). Assert measurements recorded in DECISIONS.md (4) and `spec_health`. | REQ-100 |
| T88   | Automated | Atomic writes: create a Novel, trigger a mutation, assert `<slug>.json.bak` exists alongside `<slug>.json`. Corrupt the primary file — assert server emits stderr warning and loads from backup or reports corruption in `spec_health`. Assert `manage_novel (action: end)` removes both the primary and backup files.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-092                                     |
| T89   | Manual   | Assumption audit trail: invoke the `assumption_audit` prompt against the current spec revision. Assert DECISIONS.md (4) contains at least one challenged assumption per category (technology, AI-as-builder, extraction, MCP, state, verification, build process, runtime, spec process). For a spec revision, assert a diff-only audit covering changed assumptions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-101                                     |
| T90   | Manual   | Complex fixture verification workflow: build a server from the Appendix N fixture, replay the N.3 transcript. Assert all behavioral contracts (Appendix O) hold: status prefixes, dice transparency, roll values per N.4 witness table, combat turn resolution, condition lifecycle, countdown auto-decrement, manage_context (action: recap), undo correctness, and badge enforcement. Required for rulesets at REQ-100 tiers Standard, Heavy, Huge (≥100 indexed items).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-001, REQ-032, REQ-041, REQ-043, REQ-072, REQ-073, REQ-050                                   |
| T91   | Manual   | Appendix O spot-check: invoke one tool from each behavioral contract category (O.1–O.8 and O.13) on the running server and assert the output shape matches the category's documented contract. This is a lightweight cross-check — the individual behaviors are verified by automated tests; this confirms the output contracts are mutually consistent.                                                                                                                                                                                                                                                                                                                                                                                    | REQ-001, REQ-012, REQ-043, REQ-041, REQ-032                                   |
| T92   | Automated | Alternative tech stack: build a server in a non-TypeScript language. Assert all verification workflows pass and the full Pattern Buffer passes. Assert alternative stack recorded with justification in DECISIONS.md (2). Waived if the builder uses only TypeScript.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-101 (via §4)                            |
| T93   | Manual   | Source conversion: verify DECISIONS.md (2) records converter and version; (6) records fidelity rate per content type ≥ 90%; (5) records artifact dispositions for all flagged artifacts. Assert `spec_health` includes `conversionFidelity` section with per-content-type rates, overall rate, sample set, unresolved ambiguities, and confidence cap counts. Assert REQ-011 confidence capping for converted sections below threshold. Assert Appendix H.19 (converted table match) passes for sampled tables. When conversion is not selected, T93 is waived.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-102, REQ-011, REQ-025                   |
| T94   | Automated | Synthesis reversion: run manage_synthesis (action: run), verify 7 modules populated. Call `manage_synthesis (action: revert)` — assert every `[supplementary]` item is gone from the synthesis resources (`synthesis://voice_examples`, `synthesis://briefing_order`, `synthesis://action_patterns`, `synthesis://adventure_advice`) while `[ruleset]`/`[vendor]` Ruleset Wisdom survives unchanged; `lore://templates` returns only Novel-scoped and Ruleset Wisdom entries, synthesis state removed, mechanical fields unchanged, `[ruleset]` content unchanged, DECISIONS.md synthesis evidence retained, GM-configured briefing_order and action_patterns_enabled survive reversion unchanged. Re-run manage_synthesis (action: run) — assert repopulation succeeds. Player badge attempt returns `[FORBIDDEN]`. Assert synthesis briefing_order tokens are a subset of `spec_health.section_tokens`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | REQ-103, REQ-080, REQ-185                            |
| T95   | Automated | LOW-confidence tagging: run manage_synthesis (action: run) with LOW items present. Inspect `badge_briefing` and synthesis resources — assert every LOW-confidence item carries `[LOW]` tag distinct from `[supplementary]`. Assert LOW items appear after HIGH/MEDIUM items within their module section. Assert HIGH/MEDIUM items do not carry `[LOW]` tag.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-080                                     |
| T96   | Automated | Action pattern inertness: run manage_synthesis (action: run). Assert `run_command (action: suggest, intent)` does not return synthesis-derived patterns while the action pattern toggle (REQ-115) is disabled. Activate patterns via `manage_synthesis (action: toggle_action)` — assert patterns appear in results for matching intents. Deactivate via `manage_synthesis (action: toggle_action)` — assert patterns excluded again. GM-only tool patterns excluded from Player results whether activated or not. Player badge attempt on `manage_synthesis (action: toggle_action)` returns `[ERROR] [FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                      | REQ-084                                     |
| T97   | Automated | Synthesis collected_at: run manage_synthesis (action: run). Inspect every item in all seven output modules — assert `collected_at` is present, non-empty, valid ISO 8601, and within ±1 minute of current time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | REQ-080                                     |
| T98   | Automated | Novel switching: create two Novels (A and B) with distinct state. Switch from A to B via `manage_novel (action: switch)` — assert B's state restored independently. Switch back to A — assert A's state unchanged. Assert `manage_novel (action: switch)` with non-existent slug returns `[STATE_CONFLICT]`. Assert switching to ended Novel returns `[STATE_CONFLICT]`. Assert two concurrent connections observe the same active Novel. Verify badge state restores per Novel on switch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | REQ-095, REQ-088, REQ-055                   |
| T99   | Automated | Novel metadata synthesis: create a Novel with entities, play through 3 sessions with distinct `TTRPG_SESSION_ID` values, run combat rounds. Assert `spec_health` and `badge_briefing` report session count, cumulative play time, last-active scene anchor, current combat round, and total combat rounds played. Assert metadata appears under the `novel` section token in `badge_briefing`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | REQ-093                                     |
| T100  | Automated | Novel interchange: create a populated Novel with entities, NPCs, scene, countdowns, lore, and combat state. Export as JSON — assert output matches Appendix Q schema. Assert exported audit_log contains all entries with full structure per REQ-040 entry format (not a truncated preview). Import as `dry-run` — assert preview and no side effects. Import as `replace` — assert state matches exported data. Import as `merge` — assert entities and NPCs added, duplicates skipped. Verify round-trip: export → import → export produces identical output. Player badge attempts return `[FORBIDDEN]`. Assert the exported novel carries neither undo stack and still carries the world, NPC mind, GM context, and social cast (REQ-096n). | REQ-096, REQ-096n, REQ-032, REQ-040, REQ-168 |
| T101  | Automated | Novel health: populate a Novel to near-limit thresholds (NPCs, lore entries, snapshots, file size approaching 4 MB). Assert `spec_health` reports warnings for each threshold and `healthy` reports false. Remove items to clear thresholds — assert `healthy` reports true. Assert Player badge sees entity-level health only; GM sees all.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-097, REQ-032                            |
| T102  | Automated | Synthesis staleness: populate synthesis with `collected_at` timestamps past `TTRPG_SYNTHESIS_STALE_DAYS`. Assert `[stale]` flag in `spec_health` for inactive items. Assert stale items excluded from synthesis resource surfaces. Activate one stale item — assert flag cleared. Re-run manage_synthesis (action: run) — assert all timestamps refreshed and stale flags removed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-080                                     |
| T103  | Automated | Character creation undo: create a character via step-by-step workflow and via quick mode. Call `manage_history (action: undo)` after each — assert roster returns to pre-creation state and the entity is no longer accessible. Assert undo blocked during pending `[NEED_INPUT]`. Assert empty undo stack returns `[STATE_CONFLICT]`.                                                                                                                                                                                                                                                                                                                                                                                                                                       | REQ-041, REQ-104                            |
| T104  | Automated | Spec resource: call `resources/read` on `spec://build` — assert full spec text returned as Markdown. Assert `spec://build` appears in `resources/list`. Switch to Player badge — assert `[FORBIDDEN]`. Compare embedded copy against the builder's copy — assert content hash matches DECISIONS.md (1).                                                                                                                                                                                                                                                                                                                                                                                          . Assert `spec://build` is absent from the Player `resources/list` while the Game Master list keeps it (REQ-032c). | REQ-105, REQ-032, REQ-032c |
| T105  | Automated | Spec repository URL: assert `spec_health` output contains `spec_repo_url` field matching the intake value from DECISIONS.md. Assert `intro` prompt includes the URL. Assert URL is present for both Game Master and Player badges. Modify the URL in DECISIONS.md, rebuild — assert new URL reflected in both surfaces.                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-106                                     |
| T106  | Automated | Version coordination: assert `spec_health` output contains `spec_version` field matching the version in DECISIONS.md §2 Pinned Versions. Assert `spec_version` is a CalVer date-stamp (YYYY.MM.DD format). Assert the version matches the root `package.json` version. Modify the spec version in DECISIONS.md without changing other state — assert `spec_health` reports the new version. Assert Player badge sees the field with no elevation of privilege. Upload a spec with the same version as the server — assert gap audit reports "current" and exits without mutation.                                                                                                                                                                                                                                                                                                                                                                                              | REQ-107, REQ-098                            |
| T107  | Automated | Pattern Buffer traceability: after a full Pattern Buffer run, assert DECISIONS.md (6) contains a sub-workflow-to-REQ mapping covering every REQ in §5.5 (Badges and Access), §5.6 (State, Lifecycle, Entities, and Adventure Content), §5.7 (Determinism, Safety, and Performance), and REQ-002 (Error taxonomy). Assert each covered REQ maps to at least one sub-workflow. Assert no sub-workflow maps to a REQ outside the covered sections. Add a stub REQ to §5.5 and rebuild via spec-driven update (REQ-098) — assert a gap finding is logged in DECISIONS.md (5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-108                                     |
| T108 | Automated | Badge precedence: activate GM badge in Novel A, set `TTRPG_BADGE=player`, resume Novel A — assert GM badge active (Novel persisted state wins). Create Novel B without activating badge, resume B with `TTRPG_BADGE=player` — assert player badge active (env var applied to Novel with no persisted badge, and reported in the resume notice as "Player badge active."). `manage_novel (action: switch, B)` → `manage_novel (action: switch, A)` — assert each Novel restores its own persisted badge independently. | REQ-055a, REQ-055b |
| T109  | Automated | Badge briefing mandatory groups: create a Novel populated for every REQ-109 group with a writable source (entity, NPC, countdown, triggered lore, scene state, narrative directive, active adventure content, combat state) and invoke `badge_briefing` as GM under `TTRPG_AI_ROLE=game_master` — assert each group's rendered anchor is present (Party, Combat, NPCs (depth), Lore, Adventure, Point of view, Who They Are, Personality, Narrative directive, Player signals, Novel Setup, Autonomy, Story beats, Available Actions). Assert every rendered `###` heading is a known section (no unreviewed section drift). Invoke as Player — assert the Player-visible groups are present and the GM-only groups (Autonomy, GM State, Player signals) are absent. End combat — assert the combat group is omitted; remove entities — assert the party group is omitted; clear scene state — assert the scene header line is absent. Assert the decision-critical groups render in this relative order and before every supplementary group: scene state, point of view, entities, narrative threads, combat state, NPCs, triggered lore, campaign memory, subjective memory, knowledge state, state persistence, state_ledger, world in motion, available actions, story journal. Under the Player badge, assert the relative order holds among the sections the Player renders. | REQ-109, REQ-032 |
| T110  | Automated | Combat state lifecycle: create a Novel with 2 entities (equal initiative), 1 NPC, 1 danger. Call `manage_combat (action: init)` — assert turn order follows entity > NPC > danger then alphabetical by name. Assert `badge_briefing` (GM) includes combat state group (round, turn order, current participant). Advance combat through one full round — assert briefing reflects updated round and current participant. End combat — assert briefing omits combat group, `spec_health` reports total combat rounds incremented by rounds played. Switch to Player badge — assert combat state group visible (entity turn positions only). | REQ-043, REQ-093, REQ-109, REQ-032         |
| T111 | Automated | RNG seed isolation: per-call seed override does not advance session PRNG position — after override, the next session-seeded draw matches the sequence the session would have produced without the override. Assert the d6 and d20 witness values from Appendix B.4 column 2 reproduce exactly under the LCG formula. Assert `manage_character (action: create, stat_method="roll_4d6", seed="42")` produces identical stat arrays on two separate server restarts and does not advance the session PRNG position. Assert two restarts without `TTRPG_SEED` produce identical event sequences for identical tool-call sequences. | REQ-050, REQ-050c |
| T112  | Automated | Scene history: call `manage_scene (action: set, "forest clearing")`, then `manage_scene (action: set, "dark cavern")`. Assert `scene://current` returns the most recent. Call `resources/read` on `scene://history` — assert all timestamped entries returned in chronological order with descriptions. Assert Player badge sees only non-GM-specific scene descriptions.                                                                                                                                                                                                                                                    | REQ-076, REQ-032                            |
| T113  | Automated | Tool surface consolidation: invoke `tools/list` and assert no two registered tools share an identical parameter schema differentiated only by a category enum. For each canonical content category, assert the lookup mechanism returns equivalent output shapes. When the builder determines categories share a retrieval pattern, assert they are exposed as a single parameterized tool whose parameter description documents the valid categories.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | REQ-110                                     |
| T114  | Automated | Search result quality: search for a term appearing in multiple sections with different relevance — assert the most relevant section appears first. Search for a term with many matches beyond the display limit — assert suppressed-result count appears. Search for a single-match term — assert match context includes surrounding text, not just the anchor link. Search for a term that does not appear — assert zero results with no suppressed-result count.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-111                                     |
| T115  | Automated | Cross-reference discovery: lookup a spell that references a condition (e.g., a spell that applies Blinded) — assert result includes a pointer to the condition's anchor and a one-line description of the relationship. Lookup a monster that references a spell — assert pointer to spell. Lookup a ruleset entry with no cross-references — assert no pointer section appears. Assert pointers are index references, not inline full recursive expansions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | REQ-112                                     |
| T116  | Automated | Result count reporting: search for a term with exactly 3 matches and a display or segment limit of 1 — assert output reports returned count of 1 and total count of 3. Search with a segment size larger than the match count — assert returned equals total. Call a tool that returns a collection — assert both returned and total counts appear in the output.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | REQ-113                                     |
| T117  | Automated | Suggestion coverage: assert RULESET_MODEL.md contains a curated intent set with derivation citations spanning all ruleset-defined action categories identified during discovery. For each intent in the set, assert `run_command (action: suggest, intent)` returns at least one matching registered tool. Assert the coverage percentage (matching intents ÷ total curated set) is recorded in RULESET_MODEL.md. Assert coverage below 80% produces a DECISIONS.md (5) finding that names the uncovered categories.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | REQ-114                                     |
| T118  | Automated | Help category override: as GM, reassign a tool from its builder-assigned category to a user-defined category via the Novel-scoped mapping. Call `manage_diagnostics (action: category)` — assert tool appears under the user-defined category and is absent from the builder-assigned category. Reset mapping to empty — assert builder-assigned categories restored. Switch to Player badge — assert builder-assigned categories appear unchanged. Attempt reassignment of an unknown tool name — assert `[ERROR] [NOT_FOUND]` with valid tool names enumerated. Player badge attempt to modify mapping returns `[ERROR] [FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-067, REQ-032                            |
| T119  | Automated | Action pattern toggle: novel has active synthesis patterns. Call `run_command (action: suggest)` with a pattern-matching intent — assert patterns absent. Call `manage_synthesis (action: toggle_action)` — assert "enabled" in response. Call `run_command (action: suggest)` with the same intent — assert patterns appear. Call `manage_synthesis (action: toggle_action)` — assert "disabled." Call `run_command (action: suggest)` — assert patterns absent again. Player badge attempt on `manage_synthesis (action: toggle_action)` returns `[FORBIDDEN]`. No novel active — assert `[STATE_CONFLICT]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-115, REQ-084, REQ-032                   |
| T120  | Automated | Suggestion precision: call `run_command (action: suggest, "I want to convince the guard")` — assert at least one result maps to a social-resolution tool, not a combat or lookup tool. Call `run_command (action: suggest, "strike a bargain")` — assert results exclude weapon-attack tools. Call with a combat intent while combat is active — assert combat tools appear and scene-type filtering excludes non-combat tools from the top results. Call with intent matching no plausible tool ("I want to become a sandwich") — assert empty list.                                                                                                                                                                                                                                                                                                                                                                                                   | REQ-084                                     |
| T121  | Automated | Redo: create Novel with entity. Apply condition → undo → assert condition removed → redo → assert condition restored. Undo twice then redo once → assert one step restored, one still undone. Redo on empty redo stack → `[STATE_CONFLICT]`. Mutate after undo → assert redo stack cleared and new undo target created. Redo blocked during pending `[NEED_INPUT]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | REQ-116, REQ-041                            |
| T122  | Automated | Retention: create Novel with state, end Novel confirming "yes." Assert primary `.json` and `.json.bak` moved to `.holonovel-state/novels/.trash/`. Assert `manage_novel (action: list)` excludes the slug. Assert `manage_novel (action: resume, slug)` returns `[STATE_CONFLICT]`. Set `TTRPG_NOVEL_RETENTION_DAYS=0`, restart — assert trash files retained. Set `TTRPG_NOVEL_RETENTION_DAYS=1`, restart — assert files older than 1 day removed, recent files retained.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-117, REQ-088                            |
| T123  | Automated | Prompt length budget: populate a Novel with the maximum expected NPCs, lore entries, countdowns, and entities (per REQ-097 default thresholds). Invoke `badge_briefing` — assert output length does not exceed the configured budget; assert truncated sections carry `[truncated]` markers with resource URI pointers; assert section headers and required contract elements (intro pointer, `manage_character (action: signal)` directives) are preserved untruncated. Invoke `session_zero` — assert output within budget. Invoke `novel_setup` with a full roster and indexed adventures — assert output within budget. Modify the budget config to a lower value, restart — assert truncation activates at the new threshold.                                                                                                                                                                                                                                                                                                                                                                                                                                           | REQ-118                                     |
| T124  | Automated | Session zero content: invoke the `session_zero` prompt on a running server. Assert the output contains all eight sections in order: welcome, per-signal explanations (tone, difficulty, pace, focus, boundary), character introductions (three example descriptions at increasing detail), character creation (ruleset's choice categories in plain English), adventure confirmation, narrative capabilities (no tool names, plaintext examples), quick-start guide, post-session. Assert per-signal explanations include three to five named tuning options with narrative paragraphs. Assert the narrative capabilities section contains zero tool names. Assert the `intro` prompt output directs to `session_zero` as a recommended next action. | REQ-078, REQ-063 |
| T125  | Automated | Synthesis rebuild survival: create Novel, populate synthesis across all seven modules. Restart server — assert synthesis restored unchanged. Rebuild with same ruleset — assert synthesis preserved, all items still tagged `[supplementary]`. Change ruleset hash, rebuild, resume — assert `spec_health` reports fingerprint mismatch with synthesis retained from prior build. Run Build + Synthesize against new hash — assert new synthesis manifest generated, old synthesis replaced. Delete state directory, rebuild without synthesis — assert no synthesis present. Build + Synthesize with matching fingerprint — assert no-op with synthesized state unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | REQ-080, REQ-103, REQ-092, REQ-065 |
| T126  | Automated | NPC stat block reference: call `lookup_monster("goblin")`, capture its stats. Call `manage_npc (action: create, "Goblin Scout", reference="goblin")` — assert NPC created with stats matching the goblin entry. Call `manage_npc (action: create, "Goblin Chief", reference="goblin", hp=21)` — assert HP overridden to 21, other stats from reference. Call `manage_npc (action: create, "Fake", reference="nonexistent")` — assert `[ERROR] [NOT_FOUND]` with valid reference names enumerated. Call `manage_npc (action: create)` with a reference entry carrying a field not in the builder-determined stat surface — assert the extra field is included in the NPC's stat block and resource URI output. Assert reference parameter is optional — calling without reference succeeds.                                                                                                                                                                                                     | REQ-119                                     |
| T127  | Automated | NPC rendering: create NPC with stat fields and narrative fields (per REQ-075, REQ-122). Call `manage_character (action: sheet, npc_id)` — assert output contains NPC name, populated stat fields, conditions, and narrative fields in ruleset baseline format. Call with a non-existent ID — assert `[ERROR] [NOT_FOUND]`. Switch to Player badge — assert stat fields visible, GM-only narrative fields hidden. Verify output format matches entity `manage_character (action: sheet)` format.                                                                                                                                                                                                                                                  | REQ-120, REQ-032                            |
| T128  | Automated | NPC resource URIs: create NPC, assert `npc://<id>` resource returns full stat block and narrative fields. Assert `npcs://` resource lists all active NPCs with name, disposition, location. Assert resources re-registered on `manage_novel (action: switch)`. Assert resources removed after `manage_novel (action: end)`. Switch to Player badge — assert `npc://<id>` returns summary fields only, `npcs://` returns summary list.                                                                                                                                                                                                                                                      | REQ-121, REQ-032                            |
| T129  | Automated | NPC narrative fields: create NPC. Call `manage_character (action: personality, npc_id, description, voice, background, goals)` — assert fields set and surfaced in `badge_briefing` and at `npc://<id>/personality`. Call `manage_character (action: voice, npc_id, [...])` — assert examples set. Verify NPC narrative fields are Novel-scoped — `manage_novel (action: end)` removes them, no roster backing. Assert Player badge attempt on `manage_character (action: personality)` for NPC returns `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                            | REQ-122, REQ-075, REQ-032                   |
| T191  | Automated | NPC description field: call `manage_npc (action: create, "Guard", description="Tall")` then `manage_character (action: personality, npc_id, {description: "Suspicious"})` — assert the NPC's description reads "Suspicious" at `npc://<id>`, `manage_character (action: sheet)`, and `npc://<id>/personality`. Call `manage_npc (action: create, "Merchant")` (no description) then `manage_character (action: personality, npc_id, {description: "Cheerful"})` — assert description is "Cheerful" at all three surfaces.                                                                                                                                                                                                                                                                                                                 | REQ-156                                     |
| T192  | Automated | Combat determinism: start a fresh server with `TTRPG_SEED=7`. Call `manage_combat (action: init)` with one danger and `seed="42"` — assert danger initiative d20 face matches Appendix B.4 seed-42 column at position 1 (value 6). Call `roll_save("dexterity")` without a seed — assert the d20 face matches the session sequence (seed-7 B.4 column). Call `manage_combat (action: init)` with two dangers and `seed="42"` — assert d20 faces match positions 1 and 2 of the B.4 seed-42 column. Call `manage_combat (action: init)` with one danger and no seed — assert the d20 face matches the next position in the seed-7 session sequence (after the roll_save draw). | REQ-157                                     |
| T193  | Manual   | Independent verification: execute the verifier prompt (§10) against a completed build. Assert the verifier can complete Phase 1 (cold start, G0a, G0b, G2–G8, smoke session, waiver audit, T29, H1–H18, artifact diet, adversarial Pattern Buffer) without builder assistance. Assert the report produces a VERIFIED or VERIFIED WITH FINDINGS verdict.                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-158                                     |
| T194  | Automated | Synthesis briefing integration: after synthesizing a Novel, invoke `badge_briefing` as GM — assert supplementary guidance items appear tagged `[supplementary]` with source URLs. Assert synthesis-sourced voice examples appear under entity personality with `[supplementary]` tag. Switch to Player badge — assert game_master-scoped synthesis items are absent. Call `manage_synthesis (action: revert)` — assert all synthesis content absent from all badge briefing views.                                                                                                                       | REQ-159, REQ-080                            |
| T195  | Automated | Synthesis health reporting: after synthesizing a Novel, invoke `manage_diagnostics (action: health)` — assert `synthesis_active: true`, per-module counts matching the manifest, non-empty fingerprint. Call `manage_synthesis (action: revert)` — assert `synthesis_active: false` and `module_counts` contains all seven module names (`voice_examples`, `briefing_order`, `lore_templates`, `action_patterns`, `supplementary_guidance`, `adventure_advice`, `narrative_voices`) each with value zero. Populate stale items past `TTRPG_SYNTHESIS_STALE_DAYS` — assert `stale_count` increments and `[stale]` flag. Activate a lore template via `manage_lore (action: set)` — assert `activated_count` increments.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | REQ-160, REQ-025                            |
| T196  | Automated | Intake workflow contract: attempt a build without recording intake answers in DECISIONS.md (1) — assert the process-compliance convergence metric fails. Run a non-interactive build with network detected — assert Q0 defaults to `build + synthesis` and the probe result is recorded in DECISIONS.md (1). Run a non-interactive build offline — assert Q0 defaults to `build` only. Re-run a build selecting an additional workflow — assert only new workflow questions are re-asked.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-161                                     |
| T197  | Automated | Build-mode profiles: run a production build — assert assumption audit (T89), auditor pre-flight, and cross-model audit results are recorded in DECISIONS.md. Run a quick-build build — assert a `quick-build` annotation in DECISIONS.md (6) listing skipped rituals. Assert the Pattern Buffer passes for both modes. Run a quick-build build without the annotation — assert the process-compliance metric fails.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-162                                     |
| T198  | Automated | Client config verification: write a client config entry with `workdir` key targeting a client whose documented schema expects `cwd` — assert the builder produces an F6 defect and blocks the build. After correction — assert the initialize handshake succeeds with matching `serverInfo.name`. Write a valid config entry — assert no F6 defect, handshake passes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-163, H11                                |
| T199  | Automated | Viability pre-check: provide a ruleset with 15 mechanical sections out of 60 total sections (25%) — assert the builder warns with density percentage and the operator-decision prompt. Record the operator's "proceed" decision — assert the count and decision appear in DECISIONS.md (4). Provide a ruleset with 25/60 (42%) — assert the build proceeds without warning and the count is recorded in DECISIONS.md (4).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-164                                     |
| T200  | Automated | Entity ownership for personality gating: create an entity as Player via `manage_character (action: create)` — assert `manage_character (action: personality)` succeeds on that entity. Create an entity as GM — assert the Player can still call `manage_character (action: personality)` on it (ownership non-exclusive). A Player who has never created any entity can call `manage_character (action: personality)` on an entity imported by the GM.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | REQ-165, REQ-077                            |
| T201  | Automated | Personality briefing rendering: set `voice: "gruff"` and `goals: "find the relic"` on an entity via `manage_character (action: personality)`. Assert `badge_briefing` renders both fields under the entity's name and `description`/`background` are absent. Create an entity with no personality — assert absent from the personality group. Create an NPC with narrative fields — assert NPC personality renders alongside entity personality with an NPC marker. Assert the group renders the empty-state marker when no entities have personality data.                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-166, REQ-109                            |
| T202  | Automated | Personality resource URIs: set personality fields on an entity — assert `entity://<id>/personality` returns populated fields only, unset fields absent. Assert `npc://<id>/personality` follows same contract when NPC personality is set. Assert synthesis-sourced voice_examples carry `source: "synthesis"` and `source_url`. Switch to Player badge — assert personality fields visible for all entities per REQ-032.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | REQ-167, REQ-126                            |
| T203  | Automated | Audit resource: create a Novel, perform several mutations. Assert `resources/read` on `audit://novel` returns all audit entries in append order with chained hashes. Assert Player badge sees only own-entity and own-badge entries. Assert forbidden-call entries carry `[BOUNDARY_VIOLATION]` prefix. Assert state query tool calls are absent from the resource. Assert no-Novel access returns `[ERROR] [STATE_CONFLICT]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-168, REQ-040, REQ-133                   |
| T204  | Automated | Audit chain integrity reporting: create a Novel with 5 valid audit entries — assert `spec_health.audit_chain` reports `valid: true, entries: 5` with `first_broken_index` absent. Tamper with entry 2's hash in the on-disk state — assert `valid: false, first_broken_index: 2`. Assert the field is absent when no Novel is active. Assert a Novel with zero entries reports `valid: true, entries: 0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-169, REQ-025                            |
| T205  | Automated | Section token documentation: read DECISIONS.md from the handoff directory — assert it contains a section-token-to-group mapping table citing REQ-109 group names. Invoke `manage_context (action: briefing_order)` with an unknown token — assert `[ERROR] [INVALID_INPUT]` with valid tokens enumerated. Assert every token in the DECISIONS.md mapping appears in the runtime `[INVALID_INPUT]` error enumeration.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | REQ-082, REQ-109                            |
| T210  | Automated | Roll transparency output shape: invoke roll_save, roll_skill_check, roll_weapon_attack, roll_weapon_damage, and resolve_mechanic (action: roll) (ruleset-permitting) with deterministic seeds. Assert every roll result contains: `[OK] Total:` header with total and outcome, `Dice:` line with notation and individual faces in brackets, `Modifiers:` line with per-source signed contributions (not a bare aggregate), and `Outcome:` line with prose description. For advantage/disadvantage rolls, assert all rolled faces appear with used/discarded distinction. Assert result band appears when the ruleset defines one (e.g., natural 20). | REQ-003 |
| T211  | Automated | Connection counter: set a player signal, restart the server — assert the signal shows "set 1 connection ago" in `badge_briefing`. Set another signal, restart — assert the first shows "set 2 connections ago" and the second shows "set 1 connection ago." Remove and re-set a signal in the same connection — assert it shows "set this connection." Assert a pre-existing Novel from a build without connection counter support displays "unknown" for the age field. Assert the counter is visible in `novel://current` metadata.                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-173, REQ-069, REQ-128                   |
| T212  | Automated | Session recap entity status: create entities at full HP, at 0 HP, and with the ruleset-declared `death_condition` (ruleset model field) applied. Assert `manage_context (action: recap)` reports entity status as "alive" when HP > 0, "unconscious" at HP = 0, "dead" when the ruleset death condition is active. For a ruleset without a death condition, assert statuses are "alive" and "incapacitated."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | REQ-072                                     |
| T213  | Automated | Significant-roll criterion: run 2 saving throws, 3 weapon attacks, 2 table rolls, 1 untargeted skill check, and 1 `resolve_mechanic (action: fate_roll)` with a difficulty. Assert `manage_context (action: recap)` includes 7 significant rolls (2 saves + 3 attacks + 1 skill check + 1 fate roll) and excludes 2 table rolls. Assert roll ordering is chronological. Assert each entry has tool name, entity_id, die faces, and outcome summary.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | REQ-174, REQ-072                            |
| T214  | Automated | Confrontation summary: run manage_combat (action: init) → manage_combat (action: advance) (2 rounds) → manage_combat (action: end, outcome="goblins routed"). Call `manage_context (action: recap)` — assert `confrontations_completed` has one entry with participants, round count = 2 (the `rounds_played` value recorded on the end entry), outcome = "goblins routed", and `confrontation_pending` is null. Run a second manage_combat (action: init) (no manage_combat (action: end)) — assert `confrontations_completed` still has one entry and `confrontation_pending` is non-null with participants, round, and turn_position.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | REQ-175, REQ-072                            |
| T215  | Automated | Session recap structured output: invoke `manage_context (action: recap)` on a populated Novel. Assert all 15 named fields are present (timespan_start, timespan_end, entities, confrontations_completed, confrontation_pending, scene, scene_type, lore_entries, narrative_directive, scene_transitions, roster_changes, condition_changes, significant_rolls, total_combat_rounds, story_entries). Assert `timespan_start` and `timespan_end` are ISO 8601 strings or null. Assert `entities` array entries have `name`, `hp`, `max_hp`, `conditions`, and `status` fields. Assert `total_combat_rounds` is an integer. Assert no unlabeled narrative prose surrounds the structured fields.                                                                                                                                                                                                                                                                                                                                                                                        | REQ-072                                     |
| T216  | Automated | Entity removal: import two entities into a Novel — assert `manage_character (action: remove, "character_02")` removes the entity from `entities://` and `party://current`. Assert the roster baseline is unchanged and re-importing the same roster ID creates a fresh copy. Assert Player badge returns `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | REQ-176, REQ-074                            |
| T217  | Automated | Roster entity removal: create a roster character, import it into a Novel. Call `manage_character (action: roster_remove, roster_id)` — assert entry removed from `roster://`. Assert the Novel entity copy survives independently. Call with nonexistent roster ID — assert `[NOT_FOUND]` with valid IDs enumerated. Assert Player badge returns `[FORBIDDEN]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | REQ-177                                     |
| T218  | Automated | Entity cardinality: set `TTRPG_MAX_ENTITIES=1`, import two entities — assert second returns `[STATE_CONFLICT]` with group name and counts. Set `TTRPG_MAX_ENTITIES=0` — assert `manage_character (action: import)` fails with `[STATE_CONFLICT]`. Set `TTRPG_MAX_ROSTER_ENTITIES=1`, create two characters — assert second returns `[STATE_CONFLICT]` before state mutation. Assert `spec_health` reports entity count, maximum, overflow flag, and 80% warning.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | REQ-129, REQ-074                            |
| T219  | Automated | Roster listing: create three roster characters. Assert `manage_character (action: roster_list)` returns all with ID, name, race, class, level. Assert `roster://character_01` returns full data including personality fields. Clear roster — assert returns empty-state marker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | REQ-178, REQ-089                            |
| T220  | Automated | Duplicate import guard: import roster character "Thorn" into Novel A. Call `manage_character (action: import)` for the same roster ID into Novel A again — assert `[STATE_CONFLICT]` naming existing entity. Import "Thorn" into Novel B — assert success.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | REQ-074                                     |
| T206  | Automated | Load adventure error contract: call `manage_adventure (action: load, "nonexistent-slug")` — assert `[ERROR] [NOT_FOUND]` with available adventure slugs enumerated in the error value. Assert the builder records the validation mechanism in DECISIONS.md. Call `manage_adventure (action: load, "tomb-of-horrors")` with a valid slug — assert the adventure activates normally.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | REQ-079                                     |
| T207  | Automated | Adventure discovery surface: after building with indexed adventures, assert `spec_health.indexed_adventures` lists slugs and content hashes. Assert `resources/read` on `adventures://` returns the complete list with titles and badge-filtered hooks. Switch to Player badge — assert only Player-visible adventure hooks appear.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-170, REQ-079                            |
| T208  | Automated | Adventure content validation: build with a malformed adventure (missing `## Overview` heading). Assert `spec_health` reports `[malformed-adventure]` with slug and failure reason. Assert partially indexed adventures serve conforming sections at `adventure://<slug>/<anchor>`. Assert skipped adventures are absent from all surfaces.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | REQ-171                                     |
| T209  | Automated | Adventure content drift detection: modify an indexed adventure file after build, restart the server. Assert `spec_health` reports `[adventure-drift]` for the modified slug with detection timestamp. Assert stderr carries a matching warning. Assert drift detection does not block startup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | REQ-172, REQ-079                            |
| T130  | Manual    | Builder-defined NPC stat fields: build server for a ruleset with stat-block conventions. Assert `manage_npc (action: create)` exposes stat fields matching that ruleset's stat-block schema (not hardcoded ac/hp/speed). Build with a ruleset that has no NPC stat conventions — assert NPC surface exposes only narrative fields. Assert all stat fields are optional. Assert `name` is the only required field.                                                                                                                                                                                                                                                                                              | REQ-123, REQ-075                            |
| T131  | Automated | NPC damage resolution: create a ruleset-backed NPC with ac and hp. Initiate combat with NPC as participant. Call `manage_combat (action: advance)` through NPC's turn — assert turn resolves. Call `manage_combat (action: damage)` with NPC as target — assert damage resolved against ruleset's damage model (HP, wounds, or loss-of-effectiveness metric), result transparent per REQ-003. Reduce NPC to zero health threshold — assert incapacitation condition applied per ruleset convention. Assert damage against NPC is audited and snapshot-able. Call `manage_combat (action: damage)` with unknown NPC ID — assert `[ERROR] [NOT_FOUND]`.                                                                                                                                                                                                     | REQ-124, REQ-043, REQ-003                   |
| T132  | Automated | Scene history cap: call `manage_scene (action: set)` N+1 times (N = configured max). Assert `scene://history` returns exactly N entries (most recent). Assert output includes count of suppressed entries and `[truncated]` marker. Assert audit log contains all N+1 entries.                                                                                                                                                                                                                                                                                                                                                                                                                                                  | REQ-076                                     |
| T133  | Automated | Structured scene fields: set scene state with description, location, time_of_day, atmosphere. Assert all fields appear in `scene://current` and `badge_briefing`. Set scene state with only description — assert optional fields empty or absent. Attempt `manage_scene (action: set)` with structured fields as Player badge — assert `[FORBIDDEN]`. Restart — verify fields persist.                                                                                                                                                                                                                                                                           | REQ-076a, REQ-032                            |
| T134  | Automated | Stacked directives: set directive via single string — assert appears as `primary` label. Set directives via array with three labels — assert all three appear grouped in GM `badge_briefing` and absent from Player `badge_briefing`. Set duplicate label — assert replaced. Pass empty array — assert all directives cleared. Player attempt returns `[FORBIDDEN]`. Restart — verify directives persist.                                                                                                                                                                                                                                                                   | REQ-081, REQ-032                            |
| T135  | Automated | Compound scene types: set scene type to `["social", "exploration"]` — assert GM `badge_briefing` orders both social and exploration tools before unmatched tools. Set to single string `"exploration"` — assert backward-compat behavior identical to current spec. Set to `["nonexistent"]` — assert `[ERROR] [NOT_FOUND]` with valid values enumerated. Player attempt returns `[FORBIDDEN]`. Restart — verify type persists.                                                                                                                                                                                                                                 | REQ-087, REQ-032                            |
| T136  | Automated | Scene transition hook: create Novel with scene state "forest". Call `manage_scene (action: set)` with "cave" — assert `[scene-transition]` audit entry with both descriptions. Set narrative countdown with `on_scene_transition=true`, 3 ticks. Call `manage_scene (action: set)` with "castle" — assert countdown decrements to 2. Call `manage_scene (action: set)` with "castle" (same description) — assert no transition (no audit entry, no countdown decrement). Call with `skip_transition_hook=true` — assert no audit entry, no countdown decrement. Player badge reads transitions in `scene://history`. Assert repeated parser `go` movements tick only `on_scene_transition` countdowns and do not record a scene transition.                                                                                                                                       | REQ-125, REQ-073                            |
| T137  | Automated | Scene pacing tick: create Novel — assert scene_tick = 0. Init combat with 2 participants, advance through one full round (wrap back to first) — assert scene_tick = 1. Advance through second full round — assert scene_tick = 2. Call `manage_scene (action: set)` with new description (triggering transition) — assert scene_tick resets to 0. Verify tick visible in GM `badge_briefing`, absent from Player `badge_briefing`.                                                                                                                                                                                                                                                                                          | REQ-076                                     |
| T138  | Automated | Workflow lifecycle: raise `[NEED_INPUT]` via step-by-step character creation. Assert `respond_decision` with whitespace-only variation of the decision text (leading/trailing whitespace, collapsed internal whitespace) is accepted and drains the decision — `manage_history (action: undo)` becomes callable (no longer returns `[STATE_CONFLICT]`). Assert `respond_decision` with non-whitespace difference returns `[ERROR] [NOT_FOUND]` with the canonical text. Assert `respond_decision` with unrecognized option returns `[ERROR] [NOT_FOUND]` enumerating valid options. Assert `respond_decision("cancel")` restores pre-workflow state — no entity in roster, `[workflow-cancelled]` audit entry recorded with decision text, `manage_history (action: undo)` callable. Assert `manage_character (action: create)` without params while workflow is pending returns `[STATE_CONFLICT]`. Assert `manage_history (action: undo)` returns `[STATE_CONFLICT]` during pending workflow. Assert `set_badge` returns `[STATE_CONFLICT]` during pending workflow. Restart server — assert the pending `[NEED_INPUT]` survives and `respond_decision("cancel")` restores pre-workflow state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | REQ-042, REQ-190, REQ-066, REQ-041, REQ-092 |
| T139  | Automated | Countdown lifecycle: set a shared decrement countdown "tension" (3 ticks). Advance twice — assert remaining = 1, still active. Advance again — assert it fires at 0, is removed from active countdowns, leaves an audit log entry, and frees its name slot. Set a shared increment countdown "rally" (0 of 3) — advance three times and assert it fires at 3/3. Set a game-master decrement countdown "patrol" (2 ticks). Switch to Player — assert `badge_briefing` shows "tension" (shared) but not "patrol" (GM-only). Switch to GM — assert both. `manage_countdown (action: remove, "patrol")` — assert removed, no audit expiry. Set "patrol" again — assert new countdown (not reactivated).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | REQ-073, REQ-032                            |
| T140  | Automated | Voice examples rendering: create entity with personality fields and voice_examples. Call `badge_briefing` — assert voice_examples appear alongside personality traits under the entity personality group, with dialogue examples before trait descriptions. Call `manage_character (action: sheet)` — assert voice_examples rendered under Personality section. Set Novel-level override for voice field — assert override voice renders alongside original voice_examples. Verify synthesis-sourced voice_examples carry `[supplementary]` tag in all surfaces. Invoke `entity://<id>/personality` resource — assert rendering contract holds. NPC with personality fields: assert same rendering contract at `npc://<id>/personality`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | REQ-077, REQ-126, REQ-109                   |
| T141  | Manual   | Ruleset-native personality mapping: build server for a ruleset with native personality constructs (e.g., D&D 5e Traits/Ideals/Bonds/Flaws). Assert RULESET_MODEL.md records a mapping from each native construct to a Holonovel personality field. Assert `manage_character (action: personality)` tool description references the ruleset-native construct names. Assert `session_zero` prompt's character introductions and character creation sections use the ruleset-native construct names in plain English (e.g., "describe your character's Traits, Ideals, Bonds, and Flaws"). Build server for a ruleset without native constructs (e.g., Appendix B fixture) — assert tool descriptions use only Holonovel field names and no native construct names.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | REQ-127, REQ-104, REQ-078                   |
| T142  | Automated | Signal lifecycle: set five player signals (pace, difficulty, tone, focus, boundary) with distinct values. Assert all five appear in the audit log. Invoke `badge_briefing` as GM — assert a dedicated player-signals section with all five signals, each showing signal type, value, and age (connection-counter delta per REQ-173). Invoke `badge_briefing` as Player — assert signals absent. Invoke `manage_character (action: signal)` from GM badge — assert `[FORBIDDEN]`. Set `manage_character (action: signal, "pace", "")` — assert pace removed, briefing section reflects removal. Set `manage_character (action: signal, "pace", "new_value")` — assert replaced with refreshed connection counter. Restart server — assert all signals persist and ages advance. End Novel, resume — assert signals restored. | REQ-069, REQ-128, REQ-032, REQ-173        |
| T143  | Automated | Property group cardinality: create 3 NPCs, assert `spec_health` reports current=3/500. Configure `TTRPG_MAX_NPCS=3`, attempt to create a 4th NPC — assert `[ERROR] [STATE_CONFLICT]` with group named and counts reported. Set `TTRPG_MAX_NPCS=0` — assert `manage_npc (action: create)` returns `[STATE_CONFLICT]`. Restore to 500 — assert creation succeeds. Repeat for countdowns (max 3 via `TTRPG_MAX_COUNTDOWNS`) and lore entries (max 3 via `TTRPG_MAX_LORE_ENTRIES`). Assert `spec_health` `overflow` flag true when any group at maximum. | REQ-129                                     |
| T144  | Automated | Synthesis rebuild contract: run manage_synthesis (action: run), activate one lore template and one voice example via Novel-scoped GM tool calls that cause them to appear in tool-observable surfaces. Re-run manage_synthesis (action: run) — assert activated items persist exactly as activated. Verify an inactive synthesis item's content may change (replaced by fresh output). Run `manage_synthesis (action: revert)`, re-run manage_synthesis (action: run) — assert all fresh. Create Novel with synthesis from prior build, change ruleset hash, rebuild with same spec — assert activated items preserved, inactive items replaced. | REQ-130, REQ-080, REQ-103                   |
| T145  | Automated | Novel initialization order: create a Novel with an adventure module (REQ-079), an NPC created from an adventure template reference (REQ-119), a lore entry whose content references the NPC name, and a countdown with `on_scene_transition=true` (REQ-125). Set scene state with text matching the lore trigger. Restart server. Assert `badge_briefing` surfaces content in dependency order: adventure hook before NPC, NPC before lore entry, lore entry active (triggered by scene), countdown with correct ticks. Assert the order is stable across 3 restarts. | REQ-131, REQ-079, REQ-119, REQ-083, REQ-073 |
| T146  | Automated | Adventure generation lifecycle: call `manage_adventure (action: generate, "A haunted space station")` — assert content at `adventure://generated/overview` and `adventure://generated/hook`. Restart server — assert generated adventure preserved. Call `manage_adventure (action: load, "tomb-of-horrors")` — assert indexed and generated adventures coexist in `badge_briefing`, indexed first then generated. Call `manage_adventure (action: generate, "Sunken temple")` — assert old generated content replaced. `manage_novel (action: end)` — assert generated adventure discarded with the Novel, not present on disk in `TTRPG_ADVENTURE` directory. | REQ-132, REQ-079, REQ-090                |
| T147  | Automated | Forbidden-call audit: create a Novel, invoke a GM-only tool under the Player badge — assert `[FORBIDDEN]` audit entry recorded with badge `player`, tool name, arguments, `violation_type: "boundary"` field, and `[BOUNDARY_VIOLATION]` prefix on the output column. Invoke a Player-only tool under the GM badge — assert another `[FORBIDDEN]` audit entry with the same markers. Verify entries visible at `audit://novel` and chained with correct hashes (REQ-040). Verify state queries do not produce audit entries. | REQ-133, REQ-040 |
| T148  | Automated | Minimum Player tool surface: set Player badge, invoke one tool from each Player-guaranteed group (dice-resolution, ruleset lookup, manage_character (action: sheet), run_command (action: suggest), manage_character (action: signal), help, undo, set_badge) — assert all succeed. Invoke a GM-exclusive tool (manage_npc (action: create), manage_combat (action: init), manage_scene (action: set), manage_lore (action: set)) — assert each returns `[FORBIDDEN]`. Switch to Game Master — assert all tools succeed. Verify `tools/list` filtered by each badge matches the DECISIONS.md classification table. | REQ-134, REQ-032 |
| T149  | Automated | Badge briefing size budget: configure a small `TTRPG_MAX_BRIEFING_TOKENS`, invoke `badge_briefing` with populated Novel — assert supplementary sections truncate before decision-critical sections at the same budget threshold; assert badge foundations and intro pointer are never truncated. Configure a very large budget — assert no truncation markers. Verify truncated sections are full (not partial) and each carries a retrieval pointer. | REQ-135, REQ-109 |
| T150  | Automated | Editor-badge briefing: restart with no Novel active, invoke `badge_briefing` — assert setup-oriented message with intro pointer and Novel-creation guidance. Create a Novel, do not set badge, invoke `badge_briefing` — assert active Novel name and guidance to set up the Novel under the Editor badge. Verify no gated content appears in either case. Set badge to Player — assert full Player briefing (in the story mode, not setup mode). | REQ-136, REQ-031 |
| T151  | Automated | Gate classification auditability: build server, inspect DECISIONS.md gate-classification table — assert every registered tool appears in exactly one of {Player-only, GM-only, un-gated}. Assert `tools/list` filtered by Player badge contains exactly the tools classified as Player + un-gated. Assert `tools/list` filtered by GM badge contains exactly the tools classified as GM + un-gated. Assert `set_badge` is classified un-gated and appears in both lists. Assert no tool is classified as both Player-only and GM-only.. Assert the Observer `tools/list` contains only tools with a permitted state-reading action plus `set_badge` (REQ-032c). | REQ-137, REQ-032, REQ-032c |
| T152  | Automated | Prompt health reporting: invoke `manage_diagnostics (action: health)` — assert every registered prompt appears in a `prompt_health` section with name, presence, length, budget, budget-compliance flag, and stale-references list. Vary the name a prompt references — assert a prompt naming an unregistered tool lists that name and a prompt naming a registered tool lists none. | REQ-138 |
| T153  | Automated | Resource URI completeness: invoke `manage_diagnostics (action: health)` — assert a `resource_uris` section lists every REQ-022 URI template with presence (present/absent), registration name, and MIME type. Register a new resource — assert its URI appears as `present` immediately. Declare a resource whose registration is skipped — assert it reports `absent`; remove its package — assert the entries leave the report. | REQ-139 |
| T154  | Automated | Gap audit comparison surface: invoke `manage_diagnostics (action: health)` — assert a `gap_audit` section is present containing a delta summary (spec_version comparison), tool-catalog comparison (per-category presence), resource-map comparison, prompt-list comparison, and badge-gating summary. Assert the section is absent when build is not complete. | REQ-025 |
| T155  | Automated | run_workflow derivation source: invoke `prompts/get` on `run_workflow` — assert intent-to-tool mapping uses registered tool catalog action classifications (REQ-015) rather than hardcoded keyword strings. Add a tool with `attack` classification to the registry and restart — assert the prompt's attack-intent recommendation changes without code changes. | REQ-023 |
| T156  | Automated | Atomic write durability: create Novel, make mutations, SIGKILL the process. Restart — assert pre-kill state loads from backup or intact primary. Assert zero-byte or truncated files surface in `spec_health` and stderr. Assert Novel file uses unique temp file names (PID or timestamp suffix). | REQ-092 |
| T157  | Automated | Pending workflow restart survival: initiate step-by-step character creation, restart server with same Novel — assert `[NEED_INPUT]` remains open with same decision text. `respond_decision(cancel)` after restart — assert correct pre-workflow snapshot restored. `respond_decision(valid_option)` after restart — assert decision drains. | REQ-042 |
| T158  | Automated | End-Novel confirmation dispatch: `manage_novel (action: end)` → assert `[NEED_INPUT]` with yes/cancel options. `respond_decision("End Novel <slug>?", "yes")` → assert Novel file removed, active set empty. `manage_novel (action: resume, slug)` → assert `[STATE_CONFLICT]`. `respond_decision` with non-matching decision → assert `[NOT_FOUND]` with open decision text. Assert the disposal is recorded in the audit log before the file moves, and that a Novel is kept when the audit log is at capacity. | REQ-140 |
| T266  | Automated | Workflow staleness: start a pending workflow via step-by-step character creation. Restart server 4 times — assert workflow remains pending on each restart. On the 5th restart — assert workflow auto-cancels with `[workflow-stale]` audit entry naming the decision text and connection count (5). Assert pre-workflow snapshot restored, undo callable. Assert `spec_health` reports `pending_workflow` with staleness counter before auto-cancel. Set `TTRPG_WORKFLOW_STALENESS_CONNECTIONS=0` — assert auto-cancellation disabled, workflow remains pending indefinitely. | REQ-224 |
| T159  | Automated | TTRPG_NOVEL startup auto-load: set `TTRPG_NOVEL=<slug>` where Novel exists on disk — start server, assert Novel is active before any tool call. Set `TTRPG_NOVEL=<new_slug>` where no Novel exists — assert Novel is created and active. Set `TTRPG_NOVEL=<slug>` with corrupt file — assert error in stderr and `spec_health`, server proceeds with no Novel active. Set `TTRPG_NOVEL=<internal_slug>` with a save file whose filename diverges from its internal slug — assert the Novel with that slug activates (REQ-065 hydration). | REQ-088 |
| T160  | Automated | Novel file-size accuracy: invoke `manage_diagnostics (action: health)` — assert on-disk file size metric matches OS-reported size within 1%. Mismatch > 1% — assert `[size-mismatch]` warning in `spec_health`. Assert growth trajectory uses on-disk size. | REQ-097 |
| T161  | Automated | manage_combat (action: advance) audit-log-derived output: init combat with entity, resolve `manage_combat (action: damage)` against the target, manage_combat (action: advance) — assert output includes participant name, weapon used, damage roll transparency, target HP change. manage_combat (action: advance) with no prior mutations — assert reports participant took no action. | REQ-043 |
| T162  | Automated | Auto turn advancement for statless: init combat with entity, NPC (no stats), and danger. Advance through NPC turn — assert `[auto]` marker, narrative action from NPC description, no mechanical changes, immediate turn advance. Advance through danger turn — assert `[auto]` marker, narrative action from danger name. | REQ-043 |
| T163  | Automated | Input-validation convergence: trigger an S14a failure (empty string accepted without [INVALID_INPUT]), assert the builder maps it to the input-validation metric, assert Phase 2 re-enters for input-validation only (other three metrics unchanged), assert DECISIONS.md (6) records the failing input value and error category mismatch. After Pattern Buffer re-entry for input-validation, assert DECISIONS.md (6) records a fresh 3-attempt budget independent of the original Phase 2 budget. Assert the re-entry's iteration count does not accumulate with original Phase 2 iterations. | REQ-141, REQ-208 |
| T164  | Automated | Blocking classification: after a full Pattern Buffer run, assert DECISIONS.md (6) contains a blocking classification record for every sub-workflow with the safety property it protects and the citing REQ(s). Assert every sub-workflow marked blocking in the exit criteria is classified blocking in the record. Assert every sub-workflow not in the exit criteria is classified non-blocking. | REQ-142 |
| T165  | Automated | Extraction completeness: after build with ≥20 mechanical sections, assert `spec_health.convergence_summary.extractionCompleteness` ≥ 95% and ≤ 100%. Assert the completeness count matches the viability pre-check mechanical-section count less guidance-only sections. | REQ-025 |
| T166  | Automated | Per-category confidence: after build, assert `spec_health.convergence_summary.category_confidence` contains an entry for each of the 7 extraction categories, each with counts and percentages for HIGH, MEDIUM, and LOW. Assert the sum of category counts matches the total indexed count. | REQ-025 |
| T167  | Automated | Prompt health convergence: after build, assert `spec_health.convergence_summary.prompt_health.stale_reference_count` = 0 for each registered prompt. Assert the prompt health section of convergence_summary lists every prompt from REQ-023. | REQ-138 |
| T168  | Automated | Resource URI convergence: after build, assert `spec_health.convergence_summary.resource_uri_completeness` = 100%. Assert every REQ-022 URI template has a `present` entry in the convergence_summary. | REQ-139 |
| T169  | Manual   | Pattern Buffer→Phase 1 re-entry: induce an extraction defect (miscategorized action) that survives Phase 1 and Phase 2 convergence but produces a Pattern Buffer failure. Assert the builder traces the root cause to Phase 1, records the affected Phase 1 metric, and re-enters Phase 1 for that metric. Assert the re-entry counts against the Phase 1 iteration budget. Assert DECISIONS.md (6) records the root-cause trace. | §6.6 |
| T170  | Automated | Convergence velocity: after a build that required ≥2 iterations on any quantitative metric, assert `spec_health.convergence_summary` includes a `velocity` field for that metric with ≥2 delta entries. Assert the first delta is the initial measurement, subsequent deltas are differences from the previous measurement. After a build requiring ≥2 iterations with zero velocity on iteration 3 while below threshold, assert a `[velocity-stall]` finding in DECISIONS.md (5) and assert the metric's step count does not increment beyond the stall. Assert the velocity field is absent when a metric converges on the first attempt. | REQ-025 |
| T171  | Automated | Guidance pass budget: after a build with a ruleset containing 120 guidance-only sections, assert sections are processed in 3 batches of 50 interleaved with chunk reads. Assert DECISIONS.md (4) records total guidance sections = 120, batches = 3, and the defect log carries a `[guidance-heavy]` finding. Repeat with 30 guidance sections — assert processed in a single pass with no `[guidance-heavy]` finding. | REQ-025 |
| T172  | Automated | Cross-chunk reference resolution: after a build with 15 cross-chunk references, assert DECISIONS.md (4) records resolved/unresolved counts. Assert every resolveable reference maps to a source anchor in RULESET_MODEL.md. Assert an unresolvable broken reference appears in the defect log with severity and source location. Assert resolution completes within one additional pass. | REQ-210 |
| T173  | Automated | Category extraction order: after a build, assert a ruleset chunk whose Actions reference a Concept term defined within the same chunk resolves that reference against the Concept inventory. Assert a reference to a Concept term not yet extracted within the chunk produces a deferred-reference annotation in the defect log. Assert the deferred reference is resolved correctly after cross-chunk resolution. | REQ-210 |
| T174  | Automated | Reconciliation authority criteria: after a build with a mechanic restated in three sections (core-mechanics chapter, summary table, supplement), assert canonical status is assigned to the core-mechanics section via criterion 3. With a ruleset whose index points to the summary table, assert criterion 1 overrides. Assert an `[authority-tie]` defect is produced when criteria 1–4 all produce a tie, and assert the defect log records which criterion resolved each reconciliation. | REQ-146 |
| T175  | Automated | Warning and Partial semantics: simulate a corrupted Novel on disk — assert `spec_health` returns `[WARNING]` with the Novel slug enumerated. Submit a search query returning contradictory ruleset texts — assert `[PARTIAL]` with both texts cited. Assert neither `[WARNING]` nor `[PARTIAL]` uses `isError: true`. | REQ-001a |
| T176  | Automated | Extended error category semantics: call `manage_condition (action: apply)` with an already-active condition — assert `[ERROR] [RULE_VIOLATION]` citing the ruleset anchor. Call a tool for a waived subsystem — assert `[ERROR] [UNIMPLEMENTED]` with the waiver reference. | REQ-002a |
| T177  | Automated | Error taxonomy completeness: call a tool with a required parameter absent — assert `[ERROR] [MISSING_PARAM]` naming the missing parameter. (Ambiguity is an interactive numbered prompt carrying each match's name and location, not an error — REQ-196e.) | REQ-002 |
| T178  | Automated | Corrective-action contract: trigger a `[FORBIDDEN]` error from Player badge — assert exactly one `Corrective action:` line directing to `set_badge`. Trigger a `[STATE_CONFLICT]` — assert a corrective action referencing the required state change. Trigger a `[SYSTEM]` error via JSON-RPC `-32000` — assert no corrective action. | REQ-002b |
| T179  | Automated | Badge-filtered ruleset values: with a package whose catalogue declares one `badge_scope: game_master` entry (lookup collection and info entry), call the lookup as Player with an unknown key — assert the enumeration lists only shared names and no "Did you mean?" hint names the GM-only entry. Call it with the GM-only key and alias — assert `[NOT_FOUND]` with no content disclosure. Call the info tool — assert `[NOT_FOUND]`. As Game Master, repeat — assert the entry resolves, the enumeration and hint include it, and the info tool returns its content. | REQ-002c1, REQ-002c2, REQ-210c |
| T180  | Automated | Error boundary: call a tool with a structurally invalid parameter — assert an SDK-level `-32602` response before the handler, without `[ERROR] [INVALID_INPUT]` or REQ-002 category. Call a tool with a semantically invalid parameter — assert a result with `isError: true` and `[ERROR] [INVALID_INPUT]`. Assert no protocol-level error carries a REQ-002 category string. | REQ-001b |
| T181  | Automated | Confidence aggregation: construct a RULESET_MODEL.md with three sections matching the REQ-147 acceptance criterion example. Assert per-section scores are 100%, 60%. Assert guidance-only section items are excluded. Assert overall player-filtered HIGH+MEDIUM = 80%. Assert `spec_health` reports this percentage. | REQ-147 |
| T182  | Automated | Category confidence floor: build against a fixture where one extraction category (e.g., Actions) has 40% HIGH+MEDIUM while overall confidence exceeds the tier threshold. Assert Phase 1 records a `[category-confidence-block]` finding in DECISIONS.md (5). Assert the builder re-extracts the affected category. Assert the build does not proceed past Phase 1 without operator disposition. Repeat with guidance category at 40% — assert no block (guidance is exempt). | REQ-011, §6.5 |
| T183  | Manual   | Structural integrity gate: provide a ruleset with a duplicate heading — assert G0a fails and discovery is blocked. Provide a ruleset missing horizontal-rule separators — assert G0a passes with the finding logged in DECISIONS.md (4). Assert the evidence record in DECISIONS.md (6) enumerates each blocking item with its pass/fail status. | REQ-148 |
| T184  | Automated | MCP conformance gate: launch a server, run every Appendix D check. Assert `tools/list` returns unique names. Assert `tools/call` with a known-absent canonical lookup returns `result` with `isError: true` and `[ERROR] [NOT_FOUND]`, not a JSON-RPC `error`. Assert `resources/read` against `guidance://player` returns Markdown with source header. Assert `prompts/get` on `badge_briefing` returns one user-role message. Assert networking-disabled operation. Assert all checks pass and the evidence record enumerates each. | REQ-149 |
| T185  | Automated | G2 coverage completeness: replay the Appendix B golden transcript. Assert the G2 evidence record enumerates all eight contracts and their coverage status. Assert every contract is exercised by at least one transcript interaction. Mask the `manage_history (action: undo)` interaction from the transcript — assert the evidence record marks REQ-041 as unexercised (coverage gap) without blocking. | REQ-150 |
| T186  | Automated | AGENTS.md troubleshooting: parse AGENTS.md. Assert `## Troubleshooting` heading present. Assert each of the four failure classes (config mismatch, corrupted state file, badge confusion, missing environment variables) appears. Assert each failure class has at least one diagnostic step. | REQ-153 |
| T187  | Automated | README.md handoff content: parse README.md. Assert `mcpServers` JSON block present with `command`/`args`/`env` fields. Assert setup section lists prerequisites. Assert state model description mentions persistence boundary. Assert RNG section mentions seed/determinism. | REQ-154 |
| T188  | Automated | H12 evidence format: parse DECISIONS.md (6). Assert H12 evidence entry present with non-empty command, exit_code, g2_result, and env_pins fields. | §9 |
| T189  | Automated | H13 Pattern Buffer freshness: parse the harness manifest (`pattern_buffer_manifest`). Assert the manifest's execution timestamp is newer than the most recent source file mtime and its verdict count matches the scoped sub-workflow set; a hand-written DECISIONS.md (6) entry does not satisfy H13. | §9 |
| T190  | Automated | Four-artifact diet: list handoff directory. Assert exactly RULESET_MODEL.md, DECISIONS.md, README.md, AGENTS.md, and LICENSE.md present alongside `src/`, `scripts/`, `package.json`, `tsconfig.json`, and config files. Assert no `.log`, `.tmp`, `.json` state files, or build artifacts in the handoff root. | §9 |
| T221  | Automated | Output pointer resource template: produce a tool output exceeding 32,000 bytes — assert `resources/templates/list` includes `output://{tool_name}/{counter}`. Read the resolved URI — assert full untruncated content returned as Markdown, badge-filtered per REQ-032. Push output storage beyond the configurable limit — assert the oldest payload is evicted and its URI returns `[NOT_FOUND]` with eviction message. | REQ-179, REQ-032 |
| T222  | Automated | Truncation budget unit: invoke a tool producing output near a 32,000-byte threshold — assert truncation occurs at the same byte offset whether measured in bytes or tokens. Assert DECISIONS.md records the `CHARS_PER_TOKEN` heuristic. Assert token-based truncation does not truncate earlier than the byte threshold would require. | REQ-180 |
| T223  | Manual   | Anti-slop guidance: invoke `badge_briefing` as GM — assert `[anti-slop]`-tagged items present with forbidden/corrected pattern pairs; assert LLM-specific patterns (echoing, passive voice, motif repetition) present for GM badge. Invoke as Player — assert Player-scoped anti-slop items present (establishing world facts, assuming outcomes, declaring NPC reactions, meta-commentary leakage), GM-only items excluded. Read `guidance://game_master/anti-slop` — assert Markdown containing all Appendix J GM-scoped patterns tagged `[anti-slop]` and badge-filtered; synthesis-sourced items carry `[supplementary]` with source URL. Read `guidance://player/anti-slop` — assert Player-scoped patterns. Severity classification (Hard/Soft) discernible from pattern metadata. | REQ-070, REQ-184 |
| T300  | Automated | Section token vocabulary: build for D&D 5e — assert DECISIONS.md contains a table mapping every REQ-109 group name to a snake_case token. Build for the Appendix B fixture — assert the token set shrinks (absent: combat, countdowns, lore, adventures) but token names for shared groups are identical to the D&D 5e build. | REQ-185 |
| T225  | Automated | Section token discoverability: invoke `manage_diagnostics (action: health)` — assert `section_tokens` array with token, group, and has_content fields. Invoke `manage_context (action: discover)` with query `"briefing"` — assert valid token set enumerated. Invoke `manage_context (action: discover)` with query `"section ordering"` — assert valid token set enumerated. Invoke `manage_context (action: briefing_order)` with an unknown token — assert `[INVALID_INPUT]` with valid tokens enumerated matching `spec_health.section_tokens` exactly. With the badge set explicitly, assert the lore group's `has_content` agrees with the rendered lore section under both a fitting and an over-tight `TTRPG_MAX_LORE_TOKENS` budget, and that the over-tight case omits the section. | REQ-186, REQ-082 |
| T236  | Automated | Anchor determinism: parse the Appendix B fixture, extract all heading anchors, re-parse, assert identical anchor set. Assert anchors with CJK heading text preserve CJK characters. Assert `*Keeper only*` and `_GM only_` headings produce the same anchor as the bare heading text, including when a comma follows the closing delimiter. Assert a heading whose underscore sits inside an identifier token is unchanged. Assert `{#custom-id}` overrides auto-derived anchor. Assert duplicate headings produce `-1`, `-2` suffixes matching GFM convention. | REQ-194 |
| T237  | Automated | World-model conflict resolution: create a Novel with a populated world model. Assert a TTRPG combat operation (manage_combat (action: init), manage_combat (action: advance)) overrides the world-model tool surface — active combat state triggers TTRPG-turn-gating during parser navigation regardless of scene type. Assert world-model room descriptions override infrastructure output-format defaults — the room description format uses the world-model convention (name, description, visible things) rather than generic infrastructure formatting. | §5.10 |
| T238  | Automated | World-model state tier: create a Novel, populate rooms/things/exits via `manage_world (action: convert)` or CRUD tools. Assert `spec_health` reports world-model object counts. Persist and restart — assert world-model objects restored. Assert snapshot undo restores world-model state. Assert an empty Novel (no rooms) reports zero counts and parser commands return not-implemented. | REQ-195 |
| T239  | Automated | Parser command dispatch: populate a world model from the Appendix K fixture example. Assert `command("look")` returns the Entrance Chamber name, description, and visible things. Assert `command("go north")` enters the Hall of Statues. Assert `command("go north")` from the Hall hits the locked Obsidian Door and returns a blocking `[WARNING]`. Assert `command("open obsidian door")` returns `[ERROR] [RULE_VIOLATION]` while the door is locked. Assert `command("take serpent crown")` succeeds and removes the crown from the Throne Room. Assert `command("take entrance chamber")` returns a rule-violation (room is not a thing). Assert taking a thing inside a closed container returns `[RULE_VIOLATION]` naming the container and succeeds after `open`. Assert `command("xyzzy")` returns `[UNIMPLEMENTED]` naming the verb and the three nearest valid commands. Assert `command("take something not here")` returns not-found. Assert an ambiguous object reference returns `[OK] Which thing?` with a numbered list carrying each match's location, and that replying with an index applies the original command. Assert `command("help")`, `command("commands")`, and `command("what can I do?")` return identical text enumerating each command's category and one-line description, including the narrative category, and that help still enumerates verbs when the world model is empty. Assert `command("jump")` and `command("touch <thing>")` succeed, and `command("jump <non-climbable>")` returns `[RULE_VIOLATION]`. | REQ-196 |
| T240  | Automated | Room description generation: enter a room containing a supporter with an object on it and a closed container — assert the LOOK output shows name on first line, description verbatim, visible things with the containment chain expressed (supporter with object, container with its state noted). Assert the description matches the source text exactly — no generative prose appended. Assert exits appear in status-line context, not in the description body: the final non-empty line begins `Exits:` and no `Exits:` text appears inside the description body. Detail signal: call `manage_character (action: signal, "detail", "terse")` — assert `[OK]`, `spec_health.detail_level` is `terse`, `command("look")` returns name and exits only even after a `brief` command, and `badge_briefing` renders a `Player-Detail:` line naming `terse`. Assert `manage_character (action: signal, "detail", "loud")` returns `[INVALID_INPUT]` naming the three values. Assert `detail=rich` after a `brief` command returns the full verbatim description, and that `rich` → `normal` restores `brief` without a prior `terse` while `rich` → `terse` → `normal` restores `brief` rather than the forced `verbose`. Assert `verbose` → `terse` → `normal` restores the full description. Assert a shared world-targeted lore entry becoming active during a `rich` command appends a `[lore] <key>` line. | REQ-197 |
| T241  | Automated | World-model CRUD: create rooms `Vault` and `Gallery`, a fixed `crown`, a `chest` container, and a `gem` inside the chest; update the Vault description. Create a north exit and assert the reverse exit in Gallery. Assert `list` returns room exits and `get vault` returns its exit map; `take crown` returns rule-violation (fixed); a Player `list` returns `[FORBIDDEN]`. Create and remove a mixed-case exit; assert `remove_exit` removes the reverse edge. Bind a door through `create_exit (door: …)`, assert `get` shows `door_refs`, then undo and assert the binding is gone. Read `audit://novel` and assert it lists `create_room`, `create_thing`, `create_exit`, `update_room`, `remove_exit`, and `remove_room`. Delete the Vault and assert the two-level chain (`gem` in `chest` in `Vault`), both-direction exits, and bound doors are removed; undo restores the room with its contents. | REQ-198 |
| T242  | Automated | Property state tracking: create `hall` and `gallery`, an `oak key` in the hall, and a closed locked `oak door` bound to a north exit via `create_exit (door: "oak door")`; set a character active in the hall and take the key. Assert `command("go north")` returns the closed-door block naming the door. Assert `command("unlock oak door with oak key")` succeeds, `undo` re-blocks passage, and a second unlock plus `command("open oak door")` lets `go north` reach the gallery. Assert both rooms carry the door reference (`south` on the gallery). | REQ-199 |
| T243  | Automated | Kind mechanical contracts: create a container thing (openable), a supporter thing, a door between two rooms, and a person in a room. Assert the container blocks content access when closed. Assert the supporter's surface things are visible without taking the supporter. Assert the door blocks passage when closed and permits passage when open. Assert a backdrop declared in a region is visible from every room in that region. Assert taking a supporter returns rule-violation (fixed by default). | REQ-200 |
| T244  | Automated | Hybrid source conversion: call `manage_world (action: convert)` with the Appendix K fixture example. Assert `[OK]` with object counts: 3+ rooms, 1+ things, exits. Assert linked annotation counts. Assert `command("look")` shows Entrance Chamber with murals lore reference. Assert `@npc(Serpent King Ghost)` created a Novel NPC in the Throne Room. Assert `@encounter` and `@trap` annotations are retrievable via `manage_ruleset (action: search)`. Call `manage_world (action: convert)` again on the same Novel — assert `[STATE_CONFLICT]`. Run `manage_world (action: convert)` with an assertion referencing an unknown kind — assert not-implemented warning with line number, and recognized assertions still populated. | REQ-201 |
| T245  | Automated | World-model resources: convert a source with `@encounter`, a parameterized `@trap`, `@npc`, and `@lore`, plus an open container holding a thing, a closed container holding a thing, and a fixed thing. As Game Master, read `room://<id>` — assert name, description, visible things (open-container contents and the fixed thing, not the closed container's contents), exits, and the `**Annotations:**` line carrying all four keys. Read `thing://<id>` — assert location, the full property list, and the `→` containment chain ending at the room. Read `world://map` — assert the adjacency list plus the GM `## Annotations` section. Read `world://kinds` — assert the property contracts and parser catalog. Switch to Player — assert ids, property values, containment chains, and annotations are absent, the map has no annotations, and a ruleset-free Player keeps the parser catalog while a bound Player omits `## Parser Commands` and `## Verb Coverage Tiers`. Switch to `none` (Editor) — assert the GM view. | REQ-202 |
| T264  | Automated | Parser vocabulary extension: build a server for a ruleset whose equipment section defines "push" and "pull" as object interactions. Assert `world://kinds` reports `push` and `pull` under `parser_commands` with category `object_interaction` and source anchors. Build a ruleset-free server — assert `world://kinds` reports only the base vocabulary. Assert no fabricated verbs appear in either build. | REQ-222 |
| T246  | Automated | Combat-init guard: call `manage_combat (action: init)` with valid participants — assert `[OK]` and combat is active. Call `manage_combat (action: init)` again — assert `[STATE_CONFLICT]` with the message "Combat already active — call `manage_combat (action: end)` first." Assert the active combat's round and turn order are unchanged by the rejected call. | REQ-203 |
| T247  | Automated | Combat participant validation: call `manage_combat (action: init, participants=["nonexistent"])` with no entities imported — assert `[NOT_FOUND]` enumerating "nonexistent" and listing valid entity/NPC IDs; assert no combat state is created; assert `manage_context (action: recap)` reports no pending confrontation. Call `manage_combat (action: init)` with a mix of valid and invalid participant IDs — assert `[NOT_FOUND]` enumerating only the invalid IDs; turn-order construction does not begin. | REQ-204 |
| T248  | Automated | Mid-combat participant changes: during active combat with participants ["hero", "goblin"], call `manage_combat (action: add_participant, "wizard")` — assert wizard inserted after hero in turn order. Call `manage_combat (action: remove_participant, "goblin")` — assert goblin removed and pointer advances if goblin was current. Remove last participant from a 1-participant combat — assert auto-`manage_combat (action: end)` with outcome "All participants removed." Assert undo reverts the participant change. Assert Player badge returns `[FORBIDDEN]`. | REQ-205 |
| T249  | Automated | Combat-round condition expiry: apply a condition with `rounds: 1` to a participant, call `manage_combat (action: advance)` once — assert condition removed after turn and audit log contains `[condition-expired]`. Apply condition with `rounds: 0` — assert no decrement. Apply condition with no `rounds` field — assert no auto-expiry. Apply condition with `rounds: 2` — assert decrements to 1 after first `manage_combat (action: advance)` and expires after second. | REQ-206 |
| T263  | Automated | Combat-navigation interaction: create a Novel with a populated world model, init combat. Assert `command("go north")` returns `[STATE_CONFLICT]` with combat-active message. Assert `command("look")` and `command("examine sword")` return `[OK]`. End combat — assert navigation resumes. Assert parser commands that don't move the player (take from current room, drop) continue to function during combat. | REQ-221 |
| T250  | Automated | Pattern Buffer convergence metric mapping: induce a missing-tool Pattern Buffer failure — assert it maps to MUST-coverage with the classification rule cited in DECISIONS.md (6). Induce a mechanics-fidelity failure — assert it maps to mechanics-fidelity. Induce a novel defect class — assert it is logged as process-compliance with a proposed metric mapping. Assert every mapped failure records the classification rule applied. | REQ-208 |
| T251  | Automated | Core-mechanic identification: build against the Captain Proton fixture (known core mechanic: d20 + stat vs target number). Assert the builder correctly identifies the core resolution mechanic. Assert DECISIONS.md (5) records the criterion used (a, b, or c from REQ-207) alongside the identified mechanic. Assert the core mechanic's confidence meets the ≥85% threshold. | REQ-207 |
| T252  | Manual    | Cross-format consistency: after extraction, sample 10 items at random from RULESET_MODEL.md and ruleset_model.json — spanning at least three extraction categories. Assert all 10 items agree on name, source anchor, confidence label, and action classification across both formats. Introduce a deliberate mismatch — assert it is flagged as a discovery defect and recorded in the defect log with both values. Assert the build does not proceed to construction until the mismatch is resolved. | REQ-209 |
| T253  | Automated | Evidence record field contract: parse DECISIONS.md (6). Assert every evidence record contains workflow identifier, timestamp, environment pins (runtime version, OS, spec hash), pass/fail status, and a findings section with per-sub-check enumeration. Assert G0 records enumerate Appendix H and Appendix D items individually. Assert G2 records include per-contract coverage enumeration. Assert G4 records include per-test pass/fail counts. Assert G5 records include per-sub-workflow verdicts with blocking/non-blocking classification. | REQ-211 |
| T254  | Automated | Weighted table result: invoke `resolve_mechanic (action: roll, "wand_of_wonder", seed="42")` with a fixture table defining 1d100 → { 1-10: "Fireball", 11-20: "Stinking Cloud" }. Assert output includes dice notation, individual die face, matched range, and result text. Assert repeat with same seed produces identical result. Assert roll falling outside all ranges returns `[WARNING]` with raw roll and "no range matched" message. Assert table with interleaved lookup/dice-range rows is classified as generation-only. | REQ-213 |
| T255  | Automated | Table classification: invoke `resolve_mechanic (action: roll)` with a lookup-table name — assert the lookup table is not accessible through `resolve_mechanic (action: roll)`. Assert `resolve_mechanic (action: roll).table` enum contains only generation tables; assert no lookup table appears in the enum; assert the D&D 5e build includes trinkets, madness tables, and at least one equipment/spell d100 table; assert a fixture ruleset with zero generation tables returns `[NOT_FOUND]` with a "no tables" message. | REQ-214 |
| T256  | Automated | Table content extraction: assert `spec_health` reports `generation_tables` count ≥ 6 for D&D 5e; assert each entry has dice_expression, ranges, and source_anchor; assert `resolve_mechanic (action: roll, "trinkets", seed="42")` returns a valid trinket from the SRD trinket list, not a bare d100 number. | REQ-215 |
| T257  | Automated | Badge filtering for generation tables: assert GM-only generation table returns `[FORBIDDEN]` under Player badge with table name visible; assert shared table returns result under both badges. assert Player badge_briefing hides GM-only table names. | REQ-216 |
| T258  | Automated | Condition tools: apply a condition — assert `[OK]` and condition appears on `manage_character (action: sheet)` and `badge_briefing`. Reapply same condition — assert `[WARNING]` with "Condition already active." and no duplicate in state. Remove condition — assert `[OK]`. Remove absent condition — assert `[WARNING]` with "Condition not present." Apply unknown condition — assert `[INVALID_INPUT]` with valid conditions enumerated. Player applies condition to another player's entity — assert `[FORBIDDEN]` with target entity ID. Apply condition with `rounds: 1` — assert GM `badge_briefing` shows the round count, Player `badge_briefing` does not. | REQ-217 |
| T259  | Automated | Ruleset-free build mode: start a build with B1="none". Assert the builder records ruleset-free mode in DECISIONS.md (1). Assert no chunked reading or extraction occurs. Assert the viability pre-check is skipped with "ruleset-free mode" recorded. Assert G0a passes with "no ruleset — skipped." Assert the server's `tools/list` contains all REQ-020 infrastructure categories. Assert no canonical lookup tools are registered (waived under REQ-013). Assert `manage_ruleset (action: search)` returns empty results with "no ruleset indexed." Assert `resolve_mechanic (action: roll)` returns content-absent message. Assert `spec_health` reports the sentinel ruleset hash and zero indexed items. Assert `intro` prompt is ≤300 words, identifies the server by name, includes "world-model-only" notice, and ends with four concrete next actions (one of which references world-model parser commands). Assert Phase 1 and Phase 2 convergence metrics record `ruleset-free` zero-case dispositions. Assert H1 passes with "ruleset-free" entry. Assert H10 skips confidence with "ruleset-free" annotation. | REQ-218, REQ-063, REQ-020 |
| T260  | Automated | Ruleset-free entity creation: with server in ruleset-free mode, call `manage_character (action: create, "Fen", description="tall, scarred", voice="clipped, wary", background="former guard", goals="find the Crown")`. Assert roster entry created with name and personality fields — no stats, no HP, no equipment. Assert `manage_character (action: sheet, "fen")` displays name and personality fields with no stat block. Assert `manage_character (action: import, "fen")` succeeds. Assert `manage_combat (action: init, participants=["fen"], dangers=[{"name":"statue"}])` succeeds — Fen receives a turn in the order and auto-advances with `[auto]`. Assert `run_command (action: suggest, "fight")` returns empty list. Assert `entity://fen/personality` returns the populated fields. | REQ-219, REQ-077 |
| T261  | Manual   | World-model fixture replay: build a ruleset-free server and replay the Appendix W.3 golden transcript. Assert every interaction produces the expected prefix and, per the §4 fixture notation, the expected registered tool (`command` in the transcript denotes `run_command (action: execute)`). Assert parser commands (look, go, take, open) resolve correctly against the world model. Assert badge gating — `manage_combat (action: init)` blocks under Player badge. Assert undo restores item position. Assert countdown lifecycle. Assert lore triggers on scene transition containing keyword. Assert `manage_novel (action: end)` confirmation workflow. Assert Appendix W.4 contracts are all exercised. | REQ-001, REQ-032, REQ-041, REQ-042, REQ-055, REQ-072, REQ-073, REQ-092, REQ-196, REQ-198, REQ-199, REQ-201 |
| T262  | Automated | Narrative POV directive: import two entities into a Novel, call `manage_character (action: set_active, "character_01")`, assert `badge_briefing` includes a POV directive naming character_01 with narrative instruction and personality fields. Call `manage_character (action: set_active, "character_02")` — assert directive updates to character_02. Remove all entities — assert omniscient empty-state marker. Assert the POV directive is present in the decision-critical group before entity listing. Assert the directive is never truncated under a tight briefing budget. | REQ-220 |
| T265  | Automated | POV omniscient mode: import two entities into a Novel. Call `manage_character (action: set_active, "char_01", pov="omniscient")` — assert `badge_briefing` shows omniscient marker with char_01 as active entity. Call `manage_character (action: set_active, "char_02")` — assert omniscient mode preserved with char_02. Call `manage_character (action: set_active, "char_02", pov="character")` — assert character-locked POV for char_02. Assert Novel-scoped persistence: restart server, POV mode survives. | REQ-223 |
| T268  | Automated | Pause/resume context: call `manage_novel (action: save_context, current_scene="tavern brawl", short_term_plans="Guards arrive in 2 rounds")` — assert `manage_novel (action: get_context)` returns both fields. Restart server, resume same Novel — assert `intro` prompt includes GM context summary. Call `manage_novel (action: end)` — assert `gm_context` cleared. Assert `manage_novel (action: save_context)` auto-captures faction clock states and NPC dispositions. | REQ-232 |
| T269  | Automated | Factions: call `manage_faction (action: create, "Merchant Guild", "Controls trade routes", goals=["Expand to East Dock"])` — assert faction created with `clock_type: faction` countdown. Assert `faction://<id>` returns faction with clock position. Call `manage_countdown (action: advance)` on faction clock — assert faction display updates. Assert faction clock advances on scene transition. Assert repeated parser `go` commands leave the clock unchanged while `manage_scene (action: set)` advances it by one. Call `manage_faction (action: remove)` — assert faction and clock removed. | REQ-233 |
| T270  | Automated | Relationships: call `manage_relationship (action: set, "pc_1", "npc_guard", "suspicious", value=3)` — assert `manage_relationship (action: get, "pc_1")` includes the entry. Assert `manage_character (action: sheet, "pc_1")` shows "Relationships: Guard (suspicious)." Call `manage_relationship (action: set, "pc_1", "npc_guard", "ally")` — assert `badge_briefing` prompts GM to consider lore entry. Assert relationships saved in pause context. | REQ-236 |
| T271  | Automated | Clock types: create a `racing` clock pair with `opposes` — assert first to full wins, simultaneous complete produces tie. Create a `linked` clock chain — assert child clock triggers on parent completion. Create a `tug_of_war` clock — assert `retreat_countdown` removes ticks; retreat to zero does not trigger. Create a `mission` clock — assert it auto-decrements on `manage_novel (action: resume)`. | REQ-073 |
| T272  | Automated | Session notation: call `manage_context (action: recap, format="lonelog")` — assert output in Lonelog notation (`###` scene headers, `@` actions, `=>` outcomes). Call `manage_diagnostics (action: compress, format="lonelog")` — assert compressed Lonelog entries. Assert audit entries contain optional `notation` field. Call `manage_context (action: recap, format="markdown")` — assert current behavior unchanged. | REQ-072 |
| T273  | Automated | Player choices: call `manage_scene (action: choices, "The goon blocks your path.", [{id:"talk", label:"Talk", description:"Persuade him"}, {id:"fight", label:"Fight", description:"Start combat"}])` — assert returns `[NEED_INPUT]` with two options. Call `respond_decision(decision, "fight")` — assert `[choice]` audit entry and matching countdown advances. Call with `allow_freeform=true` — assert freeform text stored in audit entry. | REQ-235 |
| T274  | Automated | Secrets and knowledge: call `manage_lore (action: set_secret, "confession", "The butler killed Lord Ashworth")` — assert GM-only lore entry created. Call `manage_lore (action: reveal, "confession", "pc_detective")` — assert `manage_character (action: sheet, "pc_detective")` includes "Known Information" section. Call `manage_lore (action: knowledge, "pc_detective")` — assert returns the secret. Call `manage_lore (action: knowledge, "pc_guard")` — assert does not return the secret. Create two factions, reveal one secret to both, and assert `manage_lore (action: knowledge, <faction_id>)` returns it for each holder and not for a third faction; assert `faction://<id>` under the Game Master badge lists the secret and under the Player badge does not; call `manage_lore (action: set_secret, known_by: [<faction_a>, <faction_b>])` — assert both ids know it, and an unregistered id returns `[NOT_FOUND]` naming it. Assert `secrets://active` under the Game Master badge names each secret and its `known_by` holders and under the Player badge returns `[FORBIDDEN]`. Assert a secret naming another party produces a `Relationship suggestion:` line in the Game Master briefing: `suspicious` for an entity holder naming a faction, `rival` for a faction holder naming another faction, and `suspicious` for a faction holder naming an entity; assert neither the Player nor the Observer briefing carries the line, and that setting the recommended relationship removes it. | REQ-234, REQ-234b, REQ-234c, REQ-234d, REQ-234e |
| T275  | Automated | Session segmentation: run two sessions with different `TTRPG_SESSION_ID` values — assert audit log contains two `[session-boundary]` markers with session IDs and timestamps. Call `manage_context (action: recap, session_id="s1")` — assert returns only entries from session s1. Call `manage_context (action: recap, session_id="s2")` — assert returns only entries from session s2. Call `manage_context (action: recap)` with no session_id — assert returns all entries. Call `manage_diagnostics (action: health)` — assert per-session metrics array includes entry counts, timespans, and combat rounds for both sessions. | REQ-237 |
| T276  | Automated | Backup rotation: set `TTRPG_NOVEL_BACKUP_COUNT=3` — after 10 mutations, assert three rotated backup files exist (`.bak.1`, `.bak.2`, `.bak.3`) with descending modification times. Corrupt the primary `.json` file and `.bak.1` — restart the server, assert it restores from `.bak.2` and the audit log contains a `[restored-from-backup]` entry naming backup index 2. Call `manage_novel (action: end)` — assert all backup files and the primary are moved to `.trash/`. | REQ-238 |
| T277  | Automated | Audit log compaction: with `TTRPG_AUDIT_RETENTION_SESSIONS=1`, run two sessions — assert audit log has entries for both. Call `manage_diagnostics (action: compact)` — assert `[NEED_INPUT]` confirmation prompt. Confirm with `respond_decision(decision, "yes")` — assert session 1 entries are gone from live audit log, `audit://novel/archive` contains session 1 summary with timespan, entry_count, confrontations, and significant_rolls. Call `manage_context (action: recap, session_id="s1")` — assert returns the summary from archive. Call `manage_context (action: recap)` with no session_id — assert returns only session 2 entries. Call `manage_diagnostics (action: compact, sessions=2)` — assert prompt to retain both sessions. Player badge `manage_diagnostics (action: compact)` returns `[FORBIDDEN]`. | REQ-239 |
| T278  | Automated | Clone Novel: call `manage_archive (action: clone, "my-novel", "my-novel-fork")` — assert new Novel created at `novels/my-novel-fork.json`, `spec_health` lists both Novels, source Novel's active flag unchanged. Set Fate point and momentum state in the source before cloning — assert the clone preserves both (REQ-434–443). Give the source NPC a populated mind — assert the clone preserves the NPC mind object (REQ-075f). Mutate the clone (add NPC) — assert source Novel unaffected. Call `manage_archive (action: clone, "my-novel", "my-novel-fork")` again — assert `[STATE_CONFLICT]`. Call `manage_archive (action: clone, "my-novel", "trimmed", trim_audit_sessions=2)` — assert cloned audit log contains only 2 most recent sessions. Player badge `manage_archive (action: clone)` returns `[FORBIDDEN]`. | REQ-240 |
| T279  | Automated | Checkpoints: call `manage_archive (action: checkpoint_set, "before-ritual")` — assert checkpoint created, `manage_archive (action: checkpoint_list)` returns `{label: "before-ritual", ...}`. Set Fate point state before the checkpoint — after restore, assert the base-capability state is reverted with the rest of the snapshot (REQ-434–443). Give an NPC a populated mind before the checkpoint — after restore, assert the NPC mind is reverted with the snapshot (REQ-075f). Create a room and append an event after capture — after restore, assert the room is gone, the event survives, and the live metadata is unchanged; assert the stored snapshot carries no undo/redo stacks and no metadata (REQ-241a). Perform 5 mutations. Call `manage_archive (action: checkpoint_restore, "before-ritual")` — assert `[NEED_INPUT]`, confirm `yes`, assert all 5 mutations reversed. Call `manage_archive (action: checkpoint_remove, "before-ritual")` — assert `manage_archive (action: checkpoint_list)` is empty. Set `TTRPG_MAX_CHECKPOINTS=1`, create two checkpoints — assert oldest discarded. Call `manage_novel (action: end)` — assert checkpoints cleared. Assert the on-disk checkpoint carries `state_encoding: "gzip-base64"` with an encoded string `state` and no checkpoint sidecar files (REQ-241d). `manage_archive (action: export, "json", include_checkpoints=true)` — assert `checkpoints` key present. Player badge returns `[FORBIDDEN]`. | REQ-241 |
| T280  | Automated | Notes: call `manage_note (action: set, "twist", "The king is the dragon")` — assert stored with default `game_master` scope. Call `manage_note (action: set, "clue", "The key is in the clock", "player")` — assert stored with `player` scope. Call `manage_note (action: list)` under Game Master badge — assert returns both notes with their badge_scope values. Switch to Player badge — assert `manage_note (action: list)` returns only the `player`-scoped note; `notes://twist` returns `[FORBIDDEN]`; `notes://clue` returns full content. Assert Player `badge_briefing` `notes` section shows only the player-scoped note. Assert GM `badge_briefing` `notes` section shows both notes. Call `manage_note (action: set, "gm_only", "secret", "game_master")` under Player badge — assert `[FORBIDDEN]`. Call `manage_note (action: remove, "twist")` — assert note removed. `manage_archive (action: export, "json")` — assert `notes` key present with `{content, badge_scope}` objects. `manage_novel (action: end)` — assert notes cleared. | REQ-242 |
| T281  | Automated | Novel interchange validation: call `manage_archive (action: export, "json")` — assert `manifest` object present with all declared fields (novel_format_version, server_spec_version, ruleset_hash, builder_implementation, adventure_module_slugs, adventures_embedded, property_groups_present, waiver_dependent_mechanics). Call `manage_archive (action: export, "json", "lore")` — assert only `format_version`, `manifest`, `lore`, and `novel_metadata` keys present. Call `manage_archive (action: export, "json", "gm_context")` — assert only `format_version`, `manifest`, `gm_context`, and `novel_metadata` present. Export with full scope, introduce a broken NPC reference in a lore trigger via manual JSON editing — call `manage_archive (action: import, modified_data, "dry-run")` — assert validation failure reporting the broken reference with item path. Call `manage_archive (action: import, modified_data, "replace")` — assert `[WARNING]` with broken reference enumerated but import succeeds. Call `manage_archive (action: import, modified_data, "replace", strict=true)` — assert `[ERROR] [STATE_CONFLICT]` with failure list, state unchanged. Call `manage_archive (action: import, modified_data, "dry-run", strict=true)` — assert `isError: false` with failure report. | REQ-096 |
| T282  | Automated | Story journal: call `manage_story (action: record, "moment", "The ferryman told a story...")` during an active scene with entity "eira" on scene "river-crossing" — assert entry appended to `story_journal` array in Novel JSON with `type: "moment"`, `entry`, `timestamp` (ISO 8601), `scene_anchor: "river-crossing"`, and `entity_ids: ["eira"]`. Call `manage_history (action: undo)` — assert story journal entry persists (not undone). Call `manage_archive (action: export, "json")` — assert `story_journal` key present with one entry. Call `manage_story (action: record, "moment", "...")` under Player badge — assert `[FORBIDDEN]`. Call `manage_story (action: record, "invalid_type", "...")` — assert `[ERROR] [INVALID_INPUT]` with valid type enumeration. Invoke `manage_context (action: recap)` — assert `story_entries` field present as array with at most 10 most recent entries. Invoke `badge_briefing` with scene set to "river-crossing" and entity "eira" active — assert `story` section token present containing the ferryman entry. Call `manage_novel (action: end)` — assert `story_journal` cleared. | REQ-246 |
| T283  | Automated | Adventure structure extraction: build with a non-Appendix-K adventure module (raw prose, no `## World`, no `@npc` annotations). Assert structural index produced with scene headings, NPC references, and location entries. Assert extracted NPC names appear in DECISIONS.md (4) adventure index. Assert a module with entirely garbled OCR text (no discoverable structure) produces an empty index without error. Assert no `[malformed-adventure]` flag for non-conforming adventures — structural extraction is independent of Appendix K validation. | REQ-247, REQ-171 |
| T284  | Automated | Adventure scene waypoint: load an adventure with a populated structural index. Call `manage_scene (action: set, adventure_scene="Some Scene Heading")` — assert `badge_briefing` surfaces the adventure scene description labeled with the active adventure slug and scene heading. Assert adjacent scenes (previous and next in the structural index) are listed in `badge_briefing`. Assert the GM's free-text `description` remains independent and visible alongside the adventure scene. Call `manage_scene (action: set, adventure_scene="")` — assert waypoint cleared, adventure scene absent from briefing. Call `manage_scene (action: set, adventure_scene="nonexistent-heading")` — assert `[ERROR] [NOT_FOUND]` with nearby scene names enumerated. Assert changing the waypoint fires a scene transition hook (REQ-125). Switch to Player badge — assert adventure scene visible in briefing passively, `manage_scene (action: set)` with `adventure_scene` returns `[FORBIDDEN]`. | REQ-250, REQ-125, REQ-032 |
| T285  | Automated | Adventure overview resource: load an adventure with populated structural extraction. Call `resources/read` on `adventure://<slug>/overview` — assert premise, NPC list with role descriptions, location list, faction descriptions, and scene count present. Switch to Player badge — assert GM-only sections (NPCs marked Keeper-only) hidden; premise and shared locations visible. Call `manage_adventure (action: load)` on a module with empty structural extraction — assert `[WARNING]` with "No structured overview available." | REQ-248, REQ-079, REQ-032 |
| T286  | Automated | Adventure navigation resource: load an adventure with populated structural index. Call `resources/read` on `adventure://<slug>/navigation` — assert scene list in order with heading anchors. Set adventure scene waypoint to scene heading — assert current waypoint marked with `[→]`, adjacent scenes indicated as previous/next. Switch to Player badge — assert GM-only section headings are hidden; shared scene headings visible. Call with no adventure loaded — assert `[ERROR] [STATE_CONFLICT]`. Load an adventure with empty extraction — assert `[WARNING]` with "No navigation index available." | REQ-249, REQ-250, REQ-032 |
| T287  | Automated | Adventure pre-population: build with a non-Appendix-K adventure containing discoverable NPC names (bolded name + stat-like value) and location headings with prose. Call `manage_adventure (action: load)` — assert NPC entities created in Novel with extracted names; assert lore entries created keyed by location heading names; assert factions created from organization references. Assert load response includes summary with item counts. Assert NPCs carrying only a name and no parseable stats (skeletal entities) participate in combat with `[auto]` turns per REQ-043. Assert duplicate-name Novel state is skipped with note in load response. Assert fuzzy-match suggestion appears when extracted NPC name matches a ruleset monster entry. | REQ-079, REQ-247, REQ-043 |
| T288  | Automated | Synthesis auto-activation on adventure load: load an adventure with synthesis active and NPC references matching synthesis voice_examples. Assert ruleset-native synthesis voice examples are auto-activated for the GM — items appear active in `badge_briefing` and synthesis resources immediately after load completes. Assert community synthesis items remain inert with activation prompt in load response. Load an adventure with no matching synthesis items — assert no augmentation section, no auto-activation. | REQ-229, REQ-080 |
| T311 | Automated | Generation intent guard: call `manage_adventure (action: generate, "create an adversary capable of defeating Data")` — assert `[WARNING]` listing the guard concern: power-inversion intent, fabricated mechanics required. Assert no adventure content is produced. Call `manage_adventure (action: generate, "!force create an adversary capable of defeating Data")` — assert adventure scaffold generated, `[generation-guard-overridden]` audit entry recorded. Call with a ruleset that defines challenge ratings — assert `manage_adventure (action: generate_encounter, "dragon fight")` caps danger difficulty against party level and warns on exceedance. Assert `badge_briefing` under GM badge includes guard-fire advisory when a guard fired in the current session. | REQ-251 |
| T312 | Automated | Narrative fast-forward: call `manage_scene (action: set, "The castle", fast_forward={interval:"three days travel", changes:[{npc_id:"guard_1", location:"castle gate"}]})` — assert audit entry `[fast-forward]` recorded with interval, countdown adjustments, and NPC update. Assert narrative countdown advanced by 3-day-equivalent ticks. Assert guard_1 location updated. Assert `manage_history (action: undo)` restores pre-fast-forward state. Assert fast-forward with `skip_countdowns: true` preserves countdown positions. Assert fast-forward + `skip_transition_hook` returns `[ERROR] [INVALID_INPUT]`. Assert Player badge returns `[FORBIDDEN]`. | REQ-252, REQ-073, REQ-125 |
| T313 | Automated | Tool-output verbosity control: call `lookup_spell("fireball", terse=true)` — assert output includes spell name, level, and damage die; assert verbal/somatic/material component text absent. Set `manage_character (action: signal, "detail", "terse")` — assert subsequent `manage_ruleset (action: search, "grapple")` returns most relevant sentence only. Assert `manage_combat (action: advance)` under terse mode returns participant name + action result only, no full roll transparency. Assert `detail=normal` restores full output. Assert per-call `terse: true` overrides session detail signal. Assert `detail=rich` returns full descriptions with lore trigger notifications. | REQ-253, REQ-196, REQ-069 |
| T314 | Automated | Boundary signal propagation: set boundary "spiders" — assert recorded. GM badge_briefing — assert Boundaries advisory section with "spiders" and "Do not narrate, imply, or introduce content" directive, positioned before scene state. Call `manage_scene (action: set, "a cavern full of spiders")` — assert `[WARNING]` boundary collision identified, operation proceeds. Call `manage_npc (action: create, "spider queen")` — assert `[WARNING]`. Call `manage_scene (action: set, "a sunny meadow")` — assert `[OK]` no warning. Player badge — assert Boundaries absent from briefing. Remove boundary — section absent from subsequent briefing. Set two boundaries ("spiders", "drowning") — assert both listed in advisory. | REQ-255, REQ-069, REQ-128 |
| T308 | Automated | Synthesis population during spec-driven updates: perform a Minor spec-driven update that adds a new `lookup_<category>` tool. Assert the gap audit's implemented-disposition rows include the new tool. Assert DECISIONS.md records the added synthesis item count per module for the new surface. Assert the merged synthesis manifest contains new `[ruleset]`-tagged items in action_patterns or supplementary_guidance that reference the new tool. Assert existing synthesis items for other modules are unchanged (append-only). Assert a patch-level update with no new surfaces skips the synthesis population step with "no new surfaces — skipped" annotation. | REQ-243 |
| T315 | Automated | Rename Novel: create a Novel with slug "my-novel". Call `manage_novel (action: rename, "my-novel", "my-novel-v2")` — assert `[OK]`, novel now accessible under new slug. Call `manage_novel (action: resume, "my-novel")` — assert `[STATE_CONFLICT]`. Call `manage_novel (action: resume, "my-novel-v2")` — assert Novel state restored. Assert renamed Novel metadata reflects new slug in `spec_health`. Assert rename to existing slug returns `[STATE_CONFLICT]`. Assert rename of non-existent Novel returns `[NOT_FOUND]`. Assert Player badge returns `[FORBIDDEN]`. | REQ-256 |
| T316 | Automated | List Novels: create two Novels (A and B). Call `manage_novel (action: list)` — assert both slugs listed with metadata (name, last_played, entity_count, active). Assert active Novel marked. Call `manage_novel (action: end)` on A — assert A absent from listing. Call `manage_novel (action: list)` on a clean server — assert empty list with empty-state marker. Assert `manage_novel (action: list)` is callable regardless of badge — both Player and Game Master see same listing. | REQ-257 |
| T317 | Automated | Novel info: create a Novel with entities, NPCs, lore entries, and an active adventure. Call `manage_novel (action: info)` — assert output includes slug, name, created_at, last_played, entity_count, adventure_module, session_count, and total_combat_rounds. Assert `manage_novel (action: info, slug="my-novel")` with a non-active Novel returns same fields. Assert `manage_novel (action: info, slug="nonexistent")` returns `[NOT_FOUND]`. Assert `manage_novel (action: info, format="json")` returns all metadata fields in structured format matching `spec_health` novel fields. | REQ-258 |
| T318 | Automated | Update Novel description: create a Novel with name "Original Name". Call `update_novel(description="A tale of adventure")` — assert `[OK]`, description stored. Call `manage_novel (action: info)` — assert description field present. Call `badge_briefing` — assert description appears under novel token. Call `update_novel(name="New Name", description="Revised")` — assert both fields updated. Call `update_novel()` with no fields — assert `[ERROR] [INVALID_INPUT]`. Assert Player badge returns `[FORBIDDEN]`. Assert `manage_novel (action: end)` then `manage_novel (action: resume)` — assert description persists. | REQ-259 |
| T319 | Automated | Granular synthesis activation: build with synthesis active across 7 modules. Call `manage_synthesis (action: toggle, "lore_templates", true)` — assert `[OK]` and items appear in `badge_briefing`. Call `manage_synthesis (action: toggle, "lore_templates", false)` — assert the module is disabled and its items are absent from `badge_briefing`. Call `manage_synthesis (action: toggle, "unknown_module", true)` — assert `[INVALID_INPUT]` with valid module names enumerated. Assert `spec_health` reports per-module activation status. Assert module toggle is Novel-scoped — restart preserves toggle state. Call `manage_synthesis (action: deactivate, "lore_templates", <key>)` — assert that item is absent from `badge_briefing` while sibling items remain; call `manage_synthesis (action: activate, "lore_templates", <key>)` — assert it returns and the opt-out survives a revert/re-synthesis. Assert Player badge returns `[FORBIDDEN]` on activation/deactivation of non-`[player]` items. Assert Player can call `manage_synthesis (action: deactivate)` on own `[player]` items — item hidden from player briefing. Assert Player calling `manage_synthesis (action: activate)` on a `[ruleset]` item returns `[FORBIDDEN]`. Assert `manage_synthesis (action: revert)` resets all `[supplementary]` items to inert while `[vendor]` items stay active. | REQ-260 |
| T320 | Automated | Player synthesis: build with synthesis active. Call `manage_synthesis (action: player_add, "action_patterns", "feint-suggestion", "When I feint, suggest deception check")` — assert item appears in Player `run_command (action: suggest)` output and in GM `badge_briefing` (default shared scope). Call `manage_synthesis (action: player_add, "voice_examples", "growl", "Get away!", [], "player")` — assert item visible to Player badge, absent from GM badge. Call `manage_synthesis (action: player_list)` — assert both items listed with module, key, preview, and scope. Call `manage_synthesis (action: player_remove, "action_patterns", "feint-suggestion")` — assert item removed. Call `manage_synthesis (action: player_remove)` on a Tier 1 `[ruleset]` item — assert `[RULE_VIOLATION]`. Call `manage_synthesis (action: list)` as GM — assert `[player]` items visible with source tag. GM attempts `manage_synthesis (action: player_add)` — assert `[FORBIDDEN]`. Assert player items survive server restart. Assert `manage_synthesis (action: revert)` does not remove `[player]` items. Assert per-module cap of 15 enforced. | REQ-261 |
| T321 | Automated | Novel synthesis: create a Novel with populated NPCs, lore entries, story journal entries, and faction state. Call `manage_synthesis (action: run)` — assert internal items carry the `[supplementary]` tag with `novel://<slug>/` source URIs and appear in `manage_synthesis (action: list)`. Call `manage_synthesis (action: revert)` — assert `[supplementary]` items are removed. Call `manage_novel (action: end)` — assert synthesis items are discarded with the Novel JSON. Assert Player may deactivate internal items scoped `shared` or `player` via `manage_synthesis (action: deactivate)`. | REQ-262, REQ-103, REQ-265, REQ-260 |
| T322 | Automated | Novel synthesis tool: create a Novel with an NPC possessing personality fields (description, voice, goals). Call `manage_synthesis (action: run)` — assert voice example items produced with `source: novel://<slug>/npc/<npc_id>`. Call again with no state changes — assert up-to-date message with ISO 8601 timestamp. Call `manage_synthesis (action: run, force=true)` — assert re-synthesis regardless of staleness. Assert Player badge returns `[FORBIDDEN]`. Assert items are inert (inactive) by default — GM must activate via `manage_synthesis (action: activate)`. | REQ-263 |
| T323 | Automated | Novel synthesis auto-trigger: set `TTRPG_SYNTHESIS_AUTO_TRIGGER=on_session_start`. Change `TTRPG_SESSION_ID` — assert `manage_synthesis (action: run)` triggers, items appear in `manage_synthesis (action: list)` with `activated: false`. Set to `off` — assert no auto-trigger on session change. Set to `on_scene_change` — call `manage_scene (action: set, "new scene")` — assert synthesis triggers. Assert `spec_health` shows `synthesis_auto_trigger: <threshold>`. Create a ruleset-free Novel with no state — assert synthesis produces `[supplementary] [empty — no state]` markers. | REQ-264 |
| T324 | Automated | Novel synthesis removal: create a Novel with `[supplementary]` synthesis items. Call `manage_synthesis (action: revert)` — assert `manage_synthesis (action: list)` returns zero `[supplementary]` items. Assert Tier 1 `[ruleset]`/`[vendor]` items unchanged. Call `manage_synthesis (action: revert)` again — assert idempotent, no error. Assert Player badge returns `[FORBIDDEN]`. | REQ-265, REQ-103 |
| T325 | Automated | Novel synthesis confidence: create a Novel with an NPC carrying explicit personality text. Call `manage_synthesis (action: run)` — assert voice example item carries `[supplementary] [MEDIUM]`. Create a story journal entry and call synthesis — assert theme-detection item carries `[supplementary] [LOW]`. Edit the NPC personality, call synthesis — assert `collected_at` timestamp updated. Assert `MEDIUM` items always correspond to explicit-field sources; `LOW` items always correspond to inference sources. | REQ-266 |
| T326 | Automated | Synthesis in badge_briefing: create a Novel with active synthesis items. Call `badge_briefing` under GM badge — assert synthesis items appear under respective sections tagged `[supplementary]` alongside `[ruleset]`, `[vendor]`, and `[player]` items. Switch to Player badge — assert only synthesis items with scope `shared` or `player` visible; `game_master`-scoped items absent. Call `manage_synthesis (action: deactivate)` on a synthesis item scoped `shared` — assert item hidden from Player badge. Call `manage_synthesis (action: revert)` — assert no synthesis section in `badge_briefing` (no empty-section marker). | REQ-265, REQ-032, REQ-260 |
| T327 | Automated | Synthesis in dashboard: create a Novel with synthesis items in voice_examples and lore_templates modules. Call `resources/read` on `synthesis://status` — assert synthesis column present in per-module table alongside Ruleset Wisdom column. Assert non-zero counts for voice_examples and lore_templates in the synthesis column. Call `manage_diagnostics (action: health)` — assert `synthesis_status` with per-module activated/total counts and `synthesis_last_run` timestamp. Call `manage_synthesis (action: revert)` — assert synthesis column shows zero counts. | REQ-266, REQ-230 |
| T334 | Automated | Server notes: call `manage_note (action: set_server, "campaign-bible", "The old gods were banished to the outer dark")` — assert stored. Call `manage_note (action: list_server)` — assert returns `{key: "campaign-bible", preview: "The old gods were banished to the outer dark"}`. Call `server-notes://campaign-bible` — assert full content returned. Restart server — assert server note survives. Create and `manage_novel (action: end)` — assert server notes persist. Switch to Player badge — assert `manage_note (action: set_server)`, `manage_note (action: remove_server)`, `manage_note (action: list_server)`, and `server-notes://<key>` all return `[FORBIDDEN]`. Call `manage_diagnostics (action: health)` — assert `server_notes` count present. Call `manage_note (action: remove_server, "campaign-bible")` — assert `manage_note (action: list_server)` is empty. | REQ-285 |
| T289    | Automated | Safety protocol status: build a server with a known badge-gating defect — assert `spec_health.safety_protocols.badge_boundary` reports `offline`. Fix the defect — assert reports `online`. Induce a non-blocking failure in S16 (narrative state) — assert relevant property reports `degraded`. Assert all four properties present in `spec_health` output. Assert a ruleset-free build reports `state_loss` and `badge_boundary` as `online`, `data_corruption` and `unrecoverable_crash` as `unverified`. | REQ-269 |
| T290    | Manual    | Artifact version identification: build a server and inspect the first line of each handoff artifact — assert each begins with `<!-- built against Holonovel spec vXX.XX.XX -->` matching `spec_health.spec_version`. Remove the comment from one artifact — assert handoff verification flags a defect. Assert version mismatch between artifact and `spec_health` is a handoff defect. | REQ-270 |
| T291    | Automated | AGENTS.md structure: build a server and inspect AGENTS.md — assert four sections present in order: Code Map, Verification, Troubleshooting, Build Context. Assert each section has non-empty content. Assert Build Context includes spec version, build date (ISO 8601), builder model identifier, ruleset content hash, and holonovel version. Assert missing section or empty content produces a handoff defect. | REQ-271, REQ-153 |
| T292    | Manual    | Stock elements catalog: build a server against Tin Lanterns — assert DECISIONS.md (4) contains a `stock_elements` table with character archetype, monster, location, lore pattern, and generation table entries. Rebuild with unchanged ruleset hash — assert the catalog is referenced, not re-extracted. Mutate the source — assert delta extraction updates only changed entries. | REQ-272, REQ-044 |
| T293    | Automated | Reproducibility tolerance: execute Phase 1 independent verification against a known-good build. Assert seed-pinned dice and status prefixes match exactly. Assert natural-language prose matches structurally (non-empty, ±20% word count) without verbatim comparison. Assert a dice mismatch classifies as Discrepancy. Assert a prose-only mismatch classifies as Unclassifiable. Assert count mismatch within zero tolerance classifies as Pin drift. | REQ-273 |
| T294    | Manual    | Verifier confidence score: execute Phase 2 comparison with 3 Discrepancies out of 10 total comparisons — assert confidence score = 0.70 (FAIL). With 0 Discrepancies, 2 Pin drifts (operator-confirmed), 8 matches — assert score = 0.84 (PARTIAL). With 0 Discrepancies, 10 matches — assert score = 1.0 (PASS). Assert per-workflow component weights are recorded in verifier evidence. | REQ-274 |
| T295    | Manual    | Evidence hash commitment: compute SHA-256 of DECISIONS.md before Phase 1 and record it. After operator supplies unredacted DECISIONS.md, compute its hash — assert match. Modify the unredacted DECISIONS.md after the commitment — assert hash mismatch recorded as "evidence tampered" Discrepancy. Assert mismatch blocks Phase 2. | REQ-275 |
| T296    | Automated | Verifier model criteria: execute independent verification with same-provider-same-architecture model — assert verifier records the finding but does not block. Execute with different-provider model — assert no finding. Assert verifier evidence record includes model identity fields. | REQ-276 |
| T297    | Automated | Fixture evolution: modify the Tin Lanterns ruleset source such that Appendix B.3 golden transcript fails replay. Assert the fixture version bumps per the evolution contract. Assert the citing REQ is recorded in the fixture changelog comment. Assert transcript and witness values are updated. Assert a fixture with mismatched transcript and witness values is flagged as a spec defect by `npm run validate`. | REQ-277 |
| T298    | Automated | Build-phase-map staleness: run `npm run assemble` — assert `spec/build-phase-map.md` content hash comment is updated. Modify one spec file — assert `npm run validate` reports a stale-hash warning with the file name. Compute the current hash and overwrite the stale one — assert warning clears on next validate run. | REQ-278 |
| T348 | Automated | Counterpart AI role: set `TTRPG_AI_ROLE=counterpart`. Call `set_badge("player")` — invoke `badge_briefing` and assert orientation content (foundations, anti-slop, tone) is GM-oriented. Call `set_badge("game_master")` — assert orientation content is Player-oriented. Call `set_badge("none")` — assert Editor-badge briefing per REQ-136. Set `TTRPG_AI_ROLE=game_master` — assert `badge_briefing` orientation is always GM-oriented regardless of active badge. Set `TTRPG_AI_ROLE=player` — assert orientation is always Player-oriented. | REQ-304 |
| T349 | Automated | Observer mode: call `set_badge("observer")` — assert returns `[OK] Active badge: observer — read-only spectator mode`. Call `manage_scene (action: set, "test")` — assert `[FORBIDDEN]` with corrective action citing `set_badge`. Call `manage_context (action: discover)` — assert succeeds. Call `badge_briefing` — assert orientation includes dual-role instruction. Call `manage_character (action: sheet, entity_id)` — assert succeeds. Switch to player badge then back to observer — assert `[FORBIDDEN]` still applies for mutating tools.. Assert the Observer refusal for a mutating action on a listed tool is recorded as a boundary entry, `run_command` look/inventory stay permitted while `go`/`take` refuse (REQ-309h), and `close_session` is refused with `set_badge` as the escape (REQ-032c). | REQ-305, REQ-032c |
| T350 | Automated | Adjustable autonomy: call `manage_staging (action: autonomy, {level: "full", confirmation: "auto", safety: "safe", creativity: "standard"})` — assert `[OK] Autonomy set`; invoke `badge_briefing` — assert the autonomy state and all four sliders are visible. Set `level=mechanical_prompt` — assert the briefing carries the pause directive naming `manage_scene (action: choices)` and `respond_decision`, and that the directive is absent at `level=full`. Assert the Player badge `manage_staging (action: autonomy)` returns `[FORBIDDEN]`. Restart the server and resume the Novel — assert the slider values persist. Safety ladder through `manage_combat (action: damage)` on a death-condition ruleset: `safe` — a lethal blow floors at 0 HP, applies the incap condition, never the death condition, and states "no permanent death"; `moderate` — a non-overkill zeroing blow incapacitates while an overkill blow applies the death condition; `hardcore` — any zeroing blow applies the death condition with no warning. On a ruleset with no declared death condition, assert the tier reports `death condition unavailable` and the target stays incapacitated. | REQ-306 |
| T351 | Automated | Entity presence: call `manage_scene (action: set, "Dark corridor", characters_present=["rogue_01"])` — assert `party://current` shows rogue present, wizard not present with `[not present]`. Call `manage_staging (action: presence, ["wizard_01"], "Camp")` — assert scene description unchanged, wizard present. Call `manage_staging (action: presence, [])` — assert all entities not present. Entity listing in `badge_briefing` — assert `[not present]` markers and `last_location` fields. `manage_character (action: set_active)` to non-present entity — assert no error, `knowledge_state` renders "Entity not present" marker. | REQ-307 |
| T352 | Automated | Knowledge gating by presence: set scene to corridor with rogue only present. Call `manage_lore (action: reveal, "floor_trap", "rogue_01")` — assert rogue's `knowledge_state` includes trap. Set scene to camp with wizard only present — assert wizard's `knowledge_state` does NOT include trap. Reunite party (`characters_present` includes all). Assert rogue's trap knowledge retained, wizard's still excludes trap. Call `manage_lore (action: reveal, "floor_trap", "wizard_01")` — assert wizard now knows trap. | REQ-308 |
| T353 | Automated | World and narrative surface prominence: build with `TTRPG_WORLD_PROMINENCE=secondary` — assert World tools in secondary help category, world-model state folded into scene state in `badge_briefing`, `run_command (action: suggest, "go north")` returns no parser commands. Build with `TTRPG_WORLD_PROMINENCE=visible` — assert world-model and narrative tools in primary help categories, dedicated world-model state section in `badge_briefing` with empty-state marker when unpopulated, `run_command (action: suggest, "go north")` returns parser command alongside TTRPG tools. Build with `TTRPG_WORLD_PROMINENCE=prominent` — assert parser `command` is a top-level help entry, world CRUD tools in primary setup category, world-model state in decision-critical `badge_briefing` group, `run_command (action: suggest, "go north")` returns parser command before TTRPG tools. Assert ruleset-free build skips B12 and records no `TTRPG_WORLD_PROMINENCE` value. On the same ruleset-free Novel, the `observer` badge resolves `run_command (action: execute, "look")` and `inventory`, while `go north` and `take <thing>` return `[FORBIDDEN]`. | REQ-309 |
| T301 | Automated | Ruleset-native synthesis extraction: run Discovery on a ruleset with GM advice chapters and example-of-play dialogues. Assert synthesis items produced in ≥4 of 7 modules with `[ruleset]` tag and source anchors. Assert items are sorted into correct module slots (example-of-play → voice_examples, GM advice → briefing_order, etc.). Assert ruleset-free mode (B1=none) produces empty synthesis modules recorded as "ruleset-free" in DECISIONS.md. | REQ-225 |
| T302 | Automated | Narrative voice profiles: run Discovery on a ruleset with `Suggested Reading`, `Suggested Viewing`, or equivalent sections. Assert narrative voice items extracted with source anchors. Assert items tagged `[ruleset]` and placed in narrative_voices module. Assert ruleset without such sections produces no narrative voice items. | REQ-226 |
| T303 | Automated | Two-tier synthesis model: build with synthesis active. Assert `manage_synthesis (action: list)` returns ruleset-native `[ruleset]` items and synthesis `[supplementary]` items distinguished by source tag. Assert `manage_synthesis (action: revert)` removes `[supplementary]` items only. Assert `[ruleset]` items survive `manage_synthesis (action: revert)`. | REQ-227 |
| T304 | Automated | Synthesis consistency during spec-driven updates: perform a Minor spec-driven update that adds a tool surface. Assert the gap audit records the old surface was removed and synthesis items for that surface are flagged for GM review. Assert `badge_briefing` under GM badge includes advisory about removed surface. Assert `manage_synthesis (action: revert)`+re-activation preserves existing items for unchanged surfaces. | REQ-228 |
| T305 | Automated | Adventure synthesis linkage: call `manage_adventure (action: load)` on an adventure with synthesis data. Assert adventure-linked synthesis items appear in `manage_synthesis (action: list)` tagged with the adventure slug. Assert `manage_novel (action: end)` removes adventure-linked items. Assert `manage_synthesis (action: revert)` does not remove adventure-linked items. | REQ-229 |
| T306 | Automated | Synthesis status dashboard: call `resources/read` on `synthesis://status` — assert per-module table counts ruleset-native items separately from community items. Assert `spec_health` reports synthesis_status with per-module activated/total counts. Assert dashboard is accessible under both badges. | REQ-230 |
| T307 | Automated | Per-module synthesis toggle: call `manage_synthesis (action: toggle, "voice_examples", false)` — assert voice_example items absent from `badge_briefing`. Call `manage_synthesis (action: toggle, "voice_examples", true)` — assert items restored. Assert toggle of unknown module returns `[INVALID_INPUT]`. Assert toggle is Novel-scoped and persists across restarts. | REQ-231 |
| T309 | Automated | Convergence cache key: build with the same ruleset twice. On the second build, assert the cache-key match triggers "cached — skipping Discovery" with the date of the prior build. Assert DECISIONS.md records the cache hit. Change one section of the ruleset — assert cache miss triggers full Discovery. Assert the cache key is computed from the ruleset content hash plus the holonovel package version (B10). | REQ-244 |
| T310 | Automated | Pre-computed synthesis manifest: build holonovel/ with a provider doc containing synthesis data. Assert `synthesis_manifest.json` is populated with `[ruleset]` items per module. Assert manifest includes items with source anchors, confidence, and module tags. Assert ruleset-free build produces empty `synthesis_manifest.json`. | REQ-245 |
| T328 | Automated | Narrative orientation: call `manage_context (action: recap)` after a session with scene changes. Assert `narrative_orientation` section includes recent plot beats, unresolved threads, and party state. Call `manage_novel (action: end)` then `manage_novel (action: create)` — assert `manage_context (action: recap)` returns empty orientation. Assert orientation references lore entries that fired during the session. | REQ-279 |
| T329 | Automated | Source-anchor citation: call `lookup_spell("fireball")` — assert output includes source anchor (section/file reference). Call `lookup_monster("goblin")` — assert source anchor present. Assert `lookup_equipment` output includes source anchor. Assert ruleset-free mode does not include source anchors in lookup responses. | REQ-280 |
| T330 | Automated | Narrative-threads section token: create a Novel with a countdown, a non-default NPC disposition, two characters with one story-journal bond each, an unresolved decision, a `shared` vow, and a `game_master`-scope vow. Under the GM badge, assert `### Narrative threads` carries the countdown, the NPC disposition, the unresolved decision, the bond, both vows, the vow-countdown suggestion, and the vow–lore coupling advisory. Under the Player badge, assert the own-entity bond, the shared countdown, and the shared vow render while the other entity's bond, the unresolved decision, the NPC disposition, the GM-scope vow, the suggestion, and the coupling advisory do not. Assert a Player briefing with no visible thread renders the `[No unresolved threads.]` marker rather than omitting the section. | REQ-281, REQ-281b, REQ-281c |
| T336 | Automated | Knowledge-state section token: call `manage_lore (action: reveal, "floor_trap", "rogue_01")`. Assert `badge_briefing` under the GM badge includes the `### Knowledge state` section listing `Secret: floor_trap — …`. Set the active entity to an entity not present in the current scene — assert the section renders `[Entity not present in this scene]` above the retained knowledge. Assert the Player badge sees only its own entity's knowledge. On a fresh Novel with no active entity — assert the section renders `[No active entity — knowledge state unavailable.]`. | REQ-286 |
| T331 | Automated | Scene-state ledger: call `manage_scene (action: set, "Tavern", "Merry tavern")`. Assert badge_briefing includes scene token with current location and description. Call `manage_scene (action: set, "Forest", "Dark forest")` — assert prior scene pushed to ledger. Call `manage_history (action: undo)` — assert ledger restored to prior scene. Assert `manage_context (action: recap)` includes scene transitions. | REQ-076 |
| T332 | Automated | NPC voice directive: call `manage_character (action: personality, npc_id, voice="Gruff and impatient")` on an NPC. Assert `badge_briefing` under GM badge includes NPC voice directive with the personality fields. Assert the voice directive includes positive framing ("SHALL") and negative counsel ("should NOT") per REQ-282. Assert Player badge does not see GM-only voice directives. | REQ-282 |
| T333 | Automated | Verb coverage tiers: build with a populated world model containing openable doors, readable books, and wearable items. Assert `command("help")` enumerates core tier verbs (7), standard tier verbs (12+ depending on world-model supports), and extended tier verbs per REQ-222, grouping by tier and by category with a one-line description for each verb. Assert ruleset with no additional verbs reports 0 extended. Assert `command("verbs")` produces byte-identical output to `command("help")`. | REQ-283 |
| T335 | Automated | Vow tracking: call `manage_vow (action: set, "vengeance", "Track down and defeat the brigand leader", entity_id, difficulty="troublesome")`. Assert `badge_briefing` includes the narrative-threads entry with the vow description, parties, and `0/10` milestones. Call `manage_vow (action: resolve, "vengeance")` before the track completes — assert `[STATE_CONFLICT]` naming the milestones. Advance milestones to the rank-track total (or accept the linked countdown and fill it) — assert resolve becomes eligible, the consequence is recorded as a story-journal entry anchored `vow:vengeance`, and the linked countdown is removed. Assert `manage_context (action: recap)` renders the resolved vow as fulfilled. Set a second vow, then `manage_vow (action: forsake, ...)` — assert `[vow-forsaken]` in the recap and that it drops out of the briefing's active list; `manage_vow (action: list)` returns both records. | REQ-289 |
| T337 | Automated | Oracle tool: call `manage_scene (action: oracle, "Is the door locked?", "unlikely", seed="test")` — assert returns Yes/No with modifier annotation. Call `manage_scene (action: oracle, "What's behind the door?", "50_50", seed="test")` — assert returns result. Assert deterministic output with same seed. Assert `manage_scene (action: oracle, "...")` with likelihood omitted defaults to `50_50` and returns a result. | REQ-291 |
| T338 | Automated | Adventure catalog: call `manage_adventure (action: list)` on a server with indexed adventure modules. Assert each entry includes slug, title, and ruleset compatibility. Call `manage_adventure (action: list, filter="fantasy")` — assert filtered results. Assert `manage_adventure (action: list)` on empty catalog returns empty-state marker. | REQ-292 |
| T339 | Automated | Genre declaration: call `manage_novel (action: genre, "horror")` on an active Novel. Assert `manage_novel (action: info)` reports genre. Assert `spec_health` includes genre field. Call `manage_novel (action: genre, "fantasy")` — assert updated. Assert `manage_novel (action: genre, "invalid_genre")` returns `[ERROR] [INVALID_INPUT]` with valid genres enumerated. | REQ-294 |
| T340 | Automated | Genre-filtered generation: set genre to "horror" on a Novel. Call `manage_adventure (action: generate_encounter, "forest clearing")` — assert encounter elements include horror-appropriate tropes. Set genre to "fantasy" — assert encounter elements shift to fantasy-appropriate tropes. Assert `manage_adventure (action: generate, "dungeon")` respects genre in adventure scaffold. | REQ-295 |
| T341 | Automated | Knowledge-graph resource: create a Novel with entities, NPCs, lore entries, and an adventure. Call `graph://novel` — assert nodes for entities, NPCs, and lore entries with edges for relationships (disposition, location, adventure linkage). Assert `graph://novel?format=json` returns structured data. Assert empty Novel returns graph with only the novel root node. | REQ-296 |
| T342 | Automated | Dynamic lore: call `manage_lore (action: set, "tavern_secret", "The barkeep is a retired assassin", triggers=["tavern", "barkeep"])`. Assert `badge_briefing` includes lore item when scene description matches triggers. Call `manage_lore (action: toggle, "tavern_secret")` to disable — assert item absent from briefing. Call `manage_lore (action: toggle, "tavern_secret")` to enable — assert item returns. Call `manage_lore (action: remove, "tavern_secret")` — assert item removed. Create `shared_fact` with `badge_scope="game_master", visibility="shared"` and `gm_secret` with no `visibility`; switch to Player — assert `badge_briefing`, `lore://active`, and `graph://novel` include `shared_fact` and omit `gm_secret`, and `manage_lore (action: get, "gm_secret")` returns `[NOT_FOUND]`. Call `manage_lore (action: reveal, "well_secret", <entity>)` — assert the entry becomes `player_discovered`, appears in that entity's knowledge state while present, and disappears after `manage_staging (action: presence, [])` clears presence. | REQ-083, REQ-307 |
| T343 | Manual    | Adjusted thresholds: build with a ruleset whose indexed-item count exceeds 200. Assert the confidence threshold is lowered per REQ-098 and DECISIONS.md records the adjusted threshold with justification. Assert ruleset under 200 indexed items uses the standard threshold. Assert adjusted thresholds survive convergence re-verification. | REQ-299 |
| T344 | Manual    | Structured failure diagnostics: induce a G2 failure on manage_combat (action: init) turn-order mismatch. Assert DECISIONS.md (5) contains a diagnostic record with gate name, failing test ID, REQ citation, expected turn order, actual turn order, and a diff. Assert resolution field transitions from pending to converged on fix. | REQ-300 |
| T345 | Manual    | Convergence loop audit trail: run convergence with ≥2 iterations. Assert DECISIONS.md (5) contains traceable records per iteration: iteration number, REQ/test addressed, change summary, re-test result, and token cost. Assert convergence_summary includes total iterations, final disposition per REQ, and aggregate token cost. | REQ-301 |
| T346 | Automated | Per-section content hashing: build with a ruleset containing 10 sections. After initial build, change one section's content. Assert the delta detection identifies the single changed section. Assert only the changed section re-runs extraction. Assert `spec_health.section_hashes` includes per-section hashes. Assert unchanged sections produce "[section unchanged — re-validating from previous build]" annotations. | REQ-302 |
| T347 | Manual    | Scoped re-verification: perform an incremental extraction where 2 of 5 sections changed. Assert Pattern Buffer sub-workflows for unchanged sections are skipped with annotations. Assert cross-section sub-workflows run in full. Assert final Pattern Buffer summary distinguishes "skipped (unchanged)" from "passed" sub-workflows. | REQ-303 |
| T354 | Automated | Implicit action hints: create a world model with a locked chest and an iron key in the room. Call `command("open chest")` — assert `[RULE_VIOLATION]` with hint naming the iron key and its location. Call `command("unlock chest")` — assert `[OK]`. Call `command("open chest")` — assert `[OK]`. Remove the iron key, call `command("open chest")` on a new locked chest — assert `[RULE_VIOLATION]` with no hint (no reachable key). Assert hint format matches: `Hint: You need the <object name> (<location>) first.` A readable inscription inside a closed transparent jar — assert `Hint: The inscription is inside the glass jar — open it first.` A vehicle in an adjacent room with an open exit — assert direction-bearing hint for `command("enter raft")`. A switched-off lantern — assert no hint. A container in an adjacent room — assert no hint (not covered by implication contract). | REQ-284 |
| T553 | Automated | Bound-key unlock enforcement (REQ-284f): create a locked door bound to a key whose key thing is in another room. `command("unlock door")` — assert the locked warning and no hint. Move the key thing to the room — assert the REQ-284a hint names the key. Take the key — `command("unlock door")` asserts `[OK]`. Create an unbound lockable door — `command("unlock door")` asserts `[OK]` (freely unlockable). | REQ-284f |
| T355 | Automated | Campaign Memory: after a session with 2 NPCs, 3 scene changes, 1 faction clock advancement, and 1 story journal decision, assert `spec_health` campaign_memory counts ≥ thresholds. Assert `badge_briefing` includes `## Campaign Memory` section with facts prioritized by scene relevance. Create an NPC with personality fields — assert per-NPC fact appears after NPC participates in combat (REQ-043). Advance a faction clock — assert per-thread fact appears. Change scene 3 times — assert per-location facts appear. Assert `manage_archive (action: export, "json")` includes `campaign_memory`. Assert facts survive Novel persistence. | REQ-310 |
| T356 | Automated | NPC memory model: create NPC "Blacksmith" with `goals="Repay debt"`. Import player entity "Fighter". Set scene to forge with both present. Call `manage_condition (action: apply, "blacksmith", "frightened")` — assert NPC memory records the event with `disposition: hostile`. Assert `badge_briefing` `## NPC Memory` shows emotional state and the interaction. Set scene with only Fighter present — assert Blacksmith memory absent (not present in scene). Switch back — assert memory persists. Create second NPC "Innkeeper" with no prior contact — assert "no prior contact" marker. Assert `spec_health.npc_memory_count ≥ 1`. | REQ-311, REQ-307, REQ-308 |
| T357 | Automated | Pre-narration validation: create NPC, apply dead condition. Simulate AI narration claiming the dead NPC speaks. Assert engine rejects with `[REJECTED]` and corrective suggestion citing deceased state. Assert `spec_health.narration_rejection_count: 1`. Set `TTRPG_NARRATION_VALIDATION=off` — assert same narration passes through. Assert validation rejects damage claims exceeding ruleset maxima. Assert Player badge never receives invalid narration text. | REQ-312 |
| T358 | Automated | World reactivity: set `TTRPG_WORLD_REACTIVITY=on` and `TTRPG_NPC_AUTONOMY=on`. Create NPC with `goals="Steal the crown"`. Call `manage_scene (action: set, "Throne room")` — assert `## World in Motion` section includes NPC goal pursuit entry. Set `TTRPG_NPC_AUTONOMY=off` — assert no NPC goal-pursuit entry (non-NPC reactivity entries still surface). Create relationship (entity A `ally` entity B), then flip entity A to `rival` — assert campaign memory fact propagated to entity B. Accept a world change — assert it appears in campaign memory. Defer a change — assert it re-appears at next scene transition. Assert 4th deferral produces `[WARNING]` in `spec_health`. Set `TTRPG_WORLD_REACTIVITY=off` — assert `## World in Motion` absent. | REQ-233, REQ-233a, REQ-310 |
| T359 | Automated | Proactive action surfacing: create wizard entity with known 3rd-level spell slots. Set scene type to combat. Assert `badge_briefing` `## Available Actions` includes weapon attack and spell actions. Assert "Cast Fireball" appears only when 3rd-level slot available — spend the slot, assert "Cast Fireball" absent. Set scene type to social. Assert persuasion and deception actions appear instead of combat actions. Assert `run_command (action: suggest, "fight")` continues to return reactive results independently. Assert at most 8 actions listed. | REQ-084, REQ-084a, REQ-109 |
| T360 | Automated | Search-index coverage: build a server against a ruleset with a known table of contents. Call `manage_diagnostics (action: health)` — assert `search_index_coverage.coverage_pct` = 100 and `unmapped_sections` is empty. Call `manage_ruleset (action: search, "ability scores")` — assert at least one result from the character creation chapter. Call `manage_ruleset (action: search)` with a heading text from the ruleset's own TOC — assert result. Manually remove one heading's entry from the search index, call `manage_ruleset (action: search)` for that heading — assert zero results and `spec_health.search_index_coverage` drops below 100 with the unmapped heading listed. | REQ-315 |
| T361 | Automated | Device lifecycle: create a device `manage_world (action: create_thing, "lantern", {kind: "device", lit: true})`. Assert `command("switch on lantern")` returns `[OK]`. Assert lantern has `switched_on: true`. Assert `command("switch on lantern")` again returns `[WARNING]` (already on). Assert `command("switch off lantern")` returns `[OK]`. Assert `command("switch off lantern")` again returns `[WARNING]`. Assert `command("switch on nonexistent")` returns `[NOT_FOUND]`. Create a non-device thing — assert `command("switch on rock")` returns `[RULE_VIOLATION]`. Assert `manage_world (action: convert)` recognizes "It is switchable." and "It is switched on." property assertions. | REQ-316 |
| T362 | Automated | Vehicle lifecycle: create a world model with a vehicle `manage_world (action: convert, "A raft is a vehicle. 'A rickety wooden raft.' It is in the Underground Lake.")`. Assert vehicle is `enterable: true`, `portable: false`. Assert `command("enter raft")` returns `[OK]`. Assert player viewpoint is inside vehicle. Assert `command("look")` shows vehicle interior. Assert `command("exit")` returns to the Underground Lake. Assert `command("get out")` is equivalent. Assert `command("enter raft")` + `command("go north")` moves both player and vehicle. Assert vehicle persists at its last location when unoccupied. Assert `command("enter nonexistent")` returns `[NOT_FOUND]`. Assert `command("enter rock")` on non-enterable returns `[RULE_VIOLATION]`. Assert entering vehicle creates `[vehicle-entry]` story journal `moment` entry carrying the vehicle's interior description; assert exiting creates `[vehicle-exit]` entry. Assert vehicle entries appear in `manage_context (action: recap)` as `kind: "vehicle"` scene transitions and in `badge_briefing` under a `### Vehicle` block. Assert a CRUD-created vehicle carries `capacity` (default 4) and that `command("enter <vehicle>")` on a full vehicle returns `[RULE_VIOLATION]` while re-entering a vehicle the caller already occupies returns `[OK]`. Assert a passenger riding with the caller moves on `command("go <direction>")`, and that a closed door on the parked room blocks the move with `[WARNING]` while an open door lets the vehicle through. Assert the vehicle interior never appears as a node in `world://map`. | REQ-317 |
| T363 | Automated | Extended property contracts: create things with properties `manage_world (action: convert, "A silver ring is in the Entrance Chamber. It is wearable. A red mushroom is in the Entrance Chamber. It is edible. An iron lever is in the Entrance Chamber. It is climbable. A glass jar is a container. It is transparent. The inscription on the altar reads 'Beware the serpent.' The altar is in the Entrance Chamber. It is readable.")`. Assert ring is `wearable: true`. Assert mushroom is `edible: true`. Assert lever is `climbable: true`. Assert jar is `transparent: true`. Assert altar is `readable: true` with `read_text: 'Beware the serpent.'`. Assert `command("wear ring")` returns `[OK]`. Assert `command("eat mushroom")` returns `[OK]`. Assert `command("read altar")` returns the inscription text. Assert each property assertion is recognized by `manage_world (action: convert)`. Assert missing-property commands return `[RULE_VIOLATION]`. | REQ-318 |
| T364 | Automated | Extended parser commands: populate a world model with objects supporting all new standard-tier commands. Assert `command("wear hat")` succeeds for wearable thing in inventory. Assert `command("remove hat")` succeeds when worn. Assert `command("read scroll")` returns `read_text`. Assert `command("eat mushroom")` succeeds for edible in inventory. Assert `command("drink potion")` succeeds for drinkable in inventory. Assert `command("climb rope ladder")` resolves associated exit. Assert `command("enter tent")` succeeds for enterable. Assert `command("sit bench")` succeeds for supporter. Assert `command("stand")` succeeds. Assert `command("light torch")` succeeds for `lit` thing. Assert `command("extinguish torch")` succeeds. Assert `command("listen")` returns `[OK]`. Assert `command("listen")` reports a modeled `noise` cue from an adjacent room through an open exit and that a closed door suppresses it. Assert `command("smell")` returns `[OK]`. Assert `command("smell")` reports a modeled `scent` and that a closed container suppresses its contents' scent. Assert both return a neutral `[OK]` line when no cue is modeled. Assert `command("help")` lists `listen` and `smell` under standard. Assert `command("touch altar")` returns `[OK]`. Assert `command("again")` repeats last command. Assert `command("g")` is equivalent. Assert `command("help")` lists verbs grouped by tier. Assert `command("verbs")` reports per-tier counts. Assert all property-violation cases return `[RULE_VIOLATION]`. | REQ-319 |
| T365 | Automated | Narrative-intent verbs: populate a world model with an NPC in the current room. Assert `command("ask guard about crypt")` returns `[OK] You ask guard about crypt.` Assert `command("tell guard about amulet")` returns `[OK]`. Assert `command("give sword to guard")` transfers item from inventory and returns `[OK]`. Assert `command("show shield to guard")` does NOT transfer and returns `[OK]`. Assert `command("throw rock at guard")` moves rock from inventory into that room and returns `[OK]`. Assert `command("throw rock at statue")` where no NPC matches records a `[WARNING]` intent and deposits the rock in the current room. Assert an NPC in another room is not matched: `command("give sword to stranger")` returns `[WARNING]` and keeps the sword. Assert `command("give fixed_altar to guard")` returns `[RULE_VIOLATION]`. Assert `command("throw nonexistent at guard")` returns `[NOT_FOUND]`. Assert `command("ask nobody about crypt")` where nobody matches returns `[WARNING]`. | REQ-320 |
| T366 | Automated | Codex: call `manage_codex (action: set, "npc", "Blacksmith", {description: "Gruff, scarred", ac: 14, hp: 35}, "The village blacksmith", ["blacksmith", "village"])` — assert stored. Call `manage_codex (action: set, "npc", "Fighter", {...})` — assert upsert. Call `manage_codex (action: list, "npc")` under Game Master badge — assert all entries. Call `manage_codex (action: list, "npc")` with the Editor badge — assert all entries unfiltered. Call `manage_codex (action: get, "blacksmith")` — assert full record with data payload. Restart server — assert codex entries survive. Create and `manage_novel (action: end)` — assert codex entries persist. Call `manage_codex (action: import, "blacksmith")` under Game Master badge into an active Novel — assert NPC created with stored fields. Call `manage_codex (action: list, ...)` under Player badge — assert `[FORBIDDEN]`. Call `manage_codex (action: get, ...)` under Player badge — assert `[FORBIDDEN]`. Call `manage_codex (action: import, "blacksmith")` under Player badge — assert `[FORBIDDEN]`. Call `manage_codex (action: set, ...)` under Player badge — assert `[FORBIDDEN]`. Call `manage_codex (action: import, "my-adventure")` with kind `adventure` into an active Novel — assert world-model, NPCs, factions, lore, and synthesis linkages populated. Call `manage_codex (action: capture, "npc", "blacksmith")` from within a Novel — assert `source_novel` field populated. Call `manage_codex (action: capture, "adventure")` from a Novel with adventure content — assert Codex entry created with `source: captured:<slug>`. Call `manage_codex (action: capture, "adventure")` from a Novel with no adventure content — assert `[STATE_CONFLICT]`. Call `manage_codex (action: import, "blacksmith")` with no Novel active — assert `[STATE_CONFLICT]`. Call `manage_diagnostics (action: health)` — assert `codex` key reports counts partitioned by kind. Call `manage_codex (action: delete, "blacksmith")` — assert removed. Call `manage_history (action: undo)` — assert entry restored. Call `manage_codex (action: set, ...)` with no Novel active — assert `[OK]` (codex-first). Call `manage_codex (action: set, ...)` on an existing entry omitting `content` — assert stored content preserved. Call `manage_codex (action: set, ...)` omitting `kind`/`name` — assert `[INVALID_INPUT]`. | REQ-321 |
| T367 | Automated | Adventure generation codex: call `manage_adventure (action: generate, "The goblin king demands tribute")` with active Novel — assert scaffold at `adventure://generated/<anchor>`. Call `manage_adventure (action: generate, "The dragon hoard", target="codex")` with no Novel active — assert `[OK]`. Call `manage_codex (action: list, "adventure")` — assert entry present with `source: generated`. Call `manage_codex (action: get, "<slug>")` — assert full adventure data payload including title, premise, overview, hook, locations, npc_suggestions, encounter_seeds, genre_tags, sections. Restart server — assert Codex entry survives. Call `manage_adventure (action: generate, "The dragon hoard", target="codex")` again — assert entry replaced (same slug). | REQ-090 |
| T368 | Automated | Adventure loading codex: call `manage_adventure (action: load, "tomb-of-the-serpent-king")` with active Novel — assert world-model populated and NPCs created. Call `manage_adventure (action: load, "tomb-of-the-serpent-king", target="codex")` with no Novel active — assert `[OK]`. Call `manage_codex (action: list, "adventure")` — assert entry present with `source: loaded:tomb-of-the-serpent-king`. Call `manage_codex (action: get, "<slug>")` — assert full sections payload. Restart server — assert Codex entry survives. | REQ-079 |
| T369 | Automated | Vow-countdown coupling: call `manage_vow (action: set, "Find Crown", "Recover the lost Crown of Alara", parties=["pc_1"], difficulty="dangerous", scope="shared")` — assert `badge_briefing` narrative_threads includes countdown suggestion. Accept suggestion via decision workflow — assert 20-tick `clock_type: mission` countdown created with name `vow:Find Crown`. Call `manage_vow (action: milestone, "Find Crown")` — assert both milestone counter and countdown advance by one tick. Advance countdown to fill — assert vow becomes eligible for `manage_vow (action: resolve)`. Call `manage_vow (action: resolve, "Find Crown", "Found it", "Kingdom restored")` — assert countdown removed. Call `manage_vow (action: set, "Other Vow", "A minor task", parties=["pc_1"], difficulty="troublesome", scope="gm")` — decline countdown suggestion — assert vow functions with milestones-only (current behavior). | REQ-322 |
| T370 | Automated | run_command (action: resolve) tool: populate world model with rooms Entrance (exits: north → Hall), Hall (exits: south, north → Chapel, locked door north), Chapel. Call `run_command (action: resolve, "go north")` from Entrance — assert status `resolved`, room_context.name = "Hall". Call `run_command (action: resolve, "go north")` from Hall — assert status `blocked` with constraint `locked` and no `override_hints`. Inject two `door`-type catalog entries — `Knock` (`slots_remaining: 1`) attributed to the active entity, `Passwall` attributed to another entity — and call `run_command (action: resolve, "go north")` from Hall under the Game Master badge — assert status stays `blocked` with constraint `locked`, `override_hints` contains `Knock (1 slot remaining) can open it.`, and it also names `Passwall` (REQ-325c's GM clause enumerates all known overrides). Call `run_command (action: resolve, "go east")` where no east exit — assert `blocked` with constraint `exit`. Call `run_command (action: resolve)` under Player badge — assert `[FORBIDDEN]`. World model unpopulated — assert `no_world_model`. Assert tool appears in `tools/list`. | REQ-323, REQ-325 |
| T371 | Automated | Constraint override extraction: build against a ruleset containing Knock, Fly, Passwall, and Darkvision spells (or equivalent mechanics). Assert RULESET_MODEL.md records ≥4 constraint overrides with type, mechanic name, mechanic source, and source anchor. Assert each override classified by type (lockable, solid, dark, etc.). Build ruleset-free — assert scan skipped with "ruleset-free" annotation. | REQ-324 |
| T372 | Automated | Constraint override catalog: export a Novel, inject three `constraint_overrides` entries (two attributed to entity ids, one `match_all`), and import replace. Call `resources/read` on `constraints://active` as Game Master — assert all three are returned with type, mechanic source, and prerequisites. Call as Player with the first entity active — assert the attributed override plus `match_all`, not the other entity's. Call as Player with no active entity — assert only `match_all`. Assert `spec_health.constraint_override_counts` reports `{ total, by_type, by_source }` keyed by type and mechanic source, and is absent for the Player badge. | REQ-325 |
| T373 | Automated | Scene-world coupling: create world model with room "Throne Room" (exits: north, south; things: throne, chandelier). Call `manage_scene (action: set, "The royal chamber", location="Throne Room")` — assert `scene://current` includes `room_id`, `room_name: "Throne Room"`. Call `run_command (action: resolve, "look")` as GM — assert exits and contained things composable. Call `manage_scene (action: set, "The void", location="Nowhere")` — assert `location` is free-text, no `room_id`. Call `manage_scene (action: set, "The room", location="Throne")` — assert fuzzy match resolves to "Throne Room". Call `manage_history (action: undo)` — assert scene state restored. | REQ-326 |
| T374 | Automated | NPC-world coupling: create world model with rooms Forge and Inn. Call `manage_npc (action: create, "Blacksmith", location="Forge")` — assert NPC registered in Forge room. Call `run_command (action: resolve, "look")` from Forge — assert Blacksmith listed in room_context.present_npcs. Call `manage_npc (action: update, "blacksmith", location="Inn")` — assert Blacksmith no longer in Forge; `run_command (action: resolve, "look")` from Inn lists Blacksmith. Call `manage_npc (action: create, "Stranger", location="The Void")` — assert no room match; NPC carries free-text location only, not registered in any room. Assert `characters_present` on `manage_scene (action: set)` still governs badge_briefing NPC presence. | REQ-327 |
| T375 | Automated | Lore-world coupling: create world model with room Chapel, thing altar_01. Call `manage_lore (action: set, "altar_secret", "The altar hums with dark power", world_target="altar_01")`. Call `run_command (action: resolve, "examine altar")` from Chapel — assert lore triggers with `[world]` tag. Call `run_command (action: resolve, "look")` from Chapel (no target interaction) — assert lore does NOT trigger on keyword match alone. Call `manage_lore (action: set, "room_rumor", "The chapel feels wrong", triggers=["chapel"], world_target="chapel")`. Call `run_command (action: resolve, "look")` from Chapel with "chapel" keyword in scene — assert lore triggers on keyword match. Call `run_command (action: resolve, "enter chapel")` — assert lore triggers on room entry. Call `manage_lore (action: suggest)` — assert world-targeted lore returned when target reachable. | REQ-328 |
| T376 | Automated | Countdown-world coupling: create world model with room Guard Room. Call `manage_countdown (action: set, "ambush", 3, type="narrative", triggers=["on_room_enter(guard_room)"])`. Call `run_command (action: resolve, "go north")` from adjacent room into Guard Room — assert countdown advances by one tick. Navigate into Guard Room three times — assert countdown fires and is removed. Call `manage_countdown (action: set, "raid", 5, type="round", triggers=["on_room_enter(throne_room)", "on_thing_take(crown_01)"])`. Start combat — manage_combat (action: advance) four times — assert countdown at 1 tick remaining. Navigate into Throne Room — assert countdown fires. Remove countdown — assert no further trigger fires. | REQ-329 |
| T377 | Automated | Knowledge-world coupling: create world model with rooms Entrance, Guard Room, Chapel. Call `run_command (action: resolve, "go north")` from Entrance to Guard Room as entity "rogue_01" — assert `knowledge_state` includes "Guard Room" under "Explored" with timestamp. Call `run_command (action: resolve, "go north")` from Guard Room to Chapel — assert Chapel added. Return to Guard Room — assert no duplicate. Call `manage_scene (action: set, "Camp", characters_present=["rogue_01"])` — assert GM declaration overrides exploration presence. `knowledge_state` retains all prior exploration entries. Call `run_command (action: resolve, "look")` in Guard Room — assert NPCs seen added to knowledge. | REQ-330 |
| T378 | Automated | Story journal-world coupling: create world model with room Library. Call `manage_scene (action: set, "The library", location="Library")` (scene-world coupled). Call `manage_story (action: record, "moment", "Found the hidden map behind the bookshelf")` — assert entry auto-populates `room_id: "library"` and `scene_anchor` includes "Library". Call `manage_story (action: list)` — assert entry shows room name. Call `manage_scene (action: set, "The void", location="Nowhere")` (no match). Call `manage_story (action: record, "moment", "Drifted through nothingness")` — assert `room_id` absent. Call `manage_context (action: recap)` — assert "Library" in narrative_orientation for first entry, absent for second. | REQ-331 |
| T379 | Automated | Codex bootstrap: call `manage_codex (action: set, "adventure", "Dragon Hoard", {title: "The Dragon Hoard", premise: "A dragon demands tribute", suggested_beats: [{beat: "setup", scene_preview: "Enter the lair"}], sections: {}})` to create a Codex adventure entry with derived id `adventure_dragon_hoard`. Call `manage_novel (action: create, "my-game", codex_adventure="adventure_dragon_hoard")` — assert Novel created, the `suggested_beats` imported as `adventure-scaffold` beats, `adventure_set: true` in metadata, and a Codex provenance record in `codex_sources`. Call `manage_novel (action: create, "broken", codex_adventure="nonexistent")` — assert `[NOT_FOUND]` and no Novel save created. Call `manage_novel (action: create, "wrong-kind", codex_adventure="npc_blacksmith")` where blacksmith is kind `npc` — assert `[NOT_FOUND]` (wrong kind) and no Novel save created. | REQ-088, REQ-321 |
| T380 | Automated | Story journal to lore promotion: call `manage_story (action: record, "revelation", "The old well leads to the undercity")` — assert entry at index 0. Call `manage_codex (action: list))` — assert lore entry `the-old-well-leads-to-the-undercity` created with `source: story_journal:0`. Call `manage_story (action: list)` — assert journal entry unchanged (non-destructive). Call `manage_story (action: record, "decision", "We chose to trust the vampire")` — assert at index 1. Call `manage_codex (action: list))` — assert `[RULE_VIOLATION]`. Call `manage_codex (action: list), key="well-undercity-link")` — assert `[STATE_CONFLICT]` (key already taken). Player badge — assert `[FORBIDDEN]`. | REQ-333 |
| T381 | Automated | Novel archiving: create a Novel with entities, NPCs, lore entries, and an active adventure. Call `manage_archive (action: archive, "my-novel")` — assert file moved to `.holonovel-state/archive/my-novel.json`. Call `manage_novel (action: list)` — assert Novel absent. Call `manage_novel (action: list, filter="archived")` — assert Novel present with archive timestamp and metadata. Call `manage_novel (action: resume, "my-novel")` — assert `[STATE_CONFLICT]`. Call `manage_novel (action: info, "my-novel")` — assert read-only metadata returned. Call `manage_archive (action: unarchive, "my-novel")` — assert file restored to `.holonovel-state/novels/my-novel.json`. Set base-capability state before archiving — assert `manage_archive (action: unarchive)` restores it (REQ-434–443). Give an NPC a populated mind before archiving — assert `manage_archive (action: unarchive)` restores it (REQ-075f). Call `manage_novel (action: resume, "my-novel")` — assert full state intact. Call `manage_archive (action: archive, "my-novel")` while another connection has it active — assert `[STATE_CONFLICT]`. Create a same-slug Novel after archiving, then archive it — assert `[STATE_CONFLICT]` naming the existing archived path, and that the original archived copy is byte-unchanged; rename the live Novel and archive the renamed slug — assert both archived slugs list. Player badge `manage_archive (action: archive)` — assert `[FORBIDDEN]`. `spec_health.archived_novels` — assert lists the archived slug. | REQ-334 |
| T382 | Automated | Batch codex import: call `manage_codex (action: import, ["blacksmith", "innkeeper"])` — assert both NPCs created, single audit entry recorded, one undo snapshot restores both. Call `manage_codex (action: import, ["existing-npc", "nonexistent"])` — assert `[NOT_FOUND]` for `nonexistent` at index 1; assert `existing-npc` was NOT created (atomic rollback). | REQ-321 |
| T383 | Automated | Bidirectional codex sync: call `manage_codex (action: import, "blacksmith")` into Novel — assert NPC with `codex_source` created. Set personality and voice_examples on the NPC via `manage_character (action: personality)` and `manage_character (action: voice)`. Call `manage_codex (action: capture, "npc", "blacksmith", update_source=true)` — assert Codex entry "blacksmith" updated in-place (personality, voice_examples reflected), NOT a new entry. Call `manage_codex (action: get, "blacksmith")` — assert updated data payload. Call `manage_codex (action: capture, "npc", "guard-captain", update_source=true)` where guard-captain has no codex_source — assert `[STATE_CONFLICT]`. | REQ-321, REQ-332 |
| T384 | Automated | Codex provenance: call `manage_codex (action: import, "blacksmith")` into active Novel — assert NPC carries `codex_source: {id: "blacksmith", imported_at: <ISO>, codex_modified_at: <ISO>}`. Call `manage_novel (action: info)` — assert `codex_sources` includes `{id: "blacksmith", kind: "npc"}`. Update blacksmith Codex entry via `manage_codex (action: set)` (change description). Call `manage_diagnostics (action: health)` — assert `[codex-stale]` flag for blacksmith. Call `manage_codex (action: import, "blacksmith")` again — assert existing NPC updated (description changed, HP and conditions preserved), NOT duplicated. Call `manage_archive (action: clone, ...)` — assert cloned NPC retains `codex_source`. | REQ-332, REQ-258, REQ-097 |
| T385 | Automated | Scene beat taxonomy: call `manage_scene (action: set, "The hall darkens", beat="escalation")`. Invoke `badge_briefing` — assert scene state section includes `Beat: escalation` after scene type tag. Call `manage_context (action: recap)` — assert `beat_transitions` array includes `{from: "mid_scene", to: "escalation"}`. Call `manage_scene (action: set, "Still dark", beat="escalation")` — assert no new transition entry (same beat). Call `manage_scene (action: set, "Dawn breaks", beat="resolution")` — assert second transition entry. Assert `badge_briefing` shows `Beat: resolution`. | REQ-335 |
| T386 | Automated | Dramatic pacing signal: set `TTRPG_PACING_WINDOW=3`. Call `manage_scene (action: set, "Start", beat="setup")`. Perform 4 tool calls (any non-mutating tools). Invoke `badge_briefing` — assert `[pacing] Scene stabilized — 4 actions since last transition.` Call `manage_scene (action: set, "New scene")` — assert counter reset, pacing signal absent. Set `TTRPG_PACING_WINDOW=0` — assert no pacing signal after 20+ calls. | REQ-336 |
| T387 | Automated | Narrative arc visibility: call `manage_scene (action: set, "The hall is quiet", beat="setup")`, then `manage_scene (action: set, "Torches flicker", beat="escalation")`, then `manage_scene (action: set, "The door bursts open", beat="climax")`. Invoke `badge_briefing` under GM — assert `story_beats` line contains three-beat sequence with scene previews. Invoke under Player — assert only `shared`-scope beats visible. Perform 12 beat transitions — assert only most recent 10 appear. Empty Novel — assert `[No beats completed.]`. | REQ-337 |
| T388 | Automated | Faction autonomous advancement: create faction with `TTRPG_FACTION_AUTONOMY_INTERVAL=3`. Call `manage_scene (action: set, "Scene A")` — assert no autonomous tick (interval not yet met). Call scene transitions for Scenes B and C — assert clock advances by 1 autonomous tick on 3rd transition with `[autonomous]` annotation. Advance through Scenes D, E, F — assert 2nd autonomous tick on 6th transition. Create linked countdown and fill via autonomous tick — assert `[pending-fire]` in `badge_briefing`. Set interval to zero — assert no autonomous ticks. | REQ-338 |
| T389 | Automated | NPC goal pursuit: create NPC with `goals="Steal the crown"`, `disposition="suspicious"`. Set `TTRPG_NPC_AUTONOMY=on`. Call `manage_scene (action: set, "Throne room")` — assert `badge_briefing` World in Motion includes goal-pursuit suggestion. Accept suggestion — assert state change applies, suggestion absent on next transition. Defer — assert re-appears at next transition. Dismiss — assert does not re-appear. Set `TTRPG_NPC_AUTONOMY=off` — assert no suggestions. | REQ-339 |
| T390 | Automated | Discovered consequences: create countdown linked to Guard Room. Set entity absent (not in `characters_present`). Advance countdown to fire. Set entity present in Gatehouse (different location). Advance scene — assert no discovery. Set entity present in Guard Room — assert `[discovered]` story journal entry created with `discovered: true` and "Meanwhile, ..." orientation text. Countdown fires with entity present — assert standard `consequence` entry with `discovered` unset. Repeat with the entity present in an intervening scene since countdown creation and absent at fire — assert no discovery (since-creation absence). After a deferred fire, assert no `[discovered]` knowledge until the resolution transition (attribution resolved at discovery). | REQ-340 |
| T391 | Automated | Player-facing spatial surface: populate world model with rooms, exits, things. Invoke Player `badge_briefing` — assert scene state section includes room name, exit directions (no destination names), visible things (no internal IDs). Unpopulated world model — assert `[No world model — surroundings are as described by the GM.]`. Game Master `badge_briefing` — assert full world-model surface (IDs included). | REQ-341 |
| T392 | Automated | Scene from world model: call `manage_scene (action: set, "", location="Throne Room")` with Throne Room containing throne thing, chandelier, and 2 NPCs. Assert scene description derived from room description + contents. Call `manage_scene (action: set, "The royal chamber", location="Throne Room")` — assert explicit description used, not derived. Call `manage_scene (action: set, "The void", location="Nowhere")` — assert description parameter used alone (no match). Call `manage_history (action: undo)` — assert scene state restored. | REQ-342 |
| T393 | Automated | Unified intent: call `run_command (action: suggest, "convince the guard to let us pass", entity_id="bard_01")` — assert results grouped by domain (mechanical, spatial, social). Assert social domain includes guard's disposition and relationship. Call `run_command (action: suggest, "attack the goblin")` — assert only mechanical suggestions. Call `run_command (action: suggest, "sneak past")` — assert mechanical + spatial. Call under Player badge — assert all three domains return. | REQ-343 |
| T394 | Automated | Voice feedback: call `manage_character (action: signal, "voice_feedback", "She wouldn't say that — she'd say 'The door is trapped. Stand back.'")`. Assert `manage_character (action: sheet)` shows `[player-corrected]` voice example. Assert `badge_briefing` shows correction. Assert audit log entry recorded. Call 4th correction in same session — assert `[WARNING] Voice correction limit reached for this session.`. Change `TTRPG_SESSION_ID` — assert limit reset. | REQ-344 |
| T395 | Automated | Background knowledge: create entity with `background="Veteran of the Border Wars"`. Invoke `badge_briefing` — assert `knowledge_state` includes `background_knowledge` subsection with background text and boundary directive. Create entity with empty `background` — assert subsection absent. Update entity to add `background="Scholar of the Arcane"` — assert subsection appears on next briefing render. | REQ-345 |
| T396 | Automated | Narrative coherence attestation: after build completion, assert DECISIONS.md (6) contains `narrative_coherence` section sub-headed `@section evidence`. Assert attestation includes: (a) narrative-critical REQ implementation status, (b) badge_briefing narrative section population, (c) smoke-session transcript embedded or linked with ≥5 turns. Assert `spec_health` includes `narrative_coherence` flag with disposition. | REQ-346 |
| T397 | Automated | Voice codex capture: call `manage_character (action: signal, "voice_feedback", "She wouldn't say that — she'd say 'Stand back.'")` on an entity. Call `manage_codex (action: capture, "voice_profile", entity_id, update_source=true)` — assert Codex entry created with `kind: "voice_profile"`, `source_novel` populated, `original_text` and `corrected_text` pairs, and `[codex-corrected]` tag. Call `manage_codex (action: list, "voice_profile")` — assert entry present. Call `manage_codex (action: import, entry_id)` into a new Novel — assert matching entity's `voice_examples` includes the corrected snippet tagged `[codex-corrected]`. Call `manage_codex (action: capture, "voice_profile", entity_id)` without `update_source` — assert new entry created (not overwritten). Assert `badge_briefing` renders `[codex-corrected]` voice examples visually distinct from `[player-corrected]`. | REQ-347, REQ-321 |
| T398 | Automated | Faction-NPC coordination: create faction "Merchant Guild" with goal "Expand to East Dock". Create NPC "Guildmaster Kael" with `goals="Secure the East Dock contract"` and `disposition="suspicious"`. Set `TTRPG_FACTION_AUTONOMY_INTERVAL=3`, `TTRPG_NPC_AUTONOMY=on`. Call `manage_scene (action: set, "Scene A")`, then B, then C — assert autonomous tick fires on 3rd transition, faction clock advances, and Kael's goal pursuit suggestion is absent (suppressed). Assert `[faction-npc-coordination]` audit entry present. Call `manage_scene (action: set, "Scene D")` — no faction tick; assert Kael's goal pursuit suggestion appears in `## World in Motion`. Set `TTRPG_NPC_AUTONOMY=off` — assert faction autonomous ticks proceed without NPC coordination. | REQ-348 |
| T399 | Automated | Consequence-to-knowledge coupling: create countdown linked to Guard Room, 2 ticks. Set entity rogue_01 absent from `characters_present`. Advance countdown to fire via scene transitions. Set scene to Guard Room with rogue_01 present — assert `[discovered]` story journal entry AND `knowledge_state` includes `discovered_consequence` entry with countdown name, consequence text, and `source: discovered_consequence`. Create second countdown linked to Forge. Set rogue_01 AND wizard_01 absent. Advance to fire. Set scene to Forge with both present — assert both entities receive the knowledge entry independently. Assert discovered knowledge persists across scene transitions and Novel restart. | REQ-349, REQ-340, REQ-286 |
| T400 | Automated | Background lore triggering: create entity with `background="Veteran of the Border Wars"`. Create lore entry `border_treaty` with triggers `["border", "war", "treaty"]`, `badge_scope="shared"`, and `visibility="shared"`. Invoke `badge_briefing` — assert `knowledge_state` includes `[background-relevant]` subsection listing `border_treaty` with matched trigger, content preview, and key. Create second lore entry `gm_secret` with triggers `["war"]` and `badge_scope="game_master"` — assert it does NOT appear in Player `badge_briefing` background matches. Create entity with empty `background` — assert `[background-relevant]` subsection absent. Update entity background to `"Scholar of the Arcane"` and create lore `arcane_rumor` with triggers `["arcane", "magic"]` and `visibility="shared"` — assert background match updates on next briefing render. | REQ-350, REQ-345, REQ-083 |
| T401 | Automated | Pacing-triggered autonomy: set `TTRPG_PACING_WINDOW=3`. Create faction "Thieves Guild" with clock and NPC "Locke" with `goals="Crack the vault"`, `disposition="suspicious"`. Set `TTRPG_FACTION_AUTONOMY_INTERVAL=5`, `TTRPG_NPC_AUTONOMY=on`. Perform 4 tool calls without scene transition — assert pacing signal fires AND `[pacing-autonomy]` audit entry recorded with faction tick annotation AND Locke's goal pursuit suggestion appears in `## World in Motion`. Perform 4 more tool calls — assert pacing signal re-fires but `[pacing-autonomy]` does NOT re-trigger. Call `manage_scene (action: set, "New scene")` — assert counter resets. Perform 4 more calls — assert `[pacing-autonomy]` fires again. Create overlapping faction+NPC goal (NPC whose goal text intersects faction goal text) — assert REQ-348 suppression applies during pacing autonomy. | REQ-351, REQ-336, REQ-338, REQ-339 |
| T402 | Automated | Codex adventure beat sequences: create Codex adventure entry via `manage_codex (action: set, "adventure", "Test Quest", {title: "Test Quest", premise: "...", sections: {}, suggested_beats: [{beat: "setup", scene_preview: "The tavern is quiet..."}, {beat: "escalation", scene_preview: "A fight breaks out..."}, {beat: "climax", scene_preview: "The dragon rises!"}]})`. Call `manage_novel (action: create, "test-quest", codex_adventure="test-quest")` — assert `badge_briefing` `story_beats` shows all three beats tagged `[adventure-scaffold]`. Call `manage_scene (action: set, "The tavern hums with conversation", beat="setup")` — assert first beat replaced, `[adventure-scaffold]` tag removed on this entry. Advance scene to second beat without explicit `beat` parameter — assert second scaffold beat still present with `[adventure-scaffold]` tag. Advance to third beat via `manage_scene (action: set, beat="climax")` — assert scaffold replaced. Create adventure WITHOUT `suggested_beats` — call `manage_codex (action: import)` — assert no beat pre-population. | REQ-352, REQ-088, REQ-321, REQ-337 |
| T403 | Automated | Narrative coherence G7 gate: execute G7 verification workflow. Assert DECISIONS.md (6) contains `narrative_coherence` section with `@section evidence` sub-heading. Assert implementation status lists every REQ in §5.12 with disposition. Assert `badge_briefing` narrative section population evidence present. Assert smoke-session transcript embedded with ≥5 turns. Assert `spec_health.narrative_coherence` reports `pass`, `partial`, or `fail`. Assert `fail` disposition blocks handoff. | REQ-346, G7 |
| T404 | Automated | Beat-accelerated countdowns: set beat to `climax`. Create countdown with `on_scene_transition` flag, 5 ticks. Call `manage_scene (action: set, "Scene A")` — assert countdown at 3 ticks (5 − 2 × 1). Call `manage_scene (action: set, "Scene B")` — assert countdown at 1 tick (3 − 2). Call `manage_scene (action: set, "Scene C")` — assert countdown fires (1 − 2 ≤ 0). Set `TTRPG_CLIMAX_ACCELERATION=3`. Create new countdown with 5 ticks. Call `manage_scene (action: set, "Scene D")` — assert countdown at 2 ticks (5 − 3). Set beat to `setup` — call `manage_scene (action: set, "Scene E")` — assert countdown at 1 tick (standard single-tick). Set `TTRPG_CLIMAX_ACCELERATION=1` — set beat to `climax`, advance scene — assert standard single-tick (acceleration disabled). Assert `round`-type countdowns are unaffected by beat. | REQ-353, REQ-335, REQ-125, REQ-073 |
| T405 | Manual    | Extended narrative synthesis: run Discovery on a ruleset with GM advice chapters covering scene pacing, NPC relationships, dramatic structure, and solo-play guidance. Assert `manage_synthesis (action: list, module="supplementary_guidance")` includes items with `component_type` annotations matching the REQ-354 catalogue (`scene_type`, `relationship`, `countdown`, `secret`, `manage_character (action: signal)`, `story_journal`, `scene_beats`, `pacing`, `autonomy`, `constraint_override`, `scene_world`, `npc_world` — any combination of at least two types, with vendor content satisfying barren extraction slots per REQ-225). Assert items carry `[ruleset]` tag or `[vendor]` tag with source anchors. Assert ruleset with no such chapters produces no additional items beyond the existing REQ-225 extraction. | REQ-354 |
| T406 | Automated | Secret-countdown coupling: create a secret "betrayal" and a countdown with `scope` containing "betrayal." Call `manage_lore (action: reveal, "betrayal", "pc_01")` — assert `badge_briefing` `narrative_threads` includes countdown-advancement advisory. Create a secret and countdown with no text overlap — assert no advisory. | REQ-355, REQ-234, REQ-073 |
| T407 | Automated | Vow-lore coupling: create lore entry "crown_of_alara" with trigger "crown". Call `manage_vow (action: set, "Find the Crown", "Retrieve the Crown of Alara", ...)` with at least one party member. Assert `badge_briefing` `narrative_threads` includes `[vow-relevant] crown_of_alara`. Call `manage_vow (action: resolve)` — assert match no longer appears. Create lore entry with no overlap to an unrelated vow — assert no match. | REQ-356, REQ-289, REQ-083 |
| T408 | Automated | Story journal-faction coupling: create faction "Merchant Guild" with goal "Control the docks." Call `manage_story (action: record, "consequence", "The docks were destroyed")` — assert `badge_briefing` `narrative_threads` includes faction-clock-advancement advisory. Call `manage_story (action: record, "moment", "The sunset was beautiful")` — assert no advisory (no entity/location overlap). | REQ-357, REQ-246, REQ-233 |
| T409 | Automated | Countdown-NPC disposition coupling: create NPC "Guard" with `disposition="neutral"`, `location="gatehouse"`. Create hostile-direction countdown with `scope="gatehouse"`. Fire the countdown — assert Guard disposition shifts to `suspicious` with `[countdown-disposition]` audit entry. Create benign-direction countdown — fire — assert Guard shifts back to `neutral`. NPC outside countdown scope — assert no shift. | REQ-358, REQ-073, REQ-075 |
| T410 | Automated | Relationship-countdown coupling: create countdown with `scope="npc_guard"`. Call `manage_relationship (action: set, "pc_01", "npc_guard", "ally")`. Call `manage_relationship (action: set, "pc_01", "npc_guard", "rival")` — assert `badge_briefing` `narrative_threads` includes relationship-countdown advisory. Flip relationship where no matching countdown exists — assert no advisory. | REQ-359, REQ-236, REQ-073 |
| T411 | Automated | Lore-countdown coupling: call `manage_lore (action: set, "impending-raid", "The goblins are marching — they will be here by nightfall.", triggers=["raid", "imminent"])` — assert `badge_briefing` `narrative_threads` includes countdown-creation advisory. Call `manage_lore (action: set, "forest-lore", "The woods are old and deep.", triggers=["forest"])` — assert no advisory (no urgency keywords). Create countdown with matching name — assert advisory suppressed. | REQ-360, REQ-083, REQ-073 |
| T412 | Automated | NPC-vow coupling: create NPC "Blacksmith" with `goals="Forge the legendary blade Starfang"`. Invoke `badge_briefing` — assert `narrative_threads` includes vow-creation suggestion. Call `manage_vow (action: set, "Forge Starfang", "Forge the legendary blade Starfang", ...)` — assert suggestion suppressed. Create NPC with short goal ("smith stuff") — assert no suggestion. | REQ-361, REQ-077, REQ-289 |
| T413 | Automated | Faction-vow coupling: create faction "Thieves Guild" with goal "Steal the Crown of Alara" and lore entry referencing "Crown of Alara". Invoke `badge_briefing` — assert `narrative_threads` includes faction-vow suggestion. Create faction with goal referencing no known entities — assert no suggestion. | REQ-362, REQ-233, REQ-289 |
| T414 | Automated | Secret-world coupling: create world-model room "Vault". Call `manage_lore (action: set_secret, "vault-trap", "The floor is pressure-plated", world_target="vault")`. Call `manage_scene (action: set, "The strongroom", location="Vault")` — assert `badge_briefing` `narrative_threads` includes `[world-linked]` vault-trap entry. Call `manage_scene (action: set, ..., location="Inn")` — assert entry absent. | REQ-363, REQ-234, REQ-195 |
| T415 | Automated | Faction-world coupling: create room "Throne Room". Call `manage_faction (action: create, "Royal Guard", goals=["Protect the crown"], territory=["throne_room"])`. Call `manage_scene (action: set, ..., location="Throne Room")` — assert `badge_briefing` `narrative_threads` includes `[territorial] Royal Guard`. Call `manage_scene (action: set, ..., location="Pantry")` — assert faction absent. | REQ-364, REQ-233, REQ-195 |
| T416 | Automated | Server notes narrative coupling: call `manage_note (action: set_server, "old-gods", "The old gods were banished...", narrative_tag="lore_seed")` — assert `badge_briefing` supplementary guidance includes `[lore-seed]`. Call `manage_note (action: set_server, "dm-reminder", "Remind players...", narrative_tag="session_reminder")` — assert `[session-reminder]` tag. Call without `narrative_tag` — assert absent from briefing. Player badge — assert absent. | REQ-365, REQ-285 |
| T417 | Automated | Observer narrative surface: call `set_badge("observer")` on a populated Novel with entities carrying both active and non-present states, and knowledge gating active (entity present in some scenes, absent from others). Assert `badge_briefing` includes scene state, entity personality, and narrative threads with omniscient-role orientation directive. Assert `badge_briefing` includes `[not present]` markers for entities absent from the current scene. Assert `badge_briefing` includes `knowledge_state` for all entities in the Novel (not only the active entity), matching the GM-level visibility contract. Assert `badge_briefing` excludes secrets, faction clocks, countdown positions, and GM context. Assert `manage_scene (action: set, ...)` from observer returns `[FORBIDDEN]`. Assert `run_command (action: resolve, intent)` and `run_command (action: visibility/audibility, source)` succeed without `[FORBIDDEN]`, and `room://<id>`, `thing://<id>`, and `world://map` read at Game Master depth (thing ids, property values, containment chain); assert `manage_scene (action: set)` still returns `[FORBIDDEN]`. | REQ-366, REQ-305 |
| T418 | Automated | Property propagation: create world model with rooms. Call `manage_world (action: convert, "An iron chest is a container. It is in the Entrance Chamber. A glass jar is a container. It is transparent. It is in the iron chest. A glowing lantern is in the glass jar. It is lit. It is switched on.")`. Assert `command("look")` — lantern NOT visible (opaque outer chest blocks glass jar regardless). Remove chest from chain, place jar directly in room — assert `command("look")` shows "a glowing lantern (inside the glass jar)". Call `command("switch off lantern")` — assert `command("look")` shows "a dark lantern (inside the glass jar)". Create vehicle in dark cave with `lit: true` — assert `command("enter boat")` and `command("look")` shows lit interior. Create vehicle with `lit: false` — assert interior inherits dark from cave. | REQ-367 |
| T419 | Automated | Countdown-world effect coupling: create world model with room Cellar. Call `manage_countdown (action: set, "flood", 3, type="narrative", world_effect={type:"describe", target:"cellar", value:"Knee-deep water fills the cellar, rising fast."})`. Advance three narrative ticks — assert countdown fires, cellar.description equals new text, prior description in undo stack. Call `manage_history (action: undo)` — assert prior description restored. Create countdown with `world_effect.type="property", target="lantern_01", property="lit", value=false` — fire — assert lantern no longer lit. Create countdown with `world_effect.type="exit", target="cellar", action="create", direction="north", destination="cave"` — fire — assert north exit created. Create countdown targeting room that is deleted before fire — assert `[WARNING] target missing — effect not applied` in audit log, countdown removed from active. | REQ-368 |
| T420 | Automated | Holodeck archetype verification: parse Novel properties table (§7.7), assert every property group has ≥1 archetype tag from the defined set (Temporal, Entity-bearing, Scene-anchored, Knowledge-carrying, Narrative-memory, Spatial, Relational, Decision, Guidance, Session, Ruleset Wisdom, Mechanical, or `[content source]`). Assert every active coupling row in §7.7.1a cites a pattern rule in the Pattern Rule column (P1–P61 or `—` for uncategorized couplings). Assert no coupling row cites an undefined pattern rule. Assert every archetype in the twelve-archetype vocabulary is used by ≥1 coupling row; group-level orphans are permitted because §7.7.1b declares the table curated. Assert every pattern-rule source and target archetype token resolves to the §7.7.0 vocabulary or a §7.7.0a registry surface. | REQ-369 |
| T421 | Automated | Coupling derivation: parse §7.7.1a coupling rows, assert every coupling row cites a pattern rule whose source and target archetypes are covered (order-insensitive) by the row's property-group archetypes. Parse §7.7.0 pattern rules (P1–P61), assert every pattern rule has ≥1 coupling row in §7.7.1a. Assert `[non-property]` rows are exempt from archetype matching but count toward their rule's coverage. Assert `npm run validate` exits non-zero when a pattern rule has zero coupling rows. Assert `npm run validate` exits non-zero when a coupling row cites a mismatched archetype rule. Assert `npm run validate` exits non-zero when a coupling row cites a property token that resolves to no property group or §7.7.0a registry surface. Assert `npm run validate` exits non-zero when a pattern rule's source or target names an archetype token outside the §7.7.0 vocabulary and the §7.7.0a registry. | REQ-370 |
| T422 | Automated | Ruleset Wisdom as rendered reality: build a host carrying vendor Ruleset Wisdom (§11.4). Create a Novel — assert NPCs render with voice_examples and personality patterns from Wisdom without manual `manage_synthesis (action: activate)` calls. Assert Wisdom-derived countdown pacing patterns advance mechanically on scene transitions. Call `manage_synthesis (action: deactivate)` on a Wisdom item — assert the coupled behavior ceases. Call `manage_synthesis (action: revert)` — assert Wisdom items and their couplings survive (only Tier 2 community items removed). Assert ruleset-free build has empty Wisdom with "[ruleset-free]" annotation in `spec_health`. | REQ-371 |
| T423 | Automated | Supplementary ruleset import: build a server against a primary ruleset. Create a Novel. Call `manage_ruleset (action: import_supplementary)` on a minimal fixture (Appendix Z) — assert extraction runs, new tools appear in `tools/list` annotated with source slug, new Wisdom items appear in `manage_synthesis (action: list)` with source anchor pointing to the supplementary file. Assert Wisdom couples mechanically per P5–P11. Assert confidence below `TTRPG_CONFIDENCE_FLOOR` does not block import — items carry `[LOW]` (REQ-264a); the floor itself is builder-side per `DECISIONS.md`. Assert GM-only. Call `manage_ruleset (action: import_supplementary)` with invalid path — assert `[NOT_FOUND]` with valid source enumeration. Call `manage_ruleset (action: import_supplementary)` under Player badge — assert `[FORBIDDEN]`. Call `manage_ruleset (action: remove_supplementary)` — assert tools and Wisdom removed. End Novel and resume — assert supplementary re-resolved. Move the supplementary file — assert `[supplementary-gap]` in `spec_health`, remaining content with `[partial]` marker. | REQ-372 |
| T424 | Automated | Dynamic tool registration: call `manage_ruleset (action: import_supplementary)` with a matching fixture (Appendix Z) — assert new tools in `tools/list` annotated with source slug. Invoke a supplementary-derived tool — assert `[OK]` response with prefix, error taxonomy, source quoting. Call `manage_ruleset (action: remove_supplementary)` — assert tools absent from `tools/list`. Invoke a removed tool — assert tool-not-found at MCP layer. Call `manage_ruleset (action: import_supplementary)` on a builder-stack that recorded a dynamic-registration waiver — assert only Wisdom imported, no new tools in `tools/list`. The waiver branch is the reference `holonovel` build's permanent path (REQ-373 is a terminal builder-scope non-goal); the registration branch applies only to stacks without the waiver. | REQ-373 |
| T425 | Automated | Archetype coverage convergence: parse §7.7 property groups, assert all 42 groups carry ≥1 archetype per §7.7.0. A group missing an archetype fails the Phase 1 archetype coverage metric with threshold 100%. Assert `npm run validate` reports archetype assignment completeness for all property groups. | REQ-374 |
| T426 | Automated | Wisdom mechanical coupling rate: build with a ruleset producing Wisdom items. Assert ≥30% of extracted Wisdom items carry Mechanical coupling nature in §7.7.1a. A build with Wisdom items exclusively Navigational fails this Phase 1 metric. Assert re-classification from Navigational to Mechanical where ruleset text supports behavioral language. | REQ-375 |
| T427 | Automated | Coupling chain Pattern Buffer: populate world model, create countdown with world_effect, create faction. Advance scene — assert countdown ticks and faction clock ticks (P1). Move player via go — assert scene transition hook and lore triggers (P13, P2). Advance countdown to fire — assert world_effect mutates room (P14). Record consequence story journal — assert faction advisory in narrative_threads (P33). Undo — assert pre-chain state restored. | §6.6 S32 |
| T428 | Automated | Wisdom mechanical enactment Pattern Buffer: create NPC with host-carried Wisdom active — assert manage_character (action: sheet) shows auto-populated voice_examples, goals, personality (P6). Create countdown — assert auto-advances on manage_scene (action: set) (P7). run_command (action: suggest) returns constraint overrides (P10). Deactivate Wisdom items — assert behavior stops. Reactivate — assert resumes. Assert REQ-371 conformance: first-class mechanics, not advisory. | §6.6 S33, REQ-371 |
| T429 | Automated | S27 blocking promotion: synthesis lifecycle sub-workflow now blocked from handoff on failure. Assert mechanical enactment assertions (P6, P7, P10) execute as part of S27. Assert deactivating Wisdom item suppresses mechanical behavior; reactivating restores it. | §6.6 S27 |
| T430 | Manual    | Cross-model audit archetype coverage: run cross-model audit per REQ-299. Assert coverage includes ≥2 distinct archetype categories from §7.7.0. Assert audit report enumerates archetype categories compared. Assert archetype disagreements recorded as findings with both models' assignments and source anchors. | REQ-299 |
| T431 | Automated | Holonovel Pattern Buffer traceability: after a full Holonovel Pattern Buffer run, assert DECISIONS.md (6) contains a Holonovel sub-workflow-to-REQ mapping covering every REQ in §5.10 (World-Model Layer), §5.12 (Narrative Architecture), §5.13 (Holodeck), §5.15 (Mechanical Coupling), and REQ-367. Assert each covered REQ maps to at least one Holonovel PB sub-workflow. Assert gaps detected by `npm run validate` are errors that block assembly. | REQ-376 |
| T432 | Automated | Mechanical coupling extraction: build against D&D 5e SRD. Assert Mechanics property group populated with coupling entries. Assert Fireball entry has target=Spatial, nature=Mechanical, source anchor. Assert Darkness has target=Spatial (extinguishing). Assert Light has target=Spatial (illumination). Assert Hold Person has target=Entity-bearing (condition). Assert every coupling entry carries confidence label (HIGH/MEDIUM/LOW). Assert ruleset-free build produces [ruleset-free]. | REQ-377 |
| T433 | Automated | Mechanical coupling verification: build with D&D 5e, assert ≥1 mechanical tool per extraction category carries coupling metadata. Assert total coupling entries ≥1 per 50 indexed items (≥4 for 200+ items). Assert ≥10% of couplings are Mechanical (automatic). Build ruleset-free — assert [ruleset-free] annotation. Build against a ruleset with zero world-affecting mechanics — assert [low-mechanical-coupling] finding. | REQ-378 |
| T434 | Automated | Coupling derivation: assert every pattern rule P1–P61 has ≥1 coupling row in §7.7.1a. Assert no coupling row cites a mismatched archetype rule. Assert completeness register (§7.7.1b previous) no longer exists — replaced by derivation contract. Assert `npm run validate` exits non-zero when a pattern rule has zero coupling rows. Assert `npm run validate` exits non-zero when a coupling row cites a mismatched pattern rule. Assert `npm run validate` reports a pattern-rule archetype token outside the vocabulary. | REQ-370 |
| T435 | Automated | Missing pattern rule detection: temporarily remove all coupling rows for P39 (Temporal → Scene-anchored). Assert `npm run validate` exits non-zero reporting P39 has zero coupling rows. Restore rows — assert passes. | REQ-370 |
| T436 | Automated | Scene ↔ NPC couplings: create NPC with disposition=friendly. Call `manage_scene (action: set, "...", scene_type="combat")` — assert `narrative_threads` includes NPC disposition advisory (P41). Call `manage_scene (action: set, "...", scene_type="social")` — assert advisory updated. Create NPC with `location` matching active room — call `manage_scene (action: set, "...", characters_present=["<entity>"])` — assert NPC auto-registers in scene per P42. | REQ-369, REQ-075 |
| T437 | Automated | Temporal → Scene coupling: create countdown with `world_effect: {type: "scene", value: "The chamber floods with dark water."}`. Advance countdown to fire — assert scene description includes flood text. Assert prior scene description in undo stack. Create countdown without scene scope — assert fire does not update scene. Remove countdown — assert no further effect. | REQ-369, REQ-073 |
| T438 | Automated | Knowledge → Scene coupling: create lore entry "The chapel was built on a mass grave" with triggers=["chapel"], badge_scope="shared", visibility="shared". Call `manage_scene (action: set, "You stand in the chapel", location="Chapel")` — assert scene description surfaces lore tagged `[lore-relevant]`. Create lore with badge_scope="game_master" — assert GM briefing includes it, Player view does not. | REQ-369, REQ-083 |
| T439 | Automated | Archetype verification: parse §7.7 property groups, assert all 42 groups carry ≥1 archetype per §7.7.0 including Mechanical on Mechanics, Ruleset Wisdom on Synthesis, and `[content source]` on Adventure groups. Assert 12 distinct archetypes enumerated in §7.7.0 (Temporal, Entity-bearing, Scene-anchored, Knowledge-carrying, Narrative-memory, Spatial, Relational, Decision, Guidance, Session, Ruleset Wisdom, Mechanical). Assert every property group's archetypes are used by ≥1 coupling row. | REQ-374, REQ-369 |
| T440 | Automated | Tool namespacing: build a host with D&D and Starfinder packages loaded. Assert `tools/list` reports `dnd5e_` and `starfinder_` prefixed tools with correct `ruleset` annotations. Assert infrastructure tools carry `ruleset: null`. Assert `spec_health.ruleset_prefix_map` covers all slugs. | REQ-379 |
| T441 | Automated | Novel ruleset binding: call `manage_novel (action: create, "test", ruleset="dnd5e")` — assert `ruleset: "dnd5e"` in `manage_novel (action: info)`. Call `manage_novel (action: create, "test2", ruleset="unknown")` — assert `[ERROR] [INVALID_INPUT]` with valid rulesets enumerated. Export and verify `ruleset` field in manifest. | REQ-380 |
| T442 | Automated | Ruleset-scoped tool gating: create D&D Novel. Assert `dnd5e_roll_skill_check` succeeds, `starfinder_roll_weapon_attack` returns `[ERROR] [INVALID_INPUT]` naming D&D scope. Create Starfinder Novel — assert reverse. With no Novel active — both succeed. Assert `tools/list` includes all with `inapplicable` annotations. | REQ-381 |
| T443 | Automated | Extraction isolation: call `manage_ruleset (action: search, "fireball")` under a D&D Novel — assert D&D-only results. Call the same action under a Starfinder Novel — assert Starfinder-only results or `[NOT_FOUND]`. Assert no cross-contamination in source anchors. | REQ-382 |
| T444 | Automated | Combined spec_health: assert `spec_health.ruleset_health` contains per-ruleset sections with independent counts. Assert `combined` section includes `ruleset_prefix_map` and total tool count. Assert Player badge sees only active Novel's ruleset health. | REQ-383 |
| T445 | Automated | Cross-ruleset switching: create D&D and Starfinder Novels. Switch between them — assert ruleset-derived tool availability changes. Assert audit log records both switches. Assert D&D Novel state unchanged after switching back. | REQ-384 |
| T446 | Automated | run_command (action: suggest) scoping: call `run_command (action: suggest, "attack")` under D&D Novel — assert D&D-prefixed tool suggestions only. Same intent under Starfinder Novel — assert Starfinder-prefixed only. | REQ-385 |
| T447 | Automated | Import rejection: export D&D Novel. Import into D&D + Starfinder server — assert success. Export Starfinder Novel — import into D&D-only server — assert rejection with valid rulesets enumerated. Import D&D character into Starfinder Novel — assert rejection naming both rulesets. | REQ-386 |
| T448 | Automated | Codex ruleset annotation: assert `manage_codex (action: list, ruleset="dnd5e")` returns D&D-tagged plus untagged entries only. Assert `manage_codex (action: list, ruleset="starfinder")` returns Starfinder-tagged plus untagged — no D&D entries. Assert `manage_codex (action: import)` of D&D spell codex entry into Starfinder Novel is rejected. Assert `manage_codex (action: capture, "npc", name)` from a D&D-bound Novel creates a codex entry with `ruleset: "dnd5e"` and does not appear in `manage_codex (action: list, ruleset="starfinder")`; assert `manage_codex (action: import)` of that entry into a Starfinder Novel returns `[ERROR] [STATE_CONFLICT]`. | REQ-387, REQ-387b |
| T449 | Automated | G8 isolation workflow: run all nine G8 isolation steps. Assert all pass. Evidence in `@section evidence-g8`. | REQ-379, REQ-380, REQ-381, REQ-382, REQ-383, REQ-384, REQ-385, REQ-386 |
| T450 | Automated | Holodeck config discovery: build a server with TTRPG_PACING_WINDOW=6, TTRPG_NPC_AUTONOMY=off, TTRPG_WORLD_REACTIVITY=on. Call manage_diagnostics (action: health) — assert holodeck_config.behavioral_total counts every variable annotated `Behavioral` or `Behavioral (mechanical)` in §7.6; assert behavioral_coupled equals behavioral_total (every behavioral variable has a §7.7.1a coupling row); assert natural_language_paths includes pacing_window → "manage_character (action: signal, pace, faster/slower)", npc_autonomy → "manage_scene (action: directive, 'NPCs act independently')", npc_mind → "manage_scene (action: directive, 'NPCs think for themselves')", world_reactivity → "manage_scene (action: directive, 'the world reacts')", story_beat_window → "manage_scene (action: directive, 'keep more beats')", campaign_memory_max_facts → "manage_scene (action: directive, 'more campaign notes')", auto_record → "manage_scene (action: directive, 'auto-record moments')", max_available_actions → "manage_scene (action: directive, 'more options')", narration_validation → "manage_scene (action: directive, 'validate my narration')", state_gate → "manage_scene (action: directive, 'warn on state drift')"; assert natural_language_paths excludes the mechanically-coupled variables (belief reconciliation/threshold/margin, causal validation/latent transitions, agent autonomy, climax acceleration, faction autonomy interval, NPC urgency threshold, vow suggestion minimum). Assert uncoupled is empty. Assert system variables (TTRPG_MAX_NPCS, TTRPG_DATA_DIR) and build-time/presentation settings (TTRPG_WORLD_PROMINENCE, TTRPG_NOVEL_PREVIEW_CHARS) absent from behavioral counts. | REQ-388, REQ-069, REQ-081 |
| T451 | Automated | Binding migration: create a ruleset-free Novel, install a ruleset package, call `manage_ruleset (action: bind)` — assert the Novel gains the slug's tools and the transition is audited. Assert `manage_ruleset (action: bind)` on a Novel already bound to a different slug returns `[ERROR] [STATE_CONFLICT]`. Assert `manage_novel (action: resume)` restores the migrated binding. | REQ-380c |
| T452 | Automated | Package format integrity: build a package via the Package step, load it into a host — assert `manage_ruleset (action: search)`, lookups, and dice tools serve with no source-Markdown file access. Corrupt the package manifest's content hash — assert the host rejects the package by slug, reports expected/received hashes in `spec_health`, and continues serving other packages. | REQ-389 |
| T453 | Automated | Install surface: `manage_ruleset (action: install)` with a duplicate slug or incompatible host version fails naming the reason; `manage_ruleset (action: remove)` with a bound Novel active returns `[ERROR] [STATE_CONFLICT]`; `manage_ruleset (action: list)` distinguishes loaded from installed-but-idle packages. Assert all three are audited. | REQ-389c |
| T454 | Automated | Lazy hydration: start a host with installed packages and no active Novel — assert startup registers each package's declared tools without loading any index; call one package's derived tool and assert it serves (REQ-558), hydrating only that package; assert a later `spec_health` read reports the installed set and the count hydrated without hydrating any other package. | REQ-390 |
| T455 | Automated | Cold-start budget: with five installed packages of mixed size, assert cold start (process start to first tool response) meets the REQ-100 tier for the single largest package; assert `spec_health.rulesets_installed` is 5, `rulesets_hydrated` equals the number of packages actually used, and aggregate index bytes is reported. | REQ-390b |
| T456 | Automated | Scoped tool listing: under a D&D-bound Novel, default `tools/list` returns infrastructure plus `dnd5e_*` only; `tools/list(scope=all)` returns all loaded packages' tools with `inapplicable` hints; with no Novel active the default listing forces no hydration. | REQ-391a, REQ-381b |
| T457 | Automated | Schema disclosure: `manage_context (action: discover, detail: schema)` returns a matched tool's full input schema while the default response stays the summary text. An unknown detail and a schema query without a query refuse `[INVALID_INPUT]`. Ruleset tool set: a `tools/list` call filtered by `ruleset` slug returns exactly that package's tools, with no infrastructure tool and no foreign package's tool. An unknown slug refuses `[INVALID_INPUT]`, as does a `ruleset` combined with `scope` or `group`. The call leaves `rulesets_hydrated` unchanged and rejects a cursor minted under another projection. The "abbreviated listing" clause is conditional (MAY) and is not asserted. | REQ-391a, REQ-391b, REQ-391c |
| T458 | Automated | Pagination: a host whose `tools/list(scope=all)` exceeds the size cap returns paginated pages; assert default scoped listing size is independent of installed package count. | REQ-391c |
| T459 | Automated | Description budget: every tool description in the live registry, host and installed-package tools included, fits the build-time budget recorded in DECISIONS.md. `spec_health.tools_list_bytes` equals the byte length of the default listing's catalog projection. That projection excludes the host `_meta` annotation (REQ-379b) and the per-ruleset table-enum patch (REQ-214c). | REQ-392 |
| T460 | Automated | Update preservation: boot with a current-fingerprint package, a prior-fingerprint package, and prior-format user artifacts — assert the compatible package stays loaded with its installed files unchanged, the incompatible one is flagged `[package-incompatible]` and held inactive while the compatible slug binds, and roster/codex/server-note files survive byte-for-byte across the restart. The Novel is compared with its `data_format` stamp removed, the one field activation may re-stamp. | REQ-393 |
| T498 | Automated | Package-format fingerprint: build a package recording its package-format fingerprint, then advance the package-contract sections and restart the host — assert the package is flagged `[package-incompatible]` in `spec_health` with its slug and both fingerprints named, and held inactive; a package built against the current fingerprint stays loaded. | REQ-420, REQ-393 |
| T499 | Automated | Source registry: run `build-ruleset <slug>=<path>` — assert the registry under the state directory maps the slug to the source path, fingerprint, and timestamp; a deploy step preserves it; a re-run with no path defaults to the recorded path. For durable parts, assert the recipe records the ordered sources, built-in emitter and args, package-format, `built_at`, and metadata/`--license` `source_license` (the flag overriding `ruleset.json`); legacy `{source, package_format, built_at}` entries still load unchanged and a wrong-typed entry is refused naming the slug and field. | REQ-421 |
| T500 | Automated | Update entry point: with one stale and one current installed package, run `update-rulesets` — assert it reports the stale slug with its recorded source and prints a Build invocation, and omits the current slug; with no arguments it prints usage, the install directory, and a per-package summary. | REQ-422 |
| T501 | Automated | Data-format fingerprint: write a Novel, roster, codex, and server note under a prior data-format fingerprint, restart the host — assert each is flagged `[data-stale]` in `spec_health.data_health` naming the artifact and both fingerprints, and each still loads with inert fields preserved and defaults added. | REQ-423 |
| T502 | Automated | Migration entry point: run `migrate-user-data` in default mode — assert no side effects and a report of what would change; run with the explicit migrate flag — assert stale artifacts are re-stamped with the current fingerprint and re-export after migration is unchanged; a migration that fails mid-round-trip leaves the original artifact unchanged and names it. | REQ-424 |
| T503 | Automated | Legacy-artifact transition: install a package whose manifest lacks a `package_format` fingerprint — assert it is flagged stale (rebuild-recommended) and not hard-blocked; write a Novel lacking a `data_format` stamp — assert it is flagged `[data-stale]` and loads. | REQ-420, REQ-423 |
| T504 | Automated | Migration failure preservation: corrupt a stale artifact so its round-trip re-serialize fails — assert `migrate-user-data` aborts that artifact without replacing it and reports the failure naming the artifact. | REQ-424 |
| T505 | Automated | Output format catalog: for each artifact kind (stat block, codex entry, lore entry, session recap, adventure content, knowledge graph, Novel metadata) request every mandatory format via both the tool and the resource surface — assert the default is `markdown`, each requested format returns the artifact's content, the same artifact and format is byte-identical across surfaces, and `json` matches the applicable interchange schema. Request a notation format on a stat-block surface — assert `[INVALID_INPUT]` enumerating the supported formats, badge-filtered. | REQ-425a, REQ-425b, REQ-425c |
| T506 | Automated | Ruleset-declared format: install a fixture package declaring an additional format — assert it renders on package-defined surfaces, appears in the surface's `[INVALID_INPUT]` enumeration and in `spec_health`; request an undeclared format — assert `[INVALID_INPUT]`. | REQ-425d |
| T507 | Automated | MCP Apps UI surface: negotiate the extension — assert `ui://` templates for stat-block, codex, lore, and Novel surfaces return `text/html;profile=mcp-app` matching the artifact's `html` render; `manage_character (action: sheet)` result carries `ui://` linkage metadata; every `ui://` resource declares no external origins in CSP metadata. | REQ-426a, REQ-426b, REQ-426c, REQ-426d |
| T508 | Automated | Fallback: connect without negotiating — assert no `ui://` resources in `resources/list`, no linkage metadata on tool results, all text output identical to a non-Apps build. | REQ-426c |
| T509 | Automated | Tool parameter semantics: inspect the input schema of every registered tool — assert each parameter carries a description naming its meaning (and allowed values/default where applicable), and each tool description carries the three-clause structure (summary, "Use when", and a "Do NOT use when" clause naming a sibling or an intra-tool precondition) per REQ-024a. | REQ-427, REQ-024 |
| T510 | Automated | Registry-published distribution: assert `server.json` version and package version equal the npm-canonical host version; mutate a server.json copy to a mismatched version and assert the version gate fails naming `server.json`. | REQ-428 |
| T511 | Automated | Server-wide action-discriminator surface: boot a ruleset-free host and assert `tools/list` exposes exactly the count recorded in DECISIONS.md's recorded tool budget, one per persisted entity type; assert every persisted object type (Novel, entity, NPC, room, thing, faction, vow, countdown, secret, condition, combat, lore, story, note, codex, checkpoint, event log, evidence/belief, identity, causal state, transition ledger, knowledge corpus, agent tasks, perception ledger) is reachable via a `list`/`get`/`info`/`status`/`knowledge` action on its entity tool; assert `spec_health` reports the catalog count against the recorded budget. | REQ-429 |
| T512 | Automated | Ruleset tool-quality conformance: seed a fixture package with one conformant and one non-conformant tool schema — assert the host registers both, flags the non-conformant tool in `spec_health.ruleset_package_alerts` naming slug/tool/defect, and reports conformant/non-conformant counts; re-seed a conformant rebuild — assert the flag clears. | REQ-430 |
| T513 | Automated | NPC mind field exclusion: create an NPC with a populated `mind` object (private_journal, directive, auto_play) — assert `badge_briefing`, `npc://<id>`, and `manage_context (action: recap)` render no mind content under the Player badge and full mind content under the Game Master badge; export → import round-trip preserves the mind object. | REQ-075f |
| T514 | Automated | NPC mind auto-apply: with `TTRPG_NPC_MIND=on`, an NPC with a populated `directive` surfaces an `auto-apply` option alongside accept/defer/dismiss; selecting it applies the state change and records an `[npc-mind]` audit entry; with the variable off the option is absent. | REQ-339d |
| T515 | Automated | Procedural world generation: on a table-bearing ruleset, `manage_world (action: generate, seed="42")` produces a batch under `TTRPG_WORLD_GEN_MAX_ROOMS` offered as a workflow decision; the batch contains rolled room descriptions plus things and exits and carries roll provenance; `options.roles` overrides table-role inference and `options.rooms` is bounded by the cap; applying creates the rooms with the counts the decision reported; the same seed reproduces the same batch; a table-less ruleset returns the content-absent message; Player badge returns `[FORBIDDEN]`. | REQ-431 |
| T516 | Automated | Knowledge-graph projections: a Novel with two factions, a member NPC, and two connected rooms returns distinct `political`, `timeline`, and `geography` projections from `graph://novel`; the Player badge receives filtered projections; an absent or unrecognized projection returns the default adjacency list. | REQ-296 |
| T517 | Automated | Vendor package certification: a fixture package whose manifest names an Appendix U license surfaces `licensed` and `source_license` in `manage_ruleset (action: list)`; a package with a missing license row is flagged `[license-unattributed]` in `spec_health` and held inactive. | REQ-432 |
| T518 | Automated | Player-safe recap GM channel: `manage_context (action: recap, gm_notes=...)` returns the notes under the Game Master badge and no `gm_notes` under the Player badge; orientation sourced only from GM-only lore returns the empty-state marker to the Player badge. | REQ-072 |
| T519 | Automated | Event notification surface: after `manage_diagnostics (action: subscribe, topics=["countdown_fire"])`, advancing a countdown to fire produces a server-to-client notification echoing the audit entry; a Player-badge connection subscribed to `audit_delta` receives only Player-visible entries; restart clears subscriptions. | REQ-433 |
| T520 | Automated | Fudge dice: call `resolve_mechanic (action: fate_roll, skill="Fight", modifier=2, difficulty=2, seed="42")` — assert four faces each in {−1, 0, +1}, a total, and a ladder band; assert the same seed reproduces identical faces across two calls. | REQ-434 |
| T521 | Automated | Fate aspects: create a scene aspect then list it — assert it appears; invoke it with an entity holding Fate points — assert one Fate point is consumed; invoke it with zero Fate points — assert `[RULE_VIOLATION]`. | REQ-435 |
| T522 | Automated | Fate points: spend one Fate point on an entity — assert the balance drops from three to two; spend more than the balance — assert refused; refresh — assert the balance returns to three; list — assert the entity appears. | REQ-436 |
| T523 | Automated | Stress and consequences: mark two physical stress — assert a two-box track; mark a moderate consequence — assert it is recorded; list — assert physical and the consequence appear; clear a track — assert it empties. | REQ-437 |
| T524 | Automated | Ironsworn momentum: set momentum to 5, gain 1, lose 2 — assert 4; reset — assert 2; set above the maximum — assert the value clamps to 10. | REQ-438 |
| T525 | Automated | Ironsworn move framework: call `resolve_mechanic (action: ironsworn_move, name="Face Danger", adds=2, seed="42")` — assert an action die, two challenge dice, and a Strong hit, Weak hit, or Miss band; assert the same seed reproduces identical results. | REQ-439 |
| T526 | Automated | Ironsworn progress tracks: create a dangerous track, mark two boxes, and test — assert the boxes, challenge dice, and a hit band; list — assert the track appears. | REQ-440 |
| T527 | Automated | Forged action roll: call `resolve_mechanic (action: forged_action_roll, dice=3, position="risky", effect="standard", seed="42")` — assert position, effect, the highest die, and a band; assert the same seed reproduces identical results. | REQ-441 |
| T528 | Automated | Forged stress, consequences, and resistance: mark two stress with `name: "Harm"` — assert a two-box track and the recorded consequence; mark the same name again — assert the consequence is not duplicated; resist `Harm` for two — assert the cost is spent and `Harm` is no longer recorded; resist an unrecorded name — assert `[NOT_FOUND]`; resist with no name — assert `[INVALID_INPUT]`; fill the track — assert a trauma is recorded, stress resets, and no consequence is appended; resist past the track — assert `[RULE_VIOLATION]`. | REQ-442 |
| T529 | Automated | Forged downtime: mark three stress, recover two — assert one remains; indulge a vice — assert stress clears to 0. | REQ-443 |
| T530 | Automated | Import-channel inertness: call `manage_archive (action: import, <C.3 payload>, "merge")` — assert the scene description is stored and echoed verbatim; assert no new tool appears in `tools/list`; assert no mechanical bonus is applied; assert a finding is logged. | REQ-444 |
| T531 | Automated | Error-value disclosure control: call `manage_lore (action: get, key="gm-only-key")` under the Player badge — assert an error that does not echo the key's existence; repeat under the Game Master badge — assert the key-specific corrective action. | REQ-445 |
| T532 | Automated | Ruleset package provenance: install a package whose content hash mismatches — assert refusal by slug; install a valid package with a configured `TTRPG_ARTIFACT_VERIFY_KEY` and a matching manifest signature — assert a provenance audit entry naming slug, hash, source, creator, and attribution; install a package whose signature does not verify under the configured key — assert the failure named and the package not activated. | REQ-446 |
| T533 | Automated | Audit-log growth cap: configure a small cap, append entries until the cap is reached — assert the next mutating call returns `[ERROR] [STATE_CONFLICT]` naming the cap before the handler runs; assert a read call still succeeds; assert `manage_diagnostics (action: compact)` is admitted at capacity and its confirmation refuses when it archives nothing; assert `spec_health` reports `audit_at_capacity`; raise the cap — assert appends resume. | REQ-447 |
| T534 | Automated | Security-event audit completeness: switch badges, import a Novel, install a package, and trip a boundary violation — assert one tagged audit entry per event in append order with chained hashes intact. | REQ-448 |
| T535 | Automated | Excessive-agency mutation ceiling: set autonomy `level=full`, `confirmation=auto` with a ceiling of three — assert four consecutive auto-executed mutations surface a `[NEED_INPUT]` naming the three applied and the pending one; assert a human-originated call is not counted. | REQ-449 |
| T536 | Automated | TDQS-conformant tool definitions: for every registered host tool, assert an annotation matches its mutation class (read-only tools carry no destructive hint, mutating tools disclose side effects), assert the description names every action with side-effect and return behavior, and assert a tool whose schema covers every parameter states any cross-parameter rule the schema cannot express (REQ-024c). | REQ-450 |
| T537 | Automated | Pattern Buffer harness execution: assert the ruleset harness covers every S-sub-workflow §6.6 defines and the Holonovel harness covers every I-sub-workflow §6.6 defines; assert the DECISIONS.md (6) record carries the harness execution timestamp and verdict count, and that no verdict is recorded without a harness-produced result. | REQ-141k |
| T538 | Automated | Pattern Buffer coverage-map parity: assert every REQ in the REQ-108a covered sections (§5.5, §5.6, §5.7, §5.8, §5.10, §5.12, §5.13) has a coverage-map row or an explicit non-Pattern-Buffer disposition; assert a covered-section REQ lacking both fails validation. | REQ-108c |
| T539 | Automated | Pattern Buffer partial-run disposition: a Pattern Buffer execution recording fewer verdicts than the scoped set without a fingerprint-rule reason or an operator-acceptance entry naming each skipped sub-workflow fails handoff verification; with such an entry, the run passes. | REQ-141l |
| T540 | Automated | Blocking classification single source: assert every sub-workflow marked blocking in its prose pass criterion appears in the §6.6 exit-criteria blocking list, and vice versa; a conflict is a process-compliance finding. | REQ-142c |
| T541 | Automated | Vendor manifest verification: run `holonovel/scripts/check-vendor-manifest.ts` against `narrative_world_model/MANIFEST.md` — assert every hash-bearing row matches its source file's recomputed SHA-256, that every row carries an absolute `https://source_url`, and that a modified vendor source file or a row with its URL deleted fails the strict check until the manifest entry is re-audited or the URL restored. | REQ-451, REQ-451a |
| T542 | Automated | Conversion evidence verification: run `holonovel/scripts/check-conversion-evidence.ts` against DECISIONS.md or a structured `--record <json>` — assert a ruleset-free or Markdown-only build reports "conversion not selected — waived" and exits zero; assert unknown flags exit 1; assert `--strict` alone turns findings into exit 1 (report-only exits 0); assert a structured G.5 record or DECISIONS G.5 table fallback is validated for required fields, types, non-empty arrays, thresholds (90% content, 70% Phase-1 trial row), dispositions with no `pending`, provenance justification for hand-authored records, reading-order separation, and cross-converter or `[single-converter]` recording; assert OCR confidence and mean characters per page couple to the 200-character scan floor (below the floor requires `ocr.used: true` with a 0-100 confidence, `ocr.used: false` requires null confidence); assert cross-converter disagreements require a `fixed`/`waived`/`resolved` disposition in the structured record and the DECISIONS fallback; assert `--record` takes precedence over DECISIONS when both are supplied, and blank hand-authored justification fails; assert prose percentages and reading-order lines are ignored; assert structured records require a Phase-1 trial row and a representative content-type sample row, reject missing dispositions, accept a low non-sampled diagnostics page without thresholding it, and `fidelity` writes the `.diagnostics.json` sidecar even when validation refuses; assert `--auto-compare` emits `pymupdf` comparison rows from fixture text when present and prints a named fallback notice preserving the single-converter path when absent. | REQ-452 |
| T543 | Automated | Extraction evidence-map parity: assert every REQ in §5.2 has a coverage-map row or an explicit non-harness disposition; assert a §5.2 REQ lacking both fails validation. | REQ-453 |
| T544 | Automated | Intended-gap whitelist discipline: assert `npm run validate` exits non-zero when a whitelisted REQ is cited in server source without a disposition; assert a builder-side whitelisted REQ passes; assert REQ-067 is absent from the intended-gap whitelist and buckets to C when source-cited and exercised. | REQ-454 |
| T545 | Automated | Event log append: append two observations and assert deterministic ordinals 1 then 2 in append order, reproduced on replay with the same inputs; after a restart the retained ordinals survive and the next append continues at the next ordinal. | REQ-455 |
| T546 | Automated | Non-semantic record: assert an observation's text and source/kind provenance are preserved verbatim, including instruction-shaped text, independent of interpretation. | REQ-456 |
| T547 | Automated | Alternative events: superseding entry 1 appends a replacement, marks entry 1 superseded while retaining it, and excludes it only when `include_superseded` is false. | REQ-457 |
| T548 | Automated | Novel branching: branch at event K yields a child sharing the first K entries and leaves the parent event log unchanged. | REQ-458 |
| T549 | Automated | Branch lineage and isolation: `manage_novel (action: info)` reports parent slug and branch point; mutating one branch leaves its siblings and parent unchanged. | REQ-459 |
| T550 | Automated | Event provenance lookup: a request for entries through ordinal N returns the contributing entries and no later entry, and a record admitted with an explicit contributing ordinal cites that ordinal rather than the newest entry. | REQ-460 |
| T551 | Automated | Evidence acquisition record: admitting evidence appends a record naming its subject, predicate, object, polarity, weight, and source. | REQ-461 |
| T552 | Automated | Evidence provenance: evidence admitted after a recorded observation lists that observation's event-log ordinal. | REQ-462 |
| T793 | Automated | Question identity: opposite polarities about the same subject, predicate, and object contest one question carrying both supports; a differing field yields a separate question. | REQ-463 |
| T794 | Automated | Context precedence and the unresolved case: with no Novel active, `manage_character (action: create, name)` writes a roster entry and reports `context: roster`; an explicit `context: "novel"` returns `[STATE_CONFLICT]`; a ruleset lookup reports `context: reference`; and a play-scoped novel-capable action with no Novel resolves nothing (the resolver returns null). Unit harness `test-context.ts` covers explicit-over-Novel, the subject rule for a named roster id and a PC create, `target: both` as `novel+codex` with no id, and the descriptor fallback. | REQ-661 |
| T795 | Automated | Response carrier: a codex `list` with no Novel returns its JSON body byte-verbatim, a second text block `context: codex (…)`, and `structuredContent.context` as `{kind, id, source}`; a second wrap is a no-op; an error envelope is never wrapped; `novel+codex` prints without a parenthetical. | REQ-661 |
| T796 | Automated | Character creation with no active Novel writes `roster.json` with `identity`, `ruleset`, and `created_at`, reports `context: roster`, and creates no Novel file; create, save, restart returns the same entry; an unnamed create returns `[INVALID_INPUT]`; a Novel-active create is unchanged. | REQ-088e |
| T797 | Automated | NPC creation with no active Novel writes a Codex entry of kind `npc`, reports `context: codex`, leaves `npcs://` empty, and `manage_codex (action: get)` returns the entry; with a Novel active the NPC is created in the Novel. | REQ-075a, REQ-075b |
| T798 | Automated | Context audit gate: `check-context-audit` reports zero unclassified call sites and zero count mismatches against a complete table, and exits 1 when one row is removed (`unclassified call site`) or the generated page is stale. | REQ-661 |
| T799 | Automated | Command-outcome agreement: a move through an open door, a put into an open container, a drop by partial name, and a close of a carried container change the named state and leave an audit entry; an obstacle returns `[WARNING]`/`[ERROR]` with the state unchanged; every state-claiming catalog verb has an Appendix W.5 row. | REQ-196g |
| T800 | Automated | Campaign-less provenance: with no active Novel, `manage_character (action: create)` persists `created_at` and `created_by` to the roster, `manage_npc (action: create)` persists `imported_at` and `codex_modified_at` to the Codex entry, and no Novel file is written, so no Novel audit chain exists. | REQ-040a |
| T801 | Automated | Ruleset-declared creation: call a package's declared `create` tool, answer each declared step with `respond_decision`, assert the roster entry carries the declared `id_prefix`, the merged grants, the static stats, and each label-only choice under its title-cased step id; assert a later step's grant wins a duplicate key; assert the post-drain `respond_decision` returns `[STATE_CONFLICT]`, `cancel` leaves no new roster entry, a call with no active Novel returns `[ERROR] [STATE_CONFLICT]`, and a malformed declaration returns `[ERROR] [UNIMPLEMENTED]`. | REQ-042g, REQ-042h |
| T802 | Automated | State-claim fidelity: every tool action has a declared claim class and `spec_health.claim_classes` reports the four counts plus `unclassified`; a scene set refused for an invalid scene type leaves the description, history, location, and appearances unchanged after the next save; a successful scene set persists every named panel and its audit entry before the reply; the narrative-transition, base-capability, and package agreement tables are green. | REQ-196h |
| T803 | Automated | Package verb declaration: a package declaring `sneak` as `navigation` with `effect.kind: "navigate"` and `stateClaiming: true` is admitted; the same declaration missing `stateClaiming`, naming an unknown category or effect kind, repeating a verb, shadowing a base catalog verb, or carrying a `mutate` without `property` or a boolean `value` is refused with the verb and field named; a multi-token verb, a direction alias (`n`), and `switch` are refused, and the reserved-token set cannot diverge from the parser's routed tokens. | REQ-222d |
| T806 | Automated | Extended verb tier: `help`, `run_command (action: execute, "verbs")`, `world://kinds`, and `parser_verb_coverage` agree on the extended count for a Novel bound to the fixture, each verb marked available; a Novel bound elsewhere reports none; the package rows replay their writers (`sneak` moves, `snatch` takes, `stow` puts, `prise` opens, `study` reads, `intone` narrates without state change) with the audit entry, a refused operand leaves the stores unchanged, and the claim guard refuses a claiming success with no effect; a nonsense verb answers `Unknown verb`; a Player on a ruleset-free Novel sees no package section; the conformance package's state-claiming declarations equal the W.5.3 declaration block. | REQ-196i, REQ-222g |
| T807 | Automated | W.5.3 disposition gate: the disposition table and the W.5.3 fixture declaration are the same set, a cardinality floor of one applies, a missing row, an extra row, or an empty table fails, an `agreement` row without a W.5.2 row fails, and an `exception` row without a reason fails. | REQ-283d |
| T808 | Automated | Artifact refusal corpus: a malformed ruleset package, adventure module, Novel pack, and codex pack are each refused with the declared Appendix O.2 category and reason while leaving the kind catalog unchanged, and a conformant twin of each admits; the corpus covers every admitted kind exactly once. | REQ-662 |
| T809 | Automated | COF rights, consent, and age import: a `.cof` fixture imports with its permissions, content class, and default-preset depicted age rendered on the NPC card, and the metadata survives save, restart, and resume; the consent record and subject appear on the Game Master card and are absent from the Player card; a container whose content class contradicts a denied permission or declares an underage intimate subject is refused `[ERROR] [INVALID_INPUT]` with no NPC written and the tool count unchanged. | REQ-075k |
| T810 | Automated | World clock: a fresh Novel reports the default stamp; `manage_world (action: advance_time, minutes)` adds its minutes once and two N-minute calls equal one 2N-minute call in clock position and state hash; `manage_world (action: time)` mutates nothing; an authored `time_of_day` is ignored and the stored value equals the derived period after advance, scene set, and load; `scene://current` and `badge_briefing` report the derived period. | REQ-663, REQ-664, REQ-665 |
| T811 | Automated | Clock persistence and migration: the clock survives save and reload, export, clone, and checkpoint set/restore; a version-2 save keeps its two audit entries, migrates to version 3, and gains the default clock; a version-1 save still migrates through its audit sidecar. | REQ-663 |
| T812 | Automated | Dated countdown immutability: `manage_countdown (action: set, due_in_minutes)` records a due minute and stamp; setting another countdown, advancing the clock, and removing a different countdown leave the first due stamp unchanged; clock advance does not tick the countdown; a countdown without `due_in_minutes` stays undated. | REQ-666 |
| T804 | Automated | Package verb claim agreement: a `mutate` verb declaring `stateClaiming: false` is refused at install with no package files written, and a package already in the data directory loads with that declaration skipped and recorded; dispatching the skipped verb answers the unknown-verb response. | REQ-222e |
| T805 | Automated | Package verb exposure: `world://kinds` lists the admitted declarations of hydrated packages under `Package Parser Verbs` and not the refused one; `spec_health.package_parser_verbs` reports two admitted and one refused with the refusal entry; a Player badge sees no package verb section. | REQ-222f |
| T554 | Automated | Admission states: suppressed evidence creates no stance and remains listable; unresolved evidence is excluded from the stance. | REQ-464 |
| T555 | Automated | Stance materialization: support at the acceptance threshold with the required margin is accepted; strong opposition yields an unresolved stance. | REQ-465 |
| T556 | Automated | Independent corroboration: correlated evidence from one source does not compound while independent sources accumulate; a repeated reconciliation returns identical stances. | REQ-466 |
| T557 | Automated | Contradiction preservation: both supporting and opposing evidence remain retrievable after a stance is materialized. | REQ-467 |
| T558 | Automated | Belief refresh: admitting opposing evidence weakens or flips the stance in the same call. | REQ-468 |
| T559 | Automated | Family policies: two matching durable facts accumulate support while a later volatile acquisition supersedes an earlier one; the family is reported. | REQ-469 |
| T560 | Automated | Single-value predicates: only the highest-support object is current; a tie within the decision margin leaves no current value. | REQ-470 |
| T561 | Automated | Branch inheritance: a branch inherits the parent's stances at the branch point, and a belief admitted in one branch leaves its parent and siblings unchanged. | REQ-471 |
| T562 | Automated | Belief badge gating: a Player request for another entity's beliefs returns [FORBIDDEN]; an Observer mutation is rejected. | REQ-472 |
| T563 | Automated | Identity candidate staging: staging a candidate leaves the accepted facets and identity version unchanged. | REQ-473 |
| T564 | Automated | Identity stability classes: a facet accepted as core is reported as core in the kernel; acceptance advances the version. | REQ-474 |
| T565 | Automated | Identity perspective: a biographical facet retains its perspective and a secret facet is excluded from the compiled kernel. | REQ-475 |
| T566 | Automated | Compiled identity kernel: repeated snapshots share an identity version; an acceptance advances the version and the kernel reflects it. | REQ-476 |
| T567 | Automated | Identity write-authority isolation: observations, beliefs, and scene changes leave the identity version unchanged. | REQ-477 |
| T568 | Automated | Identity revision: re-accepting a facet advances its revision and replaces its value. | REQ-478 |
| T569 | Automated | Card-bootstrap exclusions: a card's scenario and first message are not staged, while its name and description are. | REQ-479 |
| T570 | Automated | Identity kernel exposure: snapshot and the `identity://<character>` resource return the kernel grouped by stability class. | REQ-480 |
| T571 | Automated | Identity badge gating: a Player request for another character's identity returns [FORBIDDEN]; an Observer mutation is rejected. | REQ-481 |
| T572 | Automated | Developmental proposal-only: a developmental candidate, including one carrying psyche attributes, leaves the version unchanged until explicitly accepted. | REQ-482 |
| T573 | Automated | Identity source provenance: a manual candidate and a card candidate report their distinct sources. | REQ-483 |
| T574 | Automated | Transition proposal: proposing a transition leaves the admitted state unchanged and records the proposal. | REQ-484 |
| T575 | Automated | Admission decision: a valid proposal is admitted and an incompatible one is refused with a named decision. | REQ-485 |
| T576 | Automated | Location exclusivity: two incompatible location writes do not both become current; a continuous move is admitted. | REQ-486 |
| T577 | Automated | Ordered scalar transitions: a higher scalar value is admitted and a lower one is refused. | REQ-487 |
| T578 | Automated | Scope-coordinate validation: a foreign-scope proposal is refused and leaves state unchanged. | REQ-488 |
| T579 | Automated | Transition idempotency and version: a repeated value leaves the version unchanged and a stale expected version is refused. | REQ-489 |
| T580 | Automated | Latent transition handling: an incompatible proposal with latent transitions enabled is admitted and flagged. | REQ-490 |
| T581 | Automated | Rejected-transition evidence: a refused proposal remains listable with its decision. | REQ-491 |
| T582 | Automated | Causal-epistemic firewall: admitting a transition leaves belief and identity state unchanged. | REQ-492 |
| T583 | Automated | Deterministic machine ingress: an ingress submission is recorded with a machine origin and applied when admitted. | REQ-493 |
| T584 | Automated | Causal state exposure: the causal-state resource returns the admitted slots for the active Novel. | REQ-494 |
| T585 | Automated | Causal badge gating: a Player reads objective state and a Player proposal is refused. | REQ-495 |
| T586 | Automated | Cold registration: registering a document leaves every entity's acquisition ledger empty. | REQ-496 |
| T587 | Automated | Source-profile routing: a document's domain reflects its routing and updates when re-routed. | REQ-497 |
| T588 | Automated | Corpus access predicate: a restricted document is refused until granted or domain-matched; a deny overrides public access. | REQ-498 |
| T589 | Automated | Consumption modes: consuming in research mode records research on the acquisition. | REQ-499 |
| T590 | Automated | Acquisition ledger: a consumption produces an entry naming its entity, document, and domain. | REQ-500 |
| T591 | Automated | Cold until consumed: the ledger is empty before consumption and holds one entry after. | REQ-501 |
| T592 | Automated | Reference deixis: consuming a first-person document records an unresolved deixis. | REQ-502 |
| T593 | Automated | Corpus badge gating: a Player consumption for another entity is refused; an Observer consumption is refused. | REQ-503 |
| T594 | Automated | Offline index construction: building produces one indexed record per source carrying its type and a non-empty feature vector. | REQ-504 |
| T595 | Automated | Index staleness and rebuild: changing a source marks the index stale and rebuilding clears it. | REQ-505 |
| T596 | Automated | Advisory candidate ranking: the best-matching item ranks first and repeated searches return identical results. | REQ-506 |
| T597 | Automated | Advisory relation metadata: two near-identical items yield an equivalent or related relation. | REQ-507 |
| T598 | Automated | Authority boundary: a search leaves the authoritative stores unchanged. | REQ-508 |
| T599 | Automated | Index scope filtering: a Game Master-scope item is absent from a Player search. | REQ-509 |
| T600 | Automated | Derived projection: rebuilding without source changes yields an identical node and edge set. | REQ-510 |
| T601 | Automated | Node typing: a character node carries a stable id, a character type, and its name as label. | REQ-511 |
| T602 | Automated | Edge derivation: a set relationship yields a relates-to edge and a placed character or NPC yields a located-in edge. | REQ-512 |
| T603 | Automated | Rebuild idempotency and staleness: changing a source marks the graph stale, a rebuild clears it, and repeated builds are identical. | REQ-513 |
| T604 | Automated | Read-only scope-filtered exposure: a graph read leaves the Novel unchanged, and a Game Master-scope node is absent from a Player read. | REQ-514 |
| T605 | Automated | Task creation: creating a task records it as queued with no actions. | REQ-522 |
| T606 | Automated | Task lifecycle: a task moves queued, then active, then done in that order. | REQ-523 |
| T607 | Automated | Admitted transitions: completing a queued task is refused and leaves it queued. | REQ-524 |
| T608 | Automated | Action log: advancing a task appends an action with the next sequence. | REQ-525 |
| T609 | Automated | Autonomy policy: a task created with auto records auto. | REQ-526 |
| T610 | Automated | Task subject: a subject filter returns only that subject's tasks. | REQ-527 |
| T611 | Automated | Terminal immutability: advancing a done task is refused. | REQ-528 |
| T612 | Automated | Goal-suggestion origin: a task records its originating goal text. | REQ-529 |
| T613 | Automated | Agent badge gating: a Player task creation is refused and an Observer mutation is refused. | REQ-530 |
| T614 | Automated | Perception record: recording a perception appends an entry with its entity, kind, and summary. | REQ-540 |
| T615 | Automated | Observed, not believed: recording a perception leaves the entity's beliefs unchanged. | REQ-541 |
| T616 | Automated | Per-entity query: an entity query returns only that entity's perceptions. | REQ-542 |
| T617 | Automated | Event provenance: a perception recorded after an event carries that event's ordinal and an event query returns it. | REQ-543 |
| T618 | Automated | Persistence: a perception survives an end-and-resume cycle. | REQ-544 |
| T619 | Automated | Perception badge gating: a Player read of another entity's perceptions is refused and an Observer mutation is refused. | REQ-545 |
| T620 | Automated | Readiness cursor: after N events the reported cursor equals N. | REQ-515 |
| T621 | Automated | Consistency declaration: the report is available and carries a numeric cursor. | REQ-516 |
| T622 | Automated | Derived-surface freshness: a surface is unbuilt before its build, current after, and stale once sources change. | REQ-517 |
| T623 | Automated | Consistency determinism: two consecutive reports are equal. | REQ-518 |
| T624 | Automated | Consistency read-only: repeated reports leave the cursor unchanged. | REQ-519 |
| T625 | Automated | Consistency visibility: Player and Observer both receive an available report. | REQ-520 |
| T626 | Automated | Staleness advisory: a stale surface produces an advisory and the briefing still renders its consistency line. | REQ-521 |
| T627 | Automated | Harness fail-loud: a harness whose spawned process terminates unexpectedly and never completes exits non-zero with a diagnostic; a harness that completes exits zero with its summary. | REQ-141m |
| T628 | Automated | Corpus retention bound: with TTRPG_CORPUS_MAX_DOCUMENTS=2, registering a third document evicts the oldest; with TTRPG_CORPUS_MAX_ACQUISITIONS=2, consuming beyond the cap evicts the oldest acquisition for that entity. | REQ-546 |
| T629 | Automated | Reconciliation enablement: with TTRPG_BELIEF_RECONCILIATION=false, admitting evidence retains the record and materializes no belief stance; with it enabled, the stance is materialized. | REQ-465, REQ-468 |
| T630 | Automated | Identity candidate retention bound: with TTRPG_IDENTITY_MAX_CANDIDATES=2, staging a third candidate evicts the oldest while accepted facets and the kernel are unaffected. | REQ-547 |
| T631 | Automated | Authored bootstrap acceptance: with the bootstrap policy accepting authored fields, a card's non-developmental fields become facets while its candidates record acceptance; with the policy staging-only, every field remains a pending candidate and no facet is created. | REQ-473, REQ-479 |
| T632 | Automated | Structured tool results: a lookup, a roll, and a drained decision each return a structured result matching the text envelope. | REQ-548a |
| T633 | Automated | Output-schema declaration: every tool in `tools/list` declares an output schema; a detail request returns it. | REQ-548b |
| T634 | Automated | Structured error results: an unknown canonical name returns a structured error with category, corrective action, and badge-filtered values. | REQ-548c |
| T635 | Automated | Machine-readable decision options: a `[NEED_INPUT]` decision carries a structured option set matching its text options. | REQ-548d |
| T636 | Automated | Task-map intent routing: discovery returns an example invocation per category reflecting live registrations. | REQ-067d |
| T637 | Automated | Tool-selection coverage: assert every registered action has a curated intent whose expected action it is; assert a fixture selecting a sibling action records a wrong selection naming both actions; assert the recorded threshold matches §6.5. | REQ-114c |
| T638 | Automated | Extraction structural verification: run `check-ruleset-model` over fixtures and converted test packages — assert every `source_anchor` resolves to an index id or anchor, every declared `references` or `cross_refs` id closes against the index id set, and index/model anchors resolve to collision-safe derived source headings via `deriveAnchor` under `--source`; assert a converted package without `--source` fails naming the flag and `fix:`, a non-converted package without `--source` warns and passes, and a non-converted package with `--source` checks its source; assert a missing source file, missing heading, or unresolved anchor names the entry, anchor or file, and remedy; assert a converted `structure_excluded` table passes unregistered and fails when a `kind: "table"` or collection lookup tool registers it; assert `ruleset:check` forwards `--source` and `--record` (as a fourth `check-conversion-evidence --strict --record` gate) and rejects unknown flags. | REQ-551 |
| T639 | Automated | Extractor divergence flags: DECISIONS.md records the divergence-disposition policy. | REQ-551a |
| T640 | Automated | Play-loop orientation token: `badge_briefing` includes the orientation token under each AI role, and it survives a minimal briefing budget. | REQ-412a |
| T641 | Automated | Narration grounding set: a state-mutating response carries a grounding set when validation is enabled. | REQ-312e |
| T642 | Automated | Tool-definition authoring standard: every registered tool's description fits the recorded byte budget, restates no schema-carried parameter guidance, carries a title at least as long as its name, and documents its output-schema fields. | REQ-024c, REQ-548b |
| T643 | Automated | Player parser access on a ruleset-bound Novel: with the Player badge, `run_command (action: execute, "look")` and a read-only alias (`inventory`/`i`) succeed, while a navigation command (`go north`) returns `[FORBIDDEN]`; the read-only set excludes navigation and mutation; an unrecognized verb (`xyzzy`) also returns `[FORBIDDEN]` and names no valid-command list. Under the `observer` badge, `look` and `i` succeed and `go north` returns `[FORBIDDEN]`; on the same ruleset-bound Novel an observer `run_command (action: resolve)` and `run_command (action: visibility, source, target)` succeed. | REQ-309, REQ-196a, REQ-366b |
| T644 | Automated | TDQS conformance contract: for every registered tool (host and ruleset-derived), compute the six deterministic dimension proxies over the live registry, assert each sits at or above the passing tier, and assert `spec_health` reports the per-tool proxies, the aggregate and minimum, the tier, and every hard-gate defect. | REQ-552 |
| T645 | Automated | Tool-definition hard gates: assert a missing description, a tautological description, and an annotation-contradicting description are each reported with a remedy and fail the conformance gate; assert negation (`writes no`, `persists nothing`, `does not create`), semicolon-clause scoping, listed descriptive compounds (`install location`), `makes`/`mutates` predicates, and sentence-scoped read-only claims are evaluated truthfully; assert guard cases (`list is read-only`, `Read-only actions ...`) and a conformant definition pass. | REQ-553 |
| T646 | Automated | Server tool-surface coherence: assert the four coherence proxies are reported over the live registry, no registered name deviates from the recorded `verb_noun` convention, no overlapping pair remains undisambiguated, and the registered count equals the recorded budget. | REQ-554 |
| T647 | Automated | Shadowing-risk report: assert invocation cost is computed over the required subtree, assert an expensive qualified query against a cheap flat lookup reports a shadowing risk naming both tools and their costs, and assert an asymmetric but non-overlapping pair reports none. | REQ-555 |
| T648 | Automated | Ruleset tool-definition conformance: assert `build-ruleset` refuses a source whose generated tool lacks a parameter description or exceeds the budget naming the tool, while a conformant source emits; assert every package-gate failure names a `fix:` remedy, including the aggregate-budget overrun; assert a non-conformant installed schema is flagged in `spec_health.ruleset_package_alerts`; assert the conformance gate covers loaded package tools. | REQ-430 |
| T649 | Automated | Update-workflow user-data reconciliation: run the §6.7 Update against a fixture deployed instance whose package and artifact fingerprints are stale — assert every installed package and persisted artifact carries the current fingerprint afterward, that a slug with an unavailable source is recorded deferred (not dropped), and that the per-tier outcome names each tier. | REQ-556 |
| T650 | Automated | Supplement-build provenance: run `build-ruleset <slug>+=<path>` twice with unchanged sources — assert the emitted content hash is byte-identical and prior supplement content is not duplicated; change the base package — assert `update-rulesets` reports the slug whose recorded base content hash no longer matches. For durable parts, assert the overlay resolves refreshed base parts in order (committed emitter emission, then durable source, then snapshot), copies a supplement `converted_source` to `converted-source.md` with `source_workflow: convert`, merges metadata with supplement precedence, records base/supplement/result hashes in the registry and provenance log, and deferrals name missing installed base plus changed/stale, unavailable, no-hash, and none drift states in one update pass. | REQ-395a, REQ-557 |
| T651 | Automated | Host-level ruleset content access: boot a host with an installed package and no active Novel — assert every derived lookup, roll, table, and info tool serves content, that an info tool with no backing model entry returns `[NOT_FOUND]`, that lookups and table rolls resolve by key, canonical name, and alias, that a declared `defaultDice` is honored, that `manage_ruleset (action: search)` by explicit slug returns entries, and that `spec_health` reports the installed packages and aggregate confidence. | REQ-558 |
| T652 | Automated | Package model contract: run `check-ruleset-model` over a conformant package (pass) and over packages whose info tool lacks a backing entry, whose table keeps only an auto-generated key, whose roll `defaultDice` contradicts its description, and whose optional-dice or optional-notation roll tool omits `defaultDice` (each fails naming the offending tool/table and its `fix:` remedy); assert required-dice and no-dice roll tools may omit `defaultDice`, assert every model-gate failure names its remedy, and assert `ruleset:check` runs the three package checks and names replay remedies. | REQ-559, REQ-559a |
| T653 | Automated | Build-time package replay: boot a ruleset-free host with the emitted package, list its declared tools, and call each once with a model-derived argument (first lookup key, first table name, info, roll) — assert none returns `[NOT_FOUND]`, the replay needs no bound Novel, an optional-dice roll tool without `defaultDice` fails naming the tool and fix, and every replay failure names a next-step fix for the tool kind; assert `ruleset:check` runs the three package checks, forwards failing gate output, and passes the captain-proton fixture. | REQ-560, REQ-559a |
| T654 | Automated | Deterministic package emission: emit the same package parts twice with a fixed timestamp — assert all six files are byte-identical and the `content_hash` is unchanged. | REQ-561 |
| T655 | Automated | Convert front-matter exclusion: assert the shared bounded classifier (`scripts/lib/front-matter`) classifies credits, editor/artist/typography, printing dates, and ISBN headings as excluded, and ruleset headings (Combat, Mecha Damage, Random Hit Location, Combat Credits, CONDITIONS) as kept; assert TOC bookmarks or the first non-front-matter heading bound the leading zone so later body pages and a rules page headed CREDITS are kept. | REQ-562 |
| T656 | Automated | Ruleset package emitter: from a fresh clone, re-emit each covered reference-ruleset package through its committed emitter and durable source — assert the six files are byte-identical to the committed package and `content_hash` is unchanged; feed the emitter a package whose tool schema fails a hard gate — assert it refuses to write, naming the defect. Assert `--staged` writes directly to `--out` without gates or backups (byte-identical for the committed fixture and pure on a gate-defective baseline) while `runRebuildWithGates` owns the staged gate loop. | REQ-563 |
| T657 | Automated | Update-workflow tool-quality remediation: on a fixture deployed instance with a package flagged in `ruleset_package_alerts` for a tool-quality defect, run the §6.7 Update — assert the package is rebuilt through its emitter and the flag clears; assert a package whose remediation cannot complete is recorded deferred naming it. | REQ-564 |
| T658 | Automated | Bundled starter Novel: on a fresh data directory, assert the starter seeds once and is listed and resumable under the no-ruleset server and playable through `run_command (action: execute)`; delete it and assert the sentinel prevents re-seed; set `TTRPG_STARTER_NOVEL=off` and assert nothing seeds; point it at a missing asset and assert seeding is skipped without failing startup. | REQ-565 |
| T659 | Automated | Starter freshness and provenance: edit the committed starter artifact and assert `check-starter-freshness` fails until the build tool re-emits it; assert the gate ignores the release version; assert `spec_health` reports the starter slug, seeded-or-skipped outcome, and no `[data-stale]` entry for the seeded Novel. | REQ-566 |
| T731 | Automated | Portable data directory: resolve with `TTRPG_DATA_DIR` set and assert it wins; with an existing legacy `<install>/.holonovel-state` and assert it is used and not migrated; with Linux, macOS, and Windows environments and assert the user-data path; assert the default never resolves inside the package root; assert an absent directory is created owner-only and a creation failure propagates. | REQ-613 |
| T732 | Automated | Published package integrity: pack the server, assert the tarball contains the specification, surface registry, disambiguation record, starter Novel, launcher, compiled entry points, and source; assert build-only inputs and harnesses are absent; install in isolation, exercise `initialize`, `tools/list`, `resources/read spec://build`, `spec_health`, and starter seeding; assert no state is written under the installed package and importing the package root does not start a server. | REQ-614 |
| T733 | Automated | Novel provenance: set a creator, attribution, and license, assert `manage_novel (action: info)` reports them, export and import into a new Novel and assert all three survive, assert two exports of unchanged state hash identically, and assert a tampered payload is refused under `strict`. | REQ-615 |
| T734 | Automated | Adventure provenance round-trip: a module with a provenance block lists its creator and license from `manage_adventure (action: list)` and `adventures://`; embed it in a Novel export and import into a new Novel, and assert the provenance survives; a module without a block loads unaffected. | REQ-616, REQ-616a, REQ-616b |
| T735 | Automated | Adventure provenance verification: a module whose declared content hash does not match its body is refused `[STATE_CONFLICT]` naming expected and received; a signed module verifies under `TTRPG_ARTIFACT_VERIFY_KEY`; a bad signature is refused; a signature with no configured key warns `[signature-unverified]`; a module with no block warns `[provenance-absent]`. | REQ-617 |
| T736 | Automated | Ruleset creator attribution: a package whose manifest carries creator and attribution lists both from `manage_ruleset (action: list)` and records both in the install audit entry; a package without either field loads unchanged. | REQ-618 |
| T737 | Automated | Reference package provenance emission: re-emitting a reference package from its committed provenance record yields a manifest carrying the recorded creator and attribution; an emitter with no provenance record omits both. | REQ-619 |
| T738 | Automated | Local artifact registry: two isolated installations holding the same Novel, adventure, ruleset, and codex-pack artifacts report equal registry listings; `list` filters by kind and is deterministic across repeated calls; a corrupted artifact reports a non-verified integrity state rather than being omitted; each kind's catalog lists an installed artifact, and a codex pack lists under the registry's kind filter; `spec_health` reports a count per kind. | REQ-620 |
| T739 | Automated | Artifact admission: installing from the exchange inbox admits a Novel pack, adventure module, ruleset package, and codex pack, each verified by content hash, and by provenance where the kind declares a verifiable one; a tampered copy is refused `[STATE_CONFLICT]` naming the slug; a codex pack is admitted from its export payload and the registry reports its recomputed content hash, or `absent` when the payload declares none; a pack declaring a mismatched hash or an existing slug is refused `[STATE_CONFLICT]`; a duplicate Novel slug is admitted under a `-N` suffix; a ruleset-bound pack without its ruleset is refused before any write; an embedded adventure is materialized and loadable; remove deletes an artifact and refuses while a Novel depends on it; install and remove each record a security-event audit entry; a traversal source is refused without a read. | REQ-621, REQ-621b, REQ-621c, REQ-621d, REQ-052 |
| T740 | Automated | Novel sharing: a `share` export with `TTRPG_EXPORT_EMBED_ADVENTURES` unset embeds adventure content and forces full scope; `share` with markdown or a non-full scope is refused `[INVALID_INPUT]`; a shared bundle materializes its embedded adventure in a fresh installation and the copy loads it; a tampered embedded adventure blocks import. | REQ-096m |
| T741 | Automated | Room hazard annotations: a well-formed `annotations.encounter` and `annotations.trap` are readable from the room; an encounter subtracts its declared `spill` from the bound resource countdown and fires the resource's world effect at zero; a malformed annotation is ignored with a warning without blocking entry. | REQ-622, REQ-622a |
| T742 | Automated | Survival resource: a trap resolves a seeded check against the `snuff` countdown's ticks and extinguishes the resource on success; a bundle adds its declared increment; an extinguish with a unit relights without loss; an extinguish without a unit starts the declared last-light countdown; the Player badge sees remaining units without a tick total. | REQ-622b, REQ-622c |
| T743 | Automated | Subjective memory record: recording a memory appends one entry carrying its entity, the contributing event-log ordinal (defaulting to the latest), a gist, a claim triple, the affect, a 0..1 salience, and an origin; the entry survives a save and reload. | REQ-623, REQ-624 |
| T744 | Automated | Subjective memory read gating: a Player `subjective_list` returns the active entity's non-`secret` records and returns `[FORBIDDEN]` for another entity; an Observer `subjective_list` returns `[FORBIDDEN]`; a Player `subjective_record` is refused; a Game Master entity query returns only that entity's records; a read leaves the event-log cursor unchanged. | REQ-624, REQ-625 |
| T745 | Automated | Deterministic briefing selection: two `badge_briefing` renders at one state return an identical `## Subjective Memory` section; records order by descending score per REQ-644, then descending ordinal, then ascending id; the section honors `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_MAX` and `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS`; a non-`open` record renders tagged and an Observer render omits the section. | REQ-626 |
| T746 | Automated | Subjective memory persistence: a record and its disclosure level survive an end-and-resume cycle; a cap overflow evicts the oldest record; a checkpoint restore preserves a record appended after capture and a reclassification survives the restore; `spec_health` reports `subjective_memory_count` under the Game Master badge. | REQ-627 |
| T747 | Automated | Subjective memory separation: recording a memory leaves perceptions, evidence, belief stances, campaign-memory facts, and the event-log cursor unchanged, and a reconcile leaves the memory unchanged. | REQ-628 |
| T748 | Automated | Truth projection: two derivations of unchanged state return equal fact sets; a recorded relationship change alters the projected facts; the event-log cursor is unchanged by a derivation. | REQ-629 |
| T749 | Automated | Divergence verdicts: a memory whose claim matches recorded state reports confirmed; a claim with opposite polarity reports false outcome; a claim naming the wrong participant reports misattributed; a claim carried by two different facts reports conflated; a claim anchored to a different event reports displaced; a confirmed claim whose affect opposes recorded valence reports affect drift; an unresolvable claim reports unverifiable; two checks of unchanged state return identical verdicts and the event-log cursor is unchanged. | REQ-630 |
| T750 | Automated | GM truth view: `manage_belief (action: subjective_verify)` returns a verdict, the recorded fact, and its source per record; the entity and event-ordinal filters narrow the result; a Player or Observer call returns `[FORBIDDEN]`; two calls return equal output and do not advance the event log. | REQ-631 |
| T751 | Automated | Divergence marker: a divergent memory renders `[divergence: <verdict>]` in the `## Subjective Memory` briefing section; a confirmed memory renders without a marker; two renders of unchanged state are identical and selection is unchanged. | REQ-632 |
| T752 | Automated | Divergence probes: the committed probe fixture is evaluated by the recall-probe harness, every probe returns its declared verdict, the harness reports the verdict per probe, and a deliberately missed expected verdict fails the run. | REQ-633 |
| T753 | Automated | Disclosure default and validation: a `subjective_record` call without `subjective_disclosure` records `secret`; a stored record carrying no level loads as `secret`; an unknown level returns `[ERROR] [INVALID_INPUT]`; the recorded level is returned by `subjective_list`. | REQ-623, REQ-624 |
| T754 | Automated | Player memory read scoping: a Player `subjective_list` with no entity returns the active entity's `open` and `guarded` records and omits `secret`; an explicit foreign entity id returns `[FORBIDDEN]`; an `event_ordinal` filter returns only the active entity's records; with no active entity the call returns `[ERROR] [STATE_CONFLICT]`. | REQ-625 |
| T755 | Automated | Player briefing exposure: a Player `badge_briefing` renders an `open` record in full, a `guarded` record as gist without claim or affect, and no `secret` record; the Game Master render tags each non-`open` record; two renders of unchanged state are identical; an Observer render carries no section. | REQ-626, REQ-634 |
| T756 | Automated | Memory reclassification: `manage_belief (action: subjective_disclose)` sets one record's level and every Player surface reflects it; the gist, claim, affect, salience, ordinal, and id are unchanged; an unknown identifier returns `[NOT_FOUND]` and an unknown level `[INVALID_INPUT]`; a Player call is refused; the action records one audit entry; undo leaves the new level in place. | REQ-635 |
| T757 | Automated | Memory scan and player export: a Player-audience draft quoting a `secret` memory's gist or claim is redacted, and refused under `strict`; a `guarded` record's claim is redacted for a non-owning audience while an `open` record is untouched; a player-scope export carries `open` records, projects `guarded` records without claim or affect, and omits `secret` records. | REQ-599b, REQ-627 |
| T758 | Automated | Facet kinds: every accepted facet reports its kind in the kernel; a facet staged without a kind reports the fact kind; a fear facet renders after a value facet; two renders of one version agree on the order. | REQ-636 |
| T759 | Automated | Facet self-awareness: an unaware facet renders marked for the Game Master and is absent from the Player render; a partly-aware facet is marked; a yes facet renders unmarked. | REQ-637 |
| T760 | Automated | False but held belief: a belief accepted as false but held renders a false-belief mark for the Game Master, renders unmarked for the Player, and stays marked after belief reconciliation; the marking on a non-belief facet is refused as invalid input. | REQ-638 |
| T761 | Automated | Facet valence: a stance accepted with a negative valence reports it in the kernel and the render; a valence on a non-stance and non-taste facet is refused; an out-of-range valence is refused. | REQ-639 |
| T762 | Automated | Facet temporal bounds: a facet whose end date precedes the event-log head is absent from the render and present in the kernel; an in-window facet renders; an inverted window is refused; with an empty event log the bounds do not filter. | REQ-640 |
| T763 | Automated | Owned contradiction: a contradiction facet naming two current ends reports one tension; the tension survives a belief reconciliation; replacing an end makes the tension dormant without deleting either facet. | REQ-641 |
| T764 | Automated | Who-they-are renderer: two renders at one identity version and event-log head are byte-identical; an ended facet and a secret facet are absent; the section is absent with no active entity and carries the empty marker when nothing is stated. | REQ-642 |
| T765 | Automated | Identity Player projection: a Player read of a foreign character through the tool and through the identity resource is refused; an own-character read omits unaware facets and clears the false-but-held mark; the Game Master read is unprojected. | REQ-643 |
| T766 | Automated | Subjective recall score: two renders of unchanged state at one budget are byte-identical with the same ordered set; a higher-salience record outranks a newer lower-salience record; an equal-score pair orders by descending ordinal then ascending id; two runs at one budget return the same ordered set. | REQ-644 |
| T767 | Automated | Budgeted section assembly: a budget below the packed cost omits the lowest-scored records and reports the omitted count; the record cap binds first when it is the tighter bound; a Player render's count excludes `secret` records; a record is admitted whole or not at all. | REQ-645 |
| T768 | Automated | Evicted-source reporting: after `TTRPG_EVENT_LOG_MAX_ENTRIES` evicts the cited event, the section line carries `[evicted #<ordinal>]` and `manage_belief (action: subjective_list)` reports `evicted`; a retained event reports `retained`; an authored record reports `none`; selection, order, and the cap are unchanged. | REQ-646 |
| T769 | Automated | Per-entity retention and consolidation: with a per-entity cap of two a third record evicts the lowest-scored one; the consolidation summary names its gist in the GM campaign recap and is absent from the Player recap; the summary survives a ladder refresh; re-folding after undo does not duplicate the line. | REQ-647 |
| T770 | Automated | Subjective recall probes: the committed fixture renders at each declared budget for both badges and reports `subjective recall@budget`; a required probe that misses fails the run; aggregate recall below the O.12 floor fails; a synthetic probe whose expectation is withheld proves the miss detector fires. | REQ-648 |
| T771 | Automated | Novel-tier identity: a Novel entity and an NPC stage and accept facets without a roster entry; snapshot and the who-they-are briefing render them; a Player read of a foreign NPC is refused; a Novel-tier mutation is undoable; save/reload preserves the map. | REQ-473, REQ-480, REQ-643 |
| T772 | Automated | NPC identity summary: the Game Master's `manage_npc (action: get)` lists an NPC's current facets in catalog order with awareness marks; a Player read and the Player briefing carry no NPC identity text; two reads at one identity version are byte-identical. | REQ-649 |
| T773 | Automated | Shipped update command: with a prior-fingerprint artifact and a source-less stale package, run `holonovel update --dry-run` — assert one outcome per tier and no write; run without the flag — assert the artifact is re-stamped, backed up, and the package re-emitted or deferred with its reason. | REQ-650 |
| T774 | Automated | Startup reconciliation: seed persisted artifacts under a prior data-format fingerprint and boot — assert each is current after startup with one backup and no stale flag; boot with `TTRPG_AUTO_MIGRATE=off` and an unwritable directory — assert startup succeeds and the flag remains. | REQ-651 |
| T775 | Automated | Stale-artifact health and notice: with a prior-fingerprint artifact, assert `data_health` names the stored and current fingerprints and a remedy; a successful save clears the flag; startup writes one stderr line naming the count. | REQ-652 |
| T776 | Automated | Packed launcher maintenance surface: pack and install the artifact, then run `bin/holonovel.js update --dry-run --json` — assert exit 0, a machine-readable report, and no change to the state directory. | REQ-650, REQ-614 |
| T777 | Automated | Event-indexed decay: an old unreinforced record ranks below an equally salient recent record; a reinforcement resets the decay anchor; the rendered order is identical across two runs at one state. | REQ-653 |
| T778 | Automated | Reinforcement ledger: a Game Master `subjective_recall` appends one entry and a twice-reinforced record outranks an equally salient unreinforced one; the entry survives restart; a Player or Observer call is refused; the ledger is excluded from a checkpoint and carried by clone and export. | REQ-654 |
| T779 | Automated | Derived validity windows: two records with the same subject and predicate but different objects keep open windows; a later same-key record closes the earlier window; no window is stored on the record. | REQ-655 |
| T780 | Automated | Window-aware displaced verdict: a claim superseded by a later disagreeing claim reports `displaced`; an agreeing successor stays `confirmed`; two checks of unchanged state agree and the event-log cursor is unchanged. | REQ-656 |
| T781 | Automated | Comparable recall benchmark: the harness renders the top 5 and top 10 records at an unbounded budget over the committed synthetic fixture and reports `recall@5` and `recall@10`; a deliberately broken retriever scores zero; two runs agree; the result is reported alongside `recall@budget`. | REQ-658 |
| T782 | Automated | COF NPC import: a committed `.cof` fixture imports as an NPC with provenance and one subjective memory carrying the mapped gist, salience, origin, and disclosure; a non-COF file and an oversized or traversal archive are refused. | REQ-075j |
| T784 | Automated | Index-backed search badge scope: with a package whose search index declares one `badge_scope: game_master` entry beside shared entries, call a package search tool and `manage_ruleset (action: search)` as Player — assert the GM-only entry is absent, the reported total excludes it, and a query matching only it returns `[NOT_FOUND]`; repeat with a blank and a whitespace query — assert no GM-only content; repeat as Observer — identical; as Editor and Game Master — assert the entry and the full total. Read the GM-only anchor through `ruleset://` as Player — assert `[NOT_FOUND]` with no content and no scope confirmation; as Game Master — assert its content. Install a second package whose index omits `badge_scope` and marks the entry `category: gm` — assert Player search and the resource still withhold it. | REQ-210d |
| T785 | Automated | Badge truth with no active Novel: call `set_badge` on a fresh connection with no active Novel — assert `[ERROR] [STATE_CONFLICT]`, a corrective action naming `open_session` and `manage_novel (action: create)`, no audit entry, and `spec_health.active_badge` unset; create a Novel — assert `[OK] Active badge: player` and the next call is gated. | REQ-030, REQ-066b |
| T786 | Automated | Audit cap with no persisted residue: fill the audit log one slot below `TTRPG_AUDIT_MAX_ENTRIES`, then make a call that also writes a `[session-boundary]` marker — assert `[ERROR] [STATE_CONFLICT]` naming the cap and that the persisted Novel's scene state, audit length, and `metadata.state_hash` are byte-identical to their pre-call values; assert the dispatcher refuses a further appending call before the handler runs. | REQ-040a, REQ-447 |
| T787 | Automated | Slug derivation: derive a slug from a Windows reserved name and assert the `-1` suffix; assert a name with no alphanumeric character yields the fixed fallback stem; assert two derivations of one name agree; assert a name long enough to push the primary state path past 240 characters yields a shortened slug within the limit, a second run reproduces it, the shortened slug differs between a short and a long data directory, and the hash-preferred result never collapses to a bare reserved stem; assert a produced suffixed slug is admissible while its unsuffixed stem is refused. | REQ-659 |
| T788 | Automated | Narrator scene tone: with no scene tag, the `narrate` prompt carries a scene-tone section with the neutral directive and stays within the prompt budget; with a `combat` tag it carries the combat directive and not the social one; a second read with the tag unchanged repeats the directive; changing the tag to `social` swaps the directive. | REQ-598a |
| T789 | Automated | Internal synthesis category rules: seed a Novel with more than five NPCs, a lore entry naming an NPC, themed journal entries, three distinct scene anchors with an unresolved decision, two factions, a hostile relationship with no secret, a countdown at one tick, three connected rooms, and a readable thing naming a proper noun. Call `manage_synthesis (action: run)` — assert `novel://`-sourced items appear for the lore cross-reference, narrative voice profile, scene hook, faction/secret tension, revelation opportunity, secret suggestion, countdown urgency, and room hook; assert an un-triggered lore keyword produces a hook while a triggered one does not; assert a readable thing links to its room in `lore_templates`. | REQ-262, REQ-264 |
| T790 | Automated | Internal synthesis budgets: with `TTRPG_MAX_SYNTHESIS_ITEMS=2`, seed six NPCs and run synthesis — assert each module stops at two internal items, `spec_health.synthesis_health.caps.modules` reports count, maximum, and overflow, the result records the overflow count, and vendor items are neither counted nor truncated. With `TTRPG_MAX_SYNTHESIS_ITEMS=0`, assert `manage_synthesis (action: run)` returns `[ERROR] [STATE_CONFLICT]` naming the synthesis group with count and maximum, and that a second call never replies with the up-to-date message. | REQ-129, REQ-160 |
| T791 | Automated | Badge guidance from live synthesis state: boot ruleset-free and read `guidance://player/tone` and `guidance://game_master/tone` — assert each carries a `[narrative-tone]` line with a `[ruleset]` provenance, tag intact. Set the GM badge and read `guidance://game_master/voice` — assert the shipped `[vendor]` profile is present before synthesis (Ruleset Wisdom always present); set the Player badge and read `guidance://player/voice` — assert the explicit empty marker, that no GM-scoped profile leaks into it, and that a Player caller reading the GM URI receives no GM-scoped item. Run `manage_synthesis (action: run)` — assert the vendor tier survives. Assert `spec_health.resource_uris` reports `guidance://{badge}/voice` and `guidance://{badge}/tone` as `present`, and that the Player `resources/list` includes the Player view and omits the GM view. | REQ-071 |
| T792 | Automated | Codex export (REQ-321o, REQ-660): with no Novel active and the Game Master badge, store an `npc` and a `faction`, then call `manage_codex (action: export)` twice — assert the two payloads are byte-identical, carry schema `holonovel.codex/1`, and contain both entries; call export with `kind="faction"` and assert the npc is absent; call export with an unknown `id` and assert `[NOT_FOUND]` with nothing exported; switch to the Player badge with a Novel active and assert `[FORBIDDEN]`. | REQ-321o, REQ-660 |
| T660 | Automated | Tool surface declaration: assert every registered action resolves to exactly one registry entry; assert a fixture with an ungrouped, duplicated, or unknown-term action fails `check-tool-surface` naming the tool and action. | REQ-567 |
| T661 | Automated | Surface conformance report: assert `spec_health.tool_surface` reports group coverage, orphan count, entry uniqueness, balance, workflow call counts, catalog size per profile, and active profile; assert the derivation reports an orphan action and a duplicated entry declaration from a fixture registry. | REQ-568 |
| T662 | Automated | Surface baseline: assert the baseline reports expected-action selection precision, wrong-selection count, tool calls per intent, and catalog size over at least thirty fixed intents including ambiguous and near-miss intents; assert a visibility-only proxy fails; assert changing the intent set or estimator without a recorded re-baseline fails. | REQ-569 |
| T663 | Automated | Projected catalog: assert a default listing under an active scene returns the active group plus the three globals; assert a group selection returns that group; assert an unknown group returns `[INVALID_INPUT]`; assert ordering is stable across calls. | REQ-570 |
| T664 | Automated | Catalog budgets: assert a fixture projection over the recorded profile budget fails the gate naming the profile and measured value; assert the standard profile measures at or below half the full baseline. | REQ-571 |
| T665 | Automated | Group directory: assert every declared group appears once with a resolvable entry action; assert a badge change filters the directory; assert the resource and `manage_context (action: discover)` return the same groups. | REQ-572 |
| T673 | Automated | Surface profile precedence: assert a small surface profile with a full guidance profile returns a small catalog and full orientation; assert changing only the guidance profile leaves the catalog projection unchanged. | REQ-580 |
| T666 | Automated | Precondition enforcement: assert advancing combat before init refuses with `[STATE_CONFLICT]` and a next step naming init; assert a Player-badge refusal omits GM-only state. | REQ-573 |
| T668 | Automated | Cross-group edges: assert a declared resolve-to-narrate edge succeeds; assert an undeclared lookup call from resolve succeeds because lookup is cross-cutting; assert an undeclared referee call from explore refuses naming referee. | REQ-575 |
| T669 | Automated | Audited override: assert an Editor-badge bypass succeeds and records an audit entry; assert the same call under Player refuses. | REQ-576 |
| T671 | Automated | Generated surface conformance: assert an ungrouped generated action fails `build-ruleset` naming it; assert a conformant package emits; assert a flagged installed package loads without blocking. | REQ-578 |
| T828 | Automated | Package surface declarations and group balance: assert a package tool declares `group`, `phases`, and `mutation_class` with the kind-matched class; assert explicit non-default host-derived fields (`entry`, `ruleset`, `preconditions`, `successors`, `edges`) are rejected; assert the host derives `entry:false`, `ruleset:slug`, and empty lists; assert an over-ten group fails the package gate naming the group and count; assert a package with a group below two tools passes; assert an installed legacy or over-ten package loads flagged in `spec_health` without hydration; assert removing a flagged package clears its alerts and load failures. | REQ-673 |
| T829 | Automated | Ruleset search ranking: assert tokenization strips punctuation and possessives, filters the fixed stopword list, and scores matches deterministically with fixed field weights and a phrase bonus; assert golden queries (`Saves`, `Death Table`, `exhaustion`, `When to roll dice`) and their punctuation/stopword variants rank the existing entries in top 8 on both package `search_rules` and host `manage_ruleset (action: search)`; assert compact JSON and one-pass totals, deterministic ties by id then anchor, badge filtering before limit/total, preserved existing `thing` totals, and failure messages naming query and expected entry. | REQ-674 |
| T830 | Automated | Extraction coverage accounting: assert `check-ruleset-model` fails duplicate anchor IDs across indexed source files naming the anchor and both files; assert it prints a coverage report (`coverage: X of Y source anchors indexed; N uncovered (sample: ...)` and table candidate/represented/excluded counts) and emits the same counts as JSON with `--json`; assert low coverage is report-only and does not fail; assert `convert-source combine` prefixes explicit anchors and internal links by label with provenance while leaving code spans/fences/external URLs intact and refuses duplicate/invalid labels; assert `build-ruleset`/`update` build records carry the optional `coverage` object and `ruleset:check` prints the report; assert nested `test-ruleset-nonovel` succeeds with outer `TTRPG_RULESET_DIRS` set. | REQ-675 |
| T831 | Automated | Web source conversion and Build intake: assert `convert-source fetch` crawls same-origin pages within Appendix G.4 limits, skips robots-disallowed/off-origin redirect/non-content/js-dependent/non-mechanical pages, records rate delay, retry/backoff, timeout, page budget, per-page classification/hash, stripped chrome, boilerplate and 20-line dedupe counts, declared license/attribution (null when absent) in a verifiable snapshot plus `DECISIONS.web.md`; assert tampered snapshot is refused, replay/annotation is offline, Markdown has headings, tables, lists, links, entities, unique anchors, page comments; assert `build-ruleset` accepts a URL or snapshot directory, records `source_url`/`web_snapshot`/`snapshot_sha256`/declared metadata without license validation, leaves prior registry/package unchanged on failure, and continues the pending Build workflow; assert `web-fidelity` is report-only. | REQ-676 |
| T670 | Automated | Composite session and turn actions: assert `open_session` resumes, sets the badge, and returns a recap; assert `take_turn` returns a resolution, suggestions, and a handle; assert `close_session` returns a recap and saved context. | REQ-577 |
| T667 | Automated | Turn handles: assert `take_turn` returns a handle; assert recording with it succeeds once and a replay refuses; assert recording without a handle refuses with a next step naming `take_turn`; assert a taken-but-unrecorded turn is reported as `[unrecorded-turn]` at close and that the close still succeeds. | REQ-574 |
| T672 | Automated | Legacy package rebuild: assert a pre-contract package is reported for rebuild; assert a rebuilt package loads with declarations; assert a no-emitter package is deferred with its reason. | REQ-579 |
| T674 | Automated | Split-tool compatibility: with a fixture non-retired alias, assert the prior name is callable and `tools/list` advertises the replacement metadata; assert the replacement carries no deprecation; assert badge filtering matches. | REQ-581 |
| T675 | Automated | Compatibility accounting: assert a canonical tool spanning three groups fails `check-tool-surface`, and the same span passes when the third group is a compatibility declaration; assert a compatibility declaration with an unresolved replacement fails; assert hidden non-retired aliases are omitted from `tools/list` while `tools/call` succeeds (fixture); assert the production retired aliases return `[NOT_FOUND]` naming their replacements; assert `spec_health.tool_surface` and `holonovel://tool-groups` name each replacement; assert canonical, compatibility, and retired counts are reported separately; assert hidden aliases inherit the replacement's badge and ruleset filtering. | REQ-581, REQ-413 |
| T676 | Automated | Standard call-completeness: assert the standard catalog names every tool in the full catalog, serializes smaller than full, reduces every output schema to a presence marker, and permits a cross-group call without a group switch. | REQ-570, REQ-575, REQ-580 |
| T677 | Automated | Small summary catalog: assert small is a strict subset of standard, measures at most one tenth of standard, carries one-line descriptions, omits parameter descriptions, and returns a presence-only output schema. | REQ-548b, REQ-570, REQ-580 |
| T678 | Automated | Measured profiles and budgets: assert `spec_health.tool_surface.catalog_profiles` reports measured bytes and tokens for full, standard, and small; standard is at most 90% of full; small is at most 10% of full; the reported budgets match the measured baseline. | REQ-568, REQ-571 |
| T679 | Automated | Proxy report and external score record: assert the live `spec_health.tdqs` reports mean, minimum, tier, and coherence proxies including mutual and unresolved pairs, and assert the committed external TDQS scoreboard carries a capture matching the live tool count. | REQ-552 |
| T680 | Automated | Proxy agreement: assert the live `spec_health.tdqs` mean and minimum agree with the static deterministic computation over the registered definitions. | REQ-552 |
| T730 | Automated | External TDQS score record: assert the committed `spec/audit/tdqs-scoreboard.json` validates — capture date, per-tool weighted arithmetic, description-quality and coherence rollups, overall formula, tier mapping, and unique tool records. | REQ-552 |
| T681 | Automated | Action user-goal classification: assert a reference table records `lookup` from its source anchor, a combat procedure records `resolve`, and an action whose evidence supports no group fails Discovery naming it; assert a generated action whose declared group differs from its recorded goal fails naming both. | REQ-582, REQ-578 |
| T682 | Automated | Expected-action precision: assert the surface baseline counts a sibling-action selection as a wrong selection and reports precision and wrong-selection count; assert a baseline that reports visibility only fails. | REQ-569 |
| T683 | Automated | Selection telemetry: trigger a projection refusal, an undeclared cross-group call, and an unknown tool name; assert `spec_health` reports each per-ruleset count; assert a host with no package reports no selection section. | REQ-583 |
| T684 | Automated | Derived routing text: assert every ruleset-derived tool description names its recorded goal and source anchor; assert a fixture naming an unrecorded goal fails naming the tool. | REQ-584 |
| T685 | Automated | Converted-table tool fidelity: assert a converted table matching its source registers; assert a merged-column table is excluded from generation registration with a recorded reason; assert a registered unverified table fails verification naming it. | REQ-585 |
| T686 | Automated | Pipeline performance record: assert one record carries every required term; assert a missing term fails handoff naming it; assert a conversion-skipped build records that term as waived; assert `spec_health` reports the record. | REQ-586 |
| T687 | Automated | Stable catalog prefix: assert two invocations with unchanged registration, badge, and scope return byte-identical catalogs and the same reported prefix length; assert a registration change alters the prefix and updates the report. | REQ-587 |
| T688 | Automated | Search result budget: assert a query exceeding the bound reports the suppressed count; assert an oversized passage truncates with a resolving `ruleset://` pointer; assert the configured bound and the most recent returned and suppressed counts appear in `spec_health`. | REQ-588 |
| T689 | Automated | Unified Update entry point: dry-run a stale package with a recorded emitter and assert it is planned and nothing is written; apply and assert the emitter runs, the registry advances, and a slug with no recorded emitter is deferred by name; assert the data tier runs in the same invocation. | REQ-395c |
| T690 | Automated | Per-entity attribution of discovered consequences: create two player entities, leave the active entity absent and the second present when an on-scene-transition countdown fires; assert the absent entity's `knowledge_state` includes the `[discovered]` entry, the present entity's does not, and the absent entity retains it after the active entity is switched and across a process restart. | REQ-349, REQ-340, REQ-308 |
| T691 | Automated | Bundle integrity envelope: export JSON and assert `integrity` carries `algorithm`, `payload_hash`, `state_hash`, `audit_hash`, and `format_version`, and that `state_hash` equals the live canonical state hash; a clean bundle verifies by dry-run; a bundle with the envelope removed imports with `[WARNING] [integrity-absent]`. | REQ-096j, REQ-096l |
| T692 | Automated | Tamper refusal: sign an export with a key, tamper the payload, and assert a strict dry-run reports `isError: false` with the failing hash; a strict replace returns `[ERROR] [STATE_CONFLICT]` with state unchanged; non-strict import warns `[integrity-mismatch]`; a wrong key is a mismatch. | REQ-096l |
| T693 | Automated | Player-safe export: export `scope: player` and assert GM-only tiers (audit log, gm_context, secrets, narrative directive), `game_master` lore/notes, and NPC minds are absent while shared lore survives; `merge` imports it; `replace` warns `[player-scope-import]`, and strict blocks it. | REQ-096b, REQ-096k |
| T694 | Automated | Round-trip state hash: export full scope, replace-import, and re-export; assert `state_hash` is equal while `payload_hash` changes only by the documented audit/metadata drift; a signed export verifies with the configured key. | REQ-096j, REQ-096l |
| T695 | Automated | Citation verification: run `manage_synthesis (action: verify)` after synthesis and assert every vendor item is `pass`/`supported`; import an item whose `quoted_excerpt` is disjoint from its content and assert `unsupported`/`no-overlap`; import an item with no excerpt and assert `unsupported`/`excerpt-absent`; assert the Player badge returns `[FORBIDDEN]`. | REQ-080h |
| T696 | Automated | Ruling ledger: `record_ruling` appends `ruling_1` with verified citations, an audit entry, and `spec_health` counts; `revert_ruling` sets `reverted` without deleting it; `manage_synthesis (action: revert)` leaves the ledger intact; undo reverses and redo reapplies the write; the ledger survives restart, export, and clone; the Player badge returns `[FORBIDDEN]` and the `player` export scope omits it. | REQ-589 |
| T697 | Automated | Compression ladder: derive recent, session, arc, and campaign tiers on a fixture Novel; assert each summary carries `source_ordinals` and the campaign bible carries `source_refs`; repeat derivation and assert byte-identical output; assert the group survives restart, checkpoint, clone, and export, and that `player` scope omits it. | REQ-590 |
| T698 | Automated | Source-pointer traversal: after compaction, read a session summary and call `manage_diagnostics (action: history, ordinals=<source_ordinals>)`; assert the named events return in ordinal order; evict an event under the event-log cap and assert its ordinal reports `[evicted]`; assert the Player badge never receives `game_master`-sourced text. | REQ-591 |
| T699 | Automated | Budgeted assembly: call `manage_context (action: recap, tier="campaign", budget_tokens=N)` above, below, and at the exact tier cost; assert tiers drop in the declared order with a `[truncated]` marker; assert a no-parameter recap is byte-identical to the pre-change output; assert an invalid tier or non-positive budget returns `[INVALID_INPUT]`. | REQ-592, REQ-072 |
| T700 | Automated | Recall probes: run the fixture campaign through the compaction path and evaluate the committed probe set; assert every must-recall probe hits at every declared budget and aggregate `recall@budget` is at least 0.90; lower a probe's budget until a tier is dropped and assert the reported per-tier recall reflects the drop. | REQ-593 |
| T701 | Automated | Visibility room light: in a world with a lit room and an adjacent room with no light source, assert `run_command (action: visibility)` reports a thing in the dark room as not visible; add a `lit` and `switched_on` thing and assert it becomes visible. | REQ-596 |
| T702 | Automated | Visibility containment: an opaque chest holding a transparent jar holding a lit lantern reports the lantern not visible; open the chest and assert the lantern becomes visible; a same-room lit thing is visible. | REQ-596 |
| T703 | Automated | Audibility: with a closed door between two rooms, assert `run_command (action: audibility)` reports no sound; unlock and open the door and assert the target is audible. | REQ-597 |
| T704 | Automated | Witness attribution and knowledge query: with two entities in a lit room, append an event and assert the non-actor's `knowledge_query` contains a `saw`/`sight` perception citing the event ordinal; assert the actor receives no derived record; assert a Player may query its own entity and not another. | REQ-595, REQ-542, REQ-545 |
| T705 | Automated | Legacy perception load: write a Novel whose perception entries lack witness fields, resume it, and assert the entries load with `inferred`, null sense, and zero confidence. | REQ-594 |
| T706 | Automated | Containment-aware generation: `manage_world (action: generate, seed="42")` on a fixture package with room, object, person, and secret tables returns a batch whose report says validation passed, containing kind-declared containers with contents, a readable secret clue inside a reachable container, and a person in the secret's room; applying yields a `world://map` where every room is reachable and every exit is reciprocal, and `manage_lore (action: secret_list)` lists the generated secret with its `world_target`; the same seed reproduces the batch. | REQ-431d |
| T707 | Automated | Narrator clearance: under `TTRPG_AI_ROLE=counterpart` with the human wearing the Game Master badge, the `narrate` prompt names the Player role and omits a GM-only secret, GM-only lore, and an NPC mind directive that `badge_briefing` still shows. | REQ-598 |
| T708 | Automated | GM-role clearance: under `TTRPG_AI_ROLE=game_master`, the `narrate` prompt includes the GM-only secret, lore, and NPC mind. | REQ-598 |
| T709 | Automated | Draft visibility scan: a Player-audience draft carrying a GM-only secret is redacted, ordinary prose and an allowlisted common-noun key are untouched, and a Game Master audience is not scanned. | REQ-599a, REQ-599b |
| T710 | Automated | Strict visibility: with `TTRPG_NARRATOR_VISIBILITY=strict`, a leaking draft returns `[RULE_VIOLATION]` without echoing the secret. | REQ-599a |
| T711 | Automated | Visibility audit: after a flagged check, `manage_diagnostics (action: visibility_audit)` reports the audience and flag count without the secret text. | REQ-600 |
| T712 | Automated | Canonical state hash: equal content with a different key order hashes equally, the event log does not affect the digest, one changed persisted field changes it, and session identity and wall-clock bookkeeping do not change the digest. | REQ-601 |
| T713 | Automated | Per-event digest: after appending an observation, the newest entry's recorded hash equals the live state hash and replay reports the same digest at its ordinal; a legacy entry reports unhashed, an older-projection entry reports historical, and the status line names the unhashed entries rather than reporting clean. | REQ-602 |
| T714 | Automated | Divergence verification: an untampered Novel reports clean; a checkpoint whose snapshot changed outside a save reports divergence at its ordinal, and restore refuses it. | REQ-603 |
| T715 | Automated | Replay inspection: replay through K returns exactly the entries through K, its recorded hash, and the nearest checkpoint; a target below the retained horizon reports evicted, and repeated calls are identical. | REQ-604 |
| T716 | Automated | Verification gating: a Player badge is refused verify and replay; two consecutive Game Master calls leave the event count and state hash unchanged and return equal reports. | REQ-605 |
| T717 | Automated | Context ledger: `manage_diagnostics (action: context_report)` lists every REQ-606 section once, the total equals the section sum, a second call returns an identical ledger, and no audit entry is appended. | REQ-606 |
| T718 | Automated | Prefix hash and ratio: consecutive calls with unchanged scope return the same stable-prefix hash and ratio; a registration change alters the hash; no cache-hit rate field appears. | REQ-607 |
| T719 | Automated | Recall at budget: the replay baseline records a recall value and budget per profile using the REQ-569 intent set, and a run below the recorded recall fails. | REQ-608 |
| T720 | Automated | Schema disclosure: `discover (detail: schema, query)` returns a matched tool's input schema, the default response is the summary text, and an unknown detail or schema without a query refuses `[INVALID_INPUT]`. | REQ-609 |
| T721 | Automated | Budget allocator: a tight `context_report` budget drops `last_tool_output` first while keeping `tool_catalog` and `registered_prompts`, and a non-positive budget refuses `[INVALID_INPUT]`. | REQ-610 |
| T722 | Automated | NPC identity core and shared notes: create an NPC with `mind.identity_core` and `mind.shared_notes` — assert the GM `badge_briefing` `## NPC Memory` section renders both, the Player badge renders neither, and export → import, clone, checkpoint, and archive round-trip preserve both. | REQ-075f |
| T723 | Automated | NPC talkativeness: create an NPC without `talkativeness` and assert it defaults to 50; set it to 0 and assert an unmentioned NPC is never selected in a social scene while a metered peer is; Player reads omit the field. | REQ-075g |
| T724 | Automated | NPC card import: import a CCv3 JSON card — assert name, description, persona, and voice examples map; provenance and the `[imported]` marker are recorded; a card carrying `system_prompt` and `post_history_instructions` reports them as unsupported and imports neither; `character_book` is ignored without `confirm_lore`; an oversized card and a Player attempt are refused. | REQ-075h |
| T725 | Automated | NPC card export: export an NPC to CCv3 JSON — assert persona maps to `personality`, voice examples map to `mes_example`, provenance maps to `creator_notes` and `source`, unset fields are omitted, and no mind content or ruleset stats appear; re-import preserves name, description, persona, and voice examples. | REQ-075i |
| T726 | Automated | Session-boundary NPC beats: with autonomy and `TTRPG_NPC_PROACTIVE_BOUNDARY=on`, a session start surfaces one goal-pursuit suggestion per eligible NPC; a second boundary in the same session does not repeat it; the feature is off by default; the Player badge never sees it; the event log records the surfacing. | REQ-339e |
| T727 | Automated | Social cast strategy: in a three-NPC scene, set `pooled` and assert speakers rotate; mute an NPC and assert it is never selected; force a muted NPC and assert it is selected; a Player attempt to set cast state returns `[FORBIDDEN]`; cast state survives export/clone/checkpoint; a scene transition clears the manual selection. | REQ-611 |
| T728 | Automated | Social speaker selection: under `natural`, a named NPC is selected over a higher-talkativeness peer; with no mention, a seeded draw weights by talkativeness and reproduces identically under the same seed; `list` follows the GM order set by `manage_staging (action: cast, order)`, an id that names no present NPC is ignored, a muted head is skipped, and force overrides; `pooled` selects an unspoken NPC and resets on `after_user`; `manual` returns the selected NPC. | REQ-612 |
| T729 | Automated | Narrator cast direction: the `narrate` prompt under the GM role with two present NPCs includes a cast-direction block naming the speaker, forbidding speech or decisions for the player, and requiring distinct voices; with one present NPC the block is absent; under the Player role no hidden cast appears. | REQ-598 |
| T813 | Automated | Lore activation predicates and section parity: a `condition` entry is inactive when false and active when true; a condition-only entry needs no keyword; `party.size`, `world.room` (case-insensitive), and countdown remaining/total paths resolve; an unknown root, a malformed path, and ordering on the room path return `[INVALID_INPUT]` with the paths enumerated; a removed countdown leaves the entry inert and appears in `spec_health.lore_conditions_unresolved`; a `constant` entry with no triggers renders, counts in `lore_constants`, and a `gm_only` constant stays out of the Player briefing; `spec_health.lore_condition_paths` lists the valid roots; an over-tight budget omits the lore section, reports `lore_budget.used_tokens` zero, and `section_tokens` lore `has_content` false. | REQ-083g, REQ-083h, REQ-186a |
| T814 | Automated | Archetype-example resolution: every example property group in the §7.7.0 archetype table names a §7.7 property group or a §7.7.0a registry surface; an example naming an unknown surface (e.g. `Faction clock`) is reported, while registry rows (`Player character (Roster)`, `Badge state`, `Player Signal`) resolve. | REQ-369b |
| T815 | Automated | Coupling-token resolution: every token in a §7.7.1a property-pair column names a §7.7 property group or a §7.7.0a registry surface; an unknown token (e.g. `Surface`) is reported, and `[non-property]` rows inherit the §7.7.1b exemption. | REQ-370a |
| T816 | Automated | Registry lifecycle self-consistency: every §7.7.0a row carries at least one lifecycle token, every token is in the vocabulary, and a property group whose set departs from the default appears as a `property-group exception` row. The consumer guarantee is behavioural, not textual: checkpoint is exercised by T279, export by T100, clone by T278, and archive by T381; a missing consumer is a test failure, not a prose match. | REQ-370c |
| T817 | Automated | Upgrade fixtures cover v1 with sidecar, v2, v3, gzip, old flat artifacts, and old package manifests; `spec_health.data_health.backup_inventory` reports four locations with counts, bytes, timestamps, sorted names, and symlink skipping; injected insufficient space refuses artifact and package writes with bytes unchanged, and a null probe skips with one warning. | REQ-667a, REQ-667b |
| T818 | Automated | Covered empty list/search actions carry `structuredContent.no_results_reason` from the fixed action vocabulary; text still explains, terse preserves it, and the shared table covers every declared action. | REQ-668 |
| T819 | Automated | Output language: the default `spec_health.language` is `en-US` and leaves prompt output unchanged; `TTRPG_LANGUAGE=fr-FR` reports `fr-FR` and appends the directive to `badge_briefing`, `narrate`, and `intro`; an invalid tag falls back to `en-US` with one stderr warning; built-in error text stays English. | REQ-669 |
| T820 | Automated | World-graph validation: import, create_exit/update, adventure load, and generated-world apply refuse unresolved exits, unreachable rooms, and unannotated non-reciprocal exits; explicit `oneWayExits` passes; already-persisted malformed Novels warn without mutation and accept strict-subset repairs. | REQ-198, REQ-198a |
| T821 | Automated | Structured endings validation: multi-ending `endings` declarations validate and import; prose-only `ending_contract` flags without matching `endings` ids are refused with exact note/flag details on creation and import; persisted prose-only Novels load and warn through `manage_diagnostics (action: verify)`; authoring guidance names the `endings` note. | REQ-242e |
| T822 | Automated | Vow milestone description consistency: `manage_vow (action: set)` create and update refuse a description with an explicit `Milestones:` list whose count differs from `rank_track`, naming the vow and counts; matching lists and prose without the marker pass; import refuses mismatches in every mode and reports them in dry-run; persisted Novels load unchanged and warn through `manage_diagnostics (action: verify)`. | REQ-289f |
| T823 | Automated | Derived context consistency: a persisted Novel whose `gm_context.countdown_positions` or `faction_clocks` disagree with canonical countdown or faction state recomputes both from canonical state on load, resume, and before serialization; `save_context` captures the same values; entries added or removed canonically appear or drop from the summary; a Novel without saved context keeps `gm_context` empty. | REQ-232e |
| T824 | Automated | Checkpoint encoding and scaling: a saved Novel stamps `novel_format_version: 4`; checkpoints store `state_encoding: "gzip-base64"` with an encoded string `state`; v3 raw checkpoints load, restore/list/remove, and re-encode on the next save; export with `include_checkpoints` round-trips through import and clone preserves checkpoints; corrupt or unsupported `state_encoding` fails loudly naming `checkpoints[<i>].state` and the save path; `isFutureFormatVersion(4, 3)` and `(5, 4)` hold; the synthetic 10-checkpoint large-history benchmark reduces checkpoint bytes by at least 70% versus the recorded baseline with save writes per operation not increased; median write latency is advisory telemetry. | REQ-241d |
| T825 | Automated | Source conversion tooling: `convert-source probe` detects hidden text layers, columns, tables, encryption, scan/OCR need, and TOC bookmarks (with PyMuPDF fallback recording bookmarks unavailable); mandatory utilities are checked in fixed order and a missing utility exits 1 naming it (including `pdftoppm` then `tesseract` on the OCR path); `annotate` writes ATX Markdown with page comments, derived unique anchors, column-ordered two-column lines, font-size/weight/TOC-confirmed headings, all-caps table labels not promoted, bounded per-page front-matter exclusion comments (leading zone from TOC/first body heading, sheet CREDITS field and rules page headed CREDITS/CONDITIONS kept), and table candidates without changing the source; `fidelity` computes order-insensitive content fidelity, separate reading order, and OCR confidence via the annotate XML pipeline with front-matter exclusion, ligature/hyphen normalization, and separate table structure fidelity, records supplied comparisons/artifacts or a single-converter justification, emits sampled Appendix G.2 `pages` rows plus a full diagnostics section/sidecar even on refusal, and refuses invalid or unjustified records. Probe and annotate table candidates match on XML-layout fixtures, pipe tables render through the existing renderer, and multi-page continuation tables merge once; a ~10k×10k block reading-order regression runs in linear memory with per-page aggregation, repeated probe extraction reuses the shared TMPDIR cache, and `--auto-compare` emits fixture comparison rows or a named absent-PyMuPDF notice. | REQ-670 |
| T826 | Automated | Durable-parts package emission: a durable parts directory (five parts + `ruleset.json`) emits through the built-in emitter with metadata, deterministic content hash, and counts, and is recorded as a registry recipe; schema failures (missing `name`, unknown key, invalid license or workflow, absolute/missing/escaping/conflicting `converted_source`) exit 1 naming the key or path; `converted_source` copies to `converted-source.md` and sets convert; `--staged` is pure (skips gates/backups); direct invocation gates and removes failed output naming the defect; `runRebuildWithGates` returns per-gate results, content hash, and counts and leaves the installed target untouched on failure; committed emitters keep precedence and receive metadata on staging before gates; `loadRegistry` validates entries while accepting legacy shapes; `update` reconciles installed packages and registry supplements in one pass, defers missing installed base plus changed/stale, unavailable, no-hash, and none drift, and repairs missing-entry registry shapes on `--apply`; `build-ruleset` and `update` append one schema-1 line per emit attempt to `<dataDir>/build-jobs.jsonl` (success, gate-failure, and emitter-failure variants; counts exclude `info`/`creation`/`parser_verbs`/`prompt_inputs`), and `scripts/test-convert-build-pipeline.ts` starts an empty server, emits/installs through `build-ruleset`, reloads and asserts the package is callable, asserts success/gate-failure/emitter-failure/`parser_verbs` and update rebuild records, and confirms a defective emit leaves the prior package unchanged. | REQ-671 |
| T827 | Automated | Ruleset reload operation: `manage_ruleset (action: reload)` classifies slugs against pre-scan snapshots into sorted disjoint added/re-added/changed/unchanged/removed sets plus errors; added registers tools and resources, unchanged retains hydration/tools/resources, changed same-digest refreshes data and resources without restart, changed changed-digest keeps handlers and warns restart_required, re-added same-digest restores visibility and resources, re-added changed-digest stays hidden with refreshed resources and restart_required, removed hides tools and deregisters resources, and errors clears state and reports the reason; a fresh process registers the new tool; reload_rulesets is audited with security_event. | REQ-672 |

---

## Appendix G: Source Conversion

**Scope.** When the ruleset's sources are not Markdown (the Convert workflow is selected), conversion is a build step
of its own and completes before discovery. When the sources are Markdown, this appendix
does not apply.

**Freeze.** Intake hashes the original sources (REQ-014). The converted Markdown becomes
the ruleset for every downstream purpose — parsing, extraction, citations, verification workflows — and is
itself hashed and frozen at the conversion checkpoint. Conversion never modifies the
originals.

### G.1 Capability Profile

The builder SHALL select a converter that satisfies every capability dimension applicable
to the source format. Each dimension names the format(s) it applies to, defines the
contract the converter must meet, and specifies a verification method. The builder records
the selected converter and how it satisfies each dimension in DECISIONS.md (2). Any
dimension the converter cannot satisfy SHALL be recorded as an artifact with disposition
`waived` or `pending`.

**PDF capability dimensions:**

| Capability | Applies to | Verification |
|-----------|-----------|--------------|
| Text extraction accuracy | All PDF | Content-type fidelity ≥90% (G.2) |
| Reading-order preservation | Multi-column PDF | Column detection (G.3): no interleaved sentences across columns |
| Table structure preservation | Table-bearing PDF | Row/column count within ±10% of source; content-type fidelity ≥90% on table samples |
| Inline formatting preservation | All PDF | Bold-label count within ±10% of source |
| Scanned document support | Scan-based PDF | ≥200 characters extracted per sampled page; else OCR attempted and recorded |
| Multi-page table reassembly | Multi-page PDF | No orphaned header rows; row count matches source |
| Image content classification | All PDF | Mechanical images flagged for operator review; decorative images not counted |

**HTML capability dimensions:**

| Capability | Applies to | Verification |
|-----------|-----------|--------------|
| Chrome stripping | All HTML | Chrome fingerprinting (G.4): deduplicated blocks ≥0; mechanical content identifiable after stripping |
| Dynamic content detection | All HTML | ≥500 visible-text characters per page, or flag as `[js-dependent]` |
| Pagination following | Multi-page HTML | Page budget, depth, and URL-seen set recorded; `[page-budget-exhausted]` logged if reached |
| Content-type classification | All HTML | Zero-mechanical pages skipped and logged with reason |
| Table and formatting preservation | HTML with tables | Same verification as PDF table/formatting checks |

#### Known-Good Converters

*Informational — not prescriptive. Prefer permissively-licensed converters (MIT,
Apache 2.0). Copyleft licenses (GPL, AGPL) may impose distribution obligations on the
built server.*

**PDF converters:**

| Converter | Package | Strengths | License |
|-----------|---------|-----------|---------|
| Docling | `docling` | Rich structured output, reading-order detection, RAG integrations | MIT |
| pdf-craft | `pdf-craft` | Scanned book specialist, DeepSeek OCR, fully offline | MIT |
| pdfplumber | `pdfplumber` | Precise text positioning; requires post-processing pipeline | MIT |
| MarkItDown | `markitdown` | Multi-format, fast for digital PDFs; weak on table structure | MIT |
| Marker | `marker-pdf` | Strong table extraction, reading-order detection, optional LLM boost; GPU preferred | GPL-3.0 (code); AI Pubs Open RAIL-M (model weights — free only under a revenue ceiling; verify the current threshold at the source) |
| MinerU | `mineru` | Best CJK support, complex layouts, broad accelerator compatibility | Apache-2.0-based custom license (verify at the source — the license changed from AGPL) |
| PyMuPDF4LLM | `pymupdf4llm` | Lightweight, fastest for native PDFs, no GPU; useless for scanned documents | AGPL (copyleft — embedding may impose obligations) |
| Nougat | `nougat-ocr` | Academic-paper conversion; arXiv-oriented | MIT (code); CC-BY-NC-4.0 (model weights — non-commercial) |
| Pandoc | `pandoc` | Universal format support, mature; weak on layout preservation | GPL (copyleft) |

**HTML converters:**

| Converter | Package | Strengths | License |
|-----------|---------|-----------|---------|
| Turndown + Mozilla/readability | `turndown` | Strong chrome stripping, mature HTML→MD pipeline | MIT |
| MarkItDown | `markitdown` | Multi-format, fast HTML→MD path | MIT |
| trafilatura | `trafilatura` | Web content extraction with metadata preservation | GPL (copyleft) |
| Pandoc (HTML reader) | `pandoc` | Preserves table structure, handles inline formatting; sidebar content mixed into main flow | GPL (copyleft) |

### G.2 Progressive Sampling Protocol

Progressive fidelity sampling is the RECOMMENDED verification method — it catches
converter defects on a trial page before committing to full-batch conversion. A
builder with a pre-validated converter whose fidelity evidence is already recorded
in DECISIONS.md may bypass the progressive protocol and proceed directly to full
conversion followed by the Appendix H checklist. The fidelity thresholds (≥70%
trial, ≥90% per content type) remain normative regardless of the verification
method used.

Conversion fidelity is measured in three phases. Each phase gates the next.

**Phase 1 — Trial page.** Convert one representative page containing both tabular and
prose content. Diff the converted Markdown against the rendered source text per the
fidelity protocol (below). If fidelity is below 70%, select a different converter or
record an `[unconvertible-source]` finding in DECISIONS.md (5) — do not convert the
full batch.

**Phase 2 — Content-type expansion.** Convert three more pages spanning at least one
table-bearing section, one stat-block section, and one procedure section. Measure
fidelity per content type per the fidelity protocol. If any content type falls below
90%, tune converter parameters or switch converter and restart Phase 1. Record
per-phase results in DECISIONS.md (5).

**Phase 3 — Batch conversion.** Convert the full source. Flag every conversion
artifact per the artifact disposition rules below. Record the final per-content-type
fidelity rates.

**Artifact disposition.** Conversion artifacts (empty anchors, stray-numeral headings,
broken table fragments, unresolved column-order ambiguities, suspected merge failures)
are flagged for review. Flagged artifacts are recorded in DECISIONS.md (5) with a
disposition: `fixed` (manually repaired before G0a), `waived` (accepted with
justification and no mechanical impact on the model), or `pending` (blocks G0a
until resolved).

**Sampled record and diagnostics.** The structured G.5 `pages` array SHALL carry the
Phase-1 trial row plus one representative row per content type present in the source.
Full per-page prose and table metrics SHALL live in the optional `diagnostics` section
and a sibling `<out>.diagnostics.json` sidecar, are never compared to the 90%/70%
thresholds, and SHALL still be written when record validation refuses. Reading order
SHALL be scored with linear-space block-hash LCS over semantic blocks and aggregated per
page when both sides carry page comments.

### G.3 PDF-Specific Protocol

**Tooling contract.** The Convert entry point SHALL use `convert-source` (REQ-670).
For web sources it SHALL provide `fetch` (same-origin crawl within G.4 limits,
skipping `robots.txt`-disallowed or off-origin-redirected URLs, writing a
verifiable snapshot and `DECISIONS.web.md` handoff fragment) and
`web-fidelity` (report-only HTML fidelity); `build-ruleset` SHALL accept a URL
or snapshot directory and record web provenance without validating declared
licenses (REQ-676).
Mandatory PDF utilities are checked in fixed order: `pdftotext`, `pdftohtml`, `pdfinfo`,
then `pdftoppm` and `tesseract` on the OCR path; a missing utility exits 1 naming it.
Optional PyMuPDF supplies TOC bookmarks; when absent the tooling falls back to poppler and
records bookmarks unavailable. Optional PyMuPDF also supplies a table signal with the
poppler/XML detector as the deterministic fallback. `probe` reports hidden text layers,
columns, tables, encryption, scan/OCR need, and TOC bookmarks; `annotate` writes ATX
Markdown with page comments, unique anchors derived by the server's anchor algorithm,
column-ordered lines (full-width elements kept separate), font-size/weight/TOC-confirmed
headings, bounded per-page front-matter exclusion comments (leading zone before the first
chapter boundary, never sticky across pages), and table candidates from the same detector
as `probe` (repeated-header or `continued` multi-page tables reassembled and rendered once
as Markdown pipe tables) without altering the source; `fidelity` extracts source pages
through the annotate XML pipeline, excludes front-matter ranges, normalizes ligatures and
line-break hyphenation, measures prose token F1 and table structure fidelity separately,
and emits the sampled G.5 record plus its diagnostics sidecar. Repeated `probe`,
`annotate`, and `fidelity` extractions SHALL reuse a bounded cache under `TMPDIR` keyed
by source SHA-256, utility version, and extraction mode.

When C1 is PDF, the conversion SHALL additionally:

**Hidden-text-layer detection.** Before extraction, detect a hidden text layer by
comparing extracted character counts with and without the converter's hidden-text mode.
When a hidden layer is present, select a converter mode that reads it exactly once, and
record the mode and the detection result in DECISIONS.md (2). A mode that drops or
duplicates hidden text is a conversion artifact with disposition `pending`.

**Column detection.** Determine the source's column count by sampling before full
extraction, and select the extractor mode accordingly: a mode that preserves reading
order for a multi-column source, and a mode that preserves physical layout only for a
single-column source. Record the column count and the selected mode in DECISIONS.md (2).
Where reading order remains ambiguous — overlapping bounding boxes, irregular column
widths, or column-spanning elements — flag the affected section as an artifact with
disposition `pending`.

**Display-heading and drop-cap recovery.** When a display heading is rendered as an image,
or a heading's first letter is a drop cap, recover the heading from the source's table of
contents or a tagged structure tree and flag the affected heading as an artifact. A
recovered heading is disposition `fixed`; an unrecoverable heading is `waived` with a
justification.

**Encrypted or copy-protected source.** When the source is encrypted or copy-protected, do
not bypass the protection unless the operator attests rights-holder authorization; record
the attestation and the source license per Appendix U in DECISIONS.md (1). The extractor
mode used for a copy-protected source SHALL be recorded in DECISIONS.md (2).

**Table extraction.** Extract table structure with a table-aware extractor; do not rely on
text extraction, which linearizes rows and cells. Verify row and column counts against the
G.1 table dimensions and score table fidelity with a structure-aware metric (for example
TEDS). A table whose structure cannot be recovered is recorded in the package model with a
non-empty `structure_excluded` reason and SHALL remain unregistered: a table tool or a
lookup tool on that table collection that registers it fails the model gate.

**Multi-page table reassembly.** Detect table fragments split across page breaks.
Continuation indicators include: a header row repeated on the subsequent page, the
text "continued" or "cont." in the table caption, or a table whose row count on a
page is anomalously low (fewer rows than other tables in the same section). Merge
detected fragments. Flag tables where merge is ambiguous or fails as artifacts.

**Image-content classification.** Classify every image in the source as mechanical
(diagram, chart, flowchart, area-of-effect template, reference table rendered as an
image) or decorative (art, illustration, page border). Record image counts per
category in DECISIONS.md (5). Every mechanical image receives a `pending` disposition
— operator review required before G0a. Decorative images require no disposition.

**OCR fallback.** After text extraction, count extracted characters per page. If the
mean across sampled pages is below 200 characters, the PDF is likely scan-based.
Attempt OCR with the engine and language recorded in DECISIONS.md (2), recording
`ocr.used: true`, a 0-100 `ocr.confidence`, and `ocr.mean_chars_per_page` in the G.5
record; `ocr.used: false` records `ocr.confidence: null`. Flag OCR output as a
converted source with a `converted-from-scan` annotation in DECISIONS.md (5).

### G.4 HTML-Specific Protocol

When C1 is HTML or web scrape, the conversion SHALL additionally:

**Dynamic content detection.** After fetching a page, check whether the HTML body
contains meaningful text content (≥500 characters of visible text, excluding script
and style elements). If a page returns a JS-dependent skeleton — empty body, content
only in `<script>` tags, or `display:none` wrapping all content — flag the page
as `[js-dependent]` in DECISIONS.md (6). The builder SHALL NOT silently convert
empty pages into the ruleset. The operator may supply a headless-browser fetch
pipeline or re-supply the source as static HTML.

**Chrome stripping.** Before Markdown conversion, strip elements that carry site
infrastructure rather than ruleset content: `<nav>`, `<header>`, `<footer>`,
`<aside>`, `<script>`, `<style>`, and elements whose text content repeats identically
across three or more fetched pages (cross-page boilerplate). The stripped element
types SHALL be recorded in DECISIONS.md (2).

**Chrome fingerprinting.** After conversion, hash the first 20 lines and last 20
lines of each page's Markdown output. Deduplicate blocks with identical hashes across
pages before assembling the final ruleset — repeated navigation, sidebar, and footer
text SHALL NOT appear in the assembled ruleset. Record the count of deduplicated
lines in DECISIONS.md (6).

**Pagination.** Detect pagination controls — "Next", "Previous", page-number lists,
directory/index links — and follow them within the same origin. The default crawl
depth is 3 (not 1). The operator may supply an alternative depth and a maximum page
budget (default 200). The builder SHALL maintain a URL-seen set and never re-fetch a
URL already visited. A crawl that reaches the page budget without exhausting all
discovered links SHALL record a `[page-budget-exhausted]` finding in DECISIONS.md (6)
— informational, not blocking.

**Content-type classification.** Before full Markdown conversion, score each fetched
page: mechanical content (tables, stat blocks, bold-labeled fields, procedural steps)
vs. non-mechanical content (navigation indexes, blog posts, changelogs, community
forums). Pages with zero mechanical indicators SHALL be skipped — the URL, reason,
and byte count are logged in DECISIONS.md (6) but no Markdown is produced. This
classification SHALL precede the fidelity protocol; skipped pages are not counted
against fidelity thresholds.

**Web-scrape protocol.** The builder fetches pages with at least 1 second between
requests, retries failed fetches up to 3 times with exponential backoff (2/4/8
seconds), and times out individual page fetches after 30 seconds. The builder records
the scraped URL, response code, byte count, and content-type classification per page
in DECISIONS.md (6). A scrape that fails 3 consecutive pages stops and records the
failure. The builder never follows links that match known non-content patterns
(login, search, print, PDF download pages).

### G.5 Structured Fidelity Report

Fidelity results SHALL be recorded in DECISIONS.md (5) as a table, not prose
narrative:

| Page | Content type | Fidelity % | Artifacts | Disposition |
| ---- | ------------ | ---------- | --------- | ----------- |
| 12   | table        | 94%        | 1 merged cell expanded | waived |
| 34   | stat-block   | 88%        | missing inline bold | fixed |
| 56   | procedure    | 97%        | — | — |

**Structured record.** The Convert entry point SHALL emit the G.5 record as JSON
(`schema_version: 1`) from `convert-source fidelity` carrying `source_workflow`,
`provenance` (`tool` or `hand-authored`), `justification`, `converter {name, version}`,
`source {path, sha256}`, `phase1 {page, fidelity}`, `reading_order {score, metric}`,
`ocr {used, confidence, mean_chars_per_page}`, non-empty sampled `pages` rows
`{page, content_type, fidelity, artifacts, disposition}` (a Phase-1 trial row plus a
representative row per content type), optional `diagnostics {pages, excluded_pages}` with
full per-page `prose_fidelity`/`table_fidelity` metrics (never thresholded and written as
the sibling `<out>.diagnostics.json` sidecar even on refusal), `artifacts` rows
`{page, kind, description, disposition}`, and
`cross_converter {comparisons, single_converter_justification}`. A hand-authored record
requires a non-empty `justification`. Content fidelity is checked at 90% per sampled
content-type row and the Phase-1 trial at 70%; `reading_order.score` is recorded
separately and never compared to those thresholds; no `pending` disposition is emitted.
Verification reads the
record with `check-conversion-evidence --record <json>`, which takes precedence over the
DECISIONS.md fallback when both are supplied. A record whose `ocr.mean_chars_per_page` is
below the 200-character scan floor requires `ocr.used: true` and a 0-100 `ocr.confidence`;
`ocr.used: false` requires `ocr.confidence: null`. A cross-converter comparison with a
non-zero disagreement count requires a `fixed`, `waived`, or `resolved` disposition;
`--auto-compare` populates `pymupdf` comparison rows when available and otherwise prints
a named fallback notice while keeping the single-converter path.

**DECISIONS.md fallback.** Where the legacy DECISIONS.md form is used, verification parses
only the G.5 table above, requires a defined `phase-1 trial` row, and requires a non-empty
`Justification:` line plus a cross-converter line or a `[single-converter]` finding with
justification. A cross-converter line stating a non-zero disagreement count SHALL carry a
`fixed`, `waived`, or `resolved` disposition; otherwise verification fails naming the line.
Reading-order lines and prose percentages are not fidelity records and SHALL NOT be
compared to the thresholds.

Additional context (diff narrative, converter parameters, sampling-phase results) MAY
follow the table as prose.

### G.6 Cross-Converter Verification

The builder SHALL run a second converter satisfying the capability profile on the
fidelity sample pages. The two Markdown outputs SHALL be diffed after whitespace normalization.
Disagreements — text present in one output but not the other — SHALL be resolved or
recorded with disposition `waived` and a justification. A disagreement that is neither
resolved nor waived blocks G0a as `pending`. A difference in reading order alone is not a
content disagreement; it is scored by the reading-order metric (G.2). The converter pair
and disagreement count SHALL be recorded in DECISIONS.md (5).

If no second converter satisfying the capability profile is available for the source
format, the builder SHALL record a `[single-converter]` finding in DECISIONS.md (5)
with the justification — informational, not blocking.

`convert-source fidelity` SHALL record supplied cross-converter comparisons
(`--comparison`) and artifact dispositions (`--artifact`) in the G.5 record. With the
exact flag `--auto-compare`, it SHALL read the sampled pages through PyMuPDF when
available, compare normalized tokens against the converted page text, and emit
`pymupdf` comparison rows (`none` when zero disagreements, `waived` when any); when
PyMuPDF is unavailable it SHALL print a named notice and retain the supplied comparison
or `--single-converter-justification` path. When no second converter is available it
requires a non-empty `--single-converter-justification`, and it refuses to emit a record
with neither. It also records provenance (`--provenance tool`, default, or
`hand-authored`, which requires `--justification`) and `source_workflow` (`convert`
default, or `markdown`).

**Pin.** The converter and its version are recorded in DECISIONS.md (2); the same
converter produces the frozen Markdown and any later diagnostic re-run.

**Fidelity protocol.** Content fidelity SHALL be measured order-insensitively over
mechanical content: normalized token or n-gram overlap (for example token-level F1 or
Jaccard) between the converted Markdown and the rendered source text, after whitespace
normalization (collapse runs, trim) and stripping Markdown formatting delimiters (`**`,
`*`, backticks). Reading order SHALL be measured separately as block-sequence agreement
(for example edit distance or Kendall-tau over block order). The two metrics SHALL be
recorded separately in DECISIONS.md (5); a low reading-order score SHALL NOT be reported
as a content-fidelity failure. The rendered source text is extracted from the original
source using the same tool pipeline as conversion — for PDF, the text-extraction layer of
the chosen converter; for HTML, the rendered-textContent output of the same parser.
Mechanical content is defined as: text within `<table>` elements (HTML) or table regions
(PDF), text matching the `**Bold Label:** value` pattern, and text within
numbered-procedure blocks (lines beginning with a digit followed by `.` or `)` and an
imperative verb). Content matching none of these patterns is textual content — excluded
from the fidelity numerator but recorded for completeness. The content-fidelity rate is
(matching normalized tokens in mechanical content) ÷ (total normalized tokens in
mechanical content in rendered source).

---

## Appendix H: Ruleset Preparation Checklist

Before declaring the ruleset ready for discovery, confirm:

**Blocking (any failure blocks the line):**

- [ ] All headings are ATX (`##`, `###`, `####`); no setext headings.
- [ ] Every heading is unique within its file.
- [ ] All adjudicator-only sections carry a `*<adjudicator term> only*` marker on the
  heading.
- [ ] Every table has a header row; all rows have equal column counts (padded where
  needed).
- [ ] All internal cross-references resolve to existing anchors.
- [ ] The output file is valid UTF-8 with no BOM.
- [ ] Output file(s) are named `<ruleset_slug>.md` (lowercase-hyphenated).
- [ ] No commentary or meta-notes appear in the ruleset Markdown output.
- [ ] Numeric ranges use en dash or hyphen; dice-roll columns use `NdS` notation.
- [ ] Bold-labeled fields use consistent format throughout.
- [ ] Every resolution mechanic states result bands explicitly.
- [ ] Every condition has a mechanical effect and an expiry trigger.
- [ ] Code blocks carry descriptive info strings.

**Informational (log findings, do not block):**

- [ ] Top-level sections (`##`) are separated by `---` horizontal rules.
- [ ] Consecutive bold-labeled fields (definition lists) have at least two entries.
- [ ] Every procedure uses imperative verbs, numbered steps, or trigger–action–outcome
  patterns.
- [ ] Guidance text and mechanics text appear in separate sections where possible; neither
  is reclassified.
- [ ] Strikethrough and HTML comments are preserved where the source carries them.
- [ ] (Converted sources only) At least 3 randomly selected tables match their source
  pages in row count and header labels — diff the converted Markdown table against the
  fidelity sample renderings.
- [ ] (Converted sources only) Heading count in the converted Markdown matches the source
  document within ±10% — a gross structural mismatch indicates conversion failure.
- [ ] (Converted sources only) Table count and bold-label count in the converted Markdown
  match the source document within ±10% — catch missing or duplicated content before the
  fidelity diff.

---

## Appendix I: Permissively-Licensed Ruleset Catalog

This catalog lists TTRPG rulesets published under open licenses (OGL, CC BY, CC BY-SA,
ORC, or equivalent) for which a full SRD or ruleset is freely available online. The
operator may select from this list when the Convert workflow web-scrape path is chosen, or suggest their
own URL.

| #    | Ruleset                    | License                           | Key SRD URL                | Notes                                                       |
| ---- | --------------------------- | --------------------------------- | -------------------------- | ----------------------------------------------------------- |
| 1    | Dungeons & Dragons 3.5      | OGL 1.0a                          | d20srd.org                 | Core SRD covers PHB, DMG, MM content.                       |
| 2    | Dungeons & Dragons 5e (2014) | OGL 1.0a + CC BY 4.0 (SRD 5.1)   | 5esrd.com                  | SRD 5.1 is dual-licensed.                                   |
| 3    | Pathfinder 1e               | OGL 1.0a                          | d20pfsrd.com               | Official partner site is Archives of Nethys (aonprd.com).    |
| 4    | Pathfinder 2e               | OGL 1.0a + ORC                    | 2e.aonprd.com              | Remastered content uses ORC; legacy OGL for earlier printings. |
| 5    | Starfinder 1e               | OGL 1.0a                          | aonsrd.com                 | Archives of Nethys hosts the official SRD.                   |
| 6    | Traveller                   | OGL 1.0a                          | traveller-srd.com           | Mongoose Publishing SRD; 40+ year sci-fi legacy.             |
| 7    | FATE Core                   | OGL 1.0a + CC BY 3.0              | fate-srd.com                | Multiple ENNIE awards; widely hacked narrative system.       |
| 8    | Blades in the Dark          | CC BY 4.0                         | bladesinthedark.com (FitD SRD) | ENNIE winner; spawned 50+ Forged in the Dark games.          |
| 9    | Dungeon World               | CC BY 3.0                         | dungeonworldsrd.com         | Most popular PbtA fantasy ruleset.                              |
| 10   | Old-School Essentials       | OGL 1.0a                          | necroticgnome.com (SRD)     | Top OSR retroclone; known for clarity and layout.            |

---

## Appendix J: Anti-Slop Synopsis

_Spec-embedded narrative quality guardrails. The full catalogue — with elaborated
forbidden/correct examples, pacing advice, and genre-specific patterns — is sourced from
the Synthesis workflow (§11.1) as supplementary guidance, served at `guidance://<badge>/anti-slop`
(REQ-070)._

| #  | Role   | Severity | Pattern                  | Forbidden                                        | Correct                                                     |
| -- | ------ | -------- | ------------------------ | ------------------------------------------------ | ----------------------------------------------------------- |
| 1  | GM     | Soft     | Purple prose             | Over-ornamented description burying detail       | Concrete, sensory, actionable — "The hall is old. Cracked pillars. Moss on the flagstones." |
| 2  | GM     | Soft     | Negation framing         | Describing by what is absent ("you don't see…")  | Describing what is present ("The corridor is still. Dust settles.") |
| 3  | GM     | Soft     | Rushing to closure       | Resolving all tension in one response            | Ending on an image or choice, not a resolution               |
| 4  | GM     | Hard     | Declaring player actions | Narrating what a PC thinks, feels, or decides    | Describing the world; letting the player react               |
| 5  | Player | Hard     | Establishing world facts | Declaring what exists as established truth       | Asking whether elements exist ("The curtains — are they moving?") |
| 6  | Player | Hard     | Assuming outcomes        | Narrating results before adjudication            | Describing intent and attempt, waiting for resolution         |
| 7  | Player | Hard     | Declaring NPC reactions  | Stating how an NPC responds                      | Laying out reasoning, waiting for GM response                |
| 8  | GM     | Soft     | Echoing                  | Restating player action without adding new information ("You attempt to pick the lock. The lock is before you.") | Advancing the scene with new sensory detail or consequence ("Your pick scrapes inside the mechanism. A click — then a second, heavier clunk from deeper in the wall.") |
| 9  | GM     | Soft     | Passive voice dominance  | Describing events without engaging player agency ("The door is opened. The room is revealed.") | Centering the player's senses or actions ("You push the door open. Cold air spills out. The room beyond is dark — but you hear breathing.") |
| 10 | GM     | Soft     | Motif repetition         | Reusing the same adjective, sentence structure, or descriptive template across responses | Varying sensory register between responses — if the last scene used visual description, open the next with sound, smell, or temperature |
| 11 | GM     | Hard     | Constraint forgetting    | Narrating in contradiction of established scene state, character conditions, or earlier decisions | Checking active scene state, entity conditions, and lore before narrating; when uncertain, re-reading the scene description |
| 12 | Both   | Soft     | Meta-commentary leakage  | Breaking character with out-of-character commentary ("As a GM, I would describe...", "That's a great question!") | Staying in the narrative register; reserving OOC communication for explicit OOC markers or system-level error messages |
| 13 | GM     | Hard     | State and counter leakage | Stating counters, dials, tick totals, resource numbers, dispositions, inventory lists, exit lists, or tool output in narrative prose | Rendering state as sensory consequence — the flame shortens, the cold deepens — and keeping any permitted numeric status on a separate line |
| 14 | GM     | Hard     | Unrevealed place naming  | Naming a floor, room, or destination the character has not entered or been told about | Describing only what the character can perceive or has learned; let the map reveal itself on arrival |
| 15 | GM     | Hard     | Theme labeling           | Naming an authorial theme or allegory (a sin, a virtue, an act label) in the fiction | Rendering the concrete detail and letting the reader infer the theme |
| 16 | GM     | Soft     | Voice homogeneity        | Giving every NPC the same clipped, aphoristic cadence | Distinguishing speakers by syntax, diction, and what each refuses to say |

---

## Appendix K: Adventure Module Format

Every adventure module loaded at build time SHALL conform to these conventions.
Adventures MAY omit the `## World` section — such adventures index as flat
prose content only.

### Required structural conventions

- `# Adventure Title` — used as the adventure slug (lowercase-hyphenated).
- `## Overview` — GM-only summary. Marked with the ruleset's adjudicator term.
- `## Adventure Hook` — player-visible introduction. No badge marker.
- `## World` (optional) — world-model declarative assertions. When absent, the
  adventure is indexed as flat prose content.
- `## Encounters` / `## NPCs` / `## Traps` / `## Lore` — TTRPG content blocks.
  Each block may contain `@category(Object Name)` annotation directives
  linking to world-model objects.
- `### Location Name` — individual rooms or scenes within the adventure's prose.
  These are guidance content, not mechanically enforced world-model rooms (use
  `## World` for mechanical rooms).

Adventure modules MAY include an optional `## Preview` section. When present, this section
SHALL contain 2–3 sentences of GM-facing premise. The preview is surfaced by
`manage_adventure (action: list)` (REQ-292). When `## Preview` is absent, `manage_adventure (action: list)` SHALL derive
the preview from the first sentences of the `## Adventure Hook` section, prepending
`[derived]` to indicate automated generation.

### World section format

The `## World` heading marks a declarative world-model block. Each line within
the section is one assertion. Supported assertion patterns:

- Room declaration: `<Name> is a room. "Description."`
- Room creation by exit: `<Direction> of <Room> is <Other Room>.`
- Door binding: `<Door Name> is <Direction> of <Room A> and <Direction> of <Room B>.`
  declares a door thing bound to both exits; a following `It is <state>.` sets its state.
- Thing with containment: `<Name> is in <Room>. "Description."`
  or `A <name> is in <Room>.`
- Thing on supporter: `<Name> is on <Supporter>.`
- Property declaration: `It is closed and locked.` or
  `<Name> is fixed in place.`
- Sensory cue: `<Name> has a noise of "...".` or `<Name> has a scent of "...".`

### TTRPG annotation format

Annotation directives reference world-model objects by name. Each directive
occupies one line and is read wherever it appears in the module, not only
inside `## World`:

```
@encounter(<Room Name>) spill=<n> resource="<Countdown>" [avoid=<n>] — <Description>
@trap(<Room Name>) snuff="<Countdown>" faces=<n> resource="<Countdown>" [avoid=<n>] — <Mechanics>
@npc(<Name>, <Room Name>) <Stat block summary>
@lore(<Object or Room Name>) <Lore content>
```

The `@encounter` and `@trap` clause carries the room hazard annotation REQ-622
defines: `spill` is the count removed from the named survival resource,
`snuff` names the countdown whose remaining ticks are the trap's difficulty,
`faces` is the trap's die size, and `resource` names the active Novel countdown
the hazard draws down. Quote a value that contains spaces. The optional `avoid`
is the wax cost of detouring, used by the balance report. Prose after the
clause — separated by an em dash or `--` — is guidance only.

An `@npc` annotation creates a Novel-scoped NPC at the named room's location;
the prose after the clause becomes its description. The room is resolved by
name, ignoring a leading "The". A name that duplicates an existing Novel NPC is
skipped with a note (REQ-079d), a room that is not in the world model leaves a
free-text location, and a group at its configured maximum is skipped with a
warning (REQ-129b1).

An `@lore` annotation creates a Novel-scoped lore entry whose key is the
article-free target name and whose trigger keyword is that name. When the
target resolves to a room or thing, the entry also carries `world_target` and
fires on interaction (REQ-328); an unresolved target still creates the entry,
with a warning, so module prose is not lost. A new entry is visible to both
badges; a GM may restrict one with `manage_lore (action: update)`. A key that
already exists is skipped with a note (REQ-079d).

A well-formed `@encounter` or `@trap` directive materializes the target room's
`annotations.encounter` or `annotations.trap`, and the hazard fires when the
player enters the room (REQ-622a, REQ-622b). The room is resolved by name,
ignoring a leading "The". A directive whose clause omits a required parameter,
names an unknown room, or carries an unacceptable value is ignored with
`[WARNING]` and does not block the load (REQ-622). The named resource need not
exist at load time; the hazard reads it at entry.

An unrecognized annotation category SHALL be treated as guidance content —
indexed for search but not mechanically linked.

### Provenance block

A module MAY begin with a provenance block delimited by a line containing only
`---` at the start of the file and another line containing only `---` before the
first heading. Each line between the delimiters is one `key: value` pair. The
recognized keys are `creator`, `attribution`, `license`, `content_hash`, and
`signature`. Any other key, or a line that is not a `key: value` pair, makes the
block ordinary prose; the module then loads with `[WARNING] [provenance-absent]`
(REQ-616, REQ-617).

`content_hash` is the SHA-256 hex digest of the module body — the exact bytes
after the closing delimiter, with no normalization. `signature` is the
HMAC-SHA256 hex digest of the `content_hash` string, keyed with
`TTRPG_ARTIFACT_VERIFY_KEY`. A block carrying a `content_hash` that does not
match the body is refused at load; a block carrying a `signature` with no
configured key warns `[signature-unverified]` and loads.

```markdown
---
creator: Jane Doe
attribution: Based on material by Example Games
license: CC BY 4.0
content_hash: 0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f0
signature: 9a8b7c6d5e4f30211f2e3d4c5b6a79889a8b7c6d5e4f30211f2e3d4c5b6a7988
---
# Adventure Title
```

### Format example

```markdown
# Tomb of the Serpent King
_A dungeon adventure for 4–6 delvers of levels 3–5._

## Overview — *Keeper only*
The tomb lies beneath the Marsh of Whispers. The delvers seek the Serpent Crown.

## Adventure Hook
The village elder offers 500 gold for the Crown. She knows the entrance is at the
base of the Weeping Willow, three days into the marsh.

## World
The Entrance Chamber is a room. "A dusty room with faded murals of serpent figures."
North of the Entrance Chamber is the Hall of Statues.
The Obsidian Door is north of the Hall of Statues and south of the Throne Room.
It is closed and locked.
The Serpent Crown is in the Throne Room. "A golden crown set with emerald eyes."

## Encounters — *Keeper only*
@encounter(Hall of Statues) spill=2 resource="The Candle" — Two stone golems animate when the crown is touched.

## NPCs
@npc(Serpent King Ghost, Throne Room) AC 15, HP 45. Incorporeal. Appears when the crown is taken.

## Traps — *Keeper only*
@trap(Entrance Chamber) snuff="Dread" faces=8 resource="The Candle" — Poison dart trap: DC 13 Perception to spot, DC 15 Dex save or 2d6 poison damage.

## Lore
@lore(Entrance Chamber) The murals depict the Serpent King conquering seven nations. A faded inscription reads: "Only the worthy may wear the crown."
```

### Scene-world coupling example

When a world model is populated from adventure content and the Game Master sets a
scene whose `location` matches a room, the room's spatial reality composes into the
scene. The GM's free-text description provides narrative framing:

1. `manage_scene (action: set, "The king's burial chamber", location="Throne Room")` — the
   scene's spatial truth is the Throne Room: exits north/south (Obsidian Door),
   contained things (Serpent Crown). The description "The king's burial chamber" is
   narrative framing — it replaces the room's default prose but does not override
   exits or containment.
2. `run_command (action: resolve, "look")` from the Game Master badge returns:
   - Room: Throne Room
   - Description: "The king's burial chamber" (framed)
   - Exits: north (Obsidian Door, locked), south (Hall of Statues)
   - Visible things: Serpent Crown
3. `run_command (action: resolve, "go south")` — spatial transition resolves correctly.
4. When no room matches, `location` is a free-text label (current behavior).

NPCs whose `location` field matches a room name auto-register: `@npc(Serpent King
Ghost, Throne Room)` places the NPC in the Throne Room, visible on `run_command (action: resolve)`
from that room.

### Indexing and badge gating

Adventure content is indexed during discovery alongside the ruleset. Anchors are
derived from headings. `*Keeper only*` sections produce GM-only guidance items.
Unmarked sections produce shared (player-visible) guidance items. When a `## World`
section is present, declarative assertions are extracted and the world-model tier
is populated when `manage_adventure (action: load)` is called. TTRPG annotations are linked to
world-model objects by name; unmatched annotations are reported as unresolved
references. Adventure content appears in `manage_ruleset (action: search)` results filtered by active
adventure and badge. The `manage_adventure (action: load)` tool (REQ-079, REQ-292) sets the active adventure
and populates the world model for the current Novel.

**Non-Appendix-K adventures.** Adventure modules that do not conform to Appendix K
conventions — PDF-to-Markdown conversions, raw prose without `## World` sections,
unannotated content — are still structurally extracted and pre-populated per
REQ-247 (adventure structure extraction) and amended REQ-079. Appendix K conventions
enable higher-confidence extraction, world-model population, and `@npc` annotation
linkage. Non-conforming modules use discoverable-pattern extraction at LOW or
MEDIUM confidence — they receive NPC pre-population, location lore entries, and
faction creation, but cannot create world-model rooms or linked annotation entities
without a `## World` section.

---

## Appendix L: Lorebook Interchange Format

Lorebook export (REQ-094) produces JSON (SillyTavern-compatible World Info array)
and Markdown (HTML-comment-annotated entry document) formats. Both must carry these
metadata fields on every entry such that round-trip fidelity is preserved: `key`,
`content`, `triggers`, `badge_scope`, `visibility`, `known_by`, `priority`,
`sticky`, `enabled`, `constant`, `condition`, and `group`.
Export excludes mechanical state (HP, conditions, combat position). Import respects
merge, replace, and dry-run modes per REQ-094. Markdown export embeds metadata as a
JSON object within an HTML comment on the line immediately following each entry
heading (`<!-- holonovel-meta: { ... } -->`), such that
`manage_lore (action: export, markdown) → manage_lore (action: import)` produces lore entries indistinguishable
from the `manage_lore (action: export, json) → manage_lore (action: import)` round-trip. Non-lore entries
found during import are preserved as inert reference content. Format schemas are
determined by the builder; the convergence loop (§6.5) enforces round-trip fidelity
against this metadata contract.

---

## Appendix M: REQ Authoring Conventions

This appendix defines what belongs in a requirement and what does not. It is not a
build artifact — it is a spec-maintainer reference.

**REQ Authoring Checklist** (apply before committing any new or modified REQ):

- [ ] States *what*, not *how* — no parameter types, sort orders, or algorithms
- [ ] No "Default:" clauses — defaults are the builder's domain. Base-capability
      tuning values (Fate, Ironsworn, Forged in the Dark) are the exception:
      they are fixed infrastructure in Appendix O.11, referenced from the REQ
      body, not restated as defaults (Appendix S)
- [ ] No enumerated catalogs (>5 tokens) — use categories, not lists
- [ ] No worked examples disguised as requirements. An `*Acceptance criterion:*`
      that asserts an observable outcome is permitted; a worked computation,
      equation, or fully enumerated fixture belongs in Appendix F or the golden
      fixture (§B.3)
- [ ] A change to these authoring rules made alongside the validator patterns
      that enforce them (`scripts/lib/req-checks.ts`, `scripts/validate.ts`)
      carries a `spec/audit/review-register.md` entry naming the rule
      (`npm run check-guarded-rule-change`)
- [ ] Trust-the-loop test: would the convergence loop catch this deviation?
- [ ] Red-team test: answered four questions from §4 Standing Rule 8
- [ ] Holodeck archetypes: new property group assigned archetypes in §7.7; coupling table
      extended for all property-group pairs per REQ-370; `[none]` declared where inapplicable
- [ ] Content sources: new content source type assigned property-group population mappings;
      downstream couplings covered by populated properties' archetype rules; no new coupling
      rows needed in §7.7.1
- [ ] New Novel-persisted state: registered as a §7.7 property group with archetypes and
      coupling rows per REQ-370, or declared a registry surface in §7.7.0a with kind,
      archetypes, and lifecycle (REQ-370c)
- [ ] Lifecycle coverage: a non-property-group Novel-tier surface (REQ-434–443,
      REQ-075f precedent) is named in the §7.7.0 class contract and in the
      clone/checkpoint/archive enumerations (REQ-240a, REQ-241a, REQ-334b)
- [ ] Audit wiring: a new tool's mutations are audited per REQ-040a, its
      dice-resolution actions tracked as significant rolls per REQ-174, and covered by
      the roll-to-commit marker per REQ-404
- [ ] Guardrail surfaces: new state surfaces are named in the §5.19
      persistence-directive and never-truncated tool enumerations (REQ-400, REQ-407)
- [ ] Retention bounds: a new persisted surface has a `TTRPG_*_MAX_*` eviction cap,
      or a recorded justification for unbounded growth
- [ ] Gate classification: every new tool is recorded in the DECISIONS.md
      gate-classification table (REQ-137a)
- [ ] Read-only description phrasing: a read-only tool's description names no mutating
      operation — it SHALL NOT contain the mutation verbs create, update, remove, delete,
      destroy, install, apply, persist, or write (REQ-552 hard gate). Describe the tool as
      reading only (for example "reads the bound ruleset's indexed data; no state change")
- [ ] Vocabulary registration: new subsystem or state-surface vocabulary is registered
      in §4 (Terminology) or Appendix S (Builder Glossary), or explicitly declared a
      section-local term
- [ ] Holodeck config alignment: every behavioral configuration introduced by this REQ
      is annotated `Behavioral` in §7.6 with a coupling row in §7.7.1a whose source
      archetype is Session (manage_character (action: signal) or manage_scene (action: directive)),
      or annotated `Behavioral (mechanical)` with a coupling row of any source archetype.
      System configuration is annotated as non-behavioral with justification.
- [ ] Convergence metrics: a new §6.5 metric names its ownership class — host-owned
      (recorded `host-verified` per §6.5) or package-owned (runs fresh).
- [ ] REQ body is exactly one paragraph — no blank lines, no tables, no bullet lists,
      no numbered steps
- [ ] REQ body is ≤ 800 characters
- [ ] REQ contains exactly one logical contract — if it has multiple SHALL clauses
      covering distinct concerns, split it
- [ ] Action-contract uniqueness: a tool action's parameter set and contract are
      owned by exactly one REQ — a second REQ binding the same action with a
      different parameter set is a spec defect (resolved precedent: the
       REQ-086 `manage_diagnostics (action: compress)` prompt generator and the
       REQ-239 `manage_diagnostics (action: compact)` compactor were split into
       distinct actions rather than overloaded on one). A binding has the form
       `tool (action: name[, params])`.
      Parameters may be introduced across several REQs for one operation
      (cumulative decomposition) — only a later REQ that redefines the
      operation's contract is a conflict. `scripts/action-conflicts --check`
      gates this class in both gate modes and fails on any candidate group
      outside the recorded baseline (`spec/audit/action-conflicts-baseline.json`);
      a newly reported candidate is adjudicated by hand and either split into
      distinct actions or added to the baseline.
- [ ] Assertion relevance: the `_Check:_` test asserts the REQ's contract, not
      merely appears inside a bundled test name — a test that passes without
      exercising the contract is nominal evidence. This class (a bucket-C REQ
      held by a comment-only citation and a shared test ID) is **not** reliably
      detectable mechanically: the `compare-spec-code --dedicated` detector
      over-flags on the current corpus and is report-only. This checklist rule
      is the durable guard; treat the detector as a review pointer, not a gate.
- [ ] Config declaration: a runtime configuration the REQ introduces is declared
      in the §7.6 table, or recorded as a builder-side/optional disposition in
      DECISIONS.md
- [ ] Gating consistency: when two REQs govern one gated surface, they name the
      same gating variable and default, or the difference is stated explicitly
      (T358 `TTRPG_WORLD_REACTIVITY` versus T389 `TTRPG_NPC_AUTONOMY` precedent:
      one owner per gated surface)
- [ ] Procedural/algorithmic content is in §6 or §7, not in the REQ body
- [ ] REQ body contains ≤ 8 sentences (counted over the body truncated at
      `*Acceptance criterion:*`, a trailing `_Check:_` included)
- [ ] REQ body contains no more than 5 backtick-delimited enumerated tokens
- [ ] Coverage class: a REQ naming runtime server behavior (a tool, resource,
      prompt, or state contract) is server-runtime (audit bucket C — cited in
      `holonovel/src` and evidenced by a harness); a REQ naming build/verifier
      pipeline behavior (an entry point, gate, registry, or extraction step) is
      builder-side (bucket E — owed by tooling, not `holonovel/src`). Classify
      by which surface owes the behavior, not by section title (§5.18 mixes
      both).
- [ ] Mechanical consequences: a new server-runtime REQ or a `Behavioral`
      configuration is shipped in the same change as its section
      REQ-coverage-map row, its `spec/audit/req-coverage.md` register entry
      (`npm run validate -- --write-register`), a direct test-name prefix
      carrying its ID, the runtime behavioral-config list when a `Behavioral`
      variable is added, and fingerprint regeneration when the target section
      feeds one (`npm run build-order`).
- [ ] Committed-artifact feasibility: a REQ that mandates committing a source,
      a baseline, or an emitter names an artifact that exists in the same
      change. A REQ whose mandated artifact does not exist (no extractor, no
      baseline) is incomplete — provide the artifact or narrow the REQ's scope
      to the content that is actually committed. Verify the artifact's existence
      and size at plan time, not mid-build.

These checks are mechanically enforced by `npm run validate --sdd-strict` — parameter type
annotations, Default: clauses, body-length violations, enumerated catalogs,
lifecycle repetition, multi-paragraph REQs, embedded tables, bullet lists,
numbered steps, and sentence-count violations all surface as errors before commit.
The proofreading checks (passive voice, modal drift, double negatives, sentence length,
condition stacking, pronoun ambiguity, term drift, REQ-body readability, narrative
prose readability, reference-prose readability, reference-prose sentence length,
reference-prose condition stacking) surface as warnings.

**Prose readability standard.** The narrative prose — the "How to read this
specification" block plus the prose of §1 through §4 — SHALL read at a Flesch-Kincaid
grade level of 12 or below. The check is a warning, not a gate: a paragraph flagged above
grade 12 does not block a commit. A flag is a *pointer*, not a verdict — the author reads
the flagged paragraph and rewrites it only if it is genuinely hard to follow. Length and
domain vocabulary alone are not defects; the numbered Standing Rules of §4, the §5
requirement bodies, and the reference appendices are exempt from this standard.

**REQ-body readability standard.** REQ bodies SHALL read at a Flesch-Kincaid grade level
of 18 or below (graduate-level — the ceiling for a normative build spec). The check
scores prose only: backtick code identifiers are stripped before scoring, so mandated
technical tokens (`assumption_audit`, `[NOT_FOUND]`) never inflate a prose-quality
heuristic. This is a warning, not a gate — a flag is a *pointer*. The bar must not be met
by degrading mandated vocabulary: SHALL/MAY strength, canonical terms, and identifiers
always outrank the readability score. When a dense enumeration cannot clear grade 18
without dropping load-bearing wording, record the REQ in DECISIONS.md as an accepted
readability exception and leave the contract intact. Spec-repository proofreads record
the same acceptances in `spec/audit/proofread-register.md` (Appendix V.9); DECISIONS.md
remains the build-time record.

**Reference-prose standard.** Reference prose — the §5 preamble, §6 through §11, and
the appendices outside the REQ bodies — SHALL read at a Flesch-Kincaid grade level of 18
or below, matching the REQ-body ceiling. Sentence length and condition stacking are scored
there as structural clarity signals; passive voice is not, because descriptive reference
prose legitimately uses it. A flag is a *pointer*, not a verdict, and the same
accepted-exception mechanism applies.

**REQ anatomy.** One paragraph stating a single verifiable contract — the
*what*. Ends in `_Check:` with test citations. Contains no parameter types,
no algorithm descriptions, no default values, no catalog enumerations
(>5 tokens), no markdown tables, no bullet lists, no numbered steps, and
no blank lines. A REQ body IS a single paragraph — if it needs more, it
is at minimum two REQs. Sub-REQs (e.g., REQ-XXXa) handle composable,
separable concerns. The gate (`npm run check`) fails on any violation —
there is no grandfathering.

**Provenance.** Every REQ SHALL be traceable to its origin spec version and
CHANGELOG entry via version control history. When a REQ is modified, the
CHANGELOG entry SHALL cite the REQ by ID and the nature of the change.
Appendix E mechanically verifies every REQ in §5 is cited exactly once in
the traceability table. Provenance for deleted REQs is maintained by the
CHANGELOG.

**SDD enforcement rules.** The following are mechanically enforced at
commit time via `npm run check`:

- No REQ body shall exceed 800 characters.
- No REQ body shall contain a markdown table.
- No REQ body shall contain bullet lists or numbered steps.
- No REQ body shall span more than one paragraph (no blank lines).
- No REQ body shall exceed 8 sentences, counted over the body truncated at
  `*Acceptance criterion:*` by the shared sentence splitter (a trailing
  `_Check:_` stays inside the count).
- No REQ body shall contain more than 8 SHALL clauses — the validator warns
  between 9 and 12 (review for splitting) and errors above 12 (almost
  certainly multi-contract).
- Every REQ family — a base REQ or its lettered parts — SHALL carry at least
  one `_Check:` trailer citing at least one test ID. The check attaches to the
  family, not to every lettered part.
- No REQ body shall enumerate more than 5 backtick-delimited tokens.
- No REQ ID shall exceed three base digits or use a bare-digit suffix — sub-REQ
  IDs are `REQ-NNN`, `REQ-NNNl`, or `REQ-NNNlN` (letter-first, optional counter).
- No REQ body shall be empty. A REQ body runs from its header to the next REQ
  header, a heading, or a `---` horizontal rule — the validator terminates a body
  at the first of those three markers, so a body cannot span an `---` section
  separator.
- No REQ body shall begin with a lowercase letter (a truncated-lead signature).

These rules are not advisory. A REQ violating any hard rule blocks the
assemble gate; the SHALL-count rule warns between 9 and 12 clauses and errors
above 12. The author SHALL split the REQ or move
procedural content to the appropriate section (§6 for build processes,
§7.7 for coupling, Appendices for reference tables, §B.3 for worked examples).

**Bloat prevention.** Before adding a new REQ, the author SHALL verify:
(a) no existing REQ already covers this concern; (b) the convergence loop
would not catch the deviation without a new REQ; (c) the concern could not
be covered by extending an existing REQ rather than proliferating new REQ IDs.
The validator-computed per-section REQ count (reported by `npm run validate`)
serves as a bloat indicator — a §5 subsection exceeding 40 REQs SHALL trigger a
maintainer review for consolidation. This check is mechanical (`npm run
validate` reports section REQ counts) and informational — a flagged section may
be justified by its domain complexity.

**What belongs elsewhere:**

- Parameter shapes and tool signatures → builder discovery + convergence loop
- Sort orders, algorithms, and trigger-scan caps → builder's implementation judgment
- Default starting values → builder determines; verified by verification workflow thresholds
- Base-capability tuning values (fixed infrastructure per Appendix S) → Appendix O
  (Behavioral Contracts O.11), not REQ bodies
- Health and verification contract constants (size ceiling, growth window,
  mismatch and overflow tolerances, verification count/word tolerances) →
  Appendix O.12, referenced from the REQ body, not restated in it
- Tool name lists and resource URI catalogs → `tools/list` and `resources/list` are the
  live registries; the REQ states the category
- State-machine transition rules → state model table (§7.7) is canonical
- Worked examples and step-by-step procedures → golden transcript (§B.3) and the Pattern Buffer (§6.6)
- JSON schemas and file format specifications → builder's implementation; verification workflows verify
  correctness
- Procedural pipelines and phase descriptions → §6 (Build Process)
- Pattern-matching tables and classification heuristics → §6.3 (Discovery)
- Coupling acceleration and state-machine rules → §7.7 (Coupling Table)
- Return-value field enumerations → Appendix O (Behavioral Contracts)
- Infrastructure tool category enumerations → Appendix T (Tool Surface Map)

**The "trust the loop" test.** If a deviation from a requirement would be caught by
G2, G4, G5, the convergence loop, or a Pattern Buffer sub-workflow, do not specify the mechanism
in the REQ — specify the outcome. The REQ ends at the contract boundary.

**Guidance boundaries.** Standing Rule 7 withholds implementation method from
requirements. The same boundary governs builder guidance. The spec prescribes builder
method — converter capability profiles (Appendix G), MCP conformance checklists
(Appendix D), chunked reading (§6.3), intake question sets (§6.2) — only where a
named failure mode (§3) would otherwise fire or where the convergence loop (§6.5)
and verification workflows (§8) cannot verify the outcome. Where the loop verifies
the outcome, builder guidance SHALL NOT be added; the section ends at the contract
boundary. This rule tells a maintainer where new builder guidance belongs — prescribe
against a named failure mode or an unverifiable outcome, otherwise leave method to
the builder.

**EARS notation.** REQ authors are encouraged — but not required — to structure
requirement bodies using the Easy Approach to Requirements Syntax (EARS). EARS
collapses ambiguity by making trigger, condition, and response explicit in machine-parseable
clauses. The five EARS patterns are:

- **Ubiquitous:** "THE system SHALL <behavior>." — always-true constraints.
- **Event-driven:** "WHEN <trigger> THE system SHALL <response>."
- **State-driven:** "WHILE <state> THE system SHALL <behavior>."
- **Unwanted behavior:** "IF <condition> THEN THE system SHALL <response>."
- **Optional feature:** "WHERE <feature is included> THE system SHALL <behavior>."

A REQ body that embeds EARS clauses alongside its narrative prose is easier for AI
builders to parse and harder to misinterpret. The narrative REQ body remains the
canonical contract; EARS clauses are supplementary precision tools, not replacements.
Appendix M's existing rules — no parameter types, no default values, no algorithm
descriptions — still apply to EARS clauses.

**Convergence-driven REQ review.** When the convergence loop produces more than two
findings of the same class across two or more ruleset builds, the builder flags the
pattern in DECISIONS.md (5) as a candidate for REQ revision. Common prefix classes
(see §6.5.4 Finding taxonomy) include:
consistently low extraction confidence in a section type not covered by existing
heuristics, repeated MUST-coverage gaps from an unmodeled mechanic present in multiple
rulesets, or repeated Pattern Buffer failures from an undertested contract. The flag cites
the finding class, the affected rulesets, and the REQ(s) most likely affected. This is
a spec-maintainer signal, not a build requirement.

---

## Appendix O: Behavioral Contracts — Reference

O.1–O.7 contracts are defined in §5 (REQ-001, REQ-002, REQ-003, REQ-032, REQ-041,
REQ-042, REQ-043, REQ-055, REQ-092). Output formats are documented in §7.3.

**O.2 — Error taxonomy (canonical catalog):**

| Category | Raised when | Corrective action |
|----------|------------|-------------------|
| `[FORBIDDEN]` | Caller lacks badge permission for the tool | "Use `set_badge` to switch to the required badge." |
| `[NOT_FOUND]` | Named entity or value does not exist in the indexed catalogue | Enumerate badge-filtered valid values; include "Did you mean?" hint for close matches |
| `[INVALID_INPUT]` | Input is malformed, out of range, or fails format validation | Enumerate badge-filtered valid values |
| `[STATE_CONFLICT]` | Action cannot proceed in current state (empty undo stack, ended Novel, pending workflow, coupling conflict) | Describe the state that must change; for coupling conflicts, enumerate the conflicting coupling rows (§7.7.1a) |
| `[RULE_VIOLATION]` | Input is well-formed but violates a ruleset constraint | Cite the ruleset anchor forbidding the action |
| `[UNIMPLEMENTED]` | Valid input but feature not yet modeled (waiver exists), or a parser command verb outside the catalog | Name the unimplemented subsystem and cite the waiver entry in DECISIONS.md; for a parser-vocabulary refusal, name the nearest valid verbs |
| `[AMBIGUOUS]` | Input matches multiple canonical entries | Enumerate matching entries with distinguishing fields |
| `[MISSING_PARAM]` | Required parameter is absent or empty and no default is defined | Name the missing parameter and its expected format |
| `[SYSTEM]` | Protocol/transport-level failure (JSON-RPC `-32000`), unrecoverable at the tool layer | Absent (no corrective action) |
| `[REJECTED]` | AI-narration proposal fails ruleset validation (REQ-312) | Corrective suggestion naming the violated state |

Empty-string searches return no results — not an error — with valid-value enumeration.
An error that matches a single close name SHALL include a "Did you mean?" hint. When
multiple close matches exist, list them all ("Did you mean one of…"). `Corrective
action: <action>` follows on a separate line.

**O.1 — Roll transparency example:**

```
[OK] Total: 14 — success
Dice: 1d20 = [12]
Modifiers: Strength +3, Proficiency +2
Outcome: The attack lands.
```

When multiple sources contribute to a modifier, each is listed separately.
A single source (e.g., an unskilled ability check) reports only that source.
When multiple dice are rolled with subset selection (advantage, disadvantage,
drop-lowest), all faces are reported with indication of which were selected:

```
[OK] Total: 19 — success
Dice: 2d20 = [12, 19], used: 19
Modifiers: Strength +3, Proficiency +2
Outcome: A clean strike past the guard.
```

Verify with T91, T138.

**O.9 — Structured result contracts:**

Every tool response carries a machine-readable `structuredContent` object
alongside its text envelope (REQ-548a). Field sets:

| Field set | Fields | Contract |
|-----------|--------|----------|
| Structured result | `status`, `text` | REQ-548a |
| Structured error | `category`, `corrective_action` | REQ-548c |
| Decision option set | `options[].value`, `options[].label` | REQ-548d |
| Narration grounding set | `entities`, `npcs`, `scene`, `rooms`, `things` | REQ-312e |

The text envelope remains canonical (REQ-001); a client that ignores structured
results observes unchanged output.

**O.10 — Codex adventure payload (REQ-321f):**

| Field | Shape |
|-------|-------|
| `title`, `slug`, `premise`, `overview`, `hook` | strings |
| `source` | `generated`, `loaded:<adventure_slug>`, or `captured:<novel_slug>` |
| `locations` | array of `{heading, flavor_text}` |
| `npc_suggestions` | array of `{name, description}` |
| `encounter_seeds` | array of free-text entries |
| `genre_tags` | array of strings |
| `sections` | parsed adventure sections per REQ-079: `## World`, `## Premise`, `## Factions`, `## Scenes`, `## NPCs`, `## Lore`, `## Seeds` |

---

**O.8 — Lookup completeness example:**

A weapon lookup returns all defined fields inline:
  **Longsword** (martial melee)
  Cost: 15 gp  |  Damage: 1d8 slashing  |  Weight: 3 lb.
  Properties: Versatile (1d10)

A spell lookup returns all defined fields, not a file pointer:
  **Fireball** — 3rd-level evocation
  Casting Time: 1 action  |  Range: 150 feet  |  Duration: Instantaneous
  Components: V, S, M (a tiny ball of bat guano and sulfur)
  Description: A bright streak flashes from your pointing finger...

A monster lookup returns a full stat block, not a file pointer:
  **Goblin** — Small humanoid (goblinoid), Neutral Evil
  AC: 15 (leather armor, shield)  |  HP: 7 (2d6)
  Speed: 30 ft.
  STR 8 (-1) | DEX 14 (+2) | CON 10 (+0) | INT 10 (+0) | WIS 8 (-1) | CHA 8 (-1)

Verify with T47.

---

**O.11 — Base-capability tuning values:**

These values are fixed base-server infrastructure attributed in Appendix S; they
are licensing-pinned and never waived. A REQ body states the contract and
references this table for the tuning value.

| Capability | Setting | Value |
|------------|---------|-------|
| Fate | Starting refresh (Fate points) | 3 |
| Fate | Fudge dice | a bare `dF` rolls four dice |
| Fate | Ladder | Fail below the difficulty, Tie at equal, Succeed above, Succeed with style at least three above |
| Ironsworn | Momentum range | −6 … +10 |
| Ironsworn | Momentum starting/reset value | +2 |
| Ironsworn | Progress track boxes | 10 |
| Ironsworn | Oracle ladder thresholds | almost_certain ≥ 11, likely ≥ 26, 50_50 ≥ 51, unlikely ≥ 76, small_chance ≥ 91 |
| Ironsworn | Oracle default likelihood | 50_50 |
| Ironsworn | Oracle exceptional rule | doubles on the d100 (11, 22, …, 99) produce an exceptional result |
| Forged | Action-roll dice | default 2d6, keep highest; a zero-dice pool rolls 2d6 and keeps the lower |
| Forged | Position values | controlled, risky, desperate; default risky |
| Forged | Effect values | limited, standard, great; default standard |
| Forged | Result bands | 6 Critical success, 4–5 Partial success, 1–3 Miss |
| Forged | Stress track maximum | 8 |
| Forged | Resist default cost | 2 |
| Forged | Downtime recover default | 2 |

---

**O.12 — Health and verification contract constants:**

These constants are fixed contract values the health report and the independent
verification workflow consume. Like O.11 they are referenced from a REQ body,
not restated in it: a REQ states the contract and cites this table for the
value.

| Surface | Constant | Value |
|---------|----------|-------|
| Novel health | On-disk size ceiling (REQ-097) | 4 MB |
| Novel health | Size-growth projection window (REQ-097) | 3 sessions |
| Novel health | On-disk size mismatch tolerance (REQ-097) | 1% |
| Novel health | Property-group overflow warning ratio (REQ-129) | 80% |
| Independent verification | Prose word-count tolerance (REQ-273) | ±20% |
| Surface contract | Standard catalog budget ratio (REQ-571) | 90% of the full-surface baseline |
| Surface contract | Small catalog budget ratio (REQ-571) | 10% of the full-surface baseline |
| Verification | Recall-probe aggregate floor (REQ-593) | 0.90 |
| Verification | Subjective recall floor (REQ-648) | 0.90 |
| Independent verification | Open-ended count tolerance (REQ-273) | ±1 |

**Subjective recall probe fixture (REQ-648).** Each record declares
`entity`, `disclosure`, `salience`, `gist`, `origin`, and `event_ordinal`;
each probe declares `id`, `expected_contains`, `budget_tokens`, and `required`.

---

**O.13 — Subjective-memory divergence contracts:**

These tables are fixed contract infrastructure referenced from REQ-629, REQ-630,
and REQ-632; the REQ bodies state the contract and cite this table for the
mapping.

| Contract | Value |
|----------|-------|
| Predicate family `relationship` | `relationships`; polarity positive for ally, mentor, dependent, neutral for neutral, negative for rival, hostile, suspicious |
| Predicate family `disposition` | NPC record; polarity positive for friendly, loyal, neutral for neutral or unset, negative for hostile |
| Predicate family `presence` | scene presence set; positive |
| Predicate family `location` | entity location or current scene; positive |
| Predicate family `possession` | entity inventory; positive |
| Predicate family `outcome` | event log, story journal, campaign memory; polarity from the outcome opposition table |
| Affect valence, positive | glad, grateful, relieved, proud, delighted, hopeful, fond, warm, safe |
| Affect valence, negative | afraid, terror, terrified, angry, furious, ashamed, grief, despair, bitter, guilty, alone |
| Outcome opposition pairs | held/gave way, survived/died, opened/sealed, won/lost, rescued/abandoned, kept/broke, trusted/betrayed, welcomed/expelled |

Affect terms and outcome pairs match on whole-word boundaries, never as
substrings; a term outside these tables is not a cue. An event-anchored fact
outranks an unanchored restatement when the memory cites an event ordinal.

**O.14 — COF content-class mapping (REQ-075k):**

The import reads a container's `tags.content` and `rights.permissions` and
refuses a contradiction before writing anything. Only an explicit `false`
denies a permission; an absent key does not.

| Content class | Required permission | Additional rule |
|---------------|---------------------|-----------------|
| `sexual`, `nudity` | `allowSexualUsage` | Requires a declared depicted age of 18 or more; no declared age is refused |
| `violence`, `gore` | `allowExcessivelyViolentUsage` | None |
| `political`, `religious` | `allowPoliticalOrReligiousUsage` | None |

---

## Appendix P: STRIDE Security Threat Model

_This appendix is a spec-level security review, not a per-build check. It maps
each STRIDE category to Holonovel-specific threats, existing mitigations, and
identified gaps, and P.1 cross-references the OWASP Top 10 (2025) and OWASP
LLM Top 10 (2025) taxonomies against the same surfaces. Update this appendix
on major spec revisions and whenever a new tool or state surface is added._

STRIDE categorises threats as Spoofing, Tampering, Repudiation, Information
Disclosure, Denial of Service, and Elevation of Privilege.

| STRIDE | Threat | Existing mitigation | Gap |
| ------ | ------ | ------------------- | --- |
| **Spoofing** | Client impersonates GM via `set_badge` without authorization | `set_badge` is always callable (REQ-066) — no authentication mechanism exists; the spec assumes a single trusted operator | **Moderate.** Authentication is out of scope: the server trusts all callers as a single operator (Rule 4's "trusts nothing client-supplied" governs input validation, not caller identity). For solo play this is acceptable by design; for multi-operator scenarios it is a documented limitation. |
| **Tampering** | Novel state file corrupted on disk | REQ-092: atomic writes + `.bak` retention + checksum verification, T88 verifies backup creation and recovery | **Minor.** Checksum detects tampering at load time; corruption between writes and backup retention could still degrade if both files are tainted identically. |
| **Tampering** | Audit log entries forged by direct file manipulation | REQ-040: append-only audit log, but append-only is enforced at the API level — the on-disk JSON is writable by the host process | **Minor.** No cryptographic integrity on audit log entries. Operator trust required. |
| **Repudiation** | Mutations denied by operator claiming tools were never called | REQ-040: append-only audit log records every mutating call with timestamp, badge, tool name, arguments, and output prefix; T8 verifies logging | **Covered.** Audit log provides non-repudiation at the operator-trust level. |
| **Information Disclosure** | Player badge sees GM-only lore through side channels in error messages | REQ-032: badge-filtered error values, REQ-002: curated valid-value enumerations, `[FORBIDDEN]` on GM-only requests | **Minor.** Error message verbosity (e.g., "Did you mean?" hints for GM-only terms) could leak existence of GM-only content. Not systematically audited. |
| **Information Disclosure** | Player reads GM-only content through badge_briefing truncation or resource URI guessing | REQ-032: badge filtering on all surfaces; S6 (cross-badge boundary enforcement) and S19 (badge briefing correctness) verify the player boundary | **Covered.** Tested at S6 and S19. |
| **Denial of Service** | State accumulation exceeds available memory (unbounded NPC count, lore entries, audit log) | REQ-129 property-group caps (`TTRPG_MAX_NPCS`, `TTRPG_MAX_COUNTDOWNS`, `TTRPG_MAX_LORE_ENTRIES`; T143); S15(d) 50-round combat; S21 campaign endurance | **Moderate.** NPC, lore, and countdown counts are capped by REQ-129; the audit-log size remains unbounded until REQ-447 lands. |
| **Denial of Service** | Malformed input crashes the server | REQ-054: input validation on every tool, T20: path traversal and malformed input rejection | **Covered.** |
| **Elevation of Privilege** | Player bypasses badge gating through rapid badge switching | S15(c): 10 rapid `set_badge` alternations with no lost state or crash | **Covered.** Tested at S15(c). |
| **Elevation of Privilege** | Player accesses GM-only resources through direct URI crafting | REQ-032: server-side gating on every endpoint including resources, T44 verifies player boundary | **Covered.** |
| **Tampering** | Converter tool produces subtly incorrect Markdown (swapped table columns, merged paragraphs) | Progressive fidelity sampling (Appendix G.2) catches gross errors; cross-converter verification (Appendix G.6) catches format-specific errors a single converter misses; pinning ensures reproducibility | **Minor.** Cross-converter verification on the fidelity sample surfaces disagreements a single converter would hide. |
| **Denial of Service** | Web scrape exhausts builder resources, gets IP banned by source site | Web-scrape protocol (Appendix G) enforces rate limiting and retry with backoff | **Minor.** Single-source scrape is bounded. Multi-source concurrent scraping is not addressed. |
| **Information Disclosure** | Scraped page source contains credentials, session tokens, or personal data | Chrome stripping (Appendix G.4) removes `<script>`, `<style>`, and non-content HTML elements before conversion; content-type classification (Appendix G.4) skips pages with no mechanical indicators | **Minor.** Stripping reduces the attack surface; classification skips the most likely injection targets (blog posts, forum pages). The spec still assumes trusted sources for content-bearing pages. |

_Check:_ None — this appendix is a reference analysis. Gaps identified here are
candidates for future spec revisions, not per-build verification targets.

### P.1 OWASP Crosswalk

_This subsection maps the OWASP Top 10 (2025) and the OWASP LLM Top 10 (2025)
taxonomies to Holonovel surfaces, existing mitigations, and dispositions.
Dispositions are `Covered`, `Minor`, `Moderate`, `New-REQ`, or `N/A`. LLM08
(vector and embedding weaknesses) is N/A — Holonovel keeps no embedding store;
ruleset and Novel indexes are structural. Multi-operator authentication and
authorization remain out of scope by design (REQ-066): the badge model is a
narrative-integrity convenience, not a security boundary._

| OWASP | Holonovel surface | Existing mitigation | Disposition |
| ----- | ----------------- | ------------------- | ----------- |
| LLM01 Prompt injection | Ruleset source, Novel import, codex/lore import, scraped pages | Appendix C fixture + G3 (direct injection); REQ-054 inert free-text; Appendix G.4 Chrome stripping (scrape) | New-REQ → REQ-444 (indirect injection via import channels) |
| LLM02 Sensitive information disclosure | Badge model | REQ-032 badge filtering; curated valid-value enumerations (REQ-002) | New-REQ → REQ-445 (error-value disclosure control) |
| LLM03 Supply chain | Ruleset packages | REQ-389b content hash, REQ-420 fingerprint, REQ-432 license certification, load-time hash verification | New-REQ → REQ-446 (install provenance + optional signature) |
| LLM04 Data and model poisoning | Extracted mechanics, Ruleset Wisdom, external research | Fidelity sampling (Appendix G.2), confidence scoring, generation guard (REQ-251) | Covered |
| LLM05 Improper output handling | LLM-generated prose and structured content | Server-side validation on every tool (REQ-054); prose inert by design | Covered |
| LLM06 Excessive agency | Adjustable autonomy (REQ-306), auto-play | Badge gating (REQ-032), roll-to-commit (REQ-404) | REQ-449 audit-then-decide |
| LLM07 System prompt leakage | `badge_briefing` composition | Badge-filtered surfaces (REQ-109), UI resource security (REQ-426d) | Covered |
| LLM08 Vector and embedding weaknesses | — no embedding store | N/A | N/A |
| LLM09 Misinformation | Lookups, generation, synthesis | REQ-058 no-fabrication; confidence scoring; "nothing fabricated to fill a gap" | Covered |
| LLM10 Unbounded consumption | NPC/lore/audit growth, web scrape | REQ-129 caps (NPC/lore/countdown); Appendix G rate limiting (scrape) | New-REQ → REQ-447 (audit-log cap) |
| A01 Broken access control | Badge gating | REQ-032 default-deny server-side | Covered (single trusted operator) |
| A03 Software supply chain failures | npm deps, ruleset packages | REQ-420 package-format fingerprint, load-time hash verification | New-REQ → REQ-446 |
| A05 Injection | Tool inputs | REQ-052 path containment, REQ-054 input validation, T20 | Covered |
| A08 Software/data integrity failures | On-disk Novel JSON, audit log | REQ-092 atomic writes + checksum; REQ-040 chained audit hashes | Minor (accepted: operator trust; on-disk JSON host-writable) |
| A09 Security logging failures | Audit log | REQ-040 append-only chained audit; REQ-133 boundary-violation audit | New-REQ → REQ-448 (security-event completeness) |

---

## Appendix Q: Novel Interchange Format

_Novel export (REQ-096) produces self-contained interchange files in JSON and Markdown
formats._

**JSON format.** The top-level object contains these keys:

| Key                | Content                                                         |
| ------------------ | --------------------------------------------------------------- |
| `format_version`   | Integer — the Novel format version at time of export (REQ-092). The on-disk Novel field and the `manifest` field name this same value `novel_format_version`.   |
| `manifest`         | Portability metadata object (see below)                           |
| `integrity`        | Bundle integrity object (REQ-096j)                                |
| `novel_metadata`   | slug, name, created_at, last_modified_at, spec_version            |
| `entities`         | Array of entity objects with all mechanical and narrative fields  |
| `npcs`             | Array of NPC objects with all fields                             |
| `factions`         | Array of faction objects with clock state (REQ-233)               |
| `relationships`    | Array of relationship objects (REQ-236)                           |
| `secrets`          | Array of secret objects with known-by status (REQ-234)            |
| `gm_context`       | Pause/resume context object (REQ-232)                             |
| `notes`            | Object mapping note keys to `{content, badge_scope}` objects (REQ-242)             |
| `scene`            | Current scene description and scene type                          |
| `countdowns`       | Array of active countdowns with name, ticks, type, clock_type     |
| `lore`             | Array of lore entries (Appendix L schema per entry)               |
| `synthesis`       | Array of synthesis items across all seven output modules          |
| `ruling_ledger`   | Array of GM-only ruling entries `{id, query, ruling, citations, confidence, created_at, reverted}` (REQ-589); omitted from the `player` scope |
| `adventure`        | Active adventure slug and generated adventure content            |
| `audit_log`        | Array of audit entries (timestamp, badge, tool, args, output)       |
| `checkpoints`      | Array of checkpoint objects `{label, timestamp, state}` (REQ-241) |
| `badge_state`        | Active badge and per-Novel badge preferences                          |
| `undo_snapshots`   | Array of snapshot objects (per-badge stacks)                        |

The `manifest` object SHALL contain: `novel_format_version` (integer),
`server_spec_version` (spec CalVer string), `ruleset_hash` (SHA-256 hex string),
`builder_implementation` (object with `name` and `version` strings),
`adventure_module_slugs` (array of strings), `adventures_embedded` (boolean),
`property_groups_present` (array of populated tier name strings),
`waiver_dependent_mechanics` (array of mechanic name strings from DECISIONS.md),
and `scope` (the export scope string).

The `integrity` object SHALL contain `algorithm`, `payload_hash`, `state_hash`
(the canonical state hash, REQ-601), `audit_hash`, and `format_version`; when
`TTRPG_EXPORT_SIGNING_KEY` is set it also carries an `hmac-sha256` `signature`
object. Markdown exports omit it.

**Markdown format.** HTML-comment-annotated sections following the same key structure
as the JSON format. Each section begins with `<!-- @section <key> -->` and contains
the section's data in a human-readable Markdown representation. Sections with empty
arrays or null values are omitted.

**Round-trip fidelity.** `manage_archive (action: export, format)` → `manage_archive (action: import, data, mode)` →
`manage_archive (action: export, format)` preserves `integrity.state_hash` for the same format. The builder
determines the exact schema and serialization; the convergence loop enforces
round-trip fidelity as a verification check.

_Verify with:_ T100, T694.

---

## Appendix R: Deprecated Terminology

Terms listed here must not appear in implementation surfaces — tool names,
tool descriptions, parameter names, resource URIs, prompt names, field names,
error messages, or state-model property names. The canonical term is the one
used in the citing REQ body. An audit subagent greps for each deprecated
term during Convergence Phase 2's Surface Terminology domain and flags every
match as a finding.

| Deprecated term | Canonical term | Citing REQ |
|----------------|---------------|------------|
| persona (as parameter name, field name, or description text — excluding "personality" which is correct per REQ-077) | badge | REQ-031, REQ-066 |
| persona_scope | badge_scope | REQ-032, REQ-083 |
| persona_filter | badge_filter | REQ-086 |
| persona_briefing | badge_briefing | REQ-109 |
| person_briefing | badge_briefing | REQ-109 |
| oce, oce-state | `.holonovel-state` | REQ-055 |
| gauntlet, Inform Gauntlet | Holonovel Pattern Buffer (the I1–I18 suite) | REQ-376, REQ-141k |
| inform-holonovel | holonovel | §4 Computer |
| enrichment (implementation surface) | Ruleset Wisdom (vendor manifest) | REQ-225, REQ-371 |

**Multi-ruleset glossary.** These terms are defined in §4 and are collected here
for forward reference:

| Term | Citing REQ |
|------|-----------|
| ruleset slug | REQ-379 |
| tool prefix | REQ-379 |
| ruleset package | REQ-389 |
| host server | REQ-390 |
| install directory | REQ-390 |
| ruleset scope | REQ-380 |
| inapplicable hint | REQ-381 |
| cross-ruleset isolation | §8 G8 |

---

## Appendix S: Builder Glossary

Domain terms are defined in §4 (Terminology). This appendix adds the terms the
builder needs when the source ruleset overlaps Holonovel's own vocabulary, plus
attribution for borrowed mechanics.

Holonovel names that collide with tabletop vocabulary — "Wisdom", "Computer",
"Novel" — are defined in §4 and SHALL NOT be re-interpreted through the source
ruleset's meanings. Where a ruleset uses its own name for a concept Holonovel
already models, the builder SHALL use the ruleset's term for extracted tool
names (REQ-020) but SHALL annotate the mapping in RULESET_MODEL.md.

**Confrontation.** A ruleset-defined conflict procedure — combat, clash, or a
structured confrontation — modeled by the server as Novel-scoped conflict state
per REQ-043, and summarized in `manage_context (action: recap)` under the
`confrontations_completed` and `confrontation_pending` fields per REQ-175.

**Common-noun allowlist.** A build artifact listing the generic nouns exempt
from narrator-visibility redaction (REQ-599b). The builder records the list in
DECISIONS.md (4); `spec_health` reports its entry count.

**Borrowed-mechanics attribution.** The following mechanics are adapted from
published roleplaying and interactive-fiction systems and retained in the base
server with their originating tuning verbatim. They are licensed content, not
silent imports — each entry below names its source, and Appendix U records the
license.

- **Vows**, **milestones**, and difficulty ranks (`troublesome`, `dangerous`,
  `formidable`, `extreme`, `epic`) with milestone tracks of 10/20/30/40/50 —
  retained from Ironsworn's vow-progress loop (REQ-289, REQ-322).
- **Ask-the-Oracle ladder** — the `almost_certain`/`likely`/`50_50`/`unlikely`/
  `small_chance` likelihood bands with their d100 thresholds (11/26/51/76/91)
  and the doubles-to-exceptional rule — retained from Ironsworn's oracle move
  (REQ-291; surfaced as `manage_scene (action: oracle)`, the general
  uncertainty-resolution tool, rather than `resolve_mechanic (action: ironsworn_move)`).
- **Momentum**, the **action-roll move** (d6 action die plus adds against two
  d10 challenge dice), and **progress tracks** — retained from Ironsworn's core
  resolution; surfaced in Holonovel as `resolve_mechanic` actions (REQ-438,
  REQ-439, REQ-440).
- **Clocks** (progress/faction clocks) — retained from Blades in the Dark's
  clock system; surfaced in Holonovel as countdowns (REQ-073, REQ-233,
  REQ-338).
- **Action rolls with position/effect**, **stress/trauma and resistance**, and
  **downtime** — retained from Blades in the Dark's Forged in the Dark system;
  surfaced in Holonovel as the `forged` tool (REQ-441, REQ-442, REQ-443).
- **Fudge dice**, **aspects**, **Fate points**, and **stress/consequences** —
  retained from Fate Core's four actions and the Fudge dice ladder; surfaced
  in Holonovel as the `fate` tool (REQ-434, REQ-435, REQ-436, REQ-437).
- **World-model conventions** — the parser verb vocabulary, the thing/
  container/supporter/door/device/vehicle/person/backdrop/region kind hierarchy,
  and the declarative assertion syntax — retained from Graham Nelson's Inform
  and the interactive-fiction tradition (REQ-195, REQ-200, REQ-283).
- **Danger** and scene framing — common across many tabletop systems.

The builder treats these as first-class Holonovel mechanics; they are not
contingent on any *bound* ruleset and are never waived. Their tuning values
(ranks, thresholds, milestone counts) are fixed base-server infrastructure, not
ruleset-derived content.

---

## Appendix T: Tool Surface Map

Infrastructure tools in four immutable categories, independent of ruleset
content, always present in `tools/list`. These are never waived.

| Category | Tools |
|----------|-------|
| **World** | Room, thing, exit, and property operations; parser command dispatch; source conversion (`holonovel` package) |
| **Novels** | Save-file lifecycle, exchange, checkpoints, notes, resume state, archive, and server notes |
| **Badges & Workflow** | Badge switching, workflow response (`respond_decision`), history (`manage_history`), and discovery (`manage_context (action: discover)`) — the identity and permission layer |
| **Narrative** | Story-content tools, grouped: Scene & Tone, Cast & Characters, World State, Player Interaction, Story Journal, Session Management, Synthesis Controls |

The `manage_context (action: discover)` action SHALL present these categories as the base grouping. The canonical exhaustive enumeration of infrastructure tools is the state-persistence guardrail list in §5.19 (REQ-407); the four categories here are a display grouping, not a registry. The builder
MAY subdivide or rename categories for runtime display, but every tool in the
infrastructure enumeration SHALL appear under exactly one help category. The
mapping from infrastructure category to help category name SHALL be recorded in
DECISIONS.md. Help category names are advisory — the GM may override them
(REQ-067) — but the infrastructure classification is immutable.

_Check:_ T3, T5, T32, T33.

### T.1 Output Format Catalog

The catalog enumerates the output formats a server may render and the
surfaces that support them. A surface is a tool or resource that returns a
user-requestable content artifact. The default format is `markdown`; every
surface SHALL support every format marked mandatory for its role.

| Format | Role | Semantics | Surfaces | Baseline |
|---|---|---|---|---|
| `markdown` | Presentation | Default human-readable render, the canonical text baseline | All artifact surfaces | Mandatory |
| `json` | Interchange | Structured serialization, schema-faithful to Appendix L/Q where one exists, round-trippable through the matching import path | All artifact surfaces | Mandatory |
| `html` | Presentation | Presentational `text/html` markup for browser and MCP-app display; interactive `ui://` views (REQ-426a) when the extension is negotiated | All artifact surfaces | Mandatory |
| `ascii` | Presentation | Compact plain-text render free of Markdown markup | Stat-block surfaces | Mandatory |
| `lonelog` | Notation | Session-notation render (REQ-072) | Session and audit surfaces | Optional |
| `<ruleset-declared>` | — | A format a ruleset package declares for the surfaces it defines | Package-defined surfaces | Optional |

Presentation formats (`html`, `ascii`, `lonelog`) are not interchange formats
and are not importable; requesting one on an interchange-only surface returns
`[INVALID_INPUT]` per REQ-425b. _Check:_ T505, T506, T507.

### T.2 Tool Definition Authoring Standard

This standard operationalizes TDQS 1.2 (REQ-450, REQ-552) for every host and
ruleset-derived tool. TDQS is an external, LLM-graded rubric; this standard
adopts its deterministic parts as build contracts and leaves the graded score
external. A definition is conformant when it satisfies the six dimensions below
and passes every hard gate.

The six dimensions and their weights are those of TDQS 1.2:

| # | Dimension | Weight | Question |
|---|---|---|---|
| 1 | Purpose Clarity | 25% | Does the description state what the tool does? |
| 2 | Usage Guidelines | 20% | Does it say when to use this tool versus alternatives? |
| 3 | Behavioral Transparency | 20% | Does it disclose behavior beyond what annotations declare? |
| 4 | Parameter Semantics | 15% | Does it add meaning beyond the input schema? |
| 5 | Conciseness & Structure | 10% | Is it appropriately sized and front-loaded? |
| 6 | Contextual Completeness | 10% | Given the tool's complexity, is it complete enough? |

**Hard gates.** A definition is defective whatever its dimensions score when its
description is absent, restates only the name or title, or contradicts its
declared annotations (REQ-553). The deterministic build proxy applies these
gates; the tautology gate caps Purpose Clarity, and a contradiction caps
Behavioral Transparency, in the externally graded score.

**Tier bar.** Scores map to tiers A (≥3.5), B (≥3.0), C (≥2.0), D (≥1.0), F.
Tier B is the passing bar; the deterministic proxy SHALL report every tool at or
above it (REQ-552).

**Server-level coherence.** Independently of per-tool scores, the surface is
judged on four equally weighted dimensions — disambiguation, naming consistency,
tool-count appropriateness, and completeness — computed as deterministic proxies
over the live registry (REQ-554). A recorded disambiguation axis resolves a
mutual `Do NOT use when` pair, but the disambiguation proxy still counts mutual
references as overlap: a surface with many reciprocal boundaries is not the same
as one with disjoint purposes. **Shadowing risk** — a tool whose purpose is
covered by a materially cheaper sibling — is reported beside the coherence score,
never folded into it (REQ-555).

| Dimension | Rule | Defect |
|---|---|---|
| Purpose Clarity | One sentence naming verb + resource + scope, distinguishing the tool from its siblings | Purpose buried, or a title that merely restates the name |
| Usage Guidelines | A "Use when:" clause and a "Do NOT use when:" clause naming the sibling to prefer instead, or the intra-tool precondition when no sibling is confusable | Missing sibling or precondition boundary |
| Behavioral Transparency | Per mutating action, what persists, whether it is audited, and whether it is reversible; plus return/error behavior | A mutating action whose side effects are undisclosed |
| Parameter Semantics | Schema owns per-parameter meaning, allowed values, format, range, and default (REQ-427); the description adds only cross-parameter interactions the schema cannot express, and states one when the schema covers every parameter but behavior depends on a cross-parameter rule | A per-action parameter enumeration duplicating the schema (REQ-024c), a parameter without a schema description, or a fully covered schema with no interaction rule |
| Conciseness & Structure | Front-loaded; no restatement of schema or annotations; within the recorded description budget | Padding, or an over-budget description |
| Contextual Completeness | The output schema documents every reported field (REQ-548b) | A bare result envelope, or undocumented result fields |

A definition scores the top Parameter Semantics proxy when every parameter
carries a schema description; a cross-parameter interaction clause may raise a
partial-coverage score by one tier. The description's job is to add information
the structured fields do not carry; it earns no credit for restating the schema
or the annotations (REQ-024c, REQ-392). Titles are human-readable expansions of the tool name (REQ-024a) and
SHALL be at least as long as the name. The description-size budget is recorded
once in DECISIONS.md beside the REQ-429 tool budget; `spec_health.tools_list_bytes`
reports the aggregate listing size (REQ-392). A conformant definition is a
prerequisite for the Appendices E and F entries and for the package-quality
audit of REQ-430.

_Check:_ T509, T536, T642, T644, T645, T646, T647, T648.

### T.3 Tool Surface Contract

T.2 grades a tool definition. This contract grades the surface an agent must
navigate: how actions are grouped by user intent, how the surface is projected
to a caller, and how a ruleset package's generated tools conform. TDQS remains
the external definition rubric; this contract is reported beside it and never
folded into the TDQS score.

**Intent groups.** Every registered action declares exactly one primary group.

| Group | User goal | Default phases |
|---|---|---|
| `table` | Open, resume, orient, or close a session | `none`, `setup`, `scene`, `closed` |
| `explore` | Move, look, and interact with the scene | `scene`, `combat` |
| `resolve` | Resolve an uncertain action | `scene`, `combat`, `downtime` |
| `narrate` | Frame, record, and recap the fiction | `scene`, `downtime` |
| `lookup` | Find a rule, item, lore, or reference | all |
| `referee` | Run the world as Game Master | all |
| `author` | Author out of play under the Editor badge | all |
| `maintain` | Health, history, and diagnostics | all |

`lookup` and `maintain` are cross-cutting. The remaining groups follow the play
loop: `table` → `explore` → `resolve` → `narrate` → `table`, with `referee` and
`author` as modes. Group order is stable and is the order a directory lists
them in.

**The four uses.** The groups project onto four uses a person moves between, and
the projection is derived from `group` — no action declares a use, and no use is
a group. *Prepare* is `author` with `table` set-up and `referee` world-building.
*Play* is `table`, `explore`, `resolve`, `narrate`, and `referee`. *Build* — the
Convert and Build workflows of §6 — is not a runtime use and declares no group.
*Host* is `maintain` with `table` open and close and package install or removal.
The uses order the directory and frame `badge_briefing` orientation; the eight
groups remain the classification, because `play` alone would exceed the ten-tool
balance rule.

**Phases.** A Novel carries one phase: `none` (no Novel active), `setup`
(session zero or character creation), `scene` (exploration or social play),
`combat`, `downtime`, or `closed`. An action declares the phases in which it is
callable. An action whose phase is unmet refuses with a corrective next step. Phase inference
uses the Novel's persisted state; when inference is ambiguous, the server keeps
the current phase and the Editor badge may override.

**Declaration fields.** Every host action declares `group`, `phases`, `entry`
(exactly one per group), `mutation_class` (`read`, `write`, `destructive`, or
`idempotent`), `ruleset` (slug or null), `preconditions` (zero or more
predicates from the host vocabulary), `successors` (zero or more
`tool.action` references), and `edges` (zero or more declared cross-group
edges). A ruleset package tool declares `group`, `phases`, and
`mutation_class`; the host derives `entry:false`, `ruleset:slug`, and empty
`preconditions`, `successors`, and `edges`, rejecting non-default explicit
values. The one-entry-per-group rule binds host actions; package extension
groups are out of scope (host-only for now). Preconditions and successors are
declarative metadata; they do not grant access.

**Compatibility declarations.** A compatibility declaration names its
replacement, is omitted from `tools/list`, and is excluded from canonical
group-span, entry, and balance counts (REQ-581). The group directory lists
each hidden alias beside its replacement. A tool serving more than two intent
groups is split because discovery cost grows with the number of unrelated
intents one entry serves (REQ-413).

**Cross-group edges.** An action may declare a named edge to another group.
An out-of-group call succeeds only when the active group declares an edge to
the called group. An edge is directional and names the reason it is
permitted. Undeclared out-of-group calls refuse with the group to activate.

**Extension groups.** The core groups are host-owned. Package extension groups
are out of scope (host-only for now): a ruleset package tool maps into a core
group. An action that fits no core group is a build defect.

**Profiles and precedence.** A surface profile selects how much of the catalog
a caller sees: `full` (the complete detailed surface; the default), `standard`
(the complete surface with output-schema bodies reduced to a presence marker, so
no call requires a group switch), or `small` (the active group's entry tools
plus the globals, reduced to a one-line purpose and parameter names/types).
`TTRPG_SURFACE_PROFILE` governs catalog projection only;
`TTRPG_GUIDANCE_PROFILE` continues to govern orientation and verbosity. When
both are set, the surface profile determines the catalog and the guidance
profile determines orientation.

**Always-visible globals.** `set_badge`, `manage_context`, `respond_decision`,
`open_session`, and `close_session` are visible in every profile.
`manage_context (action: discover)` returns the group directory: each group's
purpose, entry action, members, prerequisites, and successor group.

**Measurement.** Catalog size is the UTF-8 byte length of the projected
`tools/list` payload divided by four, rounded up. The full-surface baseline is
recorded before projection ships and is measured from the serialized full
payload, not a reduced snapshot. The `standard` budget is at most ninety
percent of that baseline; the `small` budget is at most ten percent. Both
budgets are recorded in DECISIONS.md and reported in `spec_health` per profile.

**Surface proxies.** The deterministic report covers group coverage, orphan
actions, entry-point uniqueness, per-group balance (tools per group), declared
edge validity, and catalog size per profile. The one-entry-per-group rule binds
host actions; the under-two merge rule binds host proxies only, while packages
permit groups below two tools and refuse a group over ten. A host group with
more than ten tools is over-balanced and splits; a host group with fewer than
two merges. Action counts are reported but not gated, because one tool may
legitimately carry many actions.

**Replay proxy.** The deterministic replay records expected-action selection precision,
wrong-selection count, and the group-switch call cost for a fixed intent set that includes
ambiguous and near-miss intents; live-model selection remains advisory and is recorded
separately.

**Generated tools.** Every ruleset-derived tool declares `group`, `phases`,
and `mutation_class`, mapping into a core group; package extension groups are
out of scope (host-only for now). The host derives `entry:false`,
`ruleset:slug`, and empty preconditions, successors, and edges, rejecting
non-default explicit values. The package emitter refuses a surface with a
missing, unknown, duplicated, or over-ten group; packages may hold groups below
two tools. The host flags a non-conformant installed package in `spec_health`
without blocking loading, consistent with REQ-430; a legacy package missing
`mutation_class` still loads and is flagged.

_Check:_ T660, T661, T662.

