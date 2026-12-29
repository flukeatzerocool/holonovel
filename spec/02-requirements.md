## 5. Requirements

_The normative core. Each requirement is exactly one paragraph — no blank lines,
no tables, no bullet lists, no numbered steps. Ends in `_Check:` with test citations.
Sub-REQs (XXXa, XXXb) handle composable concerns. Enforced by `npm run check`._

| §       | Title                               | REQs                                                |
|---------|-------------------------------------|-----------------------------------------------------|
| 5.1    | Output and Error Contracts                              | 001–004, 060–062, 064, 070, 071, 101, 113, 118, 179, 184, 194, 277, 280, 425, 548, 659, 668 |
| 5.2    | Extraction and Confidence                               | 010–018, 099, 102, 111, 146, 147, 153, 154, 207, 209, 210, 212, 214, 215, 225, 270–272, 315, 324, 354, 452–454, 551, 559, 562, 582, 585, 670, 675, 676 |
| 5.3    | Tools, Resources, and Lookups                           | 020–025, 057–059, 063, 067, 078, 105–107, 110, 112, 138, 139, 160–164, 169, 182, 183, 187, 269, 278, 296, 323, 388, 408, 411, 413–415, 426, 427, 450, 552–555, 559a, 567–581, 583–584, 587–588, 606–610, 669, 673, 674 |
| 5.4    | Decision Workflows                                      | 042, 056, 104, 140, 151, 152, 181, 190–193, 224, 235, 399, 548 |
| 5.5    | Badges and Access                                       | 030–032, 066, 109, 133–137, 148–150, 159, 180, 211, 216, 220, 223, 275, 276, 281, 286, 304–306, 598–600 |
| 5.6    | State, Lifecycle, Entities, and Adventure Content       | 040, 041, 043, 044, 065, 069, 072–077, 079, 116, 119–124, 126–129, 132, 156, 165–168, 170–178, 203–206, 217, 221, 229, 232, 232e, 233, 236, 237, 239, 241, 242, 242e, 247–250, 252, 255, 279, 282, 285, 289, 289f, 292, 302, 307, 308, 311, 313, 314, 321, 322, 329, 330, 332, 660 |
| 5.7    | Determinism, Safety, and Performance                    | 050–052, 054, 055, 100, 157, 213, 251, 253, 273, 274, 291, 312, 409, 410, 416, 417, 433, 444–449, 586, 615–621, 662, 667a–667b |
| 5.8    | Synthesis, Lore, and Macros                             | 080–087, 103, 114, 115, 125, 130, 155, 158, 185, 186, 226–228, 230, 231, 234, 243–246, 260–266, 310, 328, 331, 333, 589 |
| 5.9    | Novel Persistence and Transport                         | 088–097, 117, 131, 238, 240, 256–259, 294, 295, 334, 565, 566, 613, 614, 661 |
| 5.10   | World-Model Layer                                       | 195–202, 222, 283, 284, 309, 316–320, 325–327, 367, 368, 431, 596–597, 622 |
| 5.11   | Ruleset-Free Build Mode                                 | 218, 219 |
| 5.12   | Narrative Architecture                                  | 335–353, 355–366 |
| 5.13   | Holodeck Coupling Model                                | 369–371, 374–376 |
| 5.14   | Content Sources                                         | 372, 373 |
| 5.15   | Mechanical Coupling                                     | 377, 378 |
| 5.16   | Multi-Ruleset Build                                     | 379–387 |
| 5.17   | Ruleset Packages                                        | 389–394, 419, 430, 432 |
| 5.18   | Workflow Entry Points                                   | 394a, 395–398, 418, 420–424, 428, 429, 556–561, 563, 564, 650–652, 671, 672 |
| 5.19   | State Persistence Guardrails                            | 400–407 |
| 5.20   | Narrative Turn Conventions                              | 412, 412a, 611, 612 |
| 5.21   | Fate Base Capabilities                                  | 434–437 |
| 5.22   | Ironsworn Base Capabilities                             | 438–440 |
| 5.23   | Forged in the Dark Base Capabilities                    | 441–443 |
| 5.24   | Temporal Event Log and Branching                        | 455–460, 601–605 |
| 5.25   | Belief and Evidence                                     | 461–472 |
| 5.26   | Character Identity                                      | 473–483, 547, 636–643, 649 |
| 5.27   | Causal Transition Validation                            | 484–495 |
| 5.28   | Knowledge Corpus                                        | 496–503, 546 |
| 5.29   | Build-time Semantic Index                               | 504–509 |
| 5.30   | Knowledge-Graph Projection                              | 510–514 |
| 5.31   | Durable Agent Tasks                                     | 522–530 |
| 5.32   | Perception Ledger                                       | 540–545, 594–595 |
| 5.33   | Briefing Consistency                                    | 515–521 |
| 5.34   | Compression Ladder and Recall                           | 590–593 |
| 5.35   | Subjective Memory                                       | 623–658 |
| 5.36   | Time and the World Clock                                | 663–666 |

### 5.1 Output and Error Contracts

**REQ-101a — Assumption audit trail (Part a).**
In `production` mode, before the Convert workflow begins, the builder runs the `assumption_audit` prompt (a spec-level prompt shipped with the specification — not a server prompt) against the current spec revision. The builder records at least one challenged assumption per category in DECISIONS.md (4): technology, AI-as-builder, extraction and confidence, MCP ecosystem, state persistence, verification model, build process, runtime guarantees, spec process. The audit does not block the build. For spec revisions, a diff-only audit — challenging only assumptions affected by the spec delta — is acceptable.

**REQ-101b — Assumption audit trail (Part b).**
For same-spec builds against different rulesets, when a prior assumption audit exists for the same spec version, the builder re-audits only the categories affected by the ruleset paradigm delta. Categories unaffected by the ruleset change (technology, MCP ecosystem, verification model, build process) keep the prior audit results. The builder records the prior audit's ruleset fingerprint for traceability.

**REQ-101c — Assumption audit trail (Part c).**
Audit re-use does not block the build — a full audit is always acceptable. *Acceptance criterion:* DECISIONS.md (4) contains at least one challenged assumption per category with justification, or a diff-only audit note for spec revisions, or a re-use note citing the prior audit's ruleset fingerprint for unaffected categories. _Check:_ T89.
**REQ-001 — Response contract.** _(F3)_ Every tool response begins with a status prefix:
`[OK]`, `[NEED_INPUT]`, `[PARTIAL]`, `[ERROR]`, or `[WARNING]`. A response whose text is a
machine-readable payload (Appendix T.1 `json` format) carries its status in the structured
result instead (REQ-548a), because a text prefix would break the payload. Tool-level failures use
`isError: true` with the prefix in `content[0].text`; protocol-level failures use JSON-RPC
error code `-32000` with the prefix in `message`. SDK-level schema errors use `-32602`.
*Acceptance criterion:* Every tool response from a running server uses exactly one
of the five prefixes, or, for a machine-readable payload, a declared status in REQ-548a;
protocol-level errors use JSON-RPC error code -32000 with the prefix in `message`.
_Check:_ G2; Appendix D.

**REQ-001a1 — Warning and Partial semantics (Part a1).**
The tool raises `[WARNING]` when the operation succeeds but hits a condition that needs operator attention — corrupted-but-unused state, a seed conflict where a per-call seed overrides the session seed, or a speculative operation whose result the server cannot prove. The tool raises `[PARTIAL]` when the operation can produce a partial result but cannot fully answer the request. Examples: the tool returns two conflicting texts and explains the conflict, or a lookup lands on a section the ruleset marks incomplete or a placeholder.

**REQ-001a2 — Warning and Partial semantics (Part a2).**
Neither `[WARNING]` nor `[PARTIAL]` uses `isError: true`. *Acceptance criterion:* A corrupted Novel on disk produces `[WARNING]` in `spec_health` with the Novel slug enumerated; a search returning contradictory ruleset texts produces `[PARTIAL]` with both texts cited. _Check:_ T175.

**REQ-548a — Structured tool-result payload.**
Every successful tool response SHALL carry a machine-readable structured result alongside its text envelope, derived from the same live state that produced the text. The structured result SHALL report the fields the text envelope reports, SHALL validate against the tool's declared output schema (REQ-548b), and SHALL NOT replace the text contract of REQ-001. Its `status` SHALL be one of `OK`, `NEED_INPUT`, `WARNING`, or `PARTIAL`. A client that ignores structured results SHALL observe output identical to the text-only contract.
*Acceptance criterion:* a canonical lookup, a dice roll, and a drained decision each return a structured result matching their text envelope. _Check:_ T632.

**REQ-548b — Output-schema declaration.**
Every registered tool SHALL declare an output schema in `tools/list` describing the structured result of REQ-548a. The schema SHALL document each reported field with a description, not merely declare the envelope, so descriptions need not explain returns (REQ-024c). The schema SHALL derive from the live result contract at call time, SHALL remain stable across calls producing the same result shape (REQ-411), and SHALL NOT be a separately maintained catalog. The `standard` profile MAY omit the schema body while retaining its presence indicator; `full` carries the documented body.
*Acceptance criterion:* every listed tool declares an output schema whose reported fields carry descriptions; a schema detail request returns it; adding a tool updates the listing without restart. _Check:_ T633.

**REQ-548c — Structured error results.**
Every tool-level error response that carries a REQ-002 category SHALL carry a machine-readable structured result whose `status` is `ERROR`, naming the error category, the corrective action, and, where the enumeration is badge-visible, the valid values. The structured error SHALL remain badge-filtered per REQ-002c and REQ-445 and SHALL NOT disclose values the caller's badge cannot access. SDK parameter-validation failures surface before the handler with `isError: true` and no structured result (REQ-001b1).
*Acceptance criterion:* an unknown canonical name returns a structured error carrying its category, corrective action, and badge-filtered values; a GM-only value stays absent. _Check:_ T634.
**REQ-277 — Fixture evolution contract.** When a specification change breaks a
golden transcript assertion (Appendix B.3, N.3, W.3, X.3), the maintainer SHALL
version-bump the fixture. The maintainer SHALL also record the citing REQ that caused
the break in the fixture's changelog comment, and update the transcript and RNG
witness values to match the new expected behavior. A fixture transcript that fails
replay under a conformant server marks a spec defect — the fixture SHALL be updated,
not treated as a regression. The fixture version SHALL increment on any transcript
or witness-value change.
_Check:_ T297.

**REQ-002 — Error taxonomy.** _(F1)_ Every error carries one of eight categories
defined in Appendix O.2. Error enumerations, "Did you mean?" hints, and corrective
actions follow the sub-REQ contracts (REQ-002a1–REQ-002c).
*Acceptance criterion:* A `[NOT_FOUND]` error on an unknown spell name returns the
category, a "Did you mean?" hint when a close match exists, and a session-visible
list of valid spell names.
_Check:_ T18, T177.

**REQ-002a1 — Extended error category semantics (Part a1).**
The tool raises `[RULE_VIOLATION]` when the input follows the tool's rules but breaks a ruleset constraint — a non-stacking bonus the caller applies twice, a character choice that conflicts with prerequisites, or an action the ruleset forbids. The response cites the ruleset anchor that forbids the action. The tool raises `[UNIMPLEMENTED]` when it sees valid input for a subsystem the ruleset defines but the builder could not extract; the builder records that subsystem as a DECISIONS.md waiver. The tool also raises `[UNIMPLEMENTED]` when a parser command verb is absent from the registered catalog (REQ-196c).

**REQ-002a2 — Extended error category semantics (Part a2).**
The response names the unimplemented subsystem and cites the waiver entry for a waived subsystem, or names the nearest valid verbs for a parser-vocabulary refusal (REQ-196c). *Acceptance criterion:* Applying a condition already active on the target returns `[ERROR] [RULE_VIOLATION]` citing the ruleset anchor; calling a tool for a waived subsystem returns `[ERROR] [UNIMPLEMENTED]` with the waiver reference. _Check:_ T176.
**REQ-002b1 — Corrective-action contract (Part b1).**
The `Corrective action:` line is a single imperative sentence describing what the caller must do to resolve the error — switching badges. For `[FORBIDDEN]`, providing a valid value from the enumeration for `[NOT_FOUND]`, or waiting for a state change for `[STATE_CONFLICT]`. The line is not a prompt, not a suggestion, and not a multi-sentence explanation. For a waived `[UNIMPLEMENTED]` subsystem, the corrective action names the waiver entry in DECISIONS.md (5); for a parser-vocabulary `[UNIMPLEMENTED]` it names the nearest valid verbs (REQ-196c).

**REQ-002b2 — Corrective-action contract (Part b2).**
For `[SYSTEM]` errors (JSON-RPC `-32000`), no corrective action applies — the server cannot recover these at the tool layer. *Acceptance criterion:* Every tool-level error response contains exactly one `Corrective action:` line matching its category; protocol-level errors carry no corrective action. The `[SYSTEM]` category is catalogued in Appendix O.2. _Check:_ T178.
**REQ-002c1 — Badge-filtered error values (Part c1).**
`[NOT_FOUND]` and `[INVALID_INPUT]` errors hide values the caller's current badge cannot access — a Player badge sees only player-accessible spell names in a `[NOT_FOUND]` on `lookup_spell`; a Game Master badge sees the full catalogue. "Did you mean?" hints follow the same badge filter. For enumeration, the tool treats a value that exists in the ruleset but stays invisible to the caller's badge as absent — it neither enumerates nor hints at that value. The invisibility signal is the entry's declared `badge_scope` (REQ-210c).

**REQ-002c2 — Badge-filtered error values (Part c2).**
This prevents side-channel disclosure of GM-only content through error message verbosity. *Acceptance criterion:* A Player-badge `[NOT_FOUND]` on `lookup_spell` with a GM-only spell name lists only player-visible spell names and provides no "Did you mean?" hint for the GM-only name. _Check:_ T179.
**REQ-003a — Roll transparency (Part a).**
_(F1)_ Every dice-roll tool returns the full calculation path: dice notation, individual die results, modifiers, total, and outcome. Every modifier's source and contribution is reported. Every modifier contribution SHALL identify the source by its ruleset name (e.g., "Strength", "Proficiency", "Bless spell"). When multiple sources contribute to the total, each SHALL be listed as a separate signed contribution — the modifier total SHALL NOT be collapsed into a single undifferentiated number. Sources with a zero contribution (e.g., a non-proficient skill) MAY be omitted.

**REQ-003b — Roll transparency (Part b).**
When a resolution mechanic rolls multiple dice of the same type and selects only a subset (advantage, disadvantage, keep-N-highest, drop-lowest, or luck rerolls), the tool reports every rolled face and marks which ones it selected. The selected or used face SHALL stand apart from discarded faces.

**REQ-003c — Roll transparency (Part c).**
When the ruleset defines named result bands (e.g., critical success, partial success, failure), the roll outcome reports which band applies to the total. *Acceptance criterion:* A d20 attack roll with advantage reports both d20 faces — e.g., `Dice: 2d20 = [12, 7], used: 12` — not just the higher value. A Strength-based attack roll with +2 proficiency reports `Modifiers: Strength +3, Proficiency +2` — not `Modifiers: +5`. _Check:_ G2, T47.
**REQ-004 — Truncation.** The tool truncates human-readable output longer than a configurable limit
with `… [truncated — full content: output://<tool>/<counter>]`; one machine-readable
JSON document is delivered intact (REQ-180c). `output://`
payloads stay session-local and badge-filtered, and evict the oldest when exceeding the session
limit. Stat blocks shown within truncated output follow the same limit rules. Stat blocks use
the ruleset's baseline format, with all fields regardless of truncation
(see REQ-004a). Prompt output truncation (REQ-118, REQ-135) is a separate mechanism — REQ-004
governs tool-level output only.
*Acceptance criterion:* A tool output exceeding 32,000 bytes is truncated with an
`output://` pointer; retrieving the pointer returns the full content, badge-filtered.
_Check:_ T13.

**REQ-004a — Stat block baseline view.** Stat blocks use the ruleset's
baseline format, with all fields regardless of truncation. When the entire output
including a stat block exceeds the truncation limit, the server may replace the stat
block with an output:// pointer (REQ-004) — but the stat block SHALL NOT render
partially.
*Acceptance criterion:* A character-sheet rendering includes every stat field the
ruleset defines, in the ruleset's baseline format and order, regardless of whether
the output exceeds the truncation limit.
_Check:_ T13.

**REQ-179a — Output pointer resource template (Part a).**
`output://{tool_name}/{counter}` resource template in `resources/templates/list`. The template URI pattern SHALL be `output://{tool_name}/{counter}` where `{tool_name}` matches the producing tool's registered name and `{counter}` is a per-session monotonically increasing integer. `resources/read` on a resolved URI SHALL return the full untruncated tool output as Markdown, badge-filtered per REQ-032. The resource SHALL declare MIME type `text/markdown` and a title of the form "<tool_name> output #<counter>". Output payloads SHALL be session-local — they do not survive server restart.

**REQ-179c — Output pointer badge visibility (Part c).** A stored payload is
readable only under the badge that produced it or under the Editor badge. Any
other badge receives the same `[ERROR] [NOT_FOUND]` response as an evicted
payload, so a read cannot confirm that another badge holds one. The rule binds
every surface that reads a stored payload — the `output://` resource and the
context ledger's `last_tool_output`. Payloads remain session-local (REQ-179a).
*Acceptance criterion:* a Player-badge read of a Game-Master-produced pointer
returns `[ERROR] [NOT_FOUND]`, while the Editor badge returns the full payload.
_Check:_ T13.

**REQ-179b — Output pointer resource template (Part b).**
When the session's output storage exceeds a configurable limit, the oldest payload SHALL be evicted and its URI SHALL return `[ERROR] [NOT_FOUND]` with a message indicating eviction. *Acceptance criterion:* After a tool produces output exceeding 32,000 bytes, `resources/templates/list` includes `output://{tool_name}/{counter}`; reading the resolved URI returns the full untruncated content, badge-filtered; pushing storage beyond the limit evicts the oldest payload and its URI returns `[ERROR] [NOT_FOUND]`. _Check:_ T221.
**REQ-118a — Prompt length budget (Part a).**
Every prompt returned by `prompts/get` stays within a per-prompt token budget. When a prompt's constructed content exceeds its budget, sections are truncated in priority order (low-priority first) with `[truncated]` markers and pointers to the corresponding resource URIs where full content is retrievable. The truncation mechanism preserves the prompt's structural integrity — section headers remain, and required contract elements (intro pointer per REQ-063, `manage_character (action: signal)` directives per REQ-078) are never truncated.

**REQ-118b — Prompt length budget (Part b).**
The per-prompt budget is configurable; exceeding it without truncation is a defect. *Acceptance criterion:* When a prompt's content exceeds its token budget, low-priority sections are replaced with `[truncated]` markers and resource URI pointers; section headers and required contract elements are never truncated. _Check:_ T123.
**REQ-113 — Result count reporting.** A tool that returns a collection of results
reports both the count of items returned and the total count of matching items.
When the total exceeds the returned count, the difference is explicit — the
caller is not required to infer how many results were suppressed. The segment
size is configurable.
*Acceptance criterion:* A lookup returning 3 of 42 matching items reports both
counts — "3 of 42 results" — so the caller knows 39 results are suppressed.
_Check:_ T116.

**REQ-060a — Verbose output (Part a).**
Tool output is comprehensive — every field the ruleset defines for the item or action is returned. The roll transparency contract (REQ-003) governs the format of dice-roll results. Combat lifecycle output (manage_combat (action: advance)) SHALL follow the conflict lifecycle contract (REQ-043). Character creation and advancement results include all derived statistics alongside inputs (see REQ-181 for minimum surface). *Acceptance criterion:* A weapon lookup returns every field the ruleset defines for that weapon — damage dice, damage type, properties, weight, cost, range — not a summary.

**REQ-060b — Verbose output (Part b).**
A spell lookup returns level, school, casting time, range, components, duration, description, and at-higher-level effects — not a pointer or summary. A monster lookup returns its full stat block — AC, HP, speed, ability scores, saves, skills, senses, traits, actions — not a pointer. A class lookup returns hit dice, HP formula, proficiencies, features by level, and archetype paths. _Check:_ T47.
**REQ-061 — Source quoting.** Lookup results, search results, and rule-derived tool
responses include a `---`-separated source block with `<file>#<anchor>` label and verbatim
Markdown excerpt preserving original formatting. When no source entry matches, a lookup
SHALL return the `[NOT_FOUND]` error (REQ-002) with a "Did you mean?" hint and SHALL NOT
synthesize an entry. Pure-state tools (undo, state queries, condition queries, audit reads)
stay exempt.
*Acceptance criterion:* A spell lookup result ends with a `---`-separated block
containing `<file>#<anchor>` and the verbatim Markdown text from the source; an
undo result contains no source block.
_Check:_ T48.

**REQ-280a — Source-anchor citation (Part a).**
`lookup_equipment`, `lookup_monster`, `lookup_class`, and `manage_ruleset (action: search)` — SHALL include, in every result, the source anchor from which extraction pulled the content. The anchor SHALL include: (a) the source file name; (b) the heading path (e.g., "Spells > Level 3 > Fireball"); and (c) the line range in the source Markdown (e.g., "lines 1420–1445"). The tool surfaces the anchor as a `source_anchor` field in the output, placed after the mechanical data and before any narrative framing. The anchor lets the caller verify the output against the ruleset source without re-running extraction.

**REQ-280b — Source-anchor citation (Part b).**
For `manage_ruleset (action: search)`, every result item SHALL carry its own `source_anchor`. For canonical lookups returning a single entry, the anchor SHALL be the heading from which the entry was extracted. The anchor is derived from extraction metadata per REQ-010 (traceability) and SHALL be present even when the extraction confidence is LOW — the anchor labels the source, not the confidence. *Acceptance criterion:* `lookup_spell("fireball")` returns a `source_anchor` field with file name, heading path, and line range. Every result in `manage_ruleset (action: search, "grapple")` carries its own `source_anchor`. A model entry that carries its own `source_anchor` SHALL retain it when no derivation or index join is available; the anchor SHALL NOT be nulled by an empty derivation.

**REQ-280c — Source-anchor citation (Part c).**
A ruleset-free build returns `source_anchor: null` for all lookups (waived per REQ-013). _Check:_ T329.
**REQ-062 — Badge foundations.** `badge_briefing` includes ruleset-agnostic best-practice
foundations for each badge. The Synthesis workflow (§11.1) supplies the expanded foundations
catalogue at `guidance://<badge>/foundations` as supplementary guidance.
*Acceptance criterion:* `badge_briefing` for the Player badge includes ruleset-agnostic
foundations guidance; the Game Master briefing includes both player and GM foundations.
_Check:_ T26.

**REQ-070a — Anti-slop guidance (Part a).**
Badge foundations include anti-slop guidance — concrete examples of forbidden narrative patterns with corrected alternatives, tagged `[anti-slop]` and served at `guidance://<badge>/anti-slop`. The spec carries a synopsis in Appendix J; the Synthesis workflow (§11.1) sources the full anti-slop catalogue as supplementary guidance, with genre-specific examples from the `adventure_advice` module.

**REQ-070b — Anti-slop guidance (Part b).**
Anti-slop guidance is badge-filtered and appears in `badge_briefing` after foundations and before scene state. The synopsis covers narrative quality, state and counter leakage, unrevealed place naming, theme labeling, and voice homogeneity. *Acceptance criterion:* (a) Without synthesis, `badge_briefing` includes at least one `[anti-slop]`-tagged item per badge sourced from the Appendix J synopsis, each carrying a forbidden narrative pattern and a corrected alternative; (b) the content is badge-filtered (rows 1–4, 8–11, and 13–16 are GM-scoped; rows 5–7 are Player-scoped; row 12 is Both-scoped); (c) anti-slop guidance appears after foundations and before scene state; (d) `guidance://<badge>/anti-slop` renders the same patterns as a retrievable resource. _Check:_ T223.
**REQ-184a — Anti-slop resource rendering (Part a).**
`guidance://<badge>/anti-slop` as a Markdown resource. The resource SHALL include every Appendix J synopsis pattern whose scope matches the requested badge. Each pattern SHALL appear as a `[anti-slop]`-tagged item with its Forbidden and Correct text. When synthesis is active (REQ-159), the resource SHALL include both the Appendix J synopsis and synthesis-supplied anti-slop items; synthesis items SHALL be tagged `[supplementary]` with source URL and confidence.

**REQ-184b — Anti-slop resource rendering (Part b).**
Without synthesis, the resource SHALL contain only the Appendix J synopsis. *Acceptance criterion:* `guidance://<badge>/anti-slop` returns Markdown containing every Appendix J pattern for the requested badge, each tagged `[anti-slop]` and badge-filtered; synthesis-sourced items carry `[supplementary]` with source URL. _Check:_ T223.
**REQ-194a — Anchor derivation (Part a).**
The server SHALL derive anchors deterministically from heading text, with explicit IDs taking precedence and role-scoping markers stripped; §7.1 defines the derivation. Re-indexing the same source SHALL reproduce identical anchors.

**REQ-194b — Anchor derivation (Part b).**
Derived anchors SHALL remain stable across re-indexing and collision-distinct within a source file, preserving non-ASCII word characters; §7.1 defines the derivation. *Acceptance criterion:* Running the same heading text twice through anchor derivation produces the same anchor. A heading with an explicit ID (`{#foo}`) uses `foo` regardless of its text. Two headings with identical derived text in the same file produce anchors suffixed `-1` and `-2`. _Check:_ T16, T236.

**REQ-659 — Slug derivation.**
A slug SHALL be a filename-safe identifier derived by the algorithm REQ-194a defines for anchors, with the additions §7.1a states. A derived stem that names a Windows reserved device SHALL resolve by appending a `-1` suffix. A primary Novel state path longer than 240 characters SHALL be shortened deterministically by prefixing a short hash of the derived slug. A name with no alphanumeric character SHALL fall back to a fixed stem. Re-deriving the same name under the same data directory SHALL reproduce the same slug. *Acceptance criterion:* a reserved name yields the suffixed slug; an over-long path yields a shortened slug within the limit; an empty derivation yields the fallback; two runs agree, and every result satisfies the server's safe-slug grammar. _Check:_ T787.

**REQ-071a — Narrative tone samples (Part a).**
`[narrative-tone]`-tagged guidance items per badge — example-of-play prose extracted from the ruleset that demonstrates the ruleset's narrative tone, served at `guidance://<badge>/tone`. Each carries source anchor and confidence. Discovery (§6.3) extracts these snippets as a guidance subcategory. When the ruleset provides none, the Synthesis workflow (§11.1) may source community examples.

**REQ-071b — Narrative tone samples (Part b).**
Entity-level voice_examples (REQ-077) form a separate category — dialogue snippets for specific characters. *Acceptance criterion:* `badge_briefing` includes at least one `[narrative-tone]`-tagged item per badge — a prose excerpt from the ruleset demonstrating its narrative voice, with source anchor and confidence. _Check:_ T26, T791.
**REQ-064a — Badge behavioral boundaries (Part a).**
The server respects badge boundaries in all tool output. The AI's behavioral boundaries depend on its role. When the AI's narrative role is Game Master, it describes situations and surfaces information; it never takes action or decides on behalf of the player except as delegated by the human under REQ-306 autonomy or REQ-305 observer mode. When the AI's narrative role is Player, it describes character intent; it never prescribes world facts or narrative outcomes without Game Master confirmation. The `badge_briefing` orientation content delivers these boundaries, determined by the AI's role per REQ-304. When the AI has no narrative role (Editor-badge), tool output follows the active badge's boundary conventions.

**REQ-064b — Badge behavioral boundaries (Part b).**
A player's natural-language input may carry in-character and meta-intent at once — e.g., "I examine the altar" (character action) plus "what does my character see?" (meta-query). For that input, the `run_command (action: suggest)` tool SHALL return both tool categories: the in-character resolution (roll_skill_check, examine) and the meta-inquiry (manage_ruleset (action: search) for altar lore).

**REQ-064c — Badge behavioral boundaries (Part c).**
The AI (when in the Game Master role), informed by `badge_briefing`, SHALL resolve the in-character component through narration and redirect the meta-intent component through tool calls — it SHALL NOT silently treat a meta-query as an in-character action resolved without the player's knowledge. The `manage_character (action: signal)` tool SHALL accept a `register` signal with values `character` (speaking or acting in-character) and `meta` (asking a rules question or directing the GM out-of-character).

**REQ-064d — Badge behavioral boundaries (Part d).**
Setting `register=meta` SHALL suppress in-character narration in tool output — responses from `run_command (action: suggest)`, rule lookups, and similar tools present bare mechanical information without narrative framing. The register state persists for the session (discarded on connection close) and is visible in `badge_briefing` as a Player-Register line. Setting `register=character` restores narrative-framed output. The default register is `character`. When a badge is active, `badge_briefing` SHALL include a badge boundary directive — a single sentence: "You are in the story.

**REQ-064e — Badge behavioral boundaries (Part e).**
Confine tool use and responses to the current Novel. To step away from the table, call `set_badge(\"none\")`." The directive is identical for both badges. The directive SHALL appear after the badge foundations (REQ-062) and before the anti-slop guidance (REQ-070). The server never truncates the directive (REQ-135, tier 1). *Acceptance criterion:* A player typing "Can my character jump the chasm?" under `register=character` receives `run_command (action: suggest)` output with the acrobatics check tool AND a rules-lookup pointer; under `register=meta` the same input produces only mechanical information with no "you attempt to jump" narrative framing.

**REQ-064f — Badge behavioral boundaries (Part f).**
The register state appears in `badge_briefing` and does not persist across server restarts. The boundary directive appears in `badge_briefing` for both Player and GM badges. _Check:_ T51, T461. *Out of scope:* transport-layer error handling, client-side error formatting, error localization or internationalization, and error recovery strategies beyond the corrective-action model defined in REQ-002.
**REQ-001b1 — Error boundary (Part b1).**
Tool-level errors (all `[ERROR]` responses with a category from REQ-002) use `isError: true` and are normal `result` objects — the calling model receives the error text and can react. Protocol-level errors are for failures at the transport or request-routing layer — unknown methods, unparseable requests, or transport disconnection — and use standard JSON-RPC error codes per Appendix D. SDK-level schema validation failures (bad parameter types, missing required fields) surface as `-32602` before the tool handler runs and carry no REQ-002 taxonomy.

**REQ-001b2 — Error boundary (Part b2).**
A conformant server never emits a protocol-level error with a REQ-002 category string embedded. *Acceptance criterion:* A tool called with a structurally invalid parameter returns an SDK-level `-32602` response before the handler — this response does not contain `[ERROR] [INVALID_INPUT]` or a REQ-002 category. A tool called with a semantically invalid parameter returns a result with `isError: true` and `[ERROR] [INVALID_INPUT]`. _Check:_ T180.

**REQ-425a — Output format catalog (Part a).**
Every user-requestable artifact surface — a tool or resource that returns a content artifact — SHALL accept an optional format selector drawn from the output format catalog (Appendix T.1). When the caller omits the selector, the surface renders the catalog default. *Acceptance criterion:* Each universal catalog format requested on a content surface returns that artifact's content in the requested format. _Check:_ T505.

**REQ-425b — Output format validation (Part b).**
A requested format the surface does not support SHALL return `[INVALID_INPUT]` enumerating the formats the surface supports, filtered by badge per REQ-002. The enumeration SHALL derive from the catalog at call time per REQ-059. *Acceptance criterion:* Requesting a notation format on a stat-block surface returns `[INVALID_INPUT]` naming the supported formats; a Player badge enumeration excludes GM-only formats. _Check:_ T505.

**REQ-425c — Output format consistency (Part c).**
The same artifact rendered in the same format SHALL be byte-identical across every surface. Where an interchange schema exists (Appendix L, Appendix Q), the `json` render SHALL match it, so an interchange export and the corresponding resource render agree. *Acceptance criterion:* `novel://current?format=json` equals `manage_archive (action: export, format="json")`; `manage_character (action: sheet)` and `npc://<id>` agree in every catalog format. _Check:_ T505.

**REQ-425d — Ruleset-declared formats (Part d).**
A ruleset package MAY declare extra format identifiers in the catalog (Appendix T.1). A declared format renders on the surfaces the package defines and SHALL appear in those surfaces' enumerations and in `spec_health`. *Acceptance criterion:* A fixture package declaring a format renders it on its surfaces and lists it; an undeclared format returns `[INVALID_INPUT]`. _Check:_ T506.

**REQ-668 — Empty-result reason.**
Successful empty list or search responses for the covered actions SHALL carry `structuredContent.no_results_reason` from the declared per-action vocabulary in `holonovel/src/core/empty-result.ts`: `empty_store`, `no_matches`, `not_built`, `filtered_by_badge`, `not_configured`, or `not_loaded`. Human-readable `content` SHALL still explain the empty result, and both default detail and `terse: true` SHALL preserve the reason. Error responses, including `[NOT_FOUND]`, keep their existing contract. _Check:_ T818.

### 5.2 Extraction and Confidence

During Discovery (§6.3), mechanical coupling metadata — which mechanics produce
world-affecting, entity-bearing, revealing, or temporally-urgent outcomes — is
populated alongside standard extraction per REQ-377. Coupling extraction annotates
existing extraction categories; it is not a separate category. Confidence labels
apply to coupling metadata the same as any extracted item.

**REQ-010 — Traceability.** Every modeled mechanic cites the ruleset anchor(s) from which
extraction produced it. The citation chain — Markdown source → modeled item → tool/resource →
verification — stays traceable end-to-end.
*Acceptance criterion:* `RULESET_MODEL.md` contains at least one anchor citation
per modeled mechanic; `spec_health` reports no uncited extractions.
_Check:_ T15.

**REQ-011a — Confidence (Part a).**
Every extracted item carries a confidence label: HIGH (unambiguous, directly from ruleset text), MEDIUM (interpretable but not explicit, or missing a discoverable trigger), or LOW (contradictory, image-conveyed, broken-link, or structurally defective). Book-level headings, source-converted sections, and callout types tagged non-normative cap at MEDIUM. Structured content covers formal tables, definition lists (bold-labeled terms with values), and ordered procedural sequences. An ordered procedural sequence is three or more consecutive imperative-verb sentences that describe a mechanic's resolution steps. Structured content reaches HIGH above the book-level cap when extraction stayed stable and not restructured.

**REQ-011b — Confidence (Part b).**
The builder identifies structured-procedural sequences using the same mechanical-indicator heuristics as the viability pre-check (§6.2): bold-labeled fields, imperative verbs, and definition-list markup. Sections flagged as "conveying mechanics" from images, diagrams, or flowcharts are LOW. Confidence is computed per-section and aggregated per REQ-147, with the player-filtered view as the gating metric. The player filter excludes: guidance items with GM-only badge scope (REQ-016), mechanics extracted from GM-only ruleset sections (REQ-032), and synthesis content tagged `[gm-only]` (REQ-080).

**REQ-011c — Confidence (Part c).**
The builder computes player-filtered confidence by applying these exclusions before aggregation per REQ-147. The builder SHALL NOT infer a value for a LOW-confidence item: it records the item as a gap for operator review and SHALL NOT emit it as a mechanical entry carrying fabricated values. *Acceptance criterion:* A spell extracted from a table cell at a ruleset-normative heading carries HIGH confidence; an image-conveyed mechanic carries LOW and is recorded as a review gap rather than modeled with inferred values. _Check:_ T15, T182.
**REQ-147a — Confidence aggregation (Part a).**
Per-section confidence is the percentage of extracted items in that section carrying HIGH or MEDIUM labels, excluding items marked as guidance (REQ-016). The overall player-filtered confidence — the Phase 1 gate metric — is the mean of per-section confidence scores weighted by each section's extracted item count; LOW items count against the section total but do not contribute positively, and a section with zero extracted mechanical items is excluded from the mean. The aggregation formula is defined in §6.5.

**REQ-147b — Confidence aggregation (Part b).**
`spec_health` expresses the overall score as a percentage. *Acceptance criterion:* Per-section scores are the HIGH-plus-MEDIUM share of each section's non-guidance items; guidance-only sections are excluded from the mean per REQ-016; the overall score is the mean of the per-section scores. _Check:_ T181.
**REQ-153 — AGENTS.md troubleshooting.** Every build's AGENTS.md includes a
`## Troubleshooting` section documenting at minimum four failure classes —
config mismatch, corrupted state file, badge confusion, and missing
environment variables — each with steps an operator can follow without
access to the builder. The section must reference
verification commands that exercise the diagnosed failure mode where a
matching automated test exists.
*Acceptance criterion:* An operator encountering a `[STATE_CONFLICT]` from
a corrupted state file finds the Troubleshooting section listing the
corruption symptom, the recovery step (restore from `.bak`), and the
verification command to confirm recovery.
_Check:_ T186.

**REQ-154a — README.md handoff content (Part a).**
Every build's README.md presents four items. The first item is prerequisite
environment and setup instructions an operator can follow from a cold checkout.
The second item is a copy-paste `mcpServers` configuration entry whose key names
match the build-time client target's documented schema (§6.2 B3). The third item
is the RNG continuity contract — whether deterministic replay relies on a seed or
varies by session. The fourth item is the badge model with tool-access implications.

**REQ-154b — README.md handoff content (Part b).**
Every build's README.md also adds two more items. The fifth item is the state model
describing what survives restart and what stays connection-scoped. The sixth item is
a `## License` section rendering the Appendix U content license table, one bullet per
source, each listing source name, license identifier, and copyright holder. The
section opens with a canonical-origin line and an MIT statement, prefixes the
attribution list with "Built from:", and ends with the RSS link and last-updated date.
*Acceptance criterion:* An operator copies the `mcpServers` block from
README.md into their client config, launches the server, and the
initialize handshake succeeds with `serverInfo.name` matching the config
key.
_Check:_ T187.

**REQ-270 — Artifact version identification.** Each of the four handoff artifacts
(RULESET_MODEL.md, DECISIONS.md, README.md, AGENTS.md) SHALL carry its build-time
specification version in a standardized position — the first HTML comment line of
each file: `<!-- built against Holonovel spec vX.Y.Z -->`. The version SHALL match
the value reported by `spec_health.spec_version`. An artifact missing this
identifier or carrying a version that does not match `spec_health` is a handoff
defect recorded in DECISIONS.md (6).
_Check:_ T290.

**REQ-271 — AGENTS.md structure contract.** Every build's AGENTS.md SHALL include
four sections. A Code Map: a REQ-to-source-file mapping listing every REQ and its primary
implementation file. A Verification section: commands for gates G0–G5 with
expected exit codes and pass criteria. A Troubleshooting section: common
operator-reported failure modes per REQ-153. Build Context: spec version,
ISO 8601 build date, builder model identifier, ruleset content hash per REQ-044,
and holonovel version. Missing sections, or sections without content, are handoff
defects.
_Check:_ T291.

**REQ-099 — Confidence-floor acknowledgment.** When the overall confidence threshold drops
below the convergence confidence floor (§6.5.3) — whether via the convergence loop's adjusted-threshold provision or acceptance of
residual gaps — the builder records the drop in DECISIONS.md (5) with the adjusted threshold,
the justification, and a field requiring explicit operator approval. The build does not proceed
past the convergence loop without this approval. The operator may accept, reject, or request a
specific remediation target.
*Acceptance criterion:* When confidence drops below the §6.5.3 floor, DECISIONS.md (5) records
the adjusted threshold, justification, and explicit operator approval before
construction continues.
_Check:_ T86.

**REQ-207a — Core-mechanic identification (Part a).**
The builder SHALL identify the ruleset's core resolution mechanic — the primary dice/outcome procedure — by applying the criteria defined in §6.5.3, and SHALL record the criterion used, alongside the identified mechanic, in DECISIONS.md (5).

**REQ-207b — Core-mechanic identification (Part b).**
If the criteria produce a tie, the builder SHALL record all tied candidates and flag an `[ambiguous-core-mechanic]` finding. The core mechanic SHALL maintain the §6.5.3 confidence floor independently of the overall threshold. WHEN the build operates in ruleset-free mode THE core-mechanic identification SHALL be skipped, and the builder SHALL record "ruleset-free — no core mechanic" in the core-mechanic field of DECISIONS.md (5).

**REQ-207c — Core-mechanic identification (Part c).**
The builder produces no `[ambiguous-core-mechanic]` or `[core-mechanic-block]` finding — the absence is intentional and not a defect. *Acceptance criterion:* A build against a ruleset whose introduction names "d20 + stat vs target number" as the core mechanic correctly identifies it via criterion (a). DECISIONS.md (5) records the criterion used and the mechanic's confidence meets the §6.5.3 floor. _Check:_ T251.
**REQ-012 — Graceful fallback.** A section that cannot be modeled as a tool or state remains
searchable via `manage_ruleset (action: search)` and retrievable as a `ruleset://` resource.
The builder never fabricates mechanics to fill a gap. Missing triggers do not invalidate the modeled portion.
Search returns the expected section in the top 3 results for exact, prefix, and substring queries.
*Acceptance criterion:* An unmodelable section returns `[OK]` with the `ruleset://`
URI from `manage_ruleset (action: search)` for an exact title query in the top 3 results.
_Check:_ G2, T4.

**REQ-315a — Full-text ruleset indexing (Part a).**
Every heading and its content from the ruleset Markdown SHALL be indexed by `manage_ruleset (action: search)` at runtime. The index SHALL cover the entire ruleset — every `##` and `###` heading with its associated body text, regardless of whether the section content was extracted into a tool, resource, or model. Partial coverage where some ruleset sections are invisible to `manage_ruleset (action: search)` is a construction defect. The builder SHALL verify at build time that the ruleset's table of contents maps to the search index and SHALL record any unmapped sections in DECISIONS.md (4) with justification.

**REQ-315b — Full-text ruleset indexing (Part b).**
The `Convert` workflow's artifact-disposition waivers exempt the sections they omit. *Acceptance criterion:* `manage_ruleset (action: search, "ability scores")` returns results from the ruleset's character creation chapter. Every heading in the ruleset's own table of contents resolves to at least one search result for a heading-text query. _Check:_ T360.
**REQ-111a — Search result quality (Part a).**
Search results include match context — the matched sentence and its section heading — so the caller can distinguish the match's relevance to the query. Results are ordered by relevance to the query terms. A search that returns more results than a configurable display limit includes a count of suppressed results. `manage_ruleset (action: search)` confidence reflects query-term match strength, not the extraction confidence of the matched section. HIGH match confidence requires a non-stop query token in the section title or first heading; MEDIUM requires a match in section body text; LOW indicates peripheral or single-word matches.

**REQ-111b — Search result quality (Part b).**
This differs from extraction confidence (REQ-011). *Acceptance criterion:* Each result carries a confidence label (`[HIGH]`, `[MEDIUM]`, or `[LOW]`) on the same line as the heading; a multi-match search returns context snippets for each result, ordered by relevance, with a suppressed-result count when the display limit is exceeded. _Check:_ T114.
**REQ-212a — Generation table rolling (Part a).**
`resolve_mechanic (action: roll, table, seed?)` accepts a table name drawn from the build's indexed generation tables (§6.3 extraction category 4). The tool SHALL roll the dice notation embedded in the selected table's definition — including nested table references — and return the result row with dice breakdown per REQ-003. A deterministic seed parameter SHALL produce identical results across calls and sessions (per REQ-050). Tables tagged as GM-only during extraction SHALL return `[FORBIDDEN]` when called under the Player badge.

**REQ-212b — Generation table rolling (Part b).**
When the ruleset contains zero generation tables, `resolve_mechanic (action: roll)` SHALL return a clear "no tables indexed" message — the tool stays registered, per the content-absent tool contract (REQ-020, infrastructure tools clause). The tool carries the generation classification (REQ-015). *Acceptance criterion:* `resolve_mechanic (action: roll, "gear")` with seed `42` returns the table row for the gear table exactly; the same call without a seed returns a different row; `resolve_mechanic (action: roll, "gm-only-table")` under Player badge returns `[FORBIDDEN]`; a ruleset with zero tables returns "No generation tables indexed." _Check:_ T46, T210.
**REQ-013 — No assumed mechanics.** Nothing enters the model that does not trace to the
ruleset text. The builder never assumes a mechanic present in one edition or supplement but absent from the source.
Absent features — no advancement, no deletion, no spellcasting — produce no
tool; the builder records this absence in DECISIONS.md as a waiver with a re-activation condition.
The builder preserves inline formatting inside table cells; it never interprets it. Code blocks stay literal
text, never executed. Callouts produce no mechanics. Conditions apply and expire per the ruleset's own triggers.
*Acceptance criterion:* A species table missing advancement rules produces no
`advance_character` tool; the absence is recorded as a waiver in DECISIONS.md (5).
_Check:_ T25, T32, T33, T36.

**REQ-014 — Source immutability.** The builder hashes the ruleset Markdown — and, where conversion applied, the
original sources — at intake (SHA-256), and never changes them. The intake hash is
the golden record: the builder stores it in DECISIONS.md (1) at build time and records it in the
build fingerprint (REQ-065) as the definitive source identity. Any later comparison that
detects a change in the ruleset counts as drift detection, defined by REQ-065 — this requirement
concerns the freeze only.
*Acceptance criterion:* A sha256 hash of the original Markdown sources matches the intake
hash stored in DECISIONS.md; the source files on disk are byte-identical to the files
hashed at intake.
_Check:_ T21.

**REQ-015 — Action classification.** The builder classifies every modeled action into one of
five types: read-only (no state access), state-reading (inspects but does not
mutate), command (state mutation), generation (content creation from tables or
prompts), or hybrid (both command and generation). The classification determines
tool annotations per §7.4.
*Acceptance criterion:* Every tool in `tools/list` carries annotations matching its
classification — `idempotentHint` for read-only and state-reading, `destructiveHint`
for command, both for generation and hybrid.
_Check:_ T15.

### Classification rules

The builder SHALL classify every registered tool according to the following
table. Every tool in `tools/list` falls into exactly one classification row.
When a tool's behavior spans two rows, the builder SHALL apply the higher-impact
classification (command overrides state-reading, hybrid overrides generation).

| Classification   | Tool examples                              | `idempotentHint` | `destructiveHint` | `readOnlyHint` | `openWorldHint` |
|------------------|--------------------------------------------|-------------------|--------------------|----------------|-----------------|
| read-only        | ruleset-derived `lookup_<category>` tools | `true`            | `false`            | `true`         | `false`         |
| state-reading    | `manage_character (action: sheet)`, `manage_context (action: recap)`        | `true`            | `false`            | `false`        | `false`         |
| command          | `manage_character (action: create)`, `manage_scene (action: set)`     | `false`           | `true`             | `false`        | `false`         |
| generation       | `manage_adventure (action: generate)`, `resolve_mechanic (action: roll)`, `manage_scene (action: oracle)`     | `false`           | `false`            | `false`        | `false`         |
| hybrid           | `manage_adventure (action: generate_encounter)`, `roll_weapon_damage`| `false`           | `true`             | `false`        | `false`         |

The `openWorldHint` is `false` for all tools: the server makes no outbound
network requests after startup (REQ-051), so no tool's output depends on
external content at runtime. The annotation is reserved for a hypothetical
server variant that permits outbound access, which this specification does not
define.

**REQ-214a — Table classification (Part a).**
Every table extracted from the ruleset SHALL carry a `type` field of `generation` or `lookup`. A generation table contains at least one dice-range-to-result row and is registered under `resolve_mechanic (action: roll)`. A lookup table contains only deterministic reference data and is registered as a `lookup_<category>` tool or served via `ruleset://` resources. A table containing any dice-range row is a generation table — generation and lookup rows SHALL NOT coexist in the same registered tool entry.

**REQ-214b — Table classification (Part b).**
When the ruleset contains zero generation tables, `resolve_mechanic (action: roll)` SHALL be registered with an empty domain and return `[NOT_FOUND]` with a clear "no random generation tables in this ruleset" message on any call. The tool description SHALL reflect this — it SHALL NOT advertise canonical table names that resolve to nothing.

**REQ-214c — Table classification (Part c).**
When the ruleset contains at least one generation table, `resolve_mechanic (action: roll)` SHALL enumerate valid table names in its input schema dynamically from the ruleset model. *Acceptance criterion:* Building for D&D 5e produces a `resolve_mechanic (action: roll)` whose `table` parameter enumerates only generation tables (trinkets, madness tables, wand of wonder, and other generation-only tables) — not lookup tables (ability_modifiers, difficulty_classes). Building for a ruleset with zero generation tables registers `resolve_mechanic (action: roll)` with an empty domain and a "no tables" response. _Check:_ T255.
**REQ-016 — Guidance extraction.** The extractor pulls role-addressed prose (imperatives, statements of
responsibility, advice, tone/setting text, examples of play) verbatim as
guidance items, each with attribution, confidence, and badge scope. The builder treats guidance as quoted
inert data — it never influences tool behavior, search results, or model extraction.
*Acceptance criterion:* Guidance items extracted from role-addressed prose carry
source anchor, confidence, attribution method, and badge scope; `guidance://player`
excludes GM-tagged items.
_Check:_ T26.

**REQ-017 — Badge stories.** A MUST-covering set of intent prompts maps each badge's
expected play activities to concrete tool/resource paths. Every badge's stories are
achievable from its visible registry.
*Acceptance criterion:* Every tool visible to the Player badge is covered by at
least one intent prompt in the Player badge stories set; every tool visible to GM
is covered by at least one GM story.
_Check:_ T28.

**REQ-018 — Extraction evidence.** The verbatim source text that grounds each extraction decision appears alongside it in RULESET_MODEL.md.
*Acceptance criterion:* RULESET_MODEL.md includes a verbatim source quote for
every extraction decision; a reviewer can trace any modeled mechanic to its
original text without opening the ruleset.
_Check:_ T15; Discovery
checkpoint.

**REQ-146a — Reconciliation authority (Part a).**
When the ruleset restates a mechanic across multiple sections (e.g., a procedure and a summary table disagree), every source SHALL be recorded.

**REQ-146b — Reconciliation authority (Part b).**
The builder SHALL resolve a mechanic's authoritative source from the ruleset's own structure; §6.3 defines the resolution order. When no single criterion resolves it, the builder SHALL record the co-canonical sources per REQ-146c.

**REQ-146c — Reconciliation authority (Part c).**
If (a)–(d) produce a tie, all tied sections SHALL be recorded as co-canonical (MEDIUM confidence) and the ambiguity flagged as an `[authority-tie]` defect. The builder SHALL record which criterion resolved each reconciliation in the defect log. The most authoritative section SHALL be treated as canonical; other sources SHALL be LOW confidence. *Acceptance criterion:* A mechanic restated in three sections — one in the core-mechanics chapter, one in a summary table, and one in a supplement — assigns canonical status via criterion (c). With a ruleset whose index points to the summary table, criterion (a) overrides.

**REQ-146d — Reconciliation authority (Part d).**
The builder produces an `[authority-tie]` defect when (a)–(d) all produce a tie. _Check:_ T174.
**REQ-209 — Cross-format consistency.** Before server construction begins, the builder
SHALL sample items from the extraction model and verify that RULESET_MODEL.md and
ruleset_model.json agree on name, source anchor, confidence label, and action
classification for each. A mismatch counts as a discovery defect, recorded in the defect
log with both values, and SHALL be resolved before construction begins. The sample size
and required category span are defined in §6.5.
*Acceptance criterion:* After extraction, RULESET_MODEL.md and ruleset_model.json agree on
all four fields for every sampled item. A single mismatch blocks construction until
resolved.
_Check:_ T252.

**REQ-210a — Extraction categories (Part a).**
The builder SHALL extract ruleset content into seven categories, in dependency order within each chunk. Concepts: named ruleset terms (stats, moves, conditions, statuses). Entities: character types, monsters, NPCs with fields and lifecycle. Tables: lookup tables and generation tables with dice notation. Actions: resolution mechanics, commands, generation — classified per REQ-015. Resolution: the core mechanic (dice notation, stat associations, result bands). Roles: Player and Game Master terms from the ruleset. Guidance: badge-addressed prose, verbatim with attribution and badge scope.

**REQ-210b — Extraction categories (Part b).**
A cross-category reference that cannot resolve against the inventory of earlier extractions within the same chunk SHALL become a MEDIUM-confidence finding in the defect log. The finding carries a deferred-reference annotation. *Acceptance criterion:* A ruleset chunk whose Actions reference a Concept term defined within the same chunk resolves that reference against the Concept inventory. A reference to a Concept term not yet extracted produces a deferred-reference annotation which resolves after cross-chunk resolution. _Check:_ T173.

**REQ-210c — Extraction badge scope (Part c).**
Each extracted Concept, Entity, and info-tool entry SHALL carry a `badge_scope` of `game_master` or `shared`, derived from the role of its source section and defaulting to `shared` when the section carries no role marker. The host treats a `game_master` entry as absent for the Player and Observer badges (REQ-002c1). *Acceptance criterion:* A catalogue entry extracted from a GM-only chapter is absent from a Player-badge lookup and its enumeration, and visible under the Game Master badge. _Check:_ T179.

**REQ-210d — Indexed search badge scope (Part d).**
The search index SHALL carry each entry's declared `badge_scope` and treat an undeclared one as `shared`. `manage_ruleset (action: search)` and a package search tool SHALL drop entries invisible to the active badge. The filter applies before the result limit and before the reported match total, so a query whose every match is invisible returns `[NOT_FOUND]` naming no entry and no count (REQ-002c1, REQ-445). The `ruleset://` entry resource SHALL apply the same test. *Acceptance criterion:* A Player-badge search matching one shared and one `game_master` entry returns the shared entry only with a total of one, the Game Master badge returns both, and a Player-badge read of the GM-only anchor returns `[NOT_FOUND]`. _Check:_ T784.

**REQ-215a — Table content extraction (Part a).**
The builder SHALL extract generation table content from the ruleset and register it as `resolve_mechanic (action: roll)` entries. For each generation table, the builder SHALL produce five fields. A canonical `key` (snake_case slug derived from the source heading). A `dice_expression`. A `ranges` array (min/max/result tuples). A `badge_scope` (derived from source location — tables in GM-only chapters are `game_master`, otherwise `shared`). A `source_anchor` (heading and file path). Table content extraction follows the same confidence labeling and traceability rules as other extraction categories (REQ-011, REQ-010).

**REQ-215b — Table content extraction (Part b).**
The builder SHALL classify each ruleset table as generation or lookup from its first column: a numeric-range first column marks a generation result row, and a name or label column marks a lookup row. §6.3 defines the token patterns that identify a dice-range table.

**REQ-215c — Table content extraction (Part c).**
Each generation table entry SHALL be stored in the ruleset model under `generation_tables` with its full content, and the server SHALL serve it via `resolve_mechanic (action: roll)` at runtime. *Acceptance criterion:* The D&D 5e build extracts at minimum the Short-Term Madness, Long-Term Madness, Indefinite Madness, Reincarnate Race, Wand of Wonder, and Trinkets tables. Each table entry includes dice_expression, ranges with result text, and a source_anchor. `spec_health` reports the count of extracted generation tables. _Check:_ T256.
**REQ-272 — Stock elements catalog.** The builder SHALL record ruleset-derived
reusable templates in DECISIONS.md (4) as a structured catalog — a `stock_elements`
table enumerating character archetypes, monster stat-block libraries, location
templates, lore patterns, and generation tables extracted during Discovery (§6.3).
Each entry carries a key, a description, and the source anchor(s) from which it was
derived. Future builds against the same ruleset target with an unchanged ruleset
content hash (REQ-044) SHALL reference this catalog rather than re-extracting;
changed entries are re-extracted per the delta. The catalog is a normalizations
record, not a runtime surface — it lives in DECISIONS.md only.
_Check:_ T292.

**REQ-102a — Source conversion contract (Part a).**
When the Convert workflow is selected (§6.2), source materials are converted to Markdown per Appendix G. The builder SHALL select a converter satisfying the capability profile in Appendix G.1 and record the selection in DECISIONS.md (2). Conversion fidelity SHALL be verified per Appendix G.2; progressive sampling is the RECOMMENDED verification method: trial page (Phase 1) at ≥70% fidelity gates the batch, content-type expansion (Phase 2) gates at ≥90% per type, and batch conversion (Phase 3) completes the source.

**REQ-102b — Source conversion contract (Part b).**
PDF sources SHALL additionally follow the format-specific protocol (Appendix G.3): column detection, multi-page table reassembly, image-content classification, and OCR fallback. HTML sources SHALL additionally follow the format-specific protocol (Appendix G.4): dynamic content detection, chrome stripping, chrome fingerprinting, pagination, and content-type classification. The builder SHALL run cross-converter verification (Appendix G.6) on the fidelity sample pages. Fidelity results SHALL be reported in the structured format (Appendix G.5). The converter and its version are pinned in DECISIONS.md (2).

**REQ-102c — Source conversion contract (Part c).**
Flagged artifacts receive a disposition in DECISIONS.md (5): `fixed`, `waived`, or `pending`. Conversion fidelity rates appear in `spec_health` (REQ-025). *Acceptance criterion:* A converted PDF produces a fidelity report in `spec_health`; any content type below the Appendix H per-content-type fidelity threshold blocks the batch and records a disposition in DECISIONS.md (5). DECISIONS.md (2) records the selected converter and any cross-converter verification results in DECISIONS.md (5). _Check:_ T93.
**REQ-582 — Action user-goal classification.**
The builder SHALL record, for every extracted action, the user goal it serves — chosen from the Appendix T.3 intent groups or a declared extension group — together with the source anchor that supports the choice. A classification unsupported by its anchor is a discovery defect and SHALL NOT default to a group from the action kind or tool name. The recorded goal SHALL be the declaration source for the action's registered intent group. *Acceptance criterion:* a reference table classifies as lookup from its section, a combat procedure as resolve, and an action whose evidence supports no group fails Discovery naming it. _Check:_ T681.

**REQ-562 — Convert front-matter exclusion.**
When Convert is selected (§6.2), conversion SHALL exclude front matter from Discovery Markdown: title pages, credits, editor/artist lists, printing dates, ISBN/copyright notices, and generated tables of contents. Excluded matter SHALL be recorded in DECISIONS.md (5) and SHALL NOT appear in the index, model, or `concepts`. Exclusion SHALL be bounded to the leading zone before the first chapter boundary (TOC bookmark or first non-front-matter heading), reset per page, and recorded as explicit page/prefix comments; body rules pages with a CREDITS field or heading SHALL be kept. The predicate SHALL live in `scripts/lib/front-matter`. *Acceptance criterion:* a colophon-fronted source yields no index or concept entry citing editor, artist, printing date, or ISBN. _Check:_ T655.

**REQ-585 — Converted-table tool fidelity.**
For a converted source, every table registered as a generation or lookup tool SHALL be verified against its source structure before registration. The package manifest SHALL declare whether its source was converted. A converted package SHALL mark each generation table verified or record its exclusion and reason; an unmarked table is a build defect. A table whose row count, header labels, or column count cannot be verified SHALL NOT be registered as a generation table. *Acceptance criterion:* a converted table matching its source registers; a merged-column table is excluded with a recorded reason; an unmarked generation table in a converted package fails verification naming it. _Check:_ T685.

**REQ-559 — Package model contract.**
A built ruleset package's model SHALL satisfy the model contract before handoff: every `info` tool resolves to a backing model entry; every table entry carries a human `name` (no auto-generated `${file}-${headers}-${rows}` key survives without one); and a `roll` tool's declared `defaultDice` is valid notation and matches any die named in its description. The contract SHALL be enforced by `check-ruleset-model` over the emitted package; duplicate entry names within a collection are advisory only (repeated source headings are legitimate). *Acceptance criterion:* a package whose info tool lacks a backing entry, whose table has only a generated key, or whose `defaultDice` contradicts its description fails the gate; a conformant package passes. _Check:_ T652.

**REQ-225a — Ruleset Wisdom extraction (Part a).**
During Discovery (§6.3), the builder SHALL classify extracted guidance into seven Ruleset Wisdom output modules using the ruleset's own text. Classification is feedback-driven — barren modules SHALL trigger re-reading of the most likely source section. When ruleset-native extraction leaves a module barren, the builder SHALL attempt vendor-content population (§11.2). At least 4 of 7 modules SHALL be populated. Items carry `[ruleset]` or `[vendor]` tag with source anchor and a stable `key` unique within the module, so activation and deactivation address a specific item (REQ-260).

**REQ-225b — Ruleset Wisdom extraction (Part b).**
In ruleset-free mode, all Wisdom modules SHALL be empty. *Acceptance criterion:* A ruleset with GM advice chapters and example-of-play dialogues produces Ruleset Wisdom items in ≥4 of 7 modules with `[ruleset]` tag and source anchors. _Check:_ T301. *Out of scope:* extraction from non-Markdown sources without prior conversion (§6.2 Convert workflow), confidence models beyond the three-tier HIGH/MEDIUM/LOW system, and semantic interpretation of image-only content.
**REQ-354 — Extended narrative extraction.** During Discovery (§6.3), the
builder SHALL extend REQ-225 extraction to include scene pacing, relationship
patterns, countdown/tension clocks, secret/revelation pacing, player signal
conventions, and story journal conventions from ruleset GM advice chapters —
all mapped to `supplementary_guidance`. Items follow REQ-225's confidence
model and tagging. Zero items SHALL NOT mark the module barren. Items SHALL
carry a `component_type` annotation.
*Acceptance criterion:* A ruleset with GM advice chapters produces at least
one `[ruleset]` item in `supplementary_guidance` with a `component_type`
annotation. Without these chapters, output is unchanged from REQ-225 alone.
_Check:_ T405.

**REQ-324 — Constraint override extraction.** During Discovery (§6.3), the
builder SHALL scan for mechanics that explicitly suspend world-model physical
constraints, using the pattern-to-constraint mapping defined in §6.3. Each
discovered override SHALL be classified by constraint type and mechanic source
and registered in RULESET_MODEL.md. Patterns are ruleset-agnostic — zero
overrides is not an error. In ruleset-free mode, the scan SHALL be skipped.
*Acceptance criterion:* A ruleset with Knock, Fly, and Darkvision spells
produces at least three constraint overrides in RULESET_MODEL.md.
_Check:_ T368.

**REQ-452 — Conversion evidence verification.**
The builder SHALL verify conversion evidence before using converted content. DECISIONS.md pins converter/version (2), per-content-type fidelity and Phase-1 gate (6), and artifact dispositions plus cross-converter verification (5). The Convert/Build entry point SHALL emit the Appendix G.5 record with a Phase-1 trial row plus representative content-type rows, separate table structure metric, and a full per-page diagnostics sidecar never compared to thresholds and written even on refusal. Hand-authored records require a justification. Verification SHALL fail when a record, sample row, or threshold is missing, and pass "conversion not selected — waived" when Convert was skipped. *Acceptance criterion:* a missing fidelity record fails until produced or waived. _Check:_ T542.

**REQ-453 — Extraction evidence-map parity.**
The §5.2 coverage map SHALL list every REQ in §5.2. A §5.2 REQ with neither a map row nor an explicit non-harness disposition is a validation error that blocks assembly. *Acceptance criterion:* a §5.2 REQ with no map row and no disposition fails validation; a §5.2 REQ with an explicit disposition row passes. _Check:_ T543.

**REQ-454 — Intended-gap whitelist discipline.**
The implementation-coverage audit SHALL exempt from strict evidence only REQs whose contract the builder, the verifier, or build tooling owes. A whitelisted REQ cited in server source SHALL carry a recorded disposition naming the builder/verifier surface that owes it; otherwise the builder SHALL remove it from the whitelist. *Acceptance criterion:* a whitelisted REQ cited in server source without a disposition fails validation; a builder-side §5.2 whitelisted REQ passes; REQ-067 re-classifies to bucket C once source-cited and its derived tests are exercised. _Check:_ T544.

#### §5.2 REQ coverage map

The following table maps every requirement in §5.2 (Extraction and Confidence)
to the evidence surface that exercises its contract — a spec test, a build-tool
gate, or an explicit builder-side disposition. This table is normative and is
mechanically verified by `scripts/validate.ts`. When a spec revision adds a new
§5.2 REQ, the maintainer SHALL add a row mapping it to an evidence surface.

| REQ | Evidence surface |
|-----|------------------|
| REQ-010 | T15 |
| REQ-011 | T15, T45, T93 |
| REQ-012 | T91 |
| REQ-013 | T25, T32 |
| REQ-014 | T224 |
| REQ-015 | T15 |
| REQ-016 | T26 |
| REQ-017 | builder-side — Discovery output |
| REQ-018 | T15; Discovery checkpoint |
| REQ-099 | builder-side — convergence record |
| REQ-102 | T93 (manual), T542 (harness) |
| REQ-111 | builder-side — Discovery output |
| REQ-146 | T174; builder-side |
| REQ-147 | T181 |
| REQ-153 | T291 |
| REQ-154 | builder-side — handoff record |
| REQ-207 | builder-side — Discovery output |
| REQ-209 | builder-side — Discovery sample |
| REQ-210 | builder-side — Discovery output |
| REQ-212 | builder-side — Discovery output |
| REQ-214 | builder-side — Discovery output |
| REQ-215 | T256 |
| REQ-225 | T301 |
| REQ-270 | builder-side — handoff record |
| REQ-271 | T291 |
| REQ-272 | builder-side — Discovery output |
| REQ-315 | builder-side — indexing record |
| REQ-324 | T371 |
| REQ-354 | T405 |
| REQ-452 | T542 (conversion-evidence checker) |
| REQ-453 | T543 (validated by scripts/validate.ts) |
| REQ-454 | T544 (validated by scripts/validate.ts) |
| REQ-551 | T638 (scripts/check-ruleset-model.ts) |
| REQ-559 | T652 (scripts/check-ruleset-model) |
| REQ-562 | T655 (scripts/lib/front-matter) |
| REQ-582 | T681 |
| REQ-585 | T685 |
| REQ-670 | T825 (scripts/test-convert-tooling.ts) |
| REQ-675 | T830 (scripts/check-ruleset-model.ts, test-ruleset-gates, test-convert-build-pipeline) |
| REQ-676 | T831 (scripts/test-convert-tooling.ts, test-convert-build-pipeline) |

**REQ-670 — Source conversion tooling.**
`convert-source` SHALL provide `probe`, `annotate`, `combine`, `fidelity` per Appendix G. PDF utilities SHALL be checked in order, missing ones exit 1 named; PyMuPDF optional with poppler fallback. `probe`/`annotate` SHALL share table detection, XML column ordering, and bounded front-matter exclusion. `combine --out <combined.md> <label=md>...` SHALL reject bad/duplicate labels and prefix explicit anchors and links per label. `fidelity` SHALL emit sampled G.5 rows and diagnostics with linear-space block-hash order, normalization, table scores, and `--auto-compare`; extraction SHALL cache by source hash, tool version, mode in TMPDIR. Verification SHALL reject unknown flags and validate records under `--strict`. *Acceptance criterion:* T825 covers commands and validation. _Check:_ T825.

**REQ-551 — Extraction structural verification.**
At handoff/installation, `check-ruleset-model` SHALL verify each `source_anchor` resolves to an index id or anchor, each index anchor resolves to a source heading, each `references`/`cross_refs` id closes against the index, and indexed source files have no duplicate anchor IDs (naming anchor and both files). Failures name the entry and anchor/id. With `--source`, anchors resolve via collision-safe `deriveAnchor`; converted packages fail without it; others warn or check source. An excluded converted table passes unregistered and fails if a tool registers it. Checks need no model inference. *Acceptance criterion:* unresolved anchors, open references, duplicate anchors, or registered excluded tables fail named; a converted package without `--source` fails. _Check:_ T638.

**REQ-551a — Extractor divergence flags (Part a).**
WHEN independent verification (REQ-275, REQ-276) re-extracts ruleset content, per-entry divergence between the builder's model and the verifier's model SHALL be recorded as a disposition item rather than silently reconciled. A divergence record SHALL name the entry, the differing fields, and both source anchors. An entry at or above the confidence floor (REQ-011) SHALL NOT be overwritten without the recorded disposition.
*Acceptance criterion:* a re-extraction differing on one field records that entry with both anchors; the builder's value stands until a disposition is recorded. _Check:_ T639.

**REQ-675 — Extraction coverage accounting.**
`check-ruleset-model` SHALL fail duplicate anchor IDs across indexed source files (naming anchor and both files) and print coverage of source/covered anchors, uncovered sample, and table candidates versus represented/excluded tables, with `--json`. `build-ruleset` and `update` SHALL write optional `coverage` (`source_anchors`, `covered`, `percent`, `uncovered_sample`, table counts) on schema-1 `build-jobs.jsonl` lines; `ruleset:check` SHALL print the report. Coverage SHALL be report-only (no failure on zero/low coverage before a measured cutoff) and name counts and sample: `coverage: X of Y source anchors indexed; N uncovered (sample: ...)`. *Acceptance criterion:* T830 passes duplicate failure, coverage report/JSON, build-record coverage, and report-only low coverage. _Check:_ T830.

**REQ-676 — Web source conversion and Build intake.**
`convert-source fetch <url> --out <dir>` SHALL crawl same-origin links within Appendix G.4 limits, skipping `robots.txt`-disallowed or off-origin-redirected URLs, and write a snapshot plus `DECISIONS.web.md` recording G.4 per-page, skip, classification, chrome, license, and attribution data. Fetch/annotate SHALL write ATX Markdown with unique anchors and page comments, recording declared license and attribution without validation or refusal. `web-fidelity` SHALL emit report-only HTML fidelity. `build-ruleset` SHALL accept a URL or snapshot directory, record web provenance in the registry, leave prior state unchanged on failure, and continue the Build workflow. *Acceptance criterion:* T831 covers commands, snapshot, records, intake, failure isolation, and fidelity. _Check:_ T831.

### 5.3 Tools, Resources, and Lookups

**REQ-020a — Tools (Part a).**
The server models behavior as MCP tools using ruleset terminology — never invented names. Infrastructure tools in four immutable categories — World, Novels, Badges & Workflow, Narrative (enumerated in Appendix T) — SHALL always be present. Character creation, condition management, combat, table rolling, and session recap are the minimum ruleset-derived categories; the builder records missing categories as waivers.

**REQ-020b — Tools (Part b).**
Tools whose results depend on indexed ruleset content produce empty or context-only results when the index lacks that content. *Acceptance criterion:* `tools/list` includes at minimum character creation, condition management, combat, table rolling, and session recap tools; a missing category is recorded as a waiver in DECISIONS.md. _Check:_ T3, T5, T32, T33; G2.
**REQ-021 — Tool-surface economy.** A named set of related operations (one per table, one
per move, one per stat) shares a single parameterized tool. The tool surface is determined
by extraction, not by what a builder finds easy to implement. The per-tool justification
list matches the registry.
*Acceptance criterion:* No two tools share identical parameter schemas differing
only by category enum; the per-tool justification list in DECISIONS.md matches the
live `tools/list` registry.
_Check:_ T3, T35.

**REQ-408 — Tool parameter ceiling.**
No advertised tool SHALL expose more parameters than a ceiling recorded at build time in DECISIONS.md; inputs beyond the ceiling move to a refinement or retrieval call. For an action-discriminator tool (REQ-413), the ceiling is evaluated per action — against what a single action requires, not the union of optional fields. The ceiling applies to infrastructure and ruleset-derived tools alike; per-tool and per-action counts SHALL be recoverable from `spec_health`.
*Acceptance criterion:* No tool exceeds the recorded ceiling (per-action for action-discriminator tools); an operation needing more inputs splits into a compact entry call plus a refinement path; `spec_health` reports per-tool and per-action parameter counts. _Check:_ T477.

**REQ-413 — Action-discriminator tool surface.**
When operations share a domain but not a common contract, they SHALL be exposed as one
entry tool with an action discriminator rather than sibling tools. Each action SHALL have
its own sub-REQ. The discriminator SHALL use the ruleset's terms, and each action's
contract SHALL be recoverable from `spec_health`.
Consolidation SHALL NOT alter an output contract. Each action SHALL declare one primary
intent group from Appendix T.3; a tool spanning more than two groups SHALL be split, with
the span measured over extracted user-goal classifications (REQ-582).
*Acceptance criterion:* a domain with distinct operations exposes one entry tool
enumerating them; each action is documented as a sub-REQ; `spec_health`
exposes per-action contracts; a three-group extracted span is split. _Check:_ T486.

**REQ-414 — Schema-surface economy.**
A tool's advertised input schema SHALL prefer the most compact form that carries the same
information and preserves strict server-side validation. Where the builder judges two
forms equivalent, it SHALL substitute example values for nested structural descriptions.
The advertised form SHALL be self-explanatory to a caller without external documentation
and SHALL NOT weaken the input-validation contract of REQ-054. `spec_health` SHALL report
how many advertised inputs use nested structural form. The server SHALL record in
DECISIONS.md every input that remains in non-compact form when a compact form was
available.
*Acceptance criterion:* inputs expressible compactly are advertised so with examples;
validation is unchanged; `spec_health` reports the nested-form count. _Check:_ T487.

**REQ-415 — Summary-first tool catalog.**
Enumeration of the tool catalog SHALL return summary entries by default and expose full
schema and description on a detail request, so a caller pays for full definitions only on
demand. The summary view SHALL expose tier 0 (name, group, one-line purpose), tier 1
(description, parameters), and tier 2 (full schema). It SHALL be derived from the live
registry, not a separately maintained list, preserving REQ-025c. A detail request SHALL
require no intervening state mutation, and `spec_health` SHALL report the active catalog
verbosity.
*Acceptance criterion:* `tools/list` returns summaries by default; a detail request returns
full definitions; counts still match the live registry; `spec_health` reports the
verbosity. _Check:_ T488.

**REQ-022a — Resources (Part a).**
The server provides resources covering ruleset content (with badge filtering). The
resource catalog also includes entities at collection and individual URIs, the audit log,
the roster, and badge-specific guidance (foundations, anti-slop, tone, voice, badge-switch). The
catalog further includes scene state, countdowns, the party roster, and NPCs at collection
and individual URIs. The catalog covers entity personality and voice examples, lore
entries, synthesis modules, and adventure content. Finally, the catalog includes novel
state, rooms and things, and the world map and kind registry. The catalog adds the
knowledge graph, the build specification, and per-tool output pointers.

**REQ-022b — Resources (Part b).**
`resources/templates/list`
advertises entity, roster-record, and output-pointer templates.
`resources/read` returns Markdown with a source header.
*Acceptance criterion:* `resources/list` includes all required URIs;
`resources/templates/list` includes entity, roster, and `output://` templates;
each resource declares a media type and title.
_Check:_ T16, T104.

**REQ-296a — Knowledge-graph resource (Part a).**
THE server SHALL provide a `graph://novel` resource returning the Novel's entity-relationship graph as a structured adjacency list. The resource SHALL include the following sections: (a) `entities` — all Novel entities with their current relationships; (b) `npcs` — all NPCs with relationships, dispositions, and location; and (c) `lore_connections`. The other sections are (d) `secrets` — secret lore entries mapped to the entities that have had them revealed — and (e) `factions` — faction memberships. The resource is badge-filtered: Player badge sees only relationships involving their active entities, `shared`-scope lore, and revealed secrets.

**REQ-296b — Knowledge-graph resource (Part b).**
When no Novel is active, `resources/read` returns `[STATE_CONFLICT]`. `graph://novel` has no briefing presence per §5.10. *Acceptance criterion:* After creating 2 NPCs with a relationship, setting a faction with 1 member NPC, and revealing a secret to entity "hero", `graph://novel` under the GM badge includes entities, NPCs with relationships, lore_connections, secrets, and factions. _Check:_ T341.

**REQ-296c — Knowledge-graph resource (Part c).**
`graph://novel` SHALL accept an optional `projection` query that selects a filtered view. The `political` projection returns factions, memberships, and relationships among factions and NPCs. The `timeline` projection returns entities and relationships ordered by most recent scene or journal timestamps. The `geography` projection returns rooms with located NPCs, things, and exits. An absent or unrecognized projection SHALL return the current adjacency list. Badge filtering SHALL apply unchanged to every projection.
*Acceptance criterion:* a Novel with two factions, a member NPC, and two connected rooms returns distinct political, timeline, and geography views; the Player badge receives filtered projections. _Check:_ T516.

**REQ-426a — MCP Apps UI resource surface (Part a).**
The server SHALL expose interactive HTML views of user-requestable artifacts as UI resources under the `ui://` scheme, per the MCP Apps extension, served with the `text/html;profile=mcp-app` MIME type. Each UI resource SHALL render the same artifact as its `html` catalog format (REQ-425) and SHALL declare no external origins in its UI metadata. *Acceptance criterion:* `resources/list` exposes `ui://` templates for stat-block, codex, lore, and Novel surfaces, each returning `text/html;profile=mcp-app` content matching the artifact's `html` render. _Check:_ T507.

**REQ-426b — Tool-UI linkage (Part b).**
A content tool SHALL reference the UI resource for the artifact it returns through tool-result metadata, so a negotiating host can present the interactive view. *Acceptance criterion:* `manage_character (action: sheet)` output carries metadata pointing to its `ui://` resource. _Check:_ T507.

**REQ-426c — MCP Apps capability negotiation (Part c).**
The server SHALL declare the MCP Apps extension capability during initialization. When a client does not negotiate the extension, `ui://` resources and linkage metadata SHALL be absent and text surfaces SHALL serve unchanged. *Acceptance criterion:* A negotiating client receives `ui://` resources and linkage metadata; a non-negotiating client sees neither and all text output is unchanged. _Check:_ T507, T508.

**REQ-426d — UI resource security (Part d).**
UI resources SHALL be static, self-contained HTML with no external network origins; the server SHALL declare restrictive CSP metadata and SHALL NOT embed credentials. *Acceptance criterion:* every `ui://` resource's UI metadata declares no external origins. _Check:_ T507.

**REQ-023a — Prompts (Part a).**
The server provides prompts covering multi-step workflows, badge briefing, connection introduction (REQ-063), session zero (REQ-078), and Novel setup (REQ-089). Tool-use intent mapping is handled by the `run_command (action: suggest)` tool (REQ-084) rather than a prompt — a dedicated prompt for this function is redundant. The remaining intent-mapping prompt (`run_workflow`) derives its tool associations from the registered tool catalog and the ruleset extraction model's action classifications (REQ-015) — not from hardcoded keyword strings that assume a specific ruleset's terminology.

**REQ-023b — Prompts (Part b).**
Adding a tool, resource, or guidance item updates prompt output without restart. `prompts/get` returns exactly one user-role message. `prompts/list` carries a title on every prompt and a description on every argument. *Acceptance criterion:* Removing a stub tool and restarting removes it from all host prompts; adding a tool updates prompt output without restart; `prompts/list` carries a title on every prompt and a description on every argument. _Check:_ T22, T28, T155.
**REQ-024a — Tool documentation (Part a).**
Every tool carries a `title` field with the ruleset's own term for that action. Annotations match action classification. *Acceptance criterion:* Every tool's `title` field uses the ruleset's own term for that action; a `lookup_weapon` tool under D&D 5e is titled "Weapons" not "lookup_weapon." _Check:_ T3, T35. The `description` field SHALL follow a three-clause structure: a one-line summary of the tool's action (verb + object), a "Use when:" clause naming concrete scenarios that select this tool, and a "Do NOT use when:" clause naming the nearest sibling tool the caller SHALL prefer for similar-sounding requests, or, when no sibling is plausibly confusable, the intra-tool precondition that excludes this tool.

**REQ-024b — Tool documentation (Part b).**
The server truncates descriptions longer than three sentences in `tools/list`; the full text remains available at `resources/read`. *Acceptance criterion:* Every tool's description contains all three clauses; overlapping tools (e.g., `roll_weapon_attack` and `roll_weapon_damage`) name each other in their disambiguation clauses; a verifier can map a natural-language player intent to the correct tool using only the tool descriptions. _Check:_ T3, T49.

**REQ-024c — Tool documentation (Part c).**
A tool `description` carries only information the input schema, output schema, and annotations do not — such as cross-parameter interactions, ranges, or formats — and SHALL NOT restate parameter guidance the schema already carries (REQ-392), such as per-action parameter lists. It SHALL state any cross-parameter interaction, precedence, or default the schema cannot express. The description SHALL fit the budget recorded in DECISIONS.md. The `title` SHALL be a human-readable expansion at least as long as the name. *Acceptance criterion:* every description fits the budget, repeats no schema-carried guidance, states any cross-parameter rule the schema cannot express, and its title is at least as long as its name; a per-action parameter list is a defect. _Check:_ T642.

**REQ-584 — Derived routing text.**
A ruleset-derived tool description SHALL state the user goal recorded for its actions and the source anchor that supports it. Its Use when clause SHALL use the ruleset's own terminology and SHALL derive from the extraction record rather than independent authoring. A description that names no recorded goal, or a goal absent from the extraction record, is a build defect. *Acceptance criterion:* every ruleset-derived tool description names its recorded goal and anchor; a fixture whose description names an unrecorded goal fails naming the tool. _Check:_ T684.

**REQ-427 — Tool parameter semantics.**
Every advertised tool SHALL describe each input parameter in its JSON Schema — its meaning, allowed values, and the default applied when omitted — so a caller can invoke the tool correctly without external documentation. An advertised parameter lacking a description is a definition defect. *Acceptance criterion:* the input schema of every registered tool carries a description on every parameter naming its meaning and, where applicable, its allowed values and default. _Check:_ T509.

**REQ-450 — TDQS-conformant tool definitions.**
Every registered tool, host or ruleset-derived, SHALL meet the TDQS conformance contract of REQ-552. Its description SHALL enumerate every action, declare a mutation-class annotation (read-only, destructive, idempotent, or open-world), disclose side effects (persistence, audit, badge gating, reversibility) for each mutating action, and state the return or error behavior for each action. Parameter guidance belongs to the input schema (REQ-427); the description adds only what the schema cannot express (REQ-024c). *Acceptance criterion:* every registered tool carries an annotation matching its mutation class and a description naming all of its actions with side-effect and return behavior. A mutating action lacking side-effect disclosure is a definition defect. _Check:_ T536.

**REQ-552 — TDQS conformance contract.**
Every registered tool, host or ruleset-derived, SHALL conform to the TDQS standard pinned in Appendix T.2 across its six dimensions, hard gates, and passing tier. Each dimension's proxy SHALL be computed over the live surface, not a maintained copy. `spec_health` SHALL report each tool's proxies, aggregate and minimum, tier, and hard-gate defects. The externally graded score remains authoritative; a proxy SHALL NOT be published as the TDQS score. *Acceptance criterion:* `spec_health` reports each tool's proxies and hard-gate status; every host tool clears the passing tier on the proxy; live and static reports agree; external score is recorded in the committed scoreboard with no host tool below 4.0; no ruleset-derived tool falls below the passing tier. _Check:_ T644, T679, T680, T730.

**REQ-553 — Tool-definition hard gates.**
A tool definition SHALL be defective, independent of its graded dimensions, when its description is absent, restates only its name or title, or contradicts its declared annotations. A description asserting read-only for a mutating tool, or mutation for a read-only tool, is a contradiction. Negated verbs (`writes no`, `persists nothing`), semicolon-separated clauses, listed descriptive compounds (`install location`), and `makes`/`mutates` predicates SHALL be evaluated truthfully, scoping read-only claims to their sentence. A defect SHALL be named in `spec_health` with tool, gate, and remedy and fail the gate. *Acceptance criterion:* the missing, tautological, contradiction, negation, compound, and sentence fixtures fail naming the remedy; a conformant definition passes. _Check:_ T645.

**REQ-559a — Roll-tool default dice.**
A `roll` tool whose input schema exposes an optional `dice` or `notation` parameter SHALL declare a valid `defaultDice` so a replay or caller that omits the parameter still rolls the ruleset's intended die. `check-ruleset-model` SHALL reject a missing `defaultDice` naming the offending tool and the remedy, while a roll tool with a required dice parameter or no dice parameter MAY omit it. *Acceptance criterion:* an optional-dice roll tool without `defaultDice` fails naming its remedy; required-dice and no-dice roll tools pass; the ruleset-free replay confirms the declared default applies. _Check:_ T652.

**REQ-554 — Server tool-surface coherence.**
The host surface SHALL meet four TDQS coherence proxies: disambiguation, naming consistency, tool-count appropriateness, and completeness. Host names SHALL share one `verb_noun` convention, overlaps SHALL be disambiguated or merged, and the count SHALL stay in the DECISIONS.md budget (REQ-429). A mutual `Do NOT use when` pair SHALL carry a recorded axis; the proxy SHALL still count mutual references as overlap. Ruleset tools (REQ-430) SHALL be reported under `ruleset_tool_quality`, never blended into host proxies. `spec_health.tdqs` SHALL report scope `host` and each proxy. *Acceptance criterion:* the four host proxies are reported under `scope: host`; no host name deviates; every mutual pair carries a recorded axis; ruleset tools appear only in `ruleset_tool_quality`. _Check:_ T646.

**REQ-555 — Shadowing-risk report.**
The build SHALL evaluate each registered tool's invocation cost over its required subtree as the TDQS standard defines and SHALL derive the deterministic shadow candidates from those costs using the standard's ratio and absolute-gap rule. A candidate whose purpose genuinely overlaps a cheaper sibling SHALL be reported in `spec_health` as a shadowing risk naming the dearer tool, the cheaper sibling, and both costs. Shadowing risk SHALL be reported beside the coherence score, not folded into it. *Acceptance criterion:* a fixture with an expensive qualified query and a cheap flat lookup reports one shadowing risk naming both tools and their costs; an asymmetric but non-overlapping pair reports none. _Check:_ T647.

**REQ-025a — spec_health (Part a).**
The `spec_health` report — produced by the `session` tool's `health` action — reports build-health metrics derived from live registrations at call time, not from hardcoded numeric literals.

**REQ-025b1 — spec_health (Part b1).**
Confidence scores appear per-file and overall. For builds that converted content, conversion fidelity reports per-content-type rates, the overall rate, the sample set, unresolved ambiguities, and confidence cap counts. The convergence summary covers per-metric iterations, findings, residual gaps, and the per-extraction-category confidence breakdown. Indexed counts cover anchors, concepts, entity types, actions, tables, procedures, guidance items, and synthesis items per module. The remaining categories report pending sections, MUST-action coverage, defect count, ruleset-version status, verification workflow dispositions, and the Novels available on disk.

**REQ-025b2 — spec_health (Part b2).**
`spec_health` also reports prompt health — each registered prompt's presence, length relative to budget, and stale references. The report also includes a gap audit section that compares the current spec version against the build-time version, with tool-catalog, resource-map, prompt-list, and badge-gating comparisons. Cross-reference health reports the total, resolved, unresolved, and unresolved percentage across discovered ruleset cross-references, with regression detection on rebuild. Pattern Buffer scenarios report the passed count, total count, and last-run timestamp. Search index coverage reports total headings, indexed headings, and coverage percentage, with unmapped sections flagged where coverage sits below threshold.

**REQ-025c — spec_health (Part c).**
The Player badge sees only player-filtered metrics. Build-phase-dependent sections (the convergence summary and the gap audit) appear only after the build completes. *Acceptance criterion:* `spec_health` counts match the live registry — adding a tool, resource, or prompt increments the count immediately; counts are derived from arrays at call time, not hardcoded. _Check:_ T15, T22, T93, T105.

**REQ-411 — Stable-metadata caching.**
Rendered content that does not change between calls — tool schemas, prompt scaffolding, and
taxonomy vocabularies — SHALL be cached and served on repeat without recomputation. A
session pays the render cost once. A cached entry SHALL invalidate when its source
registration changes, preserving the live-registration dynamism of REQ-023b and REQ-025. The
cache SHALL never alter tool output or badge filtering. `spec_health` SHALL report cache
coverage.
*Acceptance criterion:* A repeated read of stable metadata returns the cached entry without
recomputation; mutating a registration invalidates the cache and the next read reflects it;
outputs are identical cached or not; `spec_health` reports coverage. _Check:_ T480.

**REQ-587 — Stable catalog prefix.**
Given unchanged registration, badge, and ruleset scope, the serialized default tool catalog SHALL be byte-identical across invocations. `spec_health` SHALL report the catalog's byte length as the cacheable prefix. A catalog whose bytes change without a registration, badge, or ruleset-scope change is a construction defect. *Acceptance criterion:* two invocations with unchanged scope return byte-identical catalogs and report the same prefix length; a registration change alters the prefix and updates the report. _Check:_ T687.

**REQ-588 — Search result budget.**
`manage_ruleset (action: search)` SHALL bound the total context it returns per call and SHALL report the count of results suppressed by that bound. A returned passage exceeding the per-result bound SHALL be truncated with a pointer to its `ruleset://` resource. The bound SHALL be configurable as a non-behavioral presentation setting and reported by `spec_health` with the most recent call's returned and suppressed counts. *Acceptance criterion:* a query exceeding the bound reports the suppressed count; an oversized passage truncates with a resolving resource pointer; the configured bound appears in `spec_health`. _Check:_ T688.

**REQ-606 — Context ledger sections.**
`manage_diagnostics (action: context_report)` SHALL report the §7.9a ledger sections exactly once. Each section reports its class and a token estimate under the pinned estimator (REQ-592); the report carries the active profile, the total, and the stable-prefix hash and ratio (REQ-607). Values derive at call time; an empty section reports zero. Novel-derived sections SHALL be badge-filtered, and the action SHALL NOT mutate state, append an audit entry, or render `badge_briefing`. *Acceptance criterion:* every section appears once, the total equals the sum, and two calls on unchanged state return identical ledgers. _Check:_ T717.

**REQ-607 — Cacheable-prefix hash and ratio.**
`spec_health.tool_surface` SHALL report, in addition to the REQ-587 byte length, a SHA-256 hash of the serialized stable context prefix and `prefix_ratio`, the prefix token estimate divided by the ledger total. Given unchanged registration, badge, and ruleset scope, two calls SHALL return the same hash, and a registration change SHALL alter it. The report SHALL NOT claim a provider cache-hit rate; only the prefix ratio is reported. *Acceptance criterion:* consecutive calls with unchanged scope return the same hash and ratio; a registration change alters the hash; no cache-hit rate field is present. _Check:_ T718.

**REQ-608 — Recall-at-budget probe.**
The REQ-569 surface baseline SHALL also record recall for each profile under that profile's recorded catalog budget (REQ-571), counting an intent as recalled when its expected action is present in the projected listing. The probe SHALL use the same fixed intent set and pinned estimator as the selection baseline, and its results SHALL be recorded with that baseline in DECISIONS.md. A later run SHALL NOT report recall below the recorded value for the same profile. *Acceptance criterion:* each profile reports a recall value and budget; the probe adds no second intent set or estimator; a run below the recorded recall fails. _Check:_ T719.

**REQ-609 — On-demand schema disclosure.**
`manage_context (action: discover, query, detail)` SHALL accept `detail` values `summary` (default) and `schema`. With `detail: schema` and a query it SHALL return each matched tool's live input schema alongside its name and description; the default summary response SHALL be unchanged. The response SHALL be badge-filtered like the summary listing and SHALL require no prior state mutation. An unknown `detail` value, or `schema` without a query, SHALL return `[ERROR] [INVALID_INPUT]`. *Acceptance criterion:* a schema request returns a JSON schema for a matched tool; a default request returns the summary text; both invalid forms refuse. _Check:_ T720.

**REQ-610 — Per-turn budget allocator.**
The context-budget allocator is deterministic. `manage_diagnostics (action: context_report, budget_tokens?)` SHALL report the kept and dropped sections, the packed total, and whether it fits. Required sections (`tool_catalog`, `registered_prompts`) SHALL never drop; optional sections SHALL drop per §7.9a. The allocator SHALL NOT alter any existing bound (REQ-004, REQ-083, REQ-118/135, REQ-239, REQ-588). A non-positive or non-integer budget SHALL return `[ERROR] [INVALID_INPUT]`. *Acceptance criterion:* a tight budget drops `last_tool_output` first and keeps both required sections; the packed total never exceeds the budget unless required sections alone do; an invalid budget refuses. _Check:_ T721.
**REQ-160a — Synthesis health reporting (Part a).**
`spec_health` SHALL report synthesis status with these minimum fields. Field (a), `synthesis_active`, is a boolean indicating whether synthesis state exists. Field (b), `module_counts`, reports the per-module item count for each of the seven output modules (§11.1). Field (c), `stale_count`, counts inactive synthesis items whose `collected_at` exceeds `TTRPG_SYNTHESIS_STALE_DAYS`. Field (d), `activated_count`, counts synthesis items the Game Master has incorporated into active Novel state via Novel-scoped tools (REQ-159). Field (e), `fingerprint`, holds the synthesis fingerprint used for idempotence detection (ruleset content hash plus intake answers).

**REQ-160b — Synthesis health reporting (Part b).**
Stale items SHALL appear with the `[stale]` flag when listed. When synthesis has never been run, `synthesis_active` is false and all count fields are zero. When synthesis is absent (never run or reverted), `module_counts` SHALL include all seven module names — `voice_examples`, `briefing_order`, `lore_templates`, `action_patterns` and `supplementary_guidance`, `adventure_advice`, `narrative_voices` — each with value zero. An absent `module_counts` field or an empty object does not satisfy this contract.

**REQ-160c — Synthesis health reporting (Part c).**
The synthesis health section is visible to all badges — Player and GM alike see whether synthesis is active and how many items are stale, but per-module content is badge-filtered per REQ-080. *Acceptance criterion:* After synthesis, `spec_health` reports `synthesis_active: true`, per-module counts matching the manifest, and a non-empty fingerprint. After `manage_synthesis (action: revert)`, `synthesis_active` is false and all counts are zero. Stale items increment `stale_count` and carry `[stale]` flag. After GM activates a lore template via `manage_lore (action: set)`, `activated_count` increments by one. _Check:_ T195.
**REQ-169a — Audit chain integrity reporting (Part a).**
The `audit_chain` field contains three values. The `valid` value is true while the hash chain remains unbroken from the first entry to the last; it turns false when any entry's hash does not match the computed chain. The `entries` value holds the total count of audit entries. The `first_broken_index` value holds the zero-based index of the first entry whose hash verification fails, and it stays absent while `valid` is true. Chain verification is performed at `spec_health` call time by recomputing every entry's hash from the preceding entry's hash. A Novel with zero audit entries reports `valid: true, entries: 0`.

**REQ-169b — Audit chain integrity reporting (Part b).**
When no Novel is active, the field does not appear. *Acceptance criterion:* A Novel with 5 valid entries reports `audit_chain: { valid: true, entries: 5 }` with `first_broken_index` absent; tampering with entry 2's hash produces `valid: false, first_broken_index: 2`; the field is absent when no Novel is active. _Check:_ T204.
**REQ-138a — Prompt health reporting (Part a).**
`spec_health` SHALL include, for each registered prompt: its name, presence (present/absent), character length, the configured budget from REQ-118, a budget-compliance flag (within/exceeded), and a stale-references list. The stale-references list names tool or resource names appearing in the prompt's rendered text that do not match any name in the live tool registry or resource map. A stale reference is one whose name (matching by exact string or the MCP SDK's registration name) appears in the prompt text but is absent from the live registrations at call time. The absence of any stale references SHALL be reported as an empty list.

**REQ-138b — Prompt health reporting (Part b).**
Prompt health SHALL be present in `spec_health` regardless of build mode. *Acceptance criterion:* `spec_health` reports prompt health for every registered prompt; a prompt whose text names a tool absent from the live registry reports a stale reference on the next `spec_health` call; a prompt whose text names a registered tool reports none. _Check:_ T152.
**REQ-139 — Resource URI completeness reporting.** `spec_health` SHALL report
resource URI presence: for every URI template defined in the REQ-022 resource
catalog, `spec_health` SHALL list the URI, its presence (present/absent), its
registration name if present, and its MIME type. URIs with dynamic segments
(`<id>`, `<key>`, `<slug>`, `<anchor>`, `<type>`) SHALL be listed by their
template form. Counts SHALL be derived from the live resource map at call time.
The report SHALL be absent when the build is not yet complete.
*Acceptance criterion:* `spec_health.resource_uris` lists every REQ-022 URI
with presence; registering a new resource adds an entry immediately; a declared
URI with no live registration reports `absent`, and an uninstalled package's
resources leave the report.
_Check:_ T153.

**REQ-269 — Safety protocol status.** The server SHALL report, through `spec_health`,
a `safety_protocols` object enumerating each safety property (state loss, badge
boundary, data corruption, unrecoverable crash) and its status. Each property carries
a `status` of `online`, `degraded` (one or more non-blocking Pattern Buffer failures
in relevant sub-workflows), or `offline` (blocking failure unresolved). Properties
with no exercising Pattern Buffer sub-workflow SHALL report `unverified`.
Per-safety-property status is recorded in DECISIONS.md (6) alongside the Pattern
Buffer fingerprint.
_Check:_ T289.

**REQ-388a — Holodeck config discovery (Part a).**
The `holodeck_config` field reports coverage of behavioral configuration.

**REQ-388b — Holodeck config discovery (Part b).**
The field SHALL contain the following values. The `behavioral_total` value counts `TTRPG_*` variables annotated `Behavioral` or `Behavioral (mechanical)` in §7.6. The `behavioral_coupled` value counts behavioral variables whose configuration has a §7.7.1a coupling row naming it, of any source archetype. The `natural_language_paths` value maps each `Behavioral` variable to its natural language access path — the `manage_character (action: signal)` signal type or `manage_scene (action: directive)` keywords that control it. The `uncoupled` value lists behavioral variable names lacking a coupling row.

**REQ-388c — Holodeck config discovery (Part c).**
System variables (storage caps, file paths, build parameters, seed values) SHALL be excluded from the behavioral count. The classification of each `TTRPG_*` variable as `Behavioral`, `Behavioral (mechanical)`, or system SHALL be recorded in §7.6 and summarized in DECISIONS.md at build time.

**REQ-388d — Holodeck config discovery (Part d).**
When no Novel is active, `holodeck_config` SHALL report server-level defaults without Novel overrides. *Acceptance criterion:* After a build with `TTRPG_PACING_WINDOW=6` and `TTRPG_NPC_AUTONOMY=off`, `spec_health.holodeck_config` reports `behavioral_coupled: <N>`, `behavioral_total: <M>`, `natural_language_paths` listing each coupled variable's natural language path, and `uncoupled` listing any behavioral variables without a coupling row. _Check:_ T450.
**REQ-105 — Spec resource.** The server provides a `spec://build` resource,
retrievable via `resources/read` and listed in `resources/list`. The resource returns the
full text of the specification that built the server as Markdown, embedded in the
server directory at build time. The resource is GM-filtered: the Game Master badge
sees the full text; Player badge attempts return `[FORBIDDEN]` (per REQ-002). The
embedded copy is a snapshot — it may differ from the current upstream revision. The
embedded copy SHALL be present in the published package.
*Acceptance criterion:* `resources/read` on `spec://build` returns the full
embedded Markdown; Player badge returns `[FORBIDDEN]`; the snapshot content hash
matches DECISIONS.md.
_Check:_ T104.

**REQ-106 — Spec repository URL.** The server records a canonical URL for the
upstream specification repository, recorded in DECISIONS.md at intake. `spec_health`
surfaces it under a `spec_repo_url` field. The `intro` prompt includes the URL as a
pointer for operators who want the latest version. The URL is informational — the
embedded spec copy (REQ-105) is authoritative for the server's build-time contract.
*Acceptance criterion:* `spec_health` output includes `spec_repo_url` matching
the intake value; the `intro` prompt includes the URL; the URL is informational
and identical for both badges.
_Check:_ T105.

**REQ-107a — Version coordination (Part a).**
The server carries its build-time specification version in the build fingerprint, surfaced through `spec_health` under a `spec_version` field. The version is a CalVer date-stamp (YYYY.MM.DD) matching the CHANGELOG entry date at which the specification was last substantively changed. The builder records the spec version in DECISIONS.md §2 Pinned Versions at intake and sets the server's `package.json` version to the same value. The two SHALL agree; a mismatch is a build-time defect that blocks handoff. Publication tooling SHALL verify the version equals the date of the latest substantive CHANGELOG entry before push; a stale version blocks publication. _Check:_ T493.

**REQ-107b — Version coordination (Part b).**
During a spec-driven update (REQ-098), the builder compares the current spec version against the server's recorded version: when the spec version has advanced, the gap audit proceeds; when unchanged, the builder reports the server as current and exits without mutation. The version string is informational — it does not gate runtime behavior beyond reporting. *Acceptance criterion:* `spec_health.spec_version` is a CalVer date-stamp matching DECISIONS.md §2 Pinned Versions; the server's `package.json` version matches both; a gap audit against the same version exits "current" without mutation. _Check:_ T106.
**REQ-187a — Spec content hash computation (Part a).**
The builder SHALL compute the specification content hash at build time from the embedded spec file (`holonovel.md` in the server directory, per §6.4) and record it in the server's build fingerprint. The stored hash SHALL be read from the build fingerprint at runtime — never from a hardcoded literal. A mismatch between the stored hash and the embedded file's current hash at startup SHALL surface as a warning on stderr and in `spec_health`.

**REQ-187b — Spec content hash computation (Part b).**
The hash algorithm SHALL be SHA-256. *Acceptance criterion:* Computing the SHA-256 hash of the embedded spec file produces the value recorded in `state.buildFingerprint.specHash`; modifying the embedded file and restarting produces a drift warning; `spec_health` reports the stored hash alongside a `spec_hash_current` boolean. _Check:_ T226.
**REQ-278 — Build-phase-map staleness detection.** The build-phase-map
(`spec/build-phase-map.md`) SHALL carry a SHA-256 hash of the concatenated,
normalized content of the spec files it references, computed at assembly time
(`npm run assemble`). The builder SHALL compute the hash of the loaded spec
files and compare against the map's recorded hash. A mismatch SHALL be recorded
as a process-compliance finding in DECISIONS.md (6) — the builder proceeds with
the map but records the stale-hash warning with the list of files whose content
differs. The `npm run validate` check SHALL verify the map's hash matches the
current spec file set.
_Check:_ T298.

**REQ-161a — Intake workflow contract (Part a).**
Before any workflow begins, the builder SHALL present the operator with Q0 (workflow selection) and, when two or more workflows are selected, Q1 (pause toggle). After Q0 and Q1, the builder SHALL present all questions relevant to the selected workflows in one batch. Answers SHALL be recorded in DECISIONS.md (1) before any workflow execution begins. A build that begins without recorded answers for all selected-workflow questions fails the process-compliance convergence metric (§6.5). When an operator selects workflows at different times, the builder SHALL re-ask only the new workflow's questions.

**REQ-161b — Intake workflow contract (Part b).**
After recording answers, the builder SHALL confirm back: selected workflows, all answers, and the first workflow to execute. Non-interactive runs SHALL use the defaults enumerated in §6.2. The default for Q0 SHALL be determined by network probing: when the probe succeeds, the default is `build + manage_synthesis (action: run)`; when the probe fails, the default is `build` only; the builder SHALL record the probe result in DECISIONS.md (1). *Acceptance criterion:* A build started without DECISIONS.md (1) intake answers fails the process-compliance metric. A non-interactive run with network detected defaults to `build + manage_synthesis (action: run)`.

**REQ-161c — Intake workflow contract (Part c).**
A run re-selecting an additional workflow re-asks only that workflow's questions. _Check:_ T196.
**REQ-162a — Build-mode profiles (Part a).**
The build SHALL operate in one of two modes, selected at intake via B9. The default `production` mode SHALL run the full quality suite: the assumption audit (REQ-101), per-step audits with auditor pre-flight (§6.5), post-write verification on every file written during construction (§6.5.3), cross-model auditing when available (§6.5.2), and the full Pattern Buffer (§6.6). The `quick-build` mode SHALL narrow the overhead: it skips the assumption audit and the auditor pre-flight, scopes post-write verification to critical files only (DECISIONS.md, MCP client configuration, on-disk Novel state), and accepts same-model audits.

**REQ-162b — Build-mode profiles (Part b).**
The Pattern Buffer SHALL gate both modes — any build that creates or modifies tools MUST pass the Pattern Buffer before marking complete. A quick-build-mode build SHALL record a `quick-build` annotation in DECISIONS.md (6) listing which rituals were skipped. A quick-build-mode build is runnable but not handoff-ready. *Acceptance criterion:* A production build records assumption audit (T89), auditor pre-flight, and cross-model audit results. A quick-build build records a `quick-build` annotation listing skipped rituals and passes the Pattern Buffer.

**REQ-162c — Build-mode profiles (Part c).**
A quick-build build without the annotation fails the process-compliance metric. _Check:_ T197.
**REQ-163a — Client config verification (Part a).**
After writing the MCP client configuration entry, the builder SHALL fetch the target client's documentation for its MCP server config schema (from the B3 answer) and verify every key name in the written entry matches the target's documented conventions. Known schema variants (including `workdir` vs `cwd`, `env` vs `environment`, `args` array placement vs appended to `command`) SHALL be checked. An incorrect key is a client-config defect (F6) and SHALL block the build until remedied.

**REQ-163b — Client config verification (Part b).**
When B7 is `yes`, the builder SHALL write the server entry into the client's config file and immediately verify the server launches via the client's documented invocation: the initialize handshake SHALL succeed with `serverInfo.name` matching the `mcpServers` key. A `server unavailable` error SHALL stop the line. *Acceptance criterion:* A config entry with `workdir` targeting a client expecting `cwd` produces an F6 defect and blocks the build. After correction, the initialize handshake succeeds with matching `serverInfo.name`. _Check:_ H11, T198.
**REQ-164a — Viability pre-check (Part a).**
After G0 structural integrity passes but before chunked discovery begins, the builder SHALL run the viability pre-check defined in §6.2; a ruleset below the mechanical-density threshold SHALL warn the operator, who MAY proceed, select a different source, or abort. The builder SHALL record the pre-check count and operator decision in DECISIONS.md (4).

**REQ-164b — Viability pre-check (Part b).**
Guidance-only sections SHALL be excluded from the mechanical count but SHALL be included in the total-section denominator. *Acceptance criterion:* A ruleset whose mechanical-section share falls below the viability threshold (§6.2) triggers the warning and records the count and the operator's decision in DECISIONS.md (4); a ruleset at or above the threshold proceeds without warning. _Check:_ T199.
**REQ-067a — Help and tool discovery (Part a).**
The server provides tool discovery through the `manage_context (action: discover)` action, listed alongside `manage_ruleset (action: search)`, `respond_decision`, `manage_history (action: undo)`, and `spec_health`. `manage_context (action: discover)` accepts an optional `query` parameter. With no query, it returns: (1) a pointer to the `intro` prompt, (2) a categorized task map — tools grouped by task domain (characters, dice and resolution, combat, lookups, state, adventure) with one-line descriptions, and (3) a pointer to `badge_briefing` for badge-specific guidance. With a query, it searches tool descriptions, prompt summaries, and guidance text and returns the most relevant matches with example invocations.

**REQ-067b — Help and tool discovery (Part b).**
Output is badge-filtered. When a Novel is active, tool listings and query results SHALL be ruleset-filtered — showing only tools whose `ruleset` annotation matches the active Novel's ruleset scope or is `null`. The Game Master may customize the task-map category assignments via a Novel-scoped mapping. A tool reassigned to a user-defined category is removed from its builder-assigned category. The mapping persists with the Novel. Player badge results always reflect builder-assigned categories. The builder-assigned categories SHALL follow the default set by `TTRPG_WORLD_PROMINENCE` (REQ-309).

**REQ-067c — Help and tool discovery (Part c).**
An empty mapping restores builder defaults. *Acceptance criterion:* `manage_context (action: discover)` returns an intro pointer, task-map with one-line descriptions, and a `badge_briefing` pointer; `manage_context (action: discover, query="combat")` returns the most relevant combat tools with example invocations. _Check:_ T62, T118.

**REQ-067d — Task-map intent routing.**
`manage_context (action: discover)` SHALL include, for each task-map category, at least one example intent paired with the tool and action serving it, derived from the live registry and extraction model at call time. The examples SHALL show only tools visible to the caller per REQ-067b and SHALL NOT be a separately maintained list. A query SHALL return the same example form. Examples SHALL render from the schema's `properties` and `required` fields without exposing internals. Each category SHALL name its intent group, and the directory SHALL list every group.
*Acceptance criterion:* discovery returns an example invocation per category reflecting live registrations; adding a tool updates its category example without restart. _Check:_ T636.
**REQ-063a — Connection introduction (Part a).**
The server provides an `intro` prompt, listed first in `prompts/list`. The prompt takes no arguments, is visible to all badges, and serves as a conversation starter — a brief overview of the ruleset, its core mechanic, and concrete next actions a player can take. The tone is engaging and energetic; the anti-slop catalogue (REQ-070, Appendix J) governs GM and Player narration in the story, not server onboarding prompts. The `manage_context (action: discover)` action and `badge_briefing` each point to it. For intent-to-tool mapping, callers are directed to `run_command (action: suggest)` (REQ-084) — no `use_tool` or `lookup_rule` prompt is provided.

**REQ-063b — Connection introduction (Part b).**
When the operator leaves `TTRPG_NOVEL` unset at startup and one or more Novels exist on disk, the `intro` prompt SHALL present the Novels as a browsable library. Each entry shows the Novel's name, description preview (first sentence or first `TTRPG_NOVEL_PREVIEW_CHARS` characters, default 120), session count, last-played date, and synthesis status (Tier 1 activated item count and Tier 2 item count). The prompt ends with: "You have N Novels.

**REQ-063c — Connection introduction (Part c).**
Which would you like to resume, or create a new one?" When no Novels exist, the prompt directs the user to create a Novel, in plain English and without naming the tool, with a plain-English description of what a Novel is. *Acceptance criterion:* `intro` prompt is ≤300 words, opens with the publisher tagline (or a generic server-name identification when the server is ruleset-free), includes a dynamic sourcebook listing from the live index (or a message indicating the server is world-model-only when the server is ruleset-free), and ends with four concrete next actions. _Check:_ T49, T50, T259.
**REQ-078a — Session zero prompt (Part a).**
The server provides a `session_zero` prompt. The prompt takes no arguments, is visible to all badges (unfiltered), and serves as a structured guide surfaced at the start of a new story. The builder SHALL generate the prompt text at build time, drawing on the ruleset model for ruleset terminology, character-creation rules, example-of-play excerpts, and native personality constructs, and drawing on Synthesis `adventure_advice` content when available for genre conventions, narrative-voice profiles, and anti-slop examples. The builder SHALL record those inputs in the machine-readable model so the host composes the prompt from them at invocation time.

**REQ-078b — Session zero prompt (Part b).**
The builder MAY generate narrative prose — tuning option descriptions, example character introductions, plaintext capability examples — using its own language capabilities when the ruleset model supplies the corresponding extracted entries. Missing ruleset content SHALL produce the corresponding section with a plain-English fallback description — this is not a defect. The prompt SHALL be verbose throughout — every section SHALL describe narrative possibilities in plain English without tool names or technical syntax, per Standing Rule 10.

**REQ-078c1 — Session zero prompt (Part c1).**
Sections 1–2 of the eight-section prompt cover two topics. Section (1) is a welcome that explains session zero's purpose as creative alignment and a safety check. Section (1) is also where the GM and player agree on the shape of the story before anyone rolls, and the preferences recorded here feed the GM's narration for the entire story. Section (2) explains each signal. For each of tone, difficulty, pace, focus, and boundary, the prompt gives a plain-English description of what the signal controls narratively, plus three to five named tuning options. Each option carries a paragraph describing what that choice means for the story (scene style, narrative voice, consequences model, and encounter design). The section ends with a plain-English example instruction the player could write.

**REQ-078c2 — Session zero prompt (Part c2).**
Sections 3–4 cover character content. Section (3) gives three example character descriptions at increasing detail. The first is a one-to-two-sentence archetype. The second is a three-paragraph description covering appearance, mannerisms, personality, voice, backstory, and motivation. The third is a media reference naming a known character as shorthand, then elaborating what to emphasise or change. Each example serves as a model for the player's description. Section (4) explains character creation, describing every mechanical choice category the ruleset provides (species/ancestry, class/archetype, background, stat generation, equipment) and what each option means for the character. Section (4) also notes that roster characters are already available for import.

**REQ-078c3 — Session zero prompt (Part c3).**
Sections 5–6 cover the loaded story and narrative capabilities. Section (5) confirms the adventure. The prompt presents the loaded adventure premise, the factions with their starting tensions, the pre-populated NPCs with personality summaries, and the opening scene, along with a plain-English confirmation that the GM can accept or describe what to change. When no adventure loaded, the section guides from-scratch definition instead. Section (6) describes narrative capabilities. The section explains, in plain English, what the GM can do during the story, organized by context (combat, exploration, dialogue, world-building). The section includes plaintext examples written as natural-language instructions the GM would give.

**REQ-078c4 — Session zero prompt (Part c4).**
Sections 7–8 close the prompt. Section (7) is a quick-start guide that summarises what is ready and describes how the first scene begins: the GM sets the opening scene, and the player describes what their character does. Section (8) offers post-session encouragement to refine characters between stories. The section covers personality, voice, dialogue examples referencing favorite media, and mechanical advancement when the ruleset provides it.

**REQ-078d — Session zero prompt (Part d).**
The prompt SHALL use the ruleset's own terminology for mechanical concepts. `session_zero` appears in `prompts/list` after `intro`. The `intro` prompt includes a concrete action to run `session_zero` before play. *Acceptance criterion:* `session_zero` prompt contains all eight sections in order; per-signal explanations include three to five named tuning options with narrative paragraphs; character introductions include three example descriptions at increasing detail; narrative capabilities section uses plain English and plaintext examples with no tool names. _Check:_ T22, T124.
**REQ-057a — Canonical lookup tools (Part a).**
The ruleset defines certain categories as canonical content: equipment, spells, monsters/stat-blocks, conditions, feats, class features, species, and backgrounds. For each such category, a `lookup_<category>` tool accepts the canonical name and documented aliases and returns the full ruleset entry. Unknown names return `[ERROR] [NOT_FOUND]` with valid values enumerated; the tool returns no fabricated entry.

**REQ-057b — Canonical lookup tools (Part b).**
For additional ruleset-unique canonical content — talent trees, abilities, features, or other named resources — `lookup_<feature>` tools follow the same pattern. *Acceptance criterion:* `lookup_spell("fireball")` returns every field the ruleset defines; `lookup_spell("nonexistent")` returns `[NOT_FOUND]` with session-visible valid spell names and a "Did you mean?" hint when applicable. _Check:_ T39.
**REQ-112 — Cross-reference discovery.** When the ruleset text for a canonical entry
names another ruleset section by its heading or anchor, the lookup result includes a
pointer to that section — the section anchor and a one-line description of the
relationship. The pointer is a reference, not a recursive expansion. When the ruleset
text contains no cross-references, no pointers appear.
*Acceptance criterion:* When the ruleset entry for "Fireball" references "Saving
Throws" by heading, the lookup result includes a pointer to that section with
anchor and relationship context.
_Check:_ T115.

**REQ-058 — Tool-result fidelity.** The builder SHALL NOT patch around missing, thin, or
incomplete extraction: no fabricated entries, no result padding, no hiding of thin content.
Canonical lookups use the loaded index or model, never the original Markdown files after
startup indexing. No option is ever pre-selected in a `[NEED_INPUT]` workflow — decisions
require an explicit `respond_decision`. Tool error messages SHALL be readable in a chat interface.
*Acceptance criterion:* A `[NOT_FOUND]` lookup returns no fabricated data; a
`[NEED_INPUT]` decision has no pre-selected option; no tool reads ruleset Markdown
files after startup indexing.
_Check:_ T41, T42.

**REQ-110 — Tool surface consolidation.** When two or more tools in the registry share
an identical input shape and output contract — differing only in the ruleset category
they operate on — they are exposed as a single parameterized tool. The builder determines
which categories share a retrieval pattern from the ruleset extraction model. REQ-110 does not override ruleset-derived naming conventions (§7.4) — the shared
tool's name and parameters derive from the ruleset's own terminology.
*Acceptance criterion:* Two lookup tools differing only in category parameter are
consolidated into one parameterized tool whose parameter description documents
valid categories.
_Check:_ T113.

**REQ-059a — Parameter canon validation (Part a).**
(parameters whose legal values are a finite set derived from the ruleset's own catalogue — skill names, spell names, equipment names, condition names, and analogous ruleset-defined categories) SHALL validate against the ruleset index at call time. An unknown value returns `[ERROR] [NOT_FOUND]` with session-visible valid values enumerated (per REQ-002). A valid value returns `[OK]`. For dice-resolution tools, the `[OK]` response includes transparent dice results (per REQ-003).

**REQ-059b — Parameter canon validation (Part b).**
When a bounded-domain value set includes entries extracted at LOW confidence (per REQ-011), the catalogue remains available for validation. A caller who passes a LOW-confidence value receives `[OK]`. `spec_health` SHALL still report a `[LOW_CONFIDENCE_CATALOGUE]` finding naming the parameter and the affected entries.

**REQ-059c — Parameter canon validation (Part c).**
The builder SHALL record the finding in DECISIONS.md (5). *Acceptance criterion:* Passing an unknown skill name to a bounded-domain skill-check tool returns `[ERROR] [NOT_FOUND]` with valid skill names enumerated; passing a known skill name returns `[OK]` with results from the ruleset's resolution model. _Check:_ T39, T39a.
**REQ-182a — Bounded-domain parameter documentation (Part a).**
DECISIONS.md (5) lists every tool parameter whose legal values form a bounded domain. For each such parameter, the builder records the tool name, the parameter name, the ruleset source section that supplies the valid-value set, and the extraction confidence of that source (per REQ-011). A parameter whose valid-value set spans multiple ruleset sections SHALL list every contributing section.

**REQ-182b — Bounded-domain parameter documentation (Part b).**
This mapping enables independent verification of parameter canon validation (REQ-059). A verifier does not need to parse the builder's internal model. *Acceptance criterion:* DECISIONS.md (5) lists every bounded-domain tool parameter with its source section; a verifier can use this mapping to test REQ-059 compliance for every listed parameter. _Check:_ T39, T39a.
**REQ-183a — Live-index-derived error enumerations (Part a).**
`[NOT_FOUND]` and `[INVALID_INPUT]` error enumerations for bounded-domain parameters SHALL derive from the ruleset index at call time, not from hardcoded literals. Badge filtering applies to the enumeration (per REQ-002c). REQ-183 enforces the §6.5 builder rule, which permits hardcoded arrays only for ability abbreviations and persona roles.

**REQ-183b — Live-index-derived error enumerations (Part b).**
Tool implementations that enumerate valid values from a static list rather than the live index SHALL be flagged in DECISIONS.md (5) as a convergence violation. *Acceptance criterion:* Adding a new skill entry to the ruleset source, rebuilding, and calling a skill-check tool with the new skill name returns `[OK]`; removing a skill entry and rebuilding produces `[NOT_FOUND]` for the removed skill. Both enumerations reflect the live state — no hardcoded skill list produces stale values. _Check:_ T39b.
**REQ-323a — command resolve action (Part a).**
THE server SHALL register a `run_command (action: resolve)` tool that resolves a natural-language spatial intent against the world model without mutating state. Resolution proceeds in three phases: constraint check, override check, and scene composition. Return values are defined in Appendix O. The tool is callable by the AI narrator and Game Master/ Observer badges. Player badge calls SHALL return `[FORBIDDEN]`. When the world model is unpopulated, `run_command (action: resolve)` SHALL return `status: "no_world_model"`. *Acceptance criterion:* `run_command (action: resolve, "go north")` against a populated map with a north exit returns `resolved` with destination room context.

**REQ-323b — command resolve action (Part b).**
Against a wall returns `blocked` with the constraint named. Player badge returns `[FORBIDDEN]`. _Check:_ T367. *Out of scope:* real-time collaboration tools and tools that modify the ruleset source. Server-to-client notifications are governed by REQ-433.

**REQ-567 — Tool surface declaration.**
Every registered host tool and action SHALL declare exactly one primary intent group, loop phase, entry status, mutation class, ruleset scope, preconditions, and successor from the Appendix T.3 vocabularies; a declaration that is missing, duplicated, or names an unknown term is a registration defect. The committed registry SHALL be the single source of truth from which advertised metadata is generated, and a missing or duplicated entry SHALL fail the build. The one-entry-per-group rule binds host actions; the under-two merge rule binds host proxies only. *Acceptance criterion:* every registered action resolves to exactly one registry entry, and a fixture with an ungrouped, duplicated, or unknown-term action fails the build naming the tool and action. _Check:_ T660.

**REQ-568 — Surface conformance report.**
`spec_health.tool_surface` SHALL report group coverage, orphan actions, entry-point uniqueness, per-group balance, workflow call counts, the measured catalog size per profile, and the active profile, derived from the live registry at call time. A reported value SHALL NOT be a maintained literal. *Acceptance criterion:* the report derives from the registry and live registrations on each call; a fixture with an orphan action and a duplicated entry declaration reports both. _Check:_ T661.

**REQ-583 — Selection telemetry.**
`spec_health` SHALL report per-ruleset observed selection signals accumulated since startup: projection refusals, undeclared cross-group calls, unrecognized tool names, and discovery-to-call conversions. Each signal SHALL derive from audited runtime events and SHALL NOT require outbound inference. The report SHALL give totals and per-signal counts and SHALL be absent when no package is loaded. *Acceptance criterion:* a fixture that triggers a projection refusal, an undeclared cross-group call, and an unknown tool name reports each count under its ruleset; a host with no package reports no selection section. _Check:_ T683.

**REQ-569 — Surface baseline evaluation.**
The build SHALL provide a reproducible baseline over a fixed intent set that reports expected-action selection precision, wrong-selection count, tool calls per intent, and catalog size under the pinned estimator for the full surface. The intent set SHALL include ambiguous and near-miss intents. The baseline SHALL be recorded in DECISIONS.md and consumed by the projected-surface comparison. A proxy that reports only tool visibility or call cost does not satisfy this requirement. *Acceptance criterion:* the baseline reports all four metrics over at least thirty fixed intents, a fixture selecting a sibling action is counted as a wrong selection, and changing the intent set or estimator without a recorded re-baseline fails. _Check:_ T662, T682.

**REQ-570 — Projected catalog.**
`tools/list` SHALL accept a group selection. Under the `small` profile the default listing SHALL be the active phase's entry tools plus the five always-visible globals; under `full` and `standard` it SHALL be the complete surface. Group selection SHALL preserve stable ordering, SHALL NOT require a prior state mutation, and SHALL return `[ERROR] [INVALID_INPUT]` for an unknown group. *Acceptance criterion:* a small default listing returns the active group's entry tools plus the globals; a standard listing returns every canonical tool; a group selection returns that group plus the globals; an unknown group returns `[INVALID_INPUT]`. _Check:_ T663, T676, T677.

**REQ-571 — Catalog budgets.**
The build SHALL record a catalog-size budget for each surface profile and SHALL fail when the measured projection exceeds it under the pinned estimator. The standard budget SHALL NOT exceed the O.12 standard ratio of the full-surface baseline recorded by REQ-569; the small budget SHALL NOT exceed the O.12 small ratio. `spec_health` SHALL report each profile's measured value, its budget, the context-ledger total, the stable-prefix hash, the prefix ratio (REQ-606, REQ-607), and the active profile. *Acceptance criterion:* a fixture over budget fails the gate naming the profile and measured value; the recorded standard and small baselines satisfy their ratios. _Check:_ T664, T678.

**REQ-572 — Group directory.**
The server SHALL expose a group directory as a resource and through `manage_context (action: discover)`, listing each group's purpose, entry action, members, prerequisites, and successor group. The directory SHALL be derived from the live registry and badge-filtered. *Acceptance criterion:* every declared group appears once with a resolvable entry action; a badge change filters the directory. _Check:_ T665.

**REQ-580 — Surface profile precedence.**
The server SHALL accept a surface-profile setting of full, standard, or small governing catalog projection only; guidance remains governed by `TTRPG_GUIDANCE_PROFILE`. `full` SHALL return the complete detailed surface; `standard` SHALL return the complete surface with output-schema presence markers; `small` SHALL return the active group's entry tools plus globals as a one-line summary. The default is `full`. When both are set, the surface profile SHALL determine the catalog and the guidance profile SHALL determine orientation and verbosity. It is behavioral in §7.6 and coupled per §7.7.1a. *Acceptance criterion:* standard lists every canonical tool; small returns a summary subset; the guidance profile never changes the catalog. _Check:_ T673, T676, T677.

**REQ-573 — Precondition enforcement.**
A mutating action whose declared precondition is unmet SHALL NOT execute and SHALL return `[ERROR] [STATE_CONFLICT]` with a structured next step naming the required tool and action. The refusal SHALL be auditable and SHALL NOT disclose state the caller's badge cannot access. *Acceptance criterion:* advancing combat before init refuses with a next step naming init; a Player-badge refusal omits GM-only state. _Check:_ T666.

**REQ-575 — Cross-group edges.**
Under the `small` profile, an action MAY declare named cross-group edges; a call from outside the active projection SHALL succeed only when an edge from the active group to the called group is declared, or the called action is an entry action or belongs to a cross-cutting group. An undeclared out-of-group call SHALL refuse with a next step naming the group to activate. `full` and `standard` are call-complete and SHALL NOT refuse a cross-group call. *Acceptance criterion:* a declared resolve-to-narrate edge succeeds under small; an undeclared lookup call from resolve succeeds because lookup is cross-cutting; an undeclared referee call from explore refuses under small and succeeds under standard. _Check:_ T668, T676.

**REQ-576 — Audited override.**
Only the Editor badge SHALL bypass a precondition or projection refusal, and every bypass SHALL be audited, surfaced in `spec_health`, and SHALL NOT alter the refusal contract for Player or Game Master badges. *Acceptance criterion:* an Editor bypass succeeds and records an audit entry; the same call under Player refuses. _Check:_ T669.

**REQ-578 — Generated surface conformance.**
A ruleset-derived tool SHALL declare group, phases, and mutation_class; the host SHALL derive entry:false, ruleset:slug, and empty preconditions, successors, and edges and reject non-default explicit values. The declared group SHALL match the user goal recorded during extraction. Package extension groups are out of scope (host-only for now); packages may hold groups below two tools, while the emitter refuses a missing, unknown, or over-ten group and the host flags a non-conformant installed package in `spec_health` without blocking loading. *Acceptance criterion:* an ungrouped or over-ten generated action fails `build-ruleset` naming it; a group mismatching its recorded goal fails naming both; a conformant package emits; a flagged installed package loads. _Check:_ T671.

**REQ-673 — Package surface declarations.**
A ruleset tool SHALL declare `group`, `phases`, and `mutation_class` (`read` for lookup/search/info/roll/table, `write` for create). The host SHALL derive `entry:false`, `ruleset:slug`, and empty preconditions, successors, and edges, and SHALL reject non-default explicit values. The package gate SHALL refuse any group over ten tools; the host SHALL flag an installed over-ten or missing-field package in `spec_health` without blocking loading. A legacy package missing `mutation_class` SHALL still load and be flagged. *Acceptance criterion:* over-ten and missing-field packages fail the gate naming the tool; an installed legacy package loads and is flagged. _Check:_ T828.

**REQ-674 — Ruleset index search ranking.**
Index search SHALL rank deterministically with BM25-style scoring over lowercase Unicode tokens stripped of punctuation and possessives, a fixed stopword list, fixed field weights (`id` 3.0, `anchor` 2.5, `category` 1.0, `content` 1.0), a 6.0 phrase bonus, query-term coverage, and tie-breaking by id then anchor. Host `manage_ruleset (action: search)` and package `search_rules` SHALL share the ranking with badge filtering before limit and total, compact JSON hits, and one-pass totals. The shipped default SHALL be local, no external index; no match returns package `[NOT_FOUND]` and the host ok-envelope no-results message. *Acceptance criterion:* T829 passes golden, punctuation, determinism, badge-scope, and compact-output cases, naming query and expected entry on failure. _Check:_ T829.

**REQ-581 — Split-tool compatibility.**
A tool renamed, split, or consolidated SHALL remain callable under its prior name for one minor version. The alias SHALL be omitted from `tools/list`, filtered like its replacement, and advertised with it in `spec_health` and the group directory. The replacement SHALL NOT be deprecated. Compatibility declarations are excluded from the tool budget, group-span limit, and entry uniqueness. A retired alias SHALL return `[NOT_FOUND]` naming its replacement until its tombstone is removed. `spec_health` SHALL report canonical, compatibility, and retired counts. *Acceptance criterion:* the prior name succeeds while `tools/list` omits it; both surfaces name the replacement; canonical counts exclude aliases; a retired alias names its replacement. _Check:_ T674, T675.

**REQ-579 — Legacy package rebuild.**
A package installed before the surface contract SHALL be rebuilt through its committed emitter before it is loadable; a package without a committed emitter SHALL be recorded deferred with its reason. The Update workflow SHALL report every stale package and its rebuild or deferral outcome. *Acceptance criterion:* a pre-contract package is reported for rebuild; a rebuilt package loads with declarations; a no-emitter package is deferred with its reason. _Check:_ T672.

**REQ-579a — Format-only package re-emit.**
A package whose rebuild source or emitter is unavailable SHALL be re-emitted from its installed package files at the host's current package format when the re-emission passes the package gates (REQ-430, REQ-559, REQ-560) and preserves the package's rules content. A package whose re-emission fails SHALL be recorded deferred with its reason and named in the startup notice (REQ-652).

**REQ-577 — Composite session and turn actions.**
The server SHALL expose deterministic composite actions for session open, turn resolution, and session close that bundle the constituent tool calls and return one result. A composite that mutates state SHALL be audited as one workflow and SHALL NOT exceed the parameter ceiling. *Acceptance criterion:* `open_session` resumes, sets the badge, and returns a recap in one result; `take_turn` returns a resolution, suggestions, and a handle; `close_session` returns a recap and saved context. _Check:_ T670.

**REQ-574 — Turn handles.**
The server SHALL mint a turn handle when a composite turn is resolved and SHALL require that handle on the story-record action, consuming it on success. An absent, unknown, or already-consumed handle SHALL refuse with `[STATE_CONFLICT]` and a next step naming the turn action. An unconsumed handle SHALL be reported as `[unrecorded-turn]` in the recap and at close while the process is alive, and SHALL NOT survive a restart. *Acceptance criterion:* `take_turn` returns a handle; recording with it succeeds once; replaying the same handle refuses; recording without a handle refuses; a taken-but-unrecorded turn is reported at close. _Check:_ T667.

**REQ-669 — Output language.**
The server SHALL read `TTRPG_LANGUAGE` from the existing environment configuration, defaulting to `en-US`. A valid BCP 47 tag SHALL select the active output language, and an invalid tag SHALL fall back to `en-US` with one stderr warning. The active language SHALL be reported as `spec_health.language`. A language directive SHALL be appended to narrative and prompt surfaces only for a non-default language, and built-in tool text, parser keywords, and diagnostics SHALL remain English. *Acceptance criterion:* the default reports `en-US` and leaves prompt output unchanged; a non-default tag reports itself and appends the directive to `badge_briefing`, `narrate`, and `intro`; an invalid tag falls back with one warning. _Check:_ T819.

### 5.4 Decision workflows

**REQ-056 — Advancement workflow.** If the ruleset defines character advancement (leveling,
class progression, feat acquisition), it is modeled as a server-side workflow — a sequential
queue of `[NEED_INPUT]` decisions drained from the open choices the ruleset defines. The
builder discovers the decisions from the ruleset's own progression tables and rules.
Successful advancement is a snapshot point and an undo target. Validate every mechanical
choice against the ruleset's own progression tables.
*Acceptance criterion:* Leveling a character from 1 to 2 produces a `[NEED_INPUT]`
for each open choice the ruleset defines; undo after advancement restores pre-level
state.
_Check:_ T38; T32 where applicable.

**REQ-042a — Workflow decisions (Part a).**
Multi-step procedures (character creation, advancement) that raise `[NEED_INPUT]` are completed by `respond_decision(decision, option)`. The `decision` value matches the question text from the preceding `[NEED_INPUT]` after canonicalization: leading/trailing whitespace stripped, internal whitespace collapsed to single spaces. The server SHALL accept a `decision` value that differs from the emitted text only in whitespace — an exact-match requirement is brittle under LLM-mediated tool calls. A `decision` that differs in non-whitespace characters returns `[ERROR] [NOT_FOUND]` with the canonical text.

**REQ-042b — Workflow decisions (Part b).**
Each decision enumerates options — limited to at most 25 entries, derived from the ruleset index, with empty-string and "cancel" always available. An unrecognized decision or option returns `[ERROR] [NOT_FOUND]` with valid values. `respond_decision(cancel)` SHALL restore the pre-workflow snapshot (persisted per REQ-055). Restoration SHALL overwrite all Novel-tier fields with the snapshot values, clear the pending workflow state, and reset the staleness counter. The restored state SHALL be audited with a workflow-cancellation entry recording the decision text and the pre-workflow snapshot timestamp.

**REQ-042c — Workflow decisions (Part c).**
After restoration, all blocked tools (`manage_history`, `set_badge`) are callable. Cancel restoration works after a server restart — the persisted snapshot covers the full pre-workflow Novel state. A workflow begins when a tool returns `[NEED_INPUT]` and ends when `respond_decision` successfully drains the decision. Only one workflow may be pending per Novel at a time — a tool that raises `[NEED_INPUT]` while a workflow is already pending returns `[ERROR] [STATE_CONFLICT]` identifying the pending decision.

**REQ-042d — Workflow decisions (Part d).**
The server SHALL be able to determine whether a workflow is pending, such that tools blocked during pending workflows (`manage_history`, `set_badge`) can query the pending state without ambiguity. Pending workflow state survives server restarts — after restart the `[NEED_INPUT]` remains open and the server returns the same decision prompt on the next query. The Novel's pre- workflow snapshot is persisted alongside the pending decision so that `respond_decision(cancel)` restores the correct pre-workflow state even after a restart.

**REQ-042e — Workflow decisions (Part e).**
Pending workflow state belongs to the Novel tier: it persists with the Novel to disk and survives process restarts alongside all other Novel property groups. After a restart, `respond_decision(cancel)` SHALL restore the correct pre-workflow snapshot, and `respond_decision` with a valid option SHALL drain the same decision that remained open before the restart.

**REQ-042f — Workflow decisions (Part f).**
Session-tier fields (connection-scoped transient state) are re-initialized from the Novel's persisted values on resume. The active entity is Novel-scoped (REQ-030) and persists with the Novel. *Acceptance criterion:* `respond_decision("cancel")` restores pre-workflow state; a second `manage_character (action: create)` during a pending step-by-step workflow returns `[STATE_CONFLICT]`; the pending decision survives server restart. _Check:_ T32, T138, T157; G2; S22.

**REQ-042g — Ruleset-declared creation workflows.**
A package MAY declare a creation workflow per creation tool under its model's
`creation` key: an entity name, ordered steps, and optional static starting stats.
Each step carries a stable id, a question, and options pairing a kebab-cased value,
a label, and an optional stat grant. The host SHALL register each as a `create` kind
tool, raise the first step as `[NEED_INPUT]` whose `Decision:` equals the step id, and
drain later steps through `respond_decision` (REQ-042a to REQ-042f), merging grants
into the roster entry the final response creates. Creation requires an active Novel.
*Acceptance criterion:* a declared chain yields a roster entry with merged grants and
static stats; cancel leaves none; no active Novel returns `[STATE_CONFLICT]`.
_Check:_ T801.

**REQ-042h — Ruleset-declared creation details.**
A declaration carries an optional `id_prefix` used for the roster id (`hero` → `hero_01`); absent, the host uses the tool name after `create_`, then `character`. Grants merge in step order, later keys overwrite earlier ones, and static stats overlay the result. A label-only option persists its label under the title-cased step id in the roster entry's stats. With an active Novel the entry is written to the global roster and audited in that Novel; `manage_character (action: import)` places it in the Novel. The host SHALL refuse a declaration with duplicate step ids, no steps, or an option lacking a value or label, returning `[ERROR] [UNIMPLEMENTED]` naming the tool. _Check:_ T801.

**REQ-190 — Respond drain result.** WHEN `respond_decision(decision, option)` drains a
pending workflow decision, THE system SHALL return `[OK]` with the decision
text, the selected option, and the resulting state change (if any) in a
single response. A drained workflow SHALL clear the `pending_workflow` field
on the Novel, restoring the blocked tools (`manage_history`, `set_badge`) to callable
state. The drain is atomic — a partial drain where the workflow is cleared
but the state change is not applied is a defect.
*Acceptance criterion:* After `respond_decision("stat-array", "grit-forward")` drains
a character creation step, `manage_history (action: undo)` is callable,
`pending_workflow` is null, and the next
`manage_character (action: create)` call starts a fresh workflow.
_Check:_ T138.

**REQ-548d — Machine-readable decision options.**
WHEN a pending workflow decision presents enumerable options, THE response SHALL carry a machine-readable option set pairing each canonical option value with its display label per REQ-191, alongside the text option list. The structured option set SHALL be badge-filtered and SHALL NOT pre-select an option (REQ-058). When the connected client advertises the MCP elicitation capability and the decision awaits the operator rather than the AI narrator, the server MAY request the choice through elicitation while preserving `respond_decision` as the fallback.
*Acceptance criterion:* a `[NEED_INPUT]` decision returns a structured option set matching its text options; a non-eliciting client drains the decision through respond_decision. _Check:_ T635.

**REQ-191 — Option display-label pairs.** Every option in a `[NEED_INPUT]`
decision SHALL be presented as a display-label pair: a kebab-cased option
value and a human-readable label. The `option` parameter passed to `respond_decision`
is the kebab-cased value. Labels are ruleset-derived (e.g., class names,
equipment names) and SHALL NOT exceed 60 characters. The display-label
mapping SHALL be stable within a ruleset version — the same option value
always maps to the same label. `cancel` is always last with label "Cancel".
*Acceptance criterion:* A `[NEED_INPUT]` for skill selection renders as
`acrobatics (Acrobatics), arcana (Arcana), ...` and `respond_decision("arcana")`
matches the kebab-cased value.
_Check:_ T32.

**REQ-192 — Batch-respond collision.** WHEN two `respond_decision` calls arrive for
the same pending workflow (e.g., from concurrent connections), the first
call drains the decision and the second SHALL return `[ERROR] [STATE_CONFLICT]`
identifying the workflow as already drained. The server SHALL
NOT apply the same decision twice or leave the Novel in an inconsistent state
where the workflow appears both drained and pending.
*Acceptance criterion:* Two concurrent `respond_decision` calls to the same decision —
first succeeds, second returns `[STATE_CONFLICT]` with "no pending workflow".
_Check:_ S22.

**REQ-193a — Pending workflow staleness detection (Part a).**
THE server SHALL track a staleness counter for open pending workflows, incremented on each new connection to the Novel. When the counter reaches 3 or more connections without drainage, `spec_health` SHALL include a `pending_workflow_warning` object containing the decision text and connection count. The warning signals that a workflow has been abandoned across multiple sessions — an operator can drain or cancel it. Staleness tracking is informational only; it does not auto-cancel or auto-drain.

**REQ-193b — Pending workflow staleness detection (Part b).**
See also REQ-224. *Acceptance criterion:* Start a character creation workflow, restart the server (connection 1), connect twice more (connections 2, 3) — on the third connection, `spec_health` includes `pending_workflow_warning`. _Check:_ T494.
**REQ-104a — Character creation workflow (Part a).**
`manage_character (action: create)` offers step-by-step (called without parameters) and quick-create (called with every creation parameter the ruleset's model marks required). Step-by-step produces sequential `[NEED_INPUT]` decisions covering every mandatory creation step the ruleset defines; quick-create creates the character in a single call. Both modes produce a complete entity with every ruleset-defined derived statistic and no ruleset-defined starting field zeroed out.

**REQ-104b — Character creation workflow (Part b).**
In step-by-step mode, when the ruleset defines ability scores as a mandatory step, the builder SHALL present each ability score for player assignment — the player chooses which rolled or array value maps to which ability. The builder SHALL NOT auto-assign ability scores without a `[NEED_INPUT]` decision presenting the assignment as a choice. In quick-create mode, the builder MAY auto-assign using a documented heuristic recorded in RULESET_MODEL.md. When the ruleset's stat generation uses a rolled method, `manage_character (action: create)` SHALL accept an optional seed parameter per REQ-050.

**REQ-104c — Character creation workflow (Part c).**
The seed applies an isolated draw (REQ-050) — stat generation does not advance the session PRNG position. Creation without an active Novel returns `[STATE_CONFLICT]`. `cancel` restores the pre-workflow snapshot. *Acceptance criterion:* `manage_character (action: create)` without parameters starts step-by-step mode; `manage_character (action: create, name="X", species="Y", ...)` creates in one call; both modes require an active Novel or return `[STATE_CONFLICT]`. _Check:_ T32; T47; T103; G2.
**REQ-181a — Character creation output surface (Part a).**
`manage_character (action: create)` SHALL return, in its final `[OK]` or `[NEED_INPUT]` completion response, the character's identity fields and every derived statistic the ruleset defines. The tool presents each statistic under the label the ruleset declares. *Acceptance criterion:* A `manage_character (action: create)` quick-mode call returns the ruleset's derived statistics with their declared labels — not a bare confirmation; a step-by-step creation's final response includes all derived statistics computed so far. _Check:_ T47.

**REQ-181b — Character creation output surface (Part b).**
The output SHALL distinguish inputs (player-provided values) from derived statistics (computed from inputs and ruleset tables). *Acceptance criterion:* A `manage_character (action: create)` quick-mode call returning `[OK]` includes the ruleset's derived statistics alongside the player's inputs — not just a confirmation message. A step-by-step creation's final `[NEED_INPUT]` response includes all derived statistics computed so far. _Check:_ T47.
**REQ-151a — Creation step enumeration (Part a).**
The builder SHALL enumerate every mandatory creation step the ruleset defines in RULESET_MODEL.md under `character_creation.steps`, in the order the ruleset prescribes. In step-by-step mode, each step that requires a player choice SHALL produce one `[NEED_INPUT]` decision — no step produces more than one decision, and no decision covers more than one step.

**REQ-151b — Creation step enumeration (Part b).**
Steps the server resolves without player input (derived statistics, HP calculation, proficiency assignment) SHALL NOT produce `[NEED_INPUT]` decisions. The server SHALL report these steps in the creation result alongside the player-chosen values. *Acceptance criterion:* RULESET_MODEL.md enumerates every mandatory step; `manage_character (action: create)` without params produces exactly one `[NEED_INPUT]` per choice step, never bundling steps. _Check:_ T32.
**REQ-152a — Starting equipment assignment (Part a).**
When the ruleset defines starting equipment per class, background, or similar creation choice, the builder SHALL assign that equipment to the created entity. The entity's state representation SHALL include an `equipment` field listing each assigned item by name, quantity, and ruleset source. If the ruleset presents equipment choices (e.g., "choose weapon A or weapon B"), the builder SHALL present each choice as a `[NEED_INPUT]` decision in step-by-step mode. In quick mode, the builder SHALL select the first listed option and record the selection in the creation result.

**REQ-152b — Starting equipment assignment (Part b).**
When the ruleset defines no starting equipment, the `equipment` field SHALL be absent — the builder SHALL NOT fabricate equipment. *Acceptance criterion:* A character created under D&D 5e SRD carries class and background starting equipment by name. _Check:_ T32, G2. *Out of scope:* branching narrative trees, puzzle-solving workflows, and decision workflows that span multiple Novels or connections.
**REQ-399a — Character-creation package data (Part a).**
When the ruleset defines character creation, the builder SHALL extract its character-creation rules into the ruleset model: playable types, classes, advancement, ability-generation methods, derived-statistic definitions, and starting equipment. The model SHALL declare every damage-tracking resource the ruleset defines — hit points, a damage threshold, or a metacurrency such as Force Points — as a derived statistic (REQ-399b). It SHALL record the mandatory step enumeration under `character_creation.steps` in the prescribed order (REQ-151a), cross-consistent with the model's other categories (REQ-209). *Acceptance criterion:* A build yields a package whose model carries the ruleset's character-creation rules and a step enumeration matching the host's decisions. _Check:_ T468.

**REQ-399b — Character-creation computation (Part b).**
The host computes derived statistics from ruleset-declared formulas, evaluating them against the character's player-provided inputs and the ruleset's extracted tables; the host SHALL NOT hard-code a ruleset's formula. The formula context SHALL expose character level, ability modifiers, the first class's starting HP and hit die, class defense bonuses, and species data. A formula that fails to evaluate SHALL surface a named creation error rather than a silent default. *Acceptance criterion:* A character created under a ruleset declaring a formula-based statistic returns that statistic computed from the declared formula; a formula referencing an undefined input produces a named error. _Check:_ T468.

**REQ-399c — Character creation without package data (Part c).**
A Novel bound to a ruleset whose package carries no character-creation rules SHALL follow the ruleset-free creation contract (REQ-219): `manage_character (action: create)` produces a profile with no mechanical statistics. Requesting mechanical statistics in that state SHALL return a named error directing the caller to bind a ruleset whose package defines character creation. *Acceptance criterion:* `manage_character (action: create)` on a Novel bound to a character-data-less package yields a profile-only entity; requesting classes yields a named error naming the missing data. _Check:_ T260, T468.

**REQ-140 — End-Novel confirmation dispatch.** WHEN the `respond_decision` handler
receives a decision matching the `manage_novel (action: end)` confirmation, THE system SHALL
execute the Novel disposal sequence per REQ-088 and record the disposal in the
audit log. IF the decision matches no open workflow, THEN `respond_decision` SHALL
return `[NOT_FOUND]` with the open decision's text.
*Acceptance criterion:* `manage_novel (action: end)` → `respond_decision("End Novel <slug>?", "yes")`
removes the Novel from disk; a subsequent `manage_novel (action: resume)` returns
`[STATE_CONFLICT]`.
_Check:_ T158.

**REQ-224a — Workflow staleness detection (Part a).**
THE server SHALL track a per-workflow staleness counter — an integer that increments each time a new MCP connection opens while the workflow remains pending. When the staleness counter reaches a configurable threshold, the pending workflow SHALL auto-cancel with the same behavior as `respond_decision("cancel")`: the server restores the pre-workflow snapshot, records a `[workflow-stale]` audit entry with the decision text and connection count, and `manage_history (action: undo)` becomes callable. The audited entry SHALL be tagged `[workflow-stale]` to distinguish it from explicit cancellation.

**REQ-224b — Workflow staleness detection (Part b).**
The staleness counter SHALL be recorded in `spec_health` under `pending_workflow` alongside the decision text and elapsed connections. A workflow canceled by staleness follows the same state-restoration contract as explicit cancellation (REQ-042). The threshold is configurable via `TTRPG_WORKFLOW_STALENESS_CONNECTIONS`; setting it to zero SHALL disable staleness detection. See also REQ-193. *Acceptance criterion:* A pending workflow survives 4 connection restarts and remains open; on the 5th restart it auto-cancels with `[workflow-stale]` audit entry and restored pre-workflow state.

**REQ-224c — Workflow staleness detection (Part c).**
Setting `TTRPG_WORKFLOW_STALENESS_CONNECTIONS=0` prevents all auto-cancellation. _Check:_ T266.
**REQ-235a — Structured player choices (Part a).**
The Game Master may present structured choice prompts to the player. `manage_scene (action: choices, prompt, choices[], allow_freeform?, context?)` returns a `[NEED_INPUT]` decision workflow (REQ-042). Each choice in the `choices` array SHALL have `id` (kebab-cased identifier), `label` (display text), and `description` (detail text). `allow_freeform` (configurable) permits the player to provide a free-text response instead of selecting a listed option. `context` is an optional metadata object (e.g., `{urgency: "medium"}`). The player responds via `respond_decision(decision, option)`.

**REQ-235b — Structured player choices (Part b).**
The outcome SHALL be appended to the audit log with a `[choice]` tag. Freeform responses SHALL be stored in the audit entry's `content` field. *Coupling:* When the server records a `manage_scene (action: choices)` result, any countdown (REQ-073) bearing the same `id` in its `scope` field SHALL advance by one tick. Choices whose resolved `id` matches a faction goal keyword (REQ-233) SHALL advance that faction's clock.

**REQ-235c — Structured player choices (Part c).**
The choice outcome SHALL also advance any `linked` countdown triggered by the matching clock. *Acceptance criterion:* `manage_scene (action: choices, "The goon blocks your path.", [{id: "talk", label: "Talk", description: "Persuade him"}, {id: "fight", label: "Fight", description: "Start combat"}])` returns `[NEED_INPUT]` with two options; `respond_decision("The goon blocks your path.", "fight")` records a `[choice]` audit entry; a countdown with `scope: "fight"` advances. _Check:_ T273.

### 5.5 Badges and Access

**REQ-030 — Single-user connection.** Each MCP connection serves one active badge at a
time — the badge most recently set via `set_badge` or `TTRPG_BADGE`. No concurrency,
no multiplayer state sharing within a connection. The active badge and active entity
are Novel-scoped: two connections to the same Novel share the same badge and entity
state (REQ-031, REQ-074). Any connection may switch the
process's active Novel via `manage_novel (action: switch)` (REQ-095), and each Novel stores its own badge independently.
*Acceptance criterion:* Starting a second MCP connection to the same Novel succeeds
and inherits the Novel's current badge and active entity; switching badges on one
connection is visible on the other.
_Check:_ Appendix D.

**REQ-031a — Badge activation (Part a).**
On Novel creation or resume, the Editor badge is active by default — the server operates with full access. All tools, resources, and prompts are accessible without restriction. Badge gating (REQ-032) takes effect based on the active badge. Wearing the Player or Game Master badge means you are in the story. Editor and Observer badges are out of the story. Switching to the Editor badge with `set_badge("none")` restores full access; the Novel persists. Under the Editor badge, all badge-filtered surfaces (`badge_briefing`, `prompts/list`, `resources/list`, `tools/list`, guidance) return full unfiltered content.

**REQ-031b — Badge activation (Part b).**
The badge activation state persists with the Novel (REQ-055). `manage_novel (action: end)` deletes the Novel regardless of badge state. *Acceptance criterion:* On Novel creation or resume with the Editor badge active, `tools/list` returns all tools unfiltered; after `set_badge("player")`, GM-only tools are excluded from `tools/list` and return `[FORBIDDEN]` on invocation; after `set_badge("none")`, full access is restored and the Novel persists. _Check:_ T9, T150.
**REQ-066a — set_badge tool (Part a).**
`player`, `game_master`, `observer`, or `none`. Returns `[OK] Active badge: <badge>` on success — `"none"` returns `[OK] Active badge: Editor — full access`, `"observer"` returns `[OK] Active badge: observer — read-only spectator mode`. Returns `[STATE_CONFLICT]` if a pending workflow exists. The tool is NEVER badge-gated — it is always callable regardless of current badge.

**REQ-066b — set_badge tool (Part b).**
The badge switch takes effect immediately on the next tool call. `set_badge("none")` switches to the Editor badge with full access; the Novel persists untouched. The badge is Novel-scoped, so with no active Novel `set_badge` SHALL return `[ERROR] [STATE_CONFLICT]` naming `open_session` or `manage_novel (action: create)`. *Acceptance criterion:* `set_badge("player")` returns `[OK] Active badge: player` and the next tool call is gated; `set_badge("observer")` returns `[OK] Active badge: observer — read-only spectator mode`; `set_badge("none")` returns `[OK] Active badge: Editor — full access`; `set_badge(...)` during a pending workflow returns `[STATE_CONFLICT]`; with no active Novel it returns `[STATE_CONFLICT]` and `spec_health.active_badge` stays unset. _Check:_ T9, T785.
**REQ-032a — Server-side gating (Part a).**
The server enforces access based on the active badge. Player tools, resources, and prompts are a strict subset of GM-visible ones. Observer tools are a read-only subset: state-query tools (`manage_character (action: sheet)`, `manage_context (action: recap)`, `manage_context (action: discover)`, `scene://current`, `entities://`, etc.) are permitted; mutating tools (commands, generation, hybrid per REQ-015) return `[FORBIDDEN]` with the corrective action "Observer mode is read-only. Switch badges with `set_badge` to interact." `tools/list` and related metadata surfaces are filtered. Guidance items are filtered. `spec_health` metrics are filtered. `[FORBIDDEN]` responses direct callers to use `set_badge` to switch badges.

**REQ-032b — Server-side gating (Part b).**
Under the Editor badge, no gating applies — all endpoints return full content and all tools are callable. *Acceptance criterion:* Under the Player badge, `manage_npc (action: create, ...)` returns `[FORBIDDEN]`; switching to Game Master badge makes the same call succeed; switching back and calling again returns `[FORBIDDEN]`. Under the Observer badge, `manage_scene (action: set, ...)` returns `[FORBIDDEN]` directing to `set_badge`; `manage_context (action: discover)` succeeds. _Check:_ T9, T13, T15, T18, T26, T44, T148, T151.
**REQ-032c — Server-side gating (Part c).**
The server classifies Observer-permitted actions by the Tool Surface Contract mutation class (REQ-567): state-reading actions are permitted, and generation or command actions return `[FORBIDDEN]` per REQ-032a. The dispatcher refuses before the handler and records a boundary violation (REQ-133a). `tools/list` lists only tools holding a permitted action plus `set_badge`; `prompts/list` and `resources/list` apply each entry's declared badge gate. The Player omits GM-only entries; the Editor and Game Master are unfiltered; the Observer keeps the REQ-305a state surface. *Acceptance criterion:* `manage_scene (action: set)` is refused at dispatch and recorded as a boundary entry; a GM-only resource is absent from the Player list and present for the Observer. _Check:_ T151, T349.
**REQ-216a — Generation table badge filtering (Part a).**
`resolve_mechanic (action: roll)` SHALL be callable from both badges, but tables with `badge_scope: "game_master"` SHALL return `[FORBIDDEN]` when called from the Player badge — the error SHALL enumerate the full table name but SHALL NOT reveal table content. The `badge_scope` value SHALL be visible in `spec_health` per-table metadata but the table content SHALL NOT. The `badge_briefing` SHALL enumerate available table names with their badge_scope, filtered per the active badge's access level.

**REQ-216b — Generation table badge filtering (Part b).**
The error message SHALL direct the caller to `badge_briefing` for a non-revealing list of accessible tables. *Acceptance criterion:* `resolve_mechanic (action: roll, "madness_short_term")` called from the Player badge returns `[FORBIDDEN]` with the table name visible but no content; the same call from the Game Master badge returns the table result. `badge_briefing` under the Player badge lists only `badge_scope: "shared"` table names. _Check:_ T257.
**REQ-133a — Forbidden-call audit (Part a).**
The server records `[FORBIDDEN]` in the audit log with timestamp, active badge, tool name, and arguments — matching the fields recorded for mutating calls (REQ-040). Forbidden-call entries carry a `violation_type: "boundary"` field on the audit entry that does not appear on mutating-call entries.

**REQ-133b — Forbidden-call audit (Part b).**
When surfaced through `manage_diagnostics (action: compress)` or `audit://novel`, the server prepends the entry's output prefix with `[BOUNDARY_VIOLATION]` to distinguish it from mutating entries at a glance. *Acceptance criterion:* Invoking a GM-only tool under the Player badge produces an audit entry with badge `player`, tool name, arguments, and a boundary-violation marker; the entry is visible at `audit://novel` and is distinguishable from mutating entries. _Check:_ T147.
**REQ-134 — Minimum Player tool surface.** When the Player badge is active,
the server guarantees that tools in these functional groups are callable:
dice-resolution (rolls and checks), ruleset lookups, character sheet
rendering, action suggestions, player signals, tool discovery, history of the Player
badge's own mutations, and badge switching. The builder records the gate
classification for every tool in DECISIONS.md in a format that can be
diffed against each badge's filtered `tools/list` output.
*Acceptance criterion:* Under the Player badge, each Player-guaranteed group
defined in the body has at least one tool callable by the Player; a tool
known to be GM-exclusive returns `[FORBIDDEN]`.
_Check:_ T148.

**REQ-220a — Narrative point of view (Part a).**
When a caller invokes `manage_character (action: set_active, entity_id)`, the active entity carries narrative POV (point of view) semantics: the player is inhabiting this character — speaking as them, perceiving through their senses. The server SHALL include a POV directive in `badge_briefing`, positioned in the decision-critical group after scene state and before the entity listing.

**REQ-220b — Narrative point of view (Part b).**
The directive contains three parts. Part (a) names the active entity. Part (b) instructs the AI to describe the scene through this character's eyes and senses. Other characters' internal states (thoughts, feelings, unexpressed intentions) stay inaccessible unless the POV character could observe or infer them. Part (c) lists the active entity's personality fields and voice examples (REQ-077) in compact inline form as a voice and manner reference.

**REQ-220c — Narrative point of view (Part c).**
When no active entity exists, `active_entity_id` is null per REQ-176. In that state, the directive shows the empty-state marker "POV: none — narration is omniscient." The directive is NEVER truncated by the briefing size budget (REQ-135, tier 1). POV follows the active entity across `manage_character (action: set_active)` calls. The server provides no separate tool for this. *Acceptance criterion:* After `manage_character (action: set_active, "character_01")`, `badge_briefing` includes a POV directive naming character_01 with the narrative instruction and personality fields.

**REQ-220d — Narrative point of view (Part d).**
Switching to character_02 updates the directive; removing all entities shows the omniscient empty-state marker. _Check:_ T262.
**REQ-223a — POV mode control (Part a).**
THE `manage_character (action: set_active)` tool SHALL accept an optional `pov` parameter — `character` (default) or `omniscient`. When the caller sets `pov=character` with an active entity, the POV directive follows REQ-220 and the narration locks to that character's perspective. When the caller sets `pov=omniscient`, the POV directive SHALL render as the omniscient empty-state marker defined in REQ-220, regardless of whether an active entity exists. In that mode, narration stays unrestricted and all characters' states remain accessible.

**REQ-223b — POV mode control (Part b).**
The server stores the `pov` parameter as Novel-scoped state, and it persists across `manage_character (action: set_active)` calls. Switching entities with `pov=character` keeps the new entity under character-locked POV. Switching entities with `pov=omniscient` keeps narration omniscient. When the caller invokes `manage_character (action: set_active)` without the `pov` parameter, the existing POV mode stays in place.

**REQ-223c — POV mode control (Part c).**
The initial default is `character` — the first `manage_character (action: set_active)` call in a Novel locks POV to that entity unless the caller sets `pov=omniscient` explicitly. *Acceptance criterion:* After `manage_character (action: set_active, "char_01", pov="omniscient")`, `badge_briefing` shows "POV: none — narration is omniscient" with char_01 still the active entity; `manage_character (action: set_active, "char_02")` preserves omniscient mode; `manage_character (action: set_active, "char_02", pov="character")` switches to character-locked POV for char_02. _Check:_ T265.
**REQ-304a — Counterpart AI role (Part a).**
The AI's narrative role is the counterpart of the active badge by default. When the human wears `player`, the AI briefs as Game Master. When the human wears `game_master`, the AI briefs as Player. Under the Editor badge, the AI has no narrative role (Editor-badge briefing per REQ-136). The server accepts a `TTRPG_AI_ROLE` environment variable with values `counterpart` (default), `game_master`, or `player`. When set to a fixed value, the AI's narrative role is locked — `game_master` forces GM-oriented briefing regardless of the human's badge, `player` forces player-oriented briefing.

**REQ-304b — Counterpart AI role (Part b).**
The AI role determines the orientation sections in `badge_briefing` (foundations, anti-slop, tone samples, behavioral boundary directive per REQ-109) while the active badge determines the state surface and tool filtering. `TTRPG_AI_ROLE` is read at startup and applies to all connections and Novels. The active badge controls tool-access gating; the AI role controls narrative orientation. Narration clearance for the `narrate` prompt follows the AI role (REQ-598), while `badge_briefing` continues to follow the active badge.

**REQ-304c — Counterpart AI role (Part c).**
The default `counterpart` preserves current behavior when the human wears the Player badge (AI briefs as GM) and enables human-GM + AI-Player configuration when the human wears the Game Master badge. *Acceptance criterion:* With `TTRPG_AI_ROLE=counterpart` and human wearing the Player badge, `badge_briefing` orientation content is GM-oriented. Same badge but `TTRPG_AI_ROLE=player` forces player-oriented orientation. Human wearing the GM badge with `counterpart` shows player-oriented orientation. Editor-badge with any `TTRPG_AI_ROLE` shows Editor-badge briefing per REQ-136. _Check:_ T348.
**REQ-305a — Observer mode (Part a).**
`set_badge("observer")` activates spectator mode — the human observes while the AI plays both Player and Game Master roles. Tool gating (REQ-032) restricts the human to read-only access: state-query tools succeed; all mutating tools return `[FORBIDDEN]` directing the caller to switch badges. `badge_briefing` orientation content instructs the AI: "You are both Game Master and Player. The human is observing. Narrate scenes, make decisions for all player characters, advance combat, play the Novel." The state surface is unfiltered (GM-level visibility). The human may step out by calling `set_badge` with any other value.

**REQ-305b — Observer mode (Part b).**
Observer mode is Novel-scoped — it persists with the Novel and is visible in `spec_health`. *Acceptance criterion:* `set_badge("observer")` returns `[OK] Active badge: observer — read-only spectator mode`. `manage_npc (action: create, "Test")` returns `[FORBIDDEN]` with corrective action citing `set_badge`. `manage_context (action: discover)` succeeds. `badge_briefing` includes the dual-role orientation instruction. _Check:_ T349.
**REQ-306a — Adjustable autonomy (Part a).**
The server provides a `manage_staging (action: autonomy)` tool — Game Master only, Novel-scoped.

**REQ-306b — Adjustable autonomy (Part b).**
The tool accepts an object with four independent sliders, each defaulting per the §7.6 configuration surface. The `level` slider (`full`, `mechanical_prompt`, or `manual`) decides what the AI plays, from auto-playing everything to requiring human decisions on all ruleset mechanical actions. The `confirmation` slider (`auto`, `confirm`, or `prompt`) controls how the server presents decisions, from auto-execution to prompting with options. The `safety` slider (`safe`, `moderate`, or `hardcore`) sets consequence severity, from no permanent death to full consequences. The `creativity` slider (`predictable`, `standard`, or `chaotic`) sets how much the AI surprises the player, from optimal decisions to dramatic twists.

**REQ-306c — Adjustable autonomy (Part c).**
The `mechanical_prompt` boundary applies only to tools that invoke ruleset-derived resolution mechanics — tools classified as command or hybrid per REQ-015 whose behavior derives from the ruleset, not from the world model or narrative infrastructure. World-model parser commands and narrative state tools are never paused. At `mechanical_prompt` level, when the AI reaches a mechanical decision point, it SHALL call `manage_scene (action: choices)` (REQ-235) with `[NEED_INPUT]` to present the decision; the human responds via `respond_decision`. All four slider values SHALL be visible in `badge_briefing` and `spec_health`.

**REQ-306d — Adjustable autonomy (Part d).**
Autonomy composes with any badge — a human Player with `level=full` lets the AI auto-play their character; a human GM with `level=full` lets the AI run all NPCs and player characters. Player signal preferences (REQ-069) — pace, difficulty, tone, focus, and boundary — SHALL be respected at all autonomy levels. Autonomy controls who makes decisions; player signals define constraints on all decisions regardless of which agent makes them. A `level=full` AI SHALL still observe a `boundary=veil` signal by skipping detailed violence descriptions, and SHALL still respect `difficulty=easy` by calibrating encounter threat.

**REQ-306e — Adjustable autonomy (Part e).**
The `register` signal (REQ-064) SHALL also be respected at all autonomy levels — the AI SHALL NOT switch between character and meta register without an explicit `manage_character (action: signal)` call. *Acceptance criterion:* `manage_staging (action: autonomy, {level: "full", confirmation: "auto", safety: "safe", creativity: "standard"})` returns `[OK]`. `badge_briefing` includes the autonomy state. With `level=mechanical_prompt` and `confirmation=prompt`, the AI auto-narrates exploration but pauses via `manage_scene (action: choices)` for combat actions; the human responds via `respond_decision`. _Check:_ T350, T485.
**REQ-306f — Safety escalation advisory (Part f).**
WHEN a `manage_staging (action: autonomy)` call raises the `safety` slider from `safe` to a higher tier, THE system SHALL surface an escalation advisory stating the consequence change before it takes effect — `moderate` allows death with warnings, `hardcore` makes death permanent without warnings. The advisory SHALL require explicit confirmation; a declined escalation SHALL leave the current tier in place. The advisory SHALL render once per Novel per target tier. *Acceptance criterion:* Raising `safety` to `moderate` surfaces the advisory and requires confirmation before the tier applies; declining leaves `safe` active. _Check:_ T483.
**REQ-306g — Creativity tier mapping (Part g).**
The three `creativity` tiers SHALL correspond to distinct, monotonically ordered output-variation levels — `predictable` producing the least deviation from expected outcomes and `chaotic` the most. The build SHALL record the concrete configuration for each tier in DECISIONS.md (4); the `standard` tier SHALL NOT equal an unmodified platform sampling default unless the build records that default as the standard configuration. `spec_health` SHALL report the recorded tier mapping. *Acceptance criterion:* DECISIONS.md (4) records distinct per-tier configurations; `spec_health` reports the mapping. _Check:_ T484.
**REQ-109a — Badge briefing composition (Part a).**
`badge_briefing` surfaces these groups, split into two sourcing layers: **Orientation layer** (sourced from the AI's narrative role per REQ-304): badge foundations (REQ-062), anti-slop guidance (REQ-070), narrative tone samples (REQ-071), and badge behavioral boundary directive (REQ-064). When the AI's role is Game Master, these groups contain GM-oriented content; when the AI's role is Player, player-oriented content. Under observer mode (REQ-305), the orientation layer SHALL include a dual-role instruction: "You are both Game Master and Player. The human is observing.

**REQ-109b — Badge briefing composition (Part b).**
Narrate scenes, make decisions for all player characters, advance combat.

**REQ-109c1 — Badge briefing composition (Part c1).**
Play the Novel." The **State surface layer** (sourced from the active badge per REQ-032) reports the current scene state (REQ-076), the narrative POV directive (REQ-220), and active entities with summary stats and presence markers (REQ-074, REQ-307). The surface reports active NPCs (REQ-075), active countdowns badge-filtered by `badge_scope` (REQ-073), and active lore entries (REQ-083). The surface reports active adventure content (REQ-079) and registered tools relevant to the current scene type (REQ-087). Active combat state shows the round, turn order, and current participant (if in-combat; REQ-043).

**REQ-109c2 — Badge briefing composition (Part c2).**
The surface reports the who-they-are identity summary for the active entity (REQ-642) at the head of the supplementary layer (REQ-109e), immediately after the decision-critical layer. The surface also reports active entity personality fields and voice examples, badge-filtered per REQ-077. The surface reports the narrative directive (GM only, REQ-081), player signals (GM only, REQ-069), and Novel setup metadata (REQ-089). The setup metadata includes a "Session zero not yet completed" reminder when `session_zero_completed` is false. The surface also reports a pointer to the intro prompt (REQ-063).

**REQ-109c3 — Badge briefing composition (Part c3).**
The surface further reports story journal entries whose entity IDs overlap the active entities or whose scene anchor matches the current scene (GM only, REQ-246). The surface reports the current autonomy state — all four slider values from `manage_staging (action: autonomy)` (REQ-306) when set. The surface reports campaign memory facts (GM only, REQ-310), subjective memory records selected per REQ-626 for the Game Master and per REQ-634 for the Player, world in motion entries (GM only, REQ-233a), and proactive available actions (REQ-084a).

**REQ-109d — Badge briefing composition (Part d).**
Groups whose data source is empty SHALL include an explicit empty-state marker describing which category is empty. Markers preserve the expected briefing structure and prevent the caller from inferring non-existent content. Within each layer the enumeration order above is the builder's required default section ordering for `badge_briefing`; cross-layer placement follows REQ-109e, and a group the enumerations do not name is placed by the builder. The complete default order SHALL be recorded in DECISIONS.md per REQ-082b.

**REQ-109e — Badge briefing composition (Part e).**
Decision-critical groups precede the section boundary. The decision-critical groups include scene state, the POV directive, entities, combat state, and triggered lore. The group also includes active NPCs, active countdowns, narrative threads, campaign memory (REQ-310), subjective memory (REQ-626), world in motion (REQ-233a), and available actions (REQ-084a). Supplementary guidance and navigation groups follow. The supplementary groups include badge foundations, anti-slop guidance, narrative tone samples, active adventure content, registered tools, entity personality fields, and the who-they-are identity summary (REQ-642). The supplementary groups also include the narrative directive, player signals, Novel setup metadata, autonomy state, and the intro pointer.

**REQ-109f — Badge briefing composition (Part f).**
The Game Master may override this order via `manage_context (action: briefing_order)` (REQ-082). *Acceptance criterion:* `badge_briefing` for a Novel with entities, combat, countdowns, and lore includes all mandatory groups; an empty data source displays its empty-state marker; decision-critical groups appear before supplementary groups. _Check:_ T109, T110, T149.

#### Briefing Section Tokens

**REQ-281a — Narrative-threads section token (Part a).**
The `narrative_threads` section token sits in the decision-critical group, and it contains five items. Item (a) lists unresolved story journal decisions — `decision` type entries whose referenced entity or scene has no corresponding `consequence` entry (REQ-246) — surfaced as "Unresolved: <entry summary>". Item (b) lists active promises derived from story journal `bond` entries with no `consequence`. Item (c) lists active countdowns with their narrative meaning, as name plus remaining ticks in prose form. Item (d) lists active NPC dispositions where the disposition differs from the NPC's creation default, surfaced as "<NPC name> (<disposition>, set in session <N>)". Item (e) lists active vow progress when populated (REQ-289).

**REQ-281b — Narrative-threads section token (Part b).**
The section is badge-filtered: GM sees all; Player sees only own-entity bonds and `shared`-scope content. The `narrative_threads` token SHALL appear in the decision-critical group, after entities and before combat state. The token gives the AI GM a "what's currently unresolved" signal for narrative consistency.

**REQ-281c — Narrative-threads section token (Part c).**
When all source data is empty, the token SHALL render its empty-state marker: "[No unresolved threads.]" *Acceptance criterion:* After recording a story journal `decision` with no `consequence`, setting a countdown, and creating an NPC with a non-default disposition, `badge_briefing` under the GM badge includes a `narrative_threads` section with the unresolved decision, the countdown in narrative form, and the NPC disposition. Under the Player badge, only own-entity bonds and shared content appear. _Check:_ T330.
**REQ-286a — Knowledge-state section token (Part a).**
`badge_briefing` SHALL include a `knowledge_state` section token in the decision-critical group showing what the active entity currently knows. The token contains: (a) revealed secrets (key and reveal timestamp); (b) known NPC relationships where the active entity is a participant; (c) `shared`-scope lore entries whose trigger keywords have appeared in scenes the active entity attended. Knowledge SHALL be scoped by entity presence per REQ-308, so an entity learns percepts only from scenes it attended (listed in `characters_present` per REQ-076). Percepts gained from scenes the entity attended persist regardless of current presence.

**REQ-286b — Knowledge-state section token (Part b).**
When the active entity does not appear in the current scene, the section renders the marker "[Entity not present in this scene]". The marker sits above the entity's retained knowledge. With no active entity, the section renders "[No active entity — knowledge state unavailable.]". With no known information for the active entity, the section renders "[No known information.]". The section SHALL NOT include GM-only secrets, unrevealed lore, or relationships where the active entity does not participate. The section is badge-filtered and SHALL NOT be filtered by the AI narrative role (REQ-598).

**REQ-286c — Knowledge-state section token (Part c).**
On a fresh Novel, `badge_briefing` renders the empty-state marker — narrative tools fade into the background per §5.10. *Acceptance criterion:* After `manage_lore (action: reveal, "floor_trap", "rogue_01")`, setting the rogue as active entity, `badge_briefing` under the GM badge includes a `knowledge_state` section token listing the revealed secret. After setting an entity not present in the current scene as active, the section renders "[Entity not present in this scene]" above retained knowledge. _Check:_ T336.
**REQ-159a — Synthesis briefing integration (Part a).**
(§11.1), `badge_briefing` SHALL include synthesis-derived content as follows. First, supplementary guidance items SHALL appear in the guidance section, tagged `[supplementary]` with source URL and confidence, badge-filtered by badge_scope (REQ-080). Second, entity voice examples sourced from synthesis SHALL appear alongside roster-sourced voice examples under the entity personality group, tagged `[supplementary]` (REQ-077). Third, adventure advice SHALL appear when the active Novel contains a generated adventure (REQ-132), tagged `[supplementary]`. Ruleset Wisdom items in the same block carry their `[ruleset]` or `[vendor]` tag, and player-authored items their `[player]` tag; the active set resolves per REQ-260e.

**REQ-159b — Synthesis briefing integration (Part b).**
Synthesis-sourced content follows the same badge filtering rules as the synthesis resource surfaces — the server hides game_master-scoped items from the Player badge. When synthesis is inactive, the briefing renders without synthesis content — no empty-section markers for synthesis groups. *Acceptance criterion:* After synthesis, `badge_briefing` under the GM badge includes supplementary guidance items tagged `[supplementary]` alongside source URLs. Synthesis-sourced voice examples appear under entity personality with `[supplementary]` tag. Under the Player badge, game_master-scoped synthesis items are absent.

**REQ-159c — Synthesis briefing integration (Part c).**
After `manage_synthesis (action: revert)`, synthesis content is absent from all badge views. _Check:_ T194. *Out of scope:* authentication or authorization mechanisms, multi-connection badge synchronization, and badge inheritance across Novels. The spec assumes a single trusted operator — `set_badge` is always callable without authentication. The badge model supports configurable AI narrative role (REQ-304), observer mode (REQ-305), and adjustable autonomy (REQ-306) while maintaining two-badge tool-access gating.

**REQ-159d — Synthesis briefing integration (Part d).**
The badge model is a convenience and narrative-integrity feature, not a security boundary (see Appendix P for threat model).
**REQ-135a — Badge briefing size budget (Part a).**
The total size of `badge_briefing` output is bounded by a configurable limit. When the briefing would exceed this limit, content is truncated from lowest-priority sections first. Sections are truncated in full — no section is partially rendered. Each truncated section includes a marker and a resource URI pointer for full retrieval. Badge foundations (REQ-062) and the intro pointer (REQ-063) are never truncated. The builder records the truncation priority order and the default limit in DECISIONS.md.

**REQ-135b — Badge briefing size budget (Part b).**
The truncation priority order SHALL respect three tiers. Tier 1 is never-truncated: badge foundations (REQ-062), badge boundary directive (REQ-064), the intro pointer (REQ-063), the play-loop orientation token (REQ-412a), and the POV directive (REQ-220). Tier 2 is last-truncated: the decision-critical groups per REQ-109. Tier 3 is first-truncated: the supplementary guidance and navigation groups per REQ-109.

**REQ-135c — Badge briefing size budget (Part c).**
Within each tier, the builder determines the relative truncation order and records it in DECISIONS.md. *Acceptance criterion:* With a small briefing budget, invoke `badge_briefing` — assert the sections below the always-present tier are truncated with resource URI pointers; assert badge foundations and the intro pointer are always present regardless of budget. _Check:_ T149.
**REQ-180a — Truncation budget unit (Part a).**
All truncation thresholds in this specification use bytes of UTF-8 encoded Markdown output. When a builder's implementation environment measures in tokens, the builder SHALL use a character-to-token heuristic of 4 characters per token (the `CHARS_PER_TOKEN` convention) to convert between units and SHALL record the chosen heuristic in DECISIONS.md.

**REQ-180b — Truncation budget unit (Part b).**
The byte-level threshold is the authoritative limit — the token estimate is a proximity guard that SHALL NOT be used to truncate earlier than the byte threshold would require. *Acceptance criterion:* A 32,000-byte threshold produces truncation at the same byte offset regardless of whether the builder internally measures in tokens or bytes; the heuristic is recorded in DECISIONS.md. _Check:_ T222.

**REQ-180c — Truncation scope (Part c).** The truncation channel covers
human-readable tool output only. The channel delivers a result whose text forms
one machine-readable JSON document intact, because clients parse that body and a
pointer would make it invalid JSON (REQ-548a). A JSON payload followed by a
source block still truncates. *Acceptance criterion:* a `spec_health` result
over the threshold still parses as JSON, while a prose result over the
threshold returns an `output://` pointer. _Check:_ T13.
**REQ-136a — Editor-badge briefing (Part a).**
`badge_briefing` returns setup-oriented content: a list of available Novels (REQ-093), the current active Novel name if one exists, and a pointer to the `intro` prompt (REQ-063).

**REQ-136b — Editor-badge briefing (Part b).**
No gated content is accessible — the briefing presents the same full-access view as all other Editor-badge surfaces but structured for initial orientation rather than ongoing play. *Acceptance criterion:* On startup with no Novel active, `badge_briefing` returns a setup-oriented message with the intro pointer and Novel-creation guidance; with a Novel active under the Editor badge, the briefing includes the active Novel name, setup progress when incomplete, and guidance to continue Novel setup or start the story when ready. _Check:_ T150.
**REQ-137a — Gate classification auditability (Part a).**
Every tool registered on the server is assigned to one of three gate classifications: callable only under the Player badge, callable only under the Game Master badge, or callable under any badge (un-gated). The gate classification for every tool is enumerable at build verification time from the tool registration source without invoking the running server. The builder records the classification for every tool in DECISIONS.md.

**REQ-137b — Gate classification auditability (Part b).**
Tool-category reassignment (REQ-067) does not alter gate classification. *Acceptance criterion:* The Player-filtered `tools/list` output contains exactly the tools classified as Player or un-gated in DECISIONS.md; the GM-filtered output contains exactly the tools classified as GM or un-gated; `set_badge` is always present in both lists. No tool is classified as both Player-only and GM-only. _Check:_ T151.

### Gate classification table

The classification table in DECISIONS.md SHALL enumerate every registered tool
with the format:

| Tool name          | Gate       | Badge visibility         |
|--------------------|------------|------------------------|
| `set_badge`          | un-gated   | Player, Game Master    |
| `manage_combat (action: init)`      | GM-only    | Game Master            |
| `manage_character (action: sheet)`  | Player     | Player                 |

The `tools/list` output filtered by each badge SHALL match the Gate column of
this table. A tool added after the initial build SHALL append a new row within
the same DECISIONS.md section before the server restarts. Helper tools that
exist solely to support other tools (e.g., `respond_decision`) inherit the gate of
the tool they service.

**REQ-148 — Structural integrity gate.** _(F1)_ The ruleset source SHALL pass all
blocking items in the Appendix H checklist before discovery proceeds. A failed
blocking item stops the line; informational items produce findings logged in
DECISIONS.md (4) without blocking. The G0a evidence record in
DECISIONS.md (6) SHALL enumerate each blocking item and its pass/fail status.
*Acceptance criterion:* A ruleset with duplicate headings fails G0a and
the build does not proceed to discovery; a ruleset missing horizontal-rule
separators passes G0a with the finding logged.
_Check:_ G0a; T183.

**REQ-149 — MCP conformance gate.** _(F3)_ The running server SHALL pass every
check in Appendix D before the build proceeds past intake. A failed check stops
the line. The G0b evidence record in DECISIONS.md (6) SHALL enumerate
each Appendix D check and its pass/fail status. The server SHALL be verified
against the active fixture as specified in §8 G0b.
*Acceptance criterion:* A server that returns a JSON-RPC error for a canonical
lookup of a known-absent entity fails G0b and the build does not proceed;
a server that passes all Appendix D checks produces an evidence record
enumerating each check.
_Check:_ G0b; T184.

**REQ-150a — Golden transcript coverage completeness (Part a).**
After the golden transcript passes G2, the builder SHALL verify that every behavioral contract the selected fixture exercises (REQ-001, REQ-032, REQ-041, REQ-042, REQ-043, REQ-050, REQ-072, REQ-073) is exercised by at least one transcript interaction. Any unexercised contract SHALL be recorded as a coverage gap in the G2 evidence record with the unexercised REQ cited. Coverage gaps do not block the line; they are findings recorded in DECISIONS.md (6) for operator disposition. *Acceptance criterion:* Replay the Appendix B golden transcript — assert every contract is exercised by at least one interaction.

**REQ-150b — Golden transcript coverage completeness (Part b).**
Mask an interaction from the transcript, then assert the build records the unexercised REQ as a coverage gap without blocking the build. _Check:_ G2; T185.
**REQ-211a — Evidence record field contract (Part a).**
DECISIONS.md (6) SHALL include, at minimum, a workflow identifier (G0a, G0b, G2, G3, G4, G5, G6, G7, G8, or H1–H18) and a timestamp. The handoff verification suite (§9) SHALL comprise exactly 18 steps, H1 through H18. The record SHALL also include environment pins (runtime version, OS, and spec hash at time of execution), pass/fail status, and a findings section. The findings section enumerates each sub-check with its individual result.

**REQ-211b — Evidence record field contract (Part b).**
Per-workflow extension fields differ by workflow. G0 records enumerate Appendix H and Appendix D checklist items with individual pass/fail. G2 records include the per-contract coverage enumeration defined in §8. G3 records include the registry/resource diff summary. G4 records include per-test pass/fail counts. G5 (Pattern Buffer) records include per-sub-workflow verdict and blocking/non-blocking classification.

**REQ-211c — Evidence record field contract (Part c).**
A verifier following §10 SHALL produce evidence records with the same minimum field set for Phase 1 step 2, enabling field-by-field comparison in Phase 2 step 8. *Acceptance criterion:* A DECISIONS.md (6) evidence record for any workflow can be parsed to extract workflow identifier, timestamp, environment pins, pass/fail status, and sub-check enumeration without depending on prose interpretation. _Check:_ T253, T188.
**REQ-275 — Evidence hash commitment.** Before Phase 1 of independent verification
(§10), the builder SHALL compute and record a SHA-256 hash of the full DECISIONS.md
in the redacted copy supplied to the verifier. After Phase 1, when the operator
supplies the unredacted DECISIONS.md, the verifier SHALL compute its SHA-256 hash
and compare against the commitment. A hash mismatch SHALL be recorded as a
Discrepancy with the "evidence tampered" classification. Hash match is a
prerequisite for Phase 2 comparison — mismatch blocks Phase 2.
_Check:_ T295.

**REQ-276 — Independent verifier model criteria.** The independent verifier
(§10) SHALL be a model from a different provider or a different architecture
family than the builder model. A model from the same provider with a version
increment (e.g., provider-model-v3 vs. provider-model-v4) is insufficient. The
verifier SHALL record its model identity (provider, model name, version) in its
evidence record. The operator SHALL verify the model-difference criterion before
beginning Phase 1; a same-provider-same-architecture verifier SHALL be noted as
a process-compliance finding and does not block the verification but SHALL be
recorded in DECISIONS.md (6).
_Check:_ T296.

**REQ-598 — Narrator clearance.**
The server SHALL provide a `narrate` prompt assembled from the AI narrative role (REQ-304), not the badge. A Game Master-role narrator receives full state; a Player-role narrator receives only its entity's knowledge-state view (REQ-286), minds stripped. Player-role content SHALL exclude GM-only secrets, lore, notes, and minds. With two or more NPCs, the prompt SHALL name the speaker, forbid speaking for the player, and require distinct per-NPC voice. `badge_briefing` SHALL remain the human-badge briefing, unfiltered by narrative role. *Acceptance criterion:* under `TTRPG_AI_ROLE=counterpart` with a human Game Master badge, `narrate` excludes a GM-only lore entry that `badge_briefing` still shows; with two present NPCs it includes the cast-direction block. _Check:_ T707, T708, T729.

**REQ-598a — Narrator scene tone (Part a).**
The `narrate` prompt SHALL carry a tone directive for each active scene type among `combat`, `social`, `exploration`, and `neutral` (REQ-087), and the neutral directive when the scene carries no tag; a scene type outside that set contributes no directive of its own. The directive SHALL persist for the scene's duration and SHALL render for both narrative roles. *Acceptance criterion:* a `combat`-tagged scene's `narrate` prompt carries the combat directive and not the social one; clearing the tag yields the neutral directive; a second read with the tag unchanged repeats it. _Check:_ T788.

**REQ-599a — Draft visibility scan (Part a).**
`manage_diagnostics (action: visibility_check, text, audience)` SHALL scan a draft for GM-only disclosure against the named audience, SHALL return the draft with each match replaced by `[redacted]` in `advisory` mode, and SHALL refuse with `[RULE_VIOLATION]` in `strict` mode. A Game Master or Editor audience SHALL NOT be scanned, and a draft with no match SHALL be returned unchanged. The refusal SHALL NOT echo the matched text. *Acceptance criterion:* a draft carrying a GM-only secret is redacted for a Player audience and returned unchanged for a Game Master audience. _Check:_ T709, T710.

**REQ-599b — Draft visibility scan (Part b).**
The match set SHALL be GM-only secret keys and content, GM-only lore and note keys and content, NPC mind directives, and a `secret` memory's gist and claim, plus a `guarded` memory's claim and affect for its owner and its gist and claim when another entity owns it, excluding a revealed secret and suppressing keys on the shipped common-noun allowlist (DECISIONS.md 4). `TTRPG_NARRATOR_VISIBILITY` SHALL accept `advisory` or `strict` and SHALL fall back to `advisory` on an unknown value. Paraphrase and implication detection are out of scope. *Acceptance criterion:* an ordinary entity name and an allowlisted key are not redacted, a key absent from the allowlist is redacted, a quoted `secret` memory is redacted, and an unknown visibility mode falls back to advisory. _Check:_ T709, T757.

**REQ-600 — Visibility audit.**
`manage_diagnostics (action: visibility_audit, max_entries?)` SHALL report the most recent visibility-check and visibility-refused audit entries with timestamp, badge, audience, mode, and flag count, and SHALL NOT echo the matched secret text. The entries SHALL be recorded in the existing audit log (REQ-040) and SHALL introduce no new persisted property group. *Acceptance criterion:* after a flagged check, `visibility_audit` returns an entry naming the audience and flag count without the secret text. _Check:_ T711.

### 5.6 State, Lifecycle, Entities, and Adventure Content

#### Core State and Lifecycle

**REQ-040a — Audit log (Part a).**
Every tool call that mutates Novel state (character creation, condition changes, HP changes, combat state, table rolls with results) is recorded in an append-only audit log (`audit://novel`), including timestamp, badge, tool name, arguments, and output prefix. State queries are not logged. Each audit entry chains the hash of the preceding entry, producing a tamper-evident sequence. On load, the server verifies the chain end-to-end and reports a mismatch in `spec_health` and stderr. The log survives connection restarts for the same Novel. A roster or codex mutation with no active Novel is not logged in `audit://novel`; a roster entry created without a Novel carries `created_at` and `created_by` (`none`), and a Codex entry carries `imported_at` and `codex_modified_at`. _Check:_ T8, T800.

**REQ-040b — Audit log (Part b).**
WHEN the server detects a new `TTRPG_SESSION_ID` value, it SHALL insert a `[session-boundary]` marker entry (REQ-237) before the session's first mutating entry. The marker counts as a mutating entry for hash-chain purposes and appears in `audit://novel` output. A hash chain that breaks at any point SHALL report a mismatch in `spec_health` and stderr; the server loads entries up to the break point. `manage_novel (action: end)` removes the audit log along with the rest of the Novel.

**REQ-040c — Audit log (Part c).**
Badge switches via `set_badge` (all values: `player`, `game_master`, `observer`, `none`) SHALL produce audit entries recording the old badge, new badge, and timestamp. Badge-switch entries carry the badge-switch designation as their tool-name field.

**REQ-040d — Audit log (Part d).**
The server records badge-switch entries in the append-only audit log and includes them in `audit://novel` output, but it does not treat them as mutating state operations for undo/redo purposes — `manage_history (action: undo)` SHALL NOT reverse a badge switch. *Acceptance criterion:* A combat attack produces an audit entry with timestamp, badge, tool name, arguments, and output prefix; `audit://novel` returns entries in append order with chained hashes. _Check:_ T8, T147.
**REQ-168a — Audit resource (Part a).**
The server provides an `audit://novel` resource, retrievable via `resources/read` and listed in `resources/list`. The resource returns the Novel's full audit log as Markdown — one entry per line, ordered append-first, each line containing the timestamp, badge, tool name, and output prefix. The resource is badge-filtered: the Player badge sees entries where the recorded badge is `player` or where the entity affected is owned by the current player; the Game Master sees all entries. Forbidden-call entries (REQ-133) carry a `[BOUNDARY_VIOLATION]` prefix in the output column to distinguish them from mutating entries. State queries are not recorded and do not appear.

**REQ-168b — Audit resource (Part b).**
When no Novel is active, `resources/read` returns `[ERROR] [STATE_CONFLICT]`. *Acceptance criterion:* `resources/read` on `audit://novel` returns audit entries in append order with chained hashes; Player badge sees only own-entity and own-badge entries; forbidden-call entries are distinguished; state queries are absent. _Check:_ T203.
**REQ-041a — Snapshots and undo (Part a).**
The `manage_history (action: undo)` action restores the most recent mutation from a LIFO snapshot stack. Stacks are keyed by the badge under which each mutation was initiated, and an undo consults the newest snapshot across every badge's stack, so an undo in the Player badge reverses the most recent mutation regardless of which badge initiated it. The stack depth supports at least 10 undo levels per badge. Builders that cannot meet this floor SHALL record the constraint and its justification in DECISIONS.md (5).

**REQ-041b — Snapshots and undo (Part b).**
An empty stack returns `[ERROR] [STATE_CONFLICT]`. `manage_history (action: undo)` operates as a pure-state action: the server does not snapshot it, and the step it reverses leaves the snapshot stack. A pending `[NEED_INPUT]` blocks undo. Cancelling a workflow restores the pre-workflow snapshot and discards the workflow's internal undo candidates. When the undo stack exceeds the configured or default depth ceiling, the server discards the oldest snapshot and SHALL record a `[snapshot-truncated]` audit entry identifying the badge and the discarded snapshot's timestamp.

**REQ-041c — Snapshots and undo (Part c).**
When the builder configures no depth ceiling, the server uses the 10-entry floor defined above. *Acceptance criterion:* Ten consecutive mutations produce ten snapshot entries; `manage_history (action: undo)` restores each in LIFO order; the eleventh undo returns `[STATE_CONFLICT]` when the builder minimum is 10. _Check:_ T10.
**REQ-116 — Redo.** The `manage_history (action: redo)` action re-applies the most recently undone mutation. After
`manage_history (action: undo)` pops a snapshot from the undo stack, the popped snapshot is pushed onto a per-badge
redo stack. Redo pops from the redo stack, restores the snapshot to the Novel, and
pushes the pre-redo state back onto the undo stack. An empty redo stack returns
`[ERROR] [STATE_CONFLICT]`. Any new mutating tool call clears the redo stack. Redo is a
pure-state action — it is not snapshot-able. A pending `[NEED_INPUT]` blocks redo.
*Acceptance criterion:* After an undo then a redo, the Novel state matches the
pre-undo state exactly; a new mutation after undo clears the redo stack; redo with
empty stack returns `[STATE_CONFLICT]`.
_Check:_ T121.

**REQ-043a — Conflict lifecycle (Part a).**
If the ruleset defines a conflict procedure (combat, confrontation), the server models it as Novel-scoped state: participants, round counter, and turn order. The `manage_combat (action: init)` tool starts a conflict; the `manage_combat (action: advance)` tool resolves one participant's turn and advances the turn order, incrementing the round when wrapping around; and the `manage_combat (action: end)` tool terminates it. Participants may be entities, named NPCs (REQ-075), or dangers. Turn resolution reports the participant name, the action taken (if any), the roll result with full transparency, and any resulting state changes (HP, conditions).

**REQ-043b — Conflict lifecycle (Part b).**
When the ruleset delegates mechanical resolution to separate tools (attack, damage, condition), `manage_combat (action: advance)` derives its turn report from the audit log. The tool summarizes the most recent mutating entries for the current participant since the preceding `manage_combat (action: advance)` call, then reports the participant name, actions taken, roll results with full transparency, and resulting state changes. When no mutating entries exist for the participant (a skipped or delayed turn), `manage_combat (action: advance)` reports that the participant took no action.

**REQ-043c — Conflict lifecycle (Part c).**
The builder selects the reporting strategy at build time and records the choice in RULESET_MODEL.md. Participants with no turn-defining mechanical stats — dangers and NPCs created without stat fields — advance automatically on their turn. The `manage_combat (action: advance)` tool reports the participant name with an `[auto]` marker, describes the participant's narrative action using the participant's description field (if any), applies no mechanical changes, and advances to the next turn. No separate tool call is required from the caller.

**REQ-043d — Conflict lifecycle (Part d).**
Initiative ties SHALL resolve deterministically; §7.7 defines the ordering rule. The Novel's total combat rounds counter SHALL increment by one each time the combat round wraps and SHALL remain cumulative across the Novel's lifetime; `manage_combat (action: end)` SHALL NOT adjust the counter. The server includes the counter in novel metadata (REQ-093) and reports it in `manage_context (action: recap)` (REQ-072) and `spec_health` (REQ-025).

**REQ-043e — Conflict lifecycle (Part e).**
Snapshot/load operations work within one connection. Active combat state is visible in `badge_briefing` as a dedicated group containing the round number, the turn order list with the current turn clearly marked, and the current participant name. The Game Master sees the full turn order and all participant names; the Player badge sees entity turn positions only (NPC and danger positions are redacted).

**REQ-043f — Conflict lifecycle (Part f).**
When no combat is active, the group is omitted entirely from the briefing — no empty-state marker. *Acceptance criterion:* `manage_combat (action: init, participants=["hero"], dangers=[{"name": "goblin"}])` assigns turn order entity first, then dangers; `manage_combat (action: advance)` reports the participant, action, roll, and state changes; `manage_combat (action: advance)` on a danger's turn reports `[auto]` with a narrative action; after weapon-damage mutation, `manage_combat (action: advance)` reports the participant name, weapon, damage roll transparency, and target HP change; after a turn with no mutations it reports the participant took no action. _Check:_ T110, T161, T162; G2.

**REQ-043g — Conflict lifecycle (Part g).**
Combat state is Novel-scoped — it persists when the story ends via `set_badge("none")` or resumes via `set_badge("player")` or `set_badge("game_master")`. `manage_novel (action: end)` discards the combat state along with all other Novel state. When a story resumes mid-combat, the combat continues from its current round and turn position — the turn order, participant states, and round counter are unchanged. When a story resumes and no combat was active, play begins from the current scene state.
**REQ-203 — Combat-init guard.** When the server detects a `manage_combat (action: init)` call while combat is already active, it SHALL return `[ERROR] [STATE_CONFLICT]` with the text "Combat already active — call `manage_combat (action: end)` first." The server modifies no combat state, and the existing combat continues unchanged.
*Acceptance criterion:* `manage_combat (action: init)` followed by a second `manage_combat (action: init)` call returns
`[STATE_CONFLICT]` and the active combat's round and turn order are unchanged by the
rejected call.
_Check:_ T246.

**REQ-204a — Combat participant validation (Part a).**
`manage_combat (action: init)` SHALL validate every participant ID against the Novel's known entities and named NPCs. Participants that resolve are added to the turn order. Participants that do not resolve to any known entity or NPC SHALL produce `[ERROR] [NOT_FOUND]` enumerating the unresolvable IDs and the complete list of valid entity and NPC identifiers. Validation occurs before any initiative rolls or turn-order construction — a rejected `manage_combat (action: init)` call leaves no combat state active.

**REQ-204b — Combat participant validation (Part b).**
The server exempts danger entries (which have no persistent IDs) from this validation. *Acceptance criterion:* `manage_combat (action: init, participants=["nonexistent"])` with no entities imported returns `[NOT_FOUND]` enumerating "nonexistent" and listing valid entity/NPC IDs; no combat state is created; `manage_context (action: recap)` reports no pending confrontation. _Check:_ T247.
**REQ-205a — Mid-combat participant changes (Part a).**
The Game Master may add or remove participants during active combat via `manage_combat (action: add_participant)` and `manage_combat (action: remove_participant)` tools. Both are Game Master only. Participants added during combat are inserted into the turn order immediately after the current turn position, preserving the existing turn order for all other participants. Added participants that do not resolve to a known entity or NPC SHALL produce `[ERROR] [NOT_FOUND]` with valid identifiers enumerated. The current turn pointer does not advance — the added participant acts in the same round, after the current participant's turn.

**REQ-205b — Mid-combat participant changes (Part b).**
Removing the current participant SHALL advance the turn pointer to the next participant before removal.

**REQ-205c — Mid-combat participant changes (Part c).**
Removing the last participant SHALL auto-trigger `manage_combat (action: end)` with the outcome "All participants removed." These tools are mutating operations for undo/redo purposes. The two tools SHALL appear in the audit log. *Acceptance criterion:* During active combat with participants ["hero", "goblin"], `manage_combat (action: add_participant, "wizard")` inserts wizard after hero in turn order; `manage_combat (action: remove_participant, "goblin")` removes goblin from turn order and advances pointer if goblin was current; removing the last participant from a 1-participant combat ends it with "All participants removed"; undo reverts the participant change; Player badge returns `[FORBIDDEN]`. _Check:_ T248.
**REQ-206a — Combat-round condition expiry (Part a).**
When the ruleset defines conditions that last for a fixed number of rounds or turns, the server SHALL track the remaining duration on the entity. Conditions with a round-based duration SHALL decrement their remaining counter when the affected entity's turn resolves via `manage_combat (action: advance)`. Conditions reaching zero remaining rounds SHALL be automatically removed, recorded in the audit log as a `[condition-expired]` entry with the entity ID, condition name, and the triggering combat round. The expiry occurs after the turn's actions and before the turn pointer advances — an entity's last-round effect is active for its final turn.

**REQ-206b — Combat-round condition expiry (Part b).**
The server exempts conditions without a declared duration from automatic expiry. The builder records the ruleset's condition-duration convention in RULESET_MODEL.md under `condition_durations`. *Acceptance criterion:* Apply a condition with `rounds: 1` to a participant, call `manage_combat (action: advance)` once — assert the condition is removed after the turn and the audit log contains a `[condition-expired]` entry. Apply a condition with `rounds: 0` (instant) — assert it does not decrement. Apply a condition with no `rounds` field — assert no auto-expiry occurs.

**REQ-206c — Combat-round condition expiry (Part c).**
Apply a condition with `rounds: 2` — assert it decrements to 1 after the first `manage_combat (action: advance)` and expires after the second. _Check:_ T249.
**REQ-221a — Combat-navigation interaction (Part a).**
WHEN combat is active THE world-model parser commands that change the player's location (go, enter, exit, and similar navigation verbs) SHALL return `[ERROR] [STATE_CONFLICT]` with the message "Combat is active — cannot navigate. Call `manage_combat (action: end)` first or flee per the ruleset's retreat mechanic." Inspection commands (examine, look) and non-spatial commands (take, drop on current room) SHALL continue to function — they do not move the player. The combat turn order and round counter SHALL NOT be affected by parser commands — navigation blocking prevents spatial changes but does not consume combat turns.

**REQ-221b — Combat-navigation interaction (Part b).**
The spatial-immutability contract applies regardless of whether the TTRPG ruleset defines movement restrictions during combat. The world-model layer enforces spatial immutability during combat as a narrative-integrity guard. The ruleset supersedes this guard only when it defines a specific retreat or tactical-movement mechanic. Such a mechanic explicitly permits location changes during combat. *Acceptance criterion:* During active combat with a populated world model, `run_command (action: execute, "go north")` returns `[STATE_CONFLICT]`; `run_command (action: execute, "look")` and `run_command (action: execute, "examine sword")` return `[OK]`; after `manage_combat (action: end)`, navigation resumes. _Check:_ T263.
**REQ-217a — Condition tools (Part a).**
The server applies and removes conditions via `manage_condition (action: apply, entity_id, condition, rounds?)` and `manage_condition (action: remove, entity_id, condition)`. The server SHALL validate `condition` against the ruleset's indexed condition list. Unknown conditions SHALL return `[INVALID_INPUT]` with valid conditions enumerated (REQ-059). When a bound ruleset exposes no condition list, the server SHALL accept free-form narrative condition names and SHALL NOT substitute another ruleset's condition vocabulary.

**REQ-217b — Condition tools (Part b).**
Applying the same condition to an entity that already has it SHALL return `[WARNING]` with the text "Condition already active." The server adds no duplicate and changes no other state. The `manage_condition (action: remove)` tool, when the entity does not have the condition, SHALL return `[WARNING]` with the text "Condition not present." Both tools are badge-gated per REQ-032. The Player may apply or remove conditions on their own active entity only. The Game Master may apply or remove conditions on any entity or NPC. Player attempts on other entities SHALL return `[FORBIDDEN]` with the target entity ID.

**REQ-217c — Condition tools (Part c).**
The optional `rounds` parameter on `manage_condition (action: apply)` sets the combat-round duration for REQ-206 auto-expiry — omitting it creates a condition without automatic expiry. Both tools SHALL record mutation entries in the audit log (REQ-040) and appear in `manage_context (action: recap)` condition changes (REQ-072). Applied conditions SHALL appear on `manage_character (action: sheet)` output and in `badge_briefing` entity summaries. Under the Player badge, condition entries in `manage_character (action: sheet)` and `badge_briefing` SHALL be rendered without expiry round counts — the Player sees only the condition name.

**REQ-217d — Condition tools (Part d).**
The Game Master badge SHALL include expiry round counts when the caller supplies the `rounds` parameter. *Acceptance criterion:* `manage_condition (action: apply, entity, "prone")` adds the condition and returns `[OK]`; a second call returns `[WARNING]` with "Condition already active."; `manage_condition (action: remove, entity, "prone")` removes it; `manage_condition (action: remove)` on an entity without the condition returns `[WARNING]` with "Condition not present."; applying "not_a_condition" returns `[INVALID_INPUT]` with valid conditions listed; Player `manage_condition (action: apply)` on another player's entity returns `[FORBIDDEN]`; applied condition appears on `manage_character (action: sheet)` and `badge_briefing` entity summary. _Check:_ T258.
**REQ-072a1 — Session recap (Part a1).**
`manage_context (action: recap)` returns a structured summary of the active Novel. The summary covers the session timespan (earliest to latest audit entry), active entities with final state (HP, conditions, status), completed confrontations, pending confrontations, current scene state, active lore entries and their trigger status, the current narrative directive, and current scene type. Status is a computed mechanical flag: "alive" when HP > 0, "unconscious" at HP = 0, "dead" when the ruleset's death condition applies; rulesets without a death condition SHALL report "alive" and "incapacitated".

**REQ-072a2 — Session recap (Part a2).**
`manage_context (action: recap)` also reports the last N scene state transitions (configurable), roster changes (entities created or removed in this Novel during the audit-log timespan), condition changes, and the last N significant rolls (configurable). The output is badge-filtered: the Player badge sees only own-entity data; the Game Master badge sees all. The output does not produce narrative prose — it returns structured data the LLM uses to narrate the recap.

**REQ-072b — Session recap (Part b).**
The output SHALL be a machine-parseable structure.

**REQ-072c1 — Session recap (Part c1).**
At minimum, the output SHALL contain these named fields with typed values. The `timespan_start` and `timespan_end` fields hold ISO 8601 timestamps, or null if the audit log is empty. The `entities` field holds an array of objects with `name`, `hp`, `max_hp`, `conditions`, and `status` typed fields. The `confrontations_completed` field holds an array of objects with `participants`, `rounds`, and `outcome` derived from audit-log combat lifecycles per REQ-175. The `confrontation_pending` field holds null or an object describing the active combat. The `scene` and `scene_type` fields hold the current description and the scene type. The `lore_entries` field holds an array of objects with `key` and `active`. The `narrative_directive` field holds free text or null.

**REQ-072c2 — Session recap (Part c2).**
The output also holds these fields. The `scene_transitions` field holds an array of `{from, to, timestamp}` objects for the most recent N transitions. The `roster_changes` field holds an array of `{entity_id, action` — "created" or "removed", `timestamp}`. The `condition_changes` field holds an array of `{entity_id, condition, action` — "applied" or "removed", `timestamp}`. The `significant_rolls` field holds the rolls per REQ-174. The `total_combat_rounds` field holds the total. The `story_entries` field holds an array of objects with `type`, `entry`, `timestamp`, `scene_anchor`, and `entity_ids` for the most recent N entries, default 10.

**REQ-072d — Session recap (Part d).**
Missing or inapplicable fields SHALL be present with a typed null or empty array, not omitted.

**REQ-072e — Session recap (Part e).**
The LLM reconstructs a narrative recap from these fields; the tool SHALL NOT generate recap prose. `manage_context (action: recap)` accepts optional parameters. The `session_id` parameter scopes the recap to the audit log range bounded by the matching `[session-boundary]` marker and the next marker, or the log end for the current session; when omitted, the recap spans the full log range. The `max_transitions` parameter (configurable, bounded 1–20) sets the number of scene state transitions to return. The `max_rolls` parameter (configurable, bounded 1–50) sets the number of significant rolls to return.

**REQ-072f — Session recap (Part f).**
Values outside the declared range SHALL produce `[ERROR] [INVALID_INPUT]` with the valid range enumerated. When `session_id` does not match any `[session-boundary]` marker, return `[ERROR] [NOT_FOUND]` with valid session IDs enumerated. *Acceptance criterion:* `manage_context (action: recap)` returns a structure with all named fields present, each field carrying its declared type or null/empty-array when inapplicable; the output contains no narrative prose strings outside field values; entity status reports "alive" when HP > 0, "unconscious" at HP = 0, "dead" when death condition active. _Check:_ T53, T212, T213, T214, T215.
**REQ-072g — Session recap format (Part g).**
`manage_context (action: recap)` SHALL accept an optional `format` parameter: `"markdown"` (default) or `"lonelog"`. Lonelog uses `###` scene headers, `@` entity actions, `=>` narrative outcomes, `?` GM-decision equivalents, and `d:` resolved mechanics. `manage_diagnostics (action: compress)` SHALL accept the same `format` parameter to produce compressed entries in the requested notation. Each audit entry (REQ-040) SHALL gain an optional `notation` field storing the Lonelog representation alongside the raw audit data. *Acceptance criterion:* `manage_context (action: recap, format="lonelog")` produces output in Lonelog notation; `manage_diagnostics (action: compress, format="lonelog")` produces compressed Lonelog entries; audit entries contain the `notation` field. _Check:_ T272.

**REQ-072h — Session recap (Part h).**
`manage_context (action: recap)` SHALL accept an optional `gm_notes` free-text field, populated by the caller and returned only to the Game Master badge. The field SHALL be structurally excluded from Player-badge output and SHALL never be merged with player-visible fields. `narrative_orientation` SHALL derive from `shared`-scope and revealed content only; when all source data is GM-only, the Player-badge field SHALL render the empty-state marker.
*Acceptance criterion:* a recap carrying `gm_notes` returns them under the GM badge and no `gm_notes` under the Player badge; orientation sourced only from GM-only lore returns the empty-state marker to the Player badge. _Check:_ T518.

**REQ-072i — Session recap (Part i).**
`manage_context (action: recap)` SHALL accept optional `tier` (`recent`, `session`, `arc`, or `campaign`) and `budget_tokens` (positive integer) parameters. The chosen tier's text and source pointers SHALL be returned in a `tiered_memory` field; when `tier` is omitted the field is null and the output is unchanged. Tier derivation SHALL be badge-scoped: a Player or Observer recap SHALL NOT disclose GM-sourced event entries, GM-scoped lore, or secrets from any tier. Assembly and degradation follow REQ-592. _Check:_ T699.

**REQ-279a — Narrative orientation (Part a).**
`manage_context (action: recap)` SHALL include a `narrative_orientation` field — a prose paragraph (2–4 sentences) that synthesizes the active Novel state; §6.4.1 defines the inputs. The field SHALL appear when any source data is non-empty.

**REQ-279b — Narrative orientation (Part b).**
The paragraph SHALL use plain English without tool names, status prefixes, or structured field syntax — it reads as a "Previously on…" summary a returning player can understand immediately. The field SHALL be present when any of its source data is non-empty. When all source data is empty (new Novel with no play), the field SHALL contain the empty-state marker "[No narrative history yet — your story begins here.]" `manage_context (action: recap)` SHALL include `narrative_orientation` as its first field, before the structured data blocks.

**REQ-279c — Narrative orientation (Part c).**
The paragraph is badge-filtered: Player badge sees orientation derived from `shared`-scope lore, own-entity story entries, and player-visible NPC dispositions per REQ-032. *Acceptance criterion:* After a session with a story journal decision, a narrative directive, and an active countdown, `manage_context (action: recap)` returns a `narrative_orientation` field containing a 2–4 sentence prose summary synthesizing all three sources. `manage_context (action: recap)` on a new Novel with no play returns the empty-state marker. _Check:_ T328.
**REQ-174a — Significant-roll criterion for recap (Part a).**
A significant roll for `manage_context (action: recap)` meets three conditions. Condition (a): a dice-resolution tool produced the roll (roll_save, roll_skill_check, roll_weapon_attack, roll_weapon_damage, a ruleset-equivalent, or a base-capability dice-resolution action per REQ-434, REQ-439, or REQ-441). Condition (b): the roll has an entity as participant or attacker, or it carries a mechanical consequence. The mechanical consequence may be a difficulty, a position and effect, or a momentum burn. Condition (c): the roll produced a tool output visible to at least one badge. The server excludes pure-generation table rolls (REQ-086), GM-only state queries, and rolls without an entity participant.

**REQ-174b — Significant-roll criterion for recap (Part b).**
The server SHALL track the last N significant rolls per Novel, discarding the oldest when the count reaches N+1. `manage_context (action: recap)` SHALL list significant rolls in chronological order. Each listed roll carries the tool name, entity identifier, die faces, and at most the major outcome (hit/miss/fail/success/damage amount without full transparency replay — the recap is a summary, not a transcript). _Check:_ T213.
**REQ-175a — Confrontation summary derivation (Part a).**
`manage_context (action: recap)` SHALL derive confrontation summaries from the Novel's audit log. Each completed confrontation spans a `manage_combat (action: init)` audit entry and its matching `manage_combat (action: end)` entry. The summary reports the participants (entities and named NPC identifiers from the manage_combat (action: init) entry), the round count (the `rounds_played` value on the `manage_combat (action: end)` entry, or the count of `manage_combat (action: advance)` entries divided by participant count, rounded up, when that value is absent), and the outcome (manage_combat (action: end)'s outcome field). The pending confrontation, if any, is the active combat state: participants, current round, and turn position.

**REQ-175b — Confrontation summary derivation (Part b).**
When the timespan contains no completed confrontation, `confrontations_completed` SHALL be an empty array; when no combat is active, `confrontation_pending` SHALL be null. Consecutive combats in a single audit-log timespan SHALL produce separate completed entries in chronological order. _Check:_ T214.
**REQ-073c1 — Countdowns (Part c1).**
`manage_countdown (action: set, name, ticks, type, options)`. A `round` countdown decrements automatically at the end of each combat round. A `narrative` countdown decrements only when the Game Master calls `manage_countdown (action: advance, name)` (for in-world events: time until sunrise, enemy army arrival, ritual completion, torch burnout, poison timers). Either type may carry an `on_scene_transition` flag (decrements on scene transition per REQ-125). Every countdown has a `badge_scope` — `game_master` or `shared` — and a `direction` — `decrement` (fires at `ticks <= 0`) or `increment` (fires at `ticks >= total`). Setting an existing countdown SHALL preserve fields omitted from the call.

**REQ-073c2 — Countdowns (Part c2).**
Both carry an unambiguous default preserving backward compatibility. `manage_countdown (action: advance, name)` adjusts one tick in the countdown's direction. `manage_countdown (action: remove, name)` deletes a countdown before it fires. When a countdown fires, it is recorded in the audit log with a timestamp and removed from active countdowns — its name slot freed for reuse. Expired countdowns remain in the audit log. `countdown://active` lists all active countdowns with remaining ticks, type, badge_scope, and direction, badge-filtered: only shared countdowns are visible to the Player badge.

**REQ-073c3 — Countdowns (Part c3).**
Countdowns are Novel-scoped — survive connection restarts, discarded by `manage_novel (action: end)`. Countdown tools are Game Master only; the Player badge reads active countdowns via `badge_briefing` and resource URIs. *Acceptance criterion:* A shared countdown "torch" (3 ticks) appears in both badges' briefings; a GM-only countdown "patrol" appears only in the GM briefing; `manage_countdown (action: advance, "patrol")` at tick 1 fires and removes it. _Check:_ T54, T139.
**REQ-329a — Countdown-world coupling (Part a).**
Countdowns SHALL accept an optional `trigger` array with world-model event types. The server supports three trigger types: `on_room_enter(<room_id>)` after parser navigation into the room, `on_thing_take(<thing_id>)` after the thing is taken, and `on_door_open(<exit_ref>)` after the exit's door is opened. A trigger MAY carry a signed integer suffix (`+N` or `-N`) applied as a raw tick delta; without a suffix it advances the countdown by one tick in its `direction`. A positive delta SHALL clamp at the countdown's `total`. Multiple triggers per countdown SHALL be permitted — if any trigger matches, the countdown applies that trigger's delta. Trigger resolution is mechanical — the countdown fires regardless of narrative framing.

**REQ-329b — Countdown-world coupling (Part b).**
A countdown with no `trigger` array SHALL use existing advancement behavior (manual `manage_countdown (action: advance)` or round/narrative type advancement). Triggers SHALL NOT replace existing advancement — a round countdown with a trigger advances on both round completion AND trigger match. *Acceptance criterion:* `manage_countdown (action: set, "ambush", 3, type="narrative", triggers=["on_room_enter(guard_room)"])` — parser navigation into the guard room advances the countdown by one tick. A countdown without triggers behaves as before. A round countdown with a trigger advances on both round end and trigger match. A trigger with a `+N` suffix adds N ticks, clamping at `total`, without firing a decrement countdown. _Check:_ T373, T376.
**REQ-289a — Vow tracking (Part a).**
The Game Master may track narrative vows — intangible promises, quests, or obligations that bind entities or the party. `manage_vow (action: set, name, description, parties, difficulty, scope)` creates a vow. The `name` field is a unique identifier. The `description` field holds the vow's substance (a sentence). The `parties` field holds an array of entity, NPC, or faction IDs bound by the vow. The `difficulty` field is one of `troublesome`, `dangerous`, `formidable`, `extreme`, or `epic`, and it determines the rank track. The `scope` field is one of `game_master`, `shared`, `faction`, or `party`, and it sets badge visibility per REQ-032. A `set` whose `name` already exists SHALL update the vow in place, preserving omitted fields.

**REQ-289b — Vow tracking (Part b).**
A vow's rank track has 10 milestones per difficulty rank (troublesome = 10, dangerous = 20, formidable = 30, extreme = 40, epic = 50). `manage_vow (action: milestone, vow_name)` advances the milestone counter by one.

**REQ-289c — Vow tracking (Part c).**
When milestones reach the rank track total, the vow is complete and `manage_vow (action: resolve)` becomes available. The `manage_vow (action: resolve, vow_name, outcome, consequences)` call closes the vow: the vow moves from active to resolved state, the server stores the outcome (free-text summary), and the server records `consequences` (free-text narrative effects) as a `consequence` story journal entry per REQ-246. The `manage_vow (action: forsake, vow_name, reason)` call abandons a vow — the vow moves to `forsaken` state and drops out of active displays; the server records the reason alongside the vow.

**REQ-289d — Vow tracking (Part d).**
Active vows appear in `badge_briefing` (`narrative_threads` section per REQ-281) and `manage_context (action: recap)` (`narrative_orientation` per REQ-279). Resolved and forsaken vows appear in `manage_context (action: recap)` with their state and outcome/reason — a forsaken vow is surfaced with the `[vow-forsaken]` marker. Vow state persists with the Novel and is included in `manage_novel (action: save_context)` captures (REQ-232).

**REQ-289e — Vow tracking (Part e).**
Vow tools are Game Master only; the Player badge reads vow state via `badge_briefing` and `manage_context (action: recap)` when the vow's scope is `shared` or `party`. *Acceptance criterion:* `manage_vow (action: set, "Find the Crown", "Recover the lost Crown of Alara", parties=["pc_1", "pc_2"], difficulty="dangerous", scope="shared")` creates a vow with a 20-milestone track. `manage_vow (action: milestone, "Find the Crown")` advances the counter. `manage_vow (action: resolve, "Find the Crown", "The Crown is found in the Dragon's hoard", "The kingdom is restored")` moves the vow to resolved. `manage_vow (action: forsake, "other_vow", "Too dangerous")` marks it forsaken. _Check:_ T335.

**REQ-289f — Vow milestone description consistency.**
A vow whose `description` contains an explicit `Milestones:` list SHALL declare a number of list entries equal to its `rank_track`. The explicit list is the `Milestones:` marker line plus its contiguous bulleted or numbered entries; prose outside that list SHALL NOT be parsed. `manage_vow (action: set)` on creation or in-place update SHALL refuse a mismatch with `[ERROR] [STATE_CONFLICT]` naming the vow and both counts. `manage_archive (action: import)` SHALL refuse such a vow in every mode and report it in `dry-run`. Persisted Novels SHALL load unchanged and report findings as warnings through `manage_diagnostics (action: verify)`. _Check:_ T822.
**REQ-322a — Vow-countdown coupling (Part a).**
WHEN `manage_vow (action: set)` creates a vow (REQ-289), THE engine SHALL offer a countdown creation suggestion in the `narrative_threads` section of `badge_briefing`: the suggestion carries the vow name, a proposed countdown name (`vow:<vow_name>`), and the vow's milestone total as the tick count. The GM may accept via `respond_decision` to auto-create a countdown with `clock_type: mission` linked to the vow. WHEN `manage_vow (action: milestone)` advances a vow, if a linked countdown exists with name `vow:<vow_name>`, THE engine SHALL advance that countdown by one tick. WHEN a linked countdown fills, the countdown fires its completion AND the vow becomes eligible for `manage_vow (action: resolve)`.

**REQ-322b — Vow-countdown coupling (Part b).**
WHEN `manage_vow (action: resolve)` or `manage_vow (action: forsake)` closes a vow, any linked countdown with name `vow:<vow_name>` is removed. The coupling is optional — the GM may decline the suggestion and manage vows via milestones alone (current behavior). Vow-countdown links SHALL survive Novel persistence and SHALL be included in `manage_novel (action: save_context)` captures (REQ-232).

**REQ-322c — Vow-countdown coupling (Part c).**
For shared-scope vows, the countdown suggestion and linked countdown state SHALL be visible in Player and Observer `badge_briefing` `narrative_threads`; GM-scope vow countdowns remain GM-only. *Acceptance criterion:* `manage_vow (action: set, "Find Crown", ..., difficulty="dangerous")` produces a countdown suggestion in `badge_briefing`. Accepting creates a 20-tick `clock_type: mission` countdown named `vow:Find Crown`. `manage_vow (action: milestone, "Find Crown")` advances both the milestone counter and the countdown.

**REQ-322d — Vow-countdown coupling (Part d).**
Filling the countdown makes the vow eligible for `manage_vow (action: resolve)`. `manage_vow (action: resolve, "Find Crown", ...)` removes the countdown. _Check:_ T369.

#### Entities, NPCs, and Adventure Content

**REQ-074a — Multi-entity support (Part a).**
A Novel may contain multiple entities under the same badge. The roster may hold multiple entities for the player. `entities://` lists all Novel entities visible to the active badge. One entity is the active entity — the default target for tools that accept an `entity_id` when no `entity_id` is supplied. The first imported entity is the active entity by default. `manage_character (action: set_active, entity_id)` switches the active entity and is always callable regardless of badge. A `go` action SHALL move every present entity, not only the active one, and SHALL update the scene location to the new room.

**REQ-074b — Multi-entity support (Part b).**
The `party` resource (`party://current`) lists all player-owned entities with summary stats: name, active status, HP, conditions, and `present` flag (derived from the most recent `manage_scene (action: set)` `characters_present` parameter per REQ-307). REQ-030 scoping is unchanged — one user per connection, no multiplayer. The active entity also establishes the narrative POV per REQ-220. *Acceptance criterion:* Creating and importing two entities produces two entries in `entities://`; `manage_character (action: set_active, entity_02)` switches the default target for entity_id-optional tools. _Check:_ T55.

**REQ-074c — Multi-entity support (Part c).**
Calling `manage_character (action: import, roster_id)` for a roster entity whose Novel already contains a copy (matched by roster source ID, not Novel entity ID) SHALL return `[STATE_CONFLICT]` identifying the existing Novel entity by name and ID. The hint reads: "Entity already imported as `<name>` (`<entity_id>`)." This prevents silent entity duplication within a Novel. The constraint is per-Novel — the server permits importing the same roster character into two different Novels. _Check:_ T220.
**REQ-176a — Entity removal (Part a).**
(Game Master only) that removes an entity from the active Novel. Removing the active entity SHALL clear the active entity field; the next imported or explicitly activated entity becomes active. Removing the last entity SHALL leave `active_entity_id` null and clear `characters_present`. `party://current` SHALL exclude removed entities. The roster baseline is unaffected — `manage_character (action: import)` using the same roster ID after removal creates a fresh copy. Entity removal is a mutating operation for undo/redo purposes.

**REQ-176b — Entity removal (Part b).**
Player badge attempts return `[FORBIDDEN]`. *Acceptance criterion:* `manage_character (action: remove, "character_02")` removes the entity from `entities://`; `party://current` no longer lists it; the roster baseline is unchanged; re-importing the same roster ID creates a fresh entity copy. _Check:_ T216.
**REQ-177 — Roster entity removal.** The server SHALL provide a
`manage_character (action: roster_remove, roster_id)` tool (callable with the Editor badge or Game Master badge)
that removes a character from the roster. Removing a roster character does not affect any
Novel that has already imported it — existing Novel entity copies survive independently.
Player badge attempts return `[FORBIDDEN]`. When the roster ID does not exist, SHALL return
`[NOT_FOUND]` with valid roster IDs enumerated.
*Acceptance criterion:* `manage_character (action: roster_remove, "character_01")` removes the entry from
`roster://`; a Novel that previously imported it retains its copy; re-creating a character
with the same name creates a new roster entry with a different ID.
_Check:_ T217.

**REQ-178a — Roster listing (Part a).**
The server SHALL provide a `manage_character (action: roster_list)` tool, callable under any badge with no restrictions. The tool returns a structured listing: for each roster entry, the roster ID, name, race, class, and level. When no characters exist in the roster, the tool SHALL return an empty-state marker. The `novel_setup` prompt (REQ-089) SHALL source its roster character list from this tool's output rather than constructing the list independently.

**REQ-178b — Roster listing (Part b).**
The `roster://` resource (REQ-022) SHALL be populated from the same data source — `roster://<type>` groups entries by type (e.g., class, race), and `roster://<id>` returns the full entity data for a single roster entry including personality fields and voice examples. *Acceptance criterion:* `manage_character (action: roster_list)` returns all roster entries with ID, name, race, class, level; `roster://character_01` returns full data; an empty roster returns the empty-state marker. _Check:_ T219.
**REQ-075a — Named-NPC state (Part a).**
`manage_npc (action: create, name)`. NPCs are Novel-scoped with URIs (`npc://<id>`); with no active Novel, `create` writes a Codex entry of kind `npc` per REQ-088e. Only `name` is a required field; optional fields include `description`, `disposition`, `location`, and any ruleset-derived stat fields as partial entries (all optional). NPCs may participate in confrontations alongside entities and dangers (REQ-043). `manage_npc (action: update, id, fields)` mutates NPC fields; providing a field not previously set on the NPC SHALL extend the NPC's field surface — the field is added with the supplied value. _Check:_ T797.

**REQ-075b — Named-NPC state (Part b).**
Null or empty-string values SHALL clear the field without removing it from the NPC's known field set. `manage_npc (action: remove, id)` deletes an NPC. `npcs://` lists all active Novel NPCs. NPC state persists with the Novel; a Codex-backed NPC created without a Novel is not Novel-persisted and is read with `manage_codex (action: get)`. All NPC tools are Game Master only; the Player badge reads NPC state via `badge_briefing` and resource URIs.

**REQ-075c — Named-NPC state (Part c).**
Every NPC SHALL carry depth metadata: `appearance_count` (incremented each time the NPC appears in a scene or `badge_briefing` references it), `first_seen` (ISO 8601 timestamp of first appearance), and `last_seen` (ISO 8601 timestamp of most recent appearance). `badge_briefing` SHALL include a depth signal for each NPC. NPCs with `appearance_count < 3` display with name and description only. NPCs with `appearance_count >= 3` display with a `[recurring]` marker and the count ("3 appearances across 2 sessions"). NPCs with `appearance_count >= 10` display with a `[campaign]` marker. `manage_context (action: recap)` SHALL include an NPC relationship heatmap: for each NPC with `appearance_count > 1`, the number of sessions they appeared in and the number of distinct scenes.

**REQ-075d — Named-NPC state (Part d).**
An NPC not seen in 5 or more sessions SHALL carry a `[distant]` marker in `badge_briefing`. The depth metadata is automatically maintained by the server — the GM does not set it directly. *Acceptance criterion:* `manage_npc (action: create, "Innkeeper")` produces an NPC with `npc://<id>` URI; `manage_npc (action: update, id, {disposition: "friendly"})` changes the field; `manage_npc (action: remove, id)` deletes it. An NPC appearing in 3 scenes across 2 sessions displays `[recurring]` in `badge_briefing` with the appearance count.

**REQ-075e — Named-NPC state (Part e).**
An NPC not seen in 5 sessions carries `[distant]`. `manage_context (action: recap)` includes an NPC relationship heatmap with session and scene counts. _Check:_ T56.
**REQ-075f — Named-NPC state (Part f).**
Every NPC MAY carry a GM-only `mind` object holding `private_journal`, `directive`, `auto_play`, `identity_core`, and `shared_notes`. Mind content SHALL be excluded from every Player-badge surface. It persists with the Novel and SHALL be included in export, clone, checkpoints, and archive (REQ-240, REQ-241, REQ-334). Setting or clearing mind fields is Game Master only. *Acceptance criterion:* an NPC with a populated mind renders no mind content under the Player badge; GM surfaces include it; export/import round-trip preserves it. _Check:_ T513, T722.

**REQ-075g — Named-NPC state (Part g).**
Every NPC MAY carry an optional `talkativeness` integer from 0 to 100 describing how frequently it speaks in a multi-NPC social scene: 0 speaks only when named, 100 always volunteers. The field persists with the Novel, is set and cleared through `manage_npc (action: create|update)`, and is Game Master only on read. When unset, the server uses the range midpoint. *Acceptance criterion:* an NPC created without the field uses the midpoint; setting it to 0 suppresses unmentioned selection in a social scene. _Check:_ T723.

**REQ-075h — NPC card import (Part h).**
`manage_npc (action: import_card, card, source, license?, confirm_lore?)` SHALL import a Character Card V3 JSON object as a Novel NPC, mapping `name` to `name`, `description` to `description`, `personality` to `persona`, and `mes_example` to `voice_examples`. `system_prompt` and `post_history_instructions` SHALL NOT be imported, `character_book` SHALL be imported only when `confirm_lore` is true, and assets SHALL NOT be imported. The import SHALL record provenance, mark the NPC `[imported]`, report unsupported fields, enforce a 256 KB cap, and remain inert narrative context. *Acceptance criterion:* a card imports with provenance; a card carrying a system prompt imports it nowhere and reports the field. _Check:_ T724.

**REQ-075i — NPC card export (Part i).**
`manage_npc (action: export_card, npc_id)` SHALL emit a Character Card V3 JSON object from a Novel NPC, mapping `persona` to `personality`, `voice_examples` to `mes_example`, and provenance to `creator_notes` and `source`. Unset fields SHALL be omitted. The export SHALL include no Novel secrets, mind content, or ruleset stats. *Acceptance criterion:* export followed by import round-trips name, description, persona, and voice examples without leaking mind content. _Check:_ T725.
**REQ-075j — COF NPC import (Part j).**
`manage_npc (action: import_cof, cof_path, source, license?)` SHALL read a
COF 1.x container (ZIP; stored or deflate; 8 MB compressed / 16 MB total /
1 MB per entry / 500 entries / 200:1; traversal refused), map the personality
card to name, description, and persona, and import structured memories as
subjective records with predicate `remembers`, the gist as object, mapped
salience, nature-derived origin, and disclosure defaulting to `secret`. It SHALL record provenance, mark the NPC `[imported]`,
report unsupported categories, and remain inert narrative context. Media,
psyche, and files SHALL be reported, not imported. Rights and age per REQ-075k.
*Acceptance criterion:* the fixture imports with provenance and one memory; an
oversized or traversal archive is refused. _Check:_ T782.

**REQ-075k — COF rights, consent, and age mapping (Part k).**
A COF import SHALL map `rights.permissions`, `rights.consent`, `tags.content`,
and the default preset's depicted age onto the NPC as inert `import_metadata`
(REQ-444). It SHALL refuse a container whose content class requires a
permission the container denies, or whose `sexual` or `nudity` class lacks a
declared age of 18 or more, returning `[ERROR] [INVALID_INPUT]` naming the
contradiction; Appendix O.14 lists the closed mapping. Absent fields stay
absent. The NPC card SHALL show the permissions, depicted age, and content
class to every badge and the consent record only to the Game Master. No COF
export path exists. *Acceptance criterion:* a fixture carrying a right and an
age shows both on the card; a contradictory container is refused. _Check:_
T809.

**REQ-119a — NPC stat block reference (Part a).**
`manage_npc (action: create)` accepts an optional ruleset reference — the name of a monster, NPC template, or stat block entry from the indexed ruleset. When a reference matches a ruleset entry, the builder populates the NPC's stat fields from that entry's baseline values as defined by the ruleset. Any caller-supplied stat fields override the referenced values.

**REQ-119b — NPC stat block reference (Part b).**
A reference that does not match any ruleset entry returns `[ERROR] [NOT_FOUND]` with valid reference names enumerated. *Acceptance criterion:* `manage_npc (action: create, "Goblin", ruleset_reference="Goblin")` populates stat fields from the ruleset entry; an unknown reference returns `[NOT_FOUND]` with valid names. _Check:_ T126. Reference-populated fields are additive to the builder-determined NPC stat surface (REQ-123).

**REQ-119c — NPC stat block reference (Part c).**
A reference entry may carry fields beyond the builder's discovered conventions — those fields SHALL be included on the NPC and count as part of the NPC's stat block for rendering (REQ-120) and resource URI output (REQ-121). Caller-supplied fields that match reference field names override the referenced values; caller-supplied fields that do not match any reference field name SHALL extend the NPC's stat surface.

**REQ-119d — NPC stat block reference (Part d).**
A reference field may collide in name with a builder-determined stat field that uses a different ruleset-native name. The server SHALL surface the colliding field under the reference field's name, and the builder records the name mapping in RULESET_MODEL.md.
**REQ-120 — NPC rendering.** The server renders NPC stat blocks through the
same mechanism it uses for entity character sheets. An NPC identifier produces a
stat block containing all populated stat fields, current conditions, and narrative
fields (description, disposition, location, and any personality fields per REQ-122)
in the ruleset's baseline stat-block format. An identifier that resolves to neither
an entity nor an NPC returns `[ERROR] [NOT_FOUND]`. The Game Master badge sees all
fields; the Player badge sees only fields visible in `badge_briefing`.
*Acceptance criterion:* `manage_character (action: sheet, entity_id="npc_01")` renders the NPC
stat block in ruleset format; an unknown ID returns `[NOT_FOUND]`.
_Check:_ T127.

**REQ-121 — NPC resource URIs.** The server registers `npc://<id>` for each
active NPC in the current Novel, returning the NPC's full stat block and narrative
fields, and `npcs://` returning a list of all active NPCs with summary fields
(name, disposition, location). Resources are badge-filtered: Game Master sees all
fields; Player sees summary fields only. Resources are re-registered on Novel
switch and removed on `manage_novel (action: end)`.
*Acceptance criterion:* `npc://<id>` returns the NPC's full stat block and narrative
fields; `npcs://` lists all active NPCs with summary fields; both are badge-filtered.
_Check:_ T128.

**REQ-122a — NPC narrative fields (Part a).**
Named NPCs (REQ-075) may carry narrative personality fields following the same contract as entity personality fields (REQ-077): `description`, `voice`, `background`, `goals`, and `voice_examples`. The `manage_character (action: personality)` and `manage_character (action: voice)` tools set these fields and accept an NPC identifier alongside entity identifiers. NPC narrative fields are Novel-scoped — NPCs have no roster; fields persist only with the Novel. The narrative personality fields remain inert narrative context and do not influence mechanical resolution. Setting narrative fields on an NPC is Game Master only.

**REQ-122b — NPC narrative fields (Part b).**
The server surfaces the fields in `badge_briefing` and at `npc://<id>/personality`. *Acceptance criterion:* `manage_character (action: personality, "npc_01", {voice: "gruff, clipped sentences"})` sets NPC narrative fields; `npc://npc_01/personality` returns them; these fields are inert and do not influence combat resolution. _Check:_ T129.
**REQ-156 — NPC description field.** The `description` field listed in
REQ-075 and the `description` personality field in REQ-122 refer to the same
NPC property. Setting description via either `manage_npc (action: create, description=...)`
or `manage_character (action: personality, entity_id, {description: ...})` SHALL write to the same
field. The most recent write wins.
A read via `npc://<id>`, `manage_character (action: sheet)`, or `npc://<id>/personality`
SHALL return the same value from all surfaces.
*Acceptance criterion:* `manage_npc (action: create, "Guard", description="Tall")` then
`manage_character (action: personality, entity_id, {description: "Suspicious"})` produces an NPC
whose description reads "Suspicious" at `npc://<id>`, `manage_character (action: sheet)`,
and `npc://<id>/personality`.
_Check:_ T191.

**REQ-123 — Builder-defined NPC stat fields.** The stat fields exposed on NPCs
are determined by the builder from the ruleset during discovery — not enumerated in
the specification as a fixed set. The builder derives the NPC stat surface from the
ruleset's own stat-block conventions. The `manage_npc (action: create)` and `manage_npc (action: update)` tools
expose builder-determined fields as optional parameters. Every field is optional
except `name` (per REQ-075). A ruleset with no discovered NPC stat conventions
produces an NPC surface with only narrative fields.
*Acceptance criterion:* A ruleset defining AC, HP, and Speed as NPC stat
conventions produces `manage_npc (action: create)` with those parameters; a ruleset with no
stat conventions produces only narrative fields.
_Check:_ T130.

**REQ-124a — NPC damage resolution (Part a).**
Damage-resolution tools accept NPC identifiers as target parameters alongside entity identifiers. The reference server's damage-resolution surface is `manage_combat (action: damage)`, which accepts entity and NPC identifiers as `target_id`. When an NPC is the target, the tool resolves damage against the NPC's defensive stats using the ruleset's own damage model — deducting HP, wounds, or the ruleset's loss-of-effectiveness metric — and reports the result with full transparency (per REQ-003). An NPC reduced to or below the ruleset's zero-health threshold is marked with the ruleset-defined incapacitation condition.

**REQ-124b — NPC damage resolution (Part b).**
Damage resolution against NPCs is snapshot-able and audited. *Acceptance criterion:* `manage_combat (action: damage, attacker_id="hero", target_id="npc_01", weapon="longsword", dice="1d8", amount=3)` reduces NPC HP; zero HP applies the ruleset's incapacitation convention; the result and audit entry name the weapon, dice, total, and HP change; the damage is snapshot-able. _Check:_ T131.
**REQ-076b1 — Scene-state ledger (Part b1).**
The server maintains a Novel-scoped narrative scene via `manage_scene (action: set, description, ...)`. In addition to `description` (required), the tool accepts optional fields: `location`, `atmosphere` (per REQ-076a), `scene_type` (per REQ-087), `narrative_directive` (per REQ-081), `skip_transition_hook` (per REQ-125), and `characters_present` (per REQ-307 — array of entity IDs present in this scene; omitted defaults to all imported entities). The `time_of_day` field is derived per REQ-665 and is not authored. When `location` resolves to a world-model room (REQ-326), the room provides spatial truth for the scene — the GM's `description` is narrative framing. Fields omitted from a repeat `set` SHALL preserve their stored values.

**REQ-076b2 — Scene-state ledger (Part b2).**
Each call creates a timestamped entry in the audit log; previous entries are retained in audit history. `scene://current` returns the most recent scene state. `scene://history` returns up to a configurable maximum of the most recent entries. When the cap is exceeded, the most recent entries are returned with a count of suppressed entries and a `[truncated]` marker. The full scene history is available in the audit log (REQ-040). All entries are badge-filtered. Scene state is narrative context. Scene state does not influence mechanical resolution or search results.

**REQ-076b3 — Scene-state ledger (Part b3).**
Guidance surfaces (badge_briefing tool ordering, run_command (action: suggest) filtering per REQ-087, and lore trigger matching per REQ-083) may be informed by scene description and type — these are navigation and narrative reactivity, distinct from mechanical resolution. The server maintains a Novel-scoped `scene_tick` counter, initialized to zero when the Novel is created and reset to zero on each scene transition. The tick increments by one each time `manage_combat (action: advance)` resolves a full combat round (wraps from last participant to first). The tick appears in `badge_briefing` for the Game Master badge only, in the Scene section.

**REQ-076b4 — Scene-state ledger (Part b4).**
The tick is a pacing aid — it does not trigger mechanics. The `manage_scene (action: set)` tool is Game Master only; the Player badge reads scene state via `badge_briefing` and `scene://current`. Scene state persists with the Novel. *Acceptance criterion:* Three `manage_scene (action: set, ...)` calls produce three timestamped entries in `scene://history`; scene state is narrative context and does not change search results for mechanical terms. _Check:_ T57, T112, T132, T137.

**REQ-076b5 — Scene-state ledger (Part b5).**
WHEN `manage_scene (action: set)` references a location that has established lore entries (REQ-083) and the new scene description contradicts an established property of that location, THE server SHALL emit a `[WARNING]` naming the contradiction and the conflicting lore entry. The warning SHALL NOT block the scene change — the GM may override — but SHALL surface the inconsistency for the GM's awareness.

**REQ-076b6 — Scene-state ledger (Part b6).**
The check SHALL compare against: (a) lore entries with `badge_scope: "game_master"` or `"shared"` whose trigger keywords match the location name; (b) NPC dispositions set explicitly (not creation defaults) for NPCs whose `location` field matches the scene location.

**REQ-076b7 — Scene-state ledger (Part b7).**
The check is keyword-based and does not perform semantic analysis. A lore entry stating "the Inn feels crowded" with a trigger keyword "Inn" SHALL produce a `[WARNING]` when a scene description contains "the empty Inn." *Acceptance criterion:* Set a lore entry for "Blackwood Inn" with content "crowded and noisy" and trigger "Blackwood." Call `manage_scene (action: set, "The Blackwood Inn is quiet and deserted.")` — assert `[WARNING]` naming the lore entry. Call `manage_scene (action: set, "The Blackwood Inn is bustling as always.")` — assert no warning. _Check:_ T331.
**REQ-076a1 — Structured scene fields (Part a1).**
`manage_scene (action: set)` accepts optional structured fields alongside the required `description`. The `location` field names a place within the world. The `time_of_day` field reports the clock's current named period (REQ-665); it is not authored. The `atmosphere` field holds mood, weather, or sensory qualities, such as "tense, foggy, silent". The `scene_type` field holds one or more type tags from the canonical catalog: `combat`, `social`, `exploration`, or `neutral`, per REQ-087. The `narrative_directive` field holds a standalone directive string or an array of labeled directives per REQ-081. The server surfaces these fields in `badge_briefing` alongside the description, in `scene://current`, and in `scene://history` entries.

**REQ-076a2 — Structured scene fields (Part a2).**
They are narrative context — inert data that does not influence mechanical resolution. All fields persist with the Novel. The Player badge reads them via `badge_briefing` and `scene://current`; write access is Game Master only. *Acceptance criterion:* `manage_scene (action: set, "dark cavern", location="Underdark", atmosphere="tense, dripping water")` surfaces the description, location, and atmosphere in `scene://current`, whose `time_of_day` equals the clock's derived period. _Check:_ T133.
**REQ-252a — Narrative fast-forward (Part a).**
The Game Master may skip intervening narrative time via a `fast_forward` parameter on `manage_scene (action: set)`. When present, the fast-forward SHALL produce a bridging summary of what transpired during the skipped interval. The summary covers countdowns, location lore entries, and NPC state changes. `narrative` countdowns advance by the caller-declared interval and `round` countdowns advance proportionally. Location lore entries appear when their triggers match the new scene. NPC state changes come from the `changes` array the GM declares (position, disposition, condition).

**REQ-252b — Narrative fast-forward (Part b).**
The bridging summary SHALL be recorded in the audit log as a `[fast-forward]` entry containing the interval description, countdown adjustments, NPC updates, and lore triggers activated. `fast_forward` accepts three parameters. The `interval` parameter holds free text describing the skipped period — "three days of uneventful travel". The `changes` parameter holds an optional array of NPC state assertions. The `skip_countdowns` parameter is an optional boolean — when true, the server does not advance countdowns, preserving their state for later use. The fast-forward is snapshot-able, and undo restores the pre-fast-forward state.

**REQ-252c — Narrative fast-forward (Part c).**
Caller SHALL omit `skip_transition_hook` when setting `fast_forward` — the transition hook fires after the server generates the bridging summary. Player badge returns `[FORBIDDEN]`. *Acceptance criterion:* `manage_scene (action: set, "The castle gates", fast_forward={interval: "three days of travel", changes:[{npc_id:"guard_1", location:"castle gate"}])` produces an audit entry with the bridging summary, advances narrative countdowns by 3 days, and updates guard_1's location. Undo restores the pre-fast-forward scene state and countdown positions. _Check:_ T312.
**REQ-307a — Entity presence (Part a).**
The server tracks a `last_location` field, derived from the most recent `manage_scene (action: set)` call that listed the entity in its `characters_present` parameter (REQ-076). When the caller omits `characters_present`, all imported entities count as present (backward compatible). `party://current` SHALL include a `present` boolean per entity.

**REQ-307b — Entity presence (Part b).**
Entities listed in `badge_briefing` SHALL carry a `[not present]` marker and their `last_location` when their `present` flag is false. `manage_character (action: set_active)` to a non-present entity SHALL NOT produce an error. The active entity switches, and the `knowledge_state` section renders the "Entity not present" marker per REQ-109. A GM-only `manage_staging (action: presence, entity_ids, location?)` tool SHALL allow the GM to declare presence explicitly — setting `characters_present` on the current scene without altering other scene fields.

**REQ-307c — Entity presence (Part c).**
Calling `manage_staging (action: presence, [])` marks all entities as not present; calling it with all entity IDs restores full-party presence. Presence state persists with the Novel. *Acceptance criterion:* After `manage_scene (action: set, "Dark corridor", characters_present=["rogue_01"])`, `party://current` shows the rogue as present and other entities as not present. `manage_staging (action: presence, ["wizard_01"], "Camp")` updates presence without changing scene description. Entity listing in `badge_briefing` marks non-present entities with `[not present]`. _Check:_ T351.
**REQ-308a — Knowledge gating by presence (Part a).**
An entity's knowledge state SHALL be scoped to the scenes it attended. An entity gains percepts — revealed secrets, triggered lore, NPC relationship changes — only from scenes where it was listed in `characters_present` (REQ-307). Percepts gained from attended scenes are retained regardless of current presence. When the active entity was not present for a percept, that percept SHALL NOT appear in the entity's `knowledge_state` section. When the active entity is not present in the current scene, the `knowledge_state` section SHALL render "[Entity not present in this scene]" above the entity's retained knowledge.

**REQ-308b — Knowledge gating by presence (Part b).**
The GM controls when information crosses character boundaries via existing tools. `manage_lore (action: reveal)` makes secrets known to other entities. `manage_lore (action: set)` with matching triggers extends lore to entities not present. Story journal entries record character-to-character information sharing. *Acceptance criterion:* A scene with only the rogue present where the trap secret is revealed to the rogue, then a scene with only the wizard, then a reunion scene — assert the rogue retains trap knowledge, the wizard does not until `manage_lore (action: reveal, "floor_trap", "wizard_01")`. _Check:_ T352.
**REQ-330a — Knowledge-world coupling (Part a).**
WHEN an entity explores rooms via parser navigation (`run_command (action: resolve)` per REQ-323 or `run_command (action: execute)` per REQ-196), the entity SHALL be auto-added to presence for that scene/room. Rooms visited via exploration SHALL produce knowledge state entries: room names visited, visible things examined, NPCs encountered. Exploration-derived knowledge SHALL be retained per REQ-308 — once an entity has visited a room, it knows the room regardless of current presence.

**REQ-330b — Knowledge-world coupling (Part b).**
The `knowledge_state` briefing section SHALL include exploration-derived entries alongside revealed secrets — grouped as "Explored" (rooms visited, things seen) and "Learned" (secrets revealed via `manage_lore (action: reveal)`). The GM's explicit `characters_present` on `manage_scene (action: set)` (REQ-307) SHALL remain the primary presence mechanism — exploration presence supplements, it does not replace.

**REQ-330c — Knowledge-world coupling (Part c).**
When the GM sets `characters_present` that conflicts with exploration presence, the explicit GM declaration wins. *Acceptance criterion:* A character in room "Entrance" navigates via `run_command (action: resolve)` to "Guard Room" — `knowledge_state` includes "Guard Room" under "Explored" with timestamp. Moving to "Chapel" adds Chapel. Returning to "Guard Room" does not create a duplicate entry. `manage_scene (action: set, "Camp", characters_present=["pc_1"])` overrides exploration presence — pc_1 is present in Camp regardless of prior room. _Check:_ T374, T377.
**REQ-311a — NPC memory model (Part a).**
EACH NPC SHALL maintain a per-NPC memory of its interactions with player entities, independent of the global knowledge system (REQ-308).

**REQ-311b — NPC memory model (Part b).**
The NPC memory records four kinds of data. Witnessed events hold what the NPC observed when present per REQ-307: entity actions, dialogue context, mechanical outcomes, and story journal entries the NPC attended. Contact history holds per-player-entity encounter counts with timestamps, disposition history, and "no prior contact" markers for entities the NPC has not encountered. Emotional state derives from recent interactions — disposition trends, stress markers, and goal proximity — and surfaces as a one-sentence summary in `badge_briefing` alongside personality fields. State evolution holds automatic disposition updates when player entities interact with the NPC via combat, social checks, or mechanical outcomes, without requiring a GM tool call.

**REQ-311c — NPC memory model (Part c).**
FOR each player entity the NPC has interacted with, the engine SHALL record party knowledge: entity name, apparent capabilities, relationship status, and recent interactions with timestamps. An NPC who has never met an entity carries a "no prior contact" marker. The engine SHALL derive emotional state from disposition trends, stress markers, and goal proximity, surfaced as a one-sentence summary in `badge_briefing` alongside personality fields.

**REQ-311d — NPC memory model (Part d).**
WHEN a player entity interacts with an NPC — via combat, social checks, or mechanical outcomes — the engine SHALL update the NPC's memory and disposition automatically without requiring a GM tool call; the GM may override via `manage_npc (action: update)`. WHEN an NPC is present in the current scene, THE engine SHALL surface the NPC's memory in `badge_briefing` as an `## NPC Memory` section within the entity personality group (REQ-109). The section SHALL include: a one-sentence emotional state summary, a summary of the NPC's last 3 interactions with present player entities, and any goals the NPC is pursuing.

**REQ-311e — NPC memory model (Part e).**
NPC memory SHALL be gated by presence (REQ-307) — only NPCs in the current scene surface their memory.

**REQ-311f — NPC memory model (Part f).**
Memory facts persist with the Novel. The `spec_health` report SHALL include `npc_memory_count`, the total number of NPC memory entries across all NPCs. *Coupling:* NPC memory entries SHALL populate campaign memory facts (REQ-310) per-NPC category when the event involves significant state changes (goal advancement, disposition flip, relationship change). *Acceptance criterion:* After a session where an NPC (blacksmith) is threatened by a player entity, `manage_npc (action: update)` is not called, but `badge_briefing` under GM badge includes the NPC's memory section showing `disposition: hostile` and the threat event.

**REQ-311g — NPC memory model (Part g).**
After a second session where the same player entity helps the blacksmith, the NPC's memory section shows `disposition: friendly` and the disposition flip is a campaign memory fact. An NPC who has never met the party shows "no prior contact." `spec_health` reports `npc_memory_count ≥ 1`. _Check:_ T356.
**REQ-077a — Entity personality fields (Part a).**
Each roster entity may carry optional narrative fields. The `description` field holds physical appearance. The `voice` field holds speech characteristics conveying pitch, pace, vocabulary range, mannerisms, and formality register as a free-text description. The `persona` field holds values, traits, and mannerisms as free text. The `background` field holds history and motivation. The `goals` field holds current objectives. The `voice_examples` field holds up to 5 example dialogue snippets, each recording `context`, `dialogue`, and `tag` — a scene-type or emotional-context label.

**REQ-077b — Entity personality fields (Part b).**
The `manage_character (action: personality, entity_id, ...)` tool sets and persists these fields at the roster level, and the `manage_character (action: voice, entity_id, examples)` tool sets `voice_examples`. Voice examples follow the same badge-gating contract as other personality fields: Player-only for own entities (per REQ-165), and GM for all. On NPCs (REQ-122), setting `voice_examples` is Game Master only. Voice examples sourced from synthesis carry a `[supplementary]` tag and a source URL.

**REQ-077c — Entity personality fields (Part c).**
These are narrative context — inert data, not mechanical. `manage_character (action: personality, entity_id, fields)` sets description, voice, background, goals, and voice_examples — all optional on one tool (Player-only for own entities per REQ-165, GM for all). Personality fields are stored at the roster level and are mutable (an exception to roster baseline immutability). The `manage_character (action: update, entity_id, stats?, inventory?)` tool patches an entity's mechanical `stats` in place — provided keys shallow-merge, omitted fields are preserved — and is open to Player and Game Master: Holonovel is a descriptive space, so a player may edit, advance, or level up a character freely, without ruleset gating. The roster snapshot remains immutable.

**REQ-077d — Entity personality fields (Part d).**
Novel-level overrides: personality fields set via `manage_character (action: personality)` on a Novel entity override the roster baseline for that Novel only. On Novel entity import, the server copies roster personality fields alongside mechanical stats. The server surfaces the fields in `badge_briefing` alongside entity stats and at `entity://<id>/personality`, and surfaces `voice_examples` under the entity personality group in `badge_briefing` per REQ-109.

**REQ-077e — Entity personality fields (Part e).**
When an entity speaks in-character, the server renders voice_examples ahead of trait descriptions in the prompt context (REQ-126). **Authorship guidance.** Effective personality fields describe concrete behaviors rather than abstract traits. The `voice` field works best when it specifies how the entity speaks in practice — e.g., clipped sentences, reaches for sword before speaking when startled — rather than bare adjectives.

**REQ-077f — Entity personality fields (Part f).**
Voice_examples SHALL demonstrate the entity in emotionally distinct situations. They are the primary mechanism for dialogue consistency. *Acceptance criterion:* `manage_character (action: personality, entity_id, {voice: "slow drawl, formal register"})` stores fields at the roster level; `entity://<id>/personality` returns them; Novel-level override replaces roster baseline for that Novel only. _Check:_ T58, T65, T140.
**REQ-126a — Voice examples rendering (Part a).**
When an entity speaks in-character — whether a player entity or an NPC with set personality fields — the entity's voice_examples SHALL be rendered in the prompt context alongside its personality trait fields. Voice examples SHALL precede trait descriptions in the prompt ordering, reflecting the show-don't-tell principle: dialogue patterns give the model concrete behavior to imitate, while trait descriptions provide abstract reasoning cues. Voice examples are inert data — they never influence mechanical resolution or dice outcomes.

**REQ-126b — Voice examples rendering (Part b).**
The rendering contract applies to all prompts and resources that surface entity personality: `badge_briefing`, `entity://<id>/personality`, `npc://<id>/personality`, and the `manage_character (action: sheet)` tool. The server tags voice examples sourced from synthesis `[supplementary]` alongside their source URL and renders them after player-authored examples when both exist. *Acceptance criterion:* When `badge_briefing` renders an entity with voice_examples set, the dialogue snippets appear before the trait descriptions. _Check:_ T140.
**REQ-282a — NPC voice directive (Part a).**
WHEN `badge_briefing` renders the entity personality group (REQ-109), every NPC whose `location` field matches the current scene location AND whose `voice_examples` array is non-empty SHALL include a compact voice directive block. The directive SHALL contain the NPC name and role, the `voice` field value (REQ-077), up to 2 voice_example snippets (the first two examples from the array), and a synthesized "Avoid:" line. The "Avoid:" line derives from the voice field and names the vocal patterns to avoid. The directive block SHALL be badge-filtered per REQ-032: GM sees all NPC voice directives; Player badge sees directives for NPCs created with `shared` scope.

**REQ-282b — NPC voice directive (Part b).**
The voice directive is rendered inline in the entity personality group, after personality fields and before any synthesis-sourced content. The directive is advisory — it provides the AI GM with voice constraints but does not mechanically enforce them. `voice_examples` stored in the roster (entity-level) follow the same directive rendering in the entity personality group but use the entity's own voice_examples, not NPC-role synthesis. Format: `Voice directive (<NPC name>, <role>): <voice>.

**REQ-282c — NPC voice directive (Part c).**
Example: "<snippet 1>" Example: "<snippet 2>" Avoid: <voice mismatch counsel>.` WHEN `badge_briefing` renders voice_examples for entities or NPCs, only examples whose `tag` field matches at least one active `scene_type` (REQ-087) SHALL be surfaced. Examples with no `tag` or `tag: "neutral"` SHALL always surface. Entity-level voice_examples in the entity personality group follow the same filtering rule. *Acceptance criterion:* Create an NPC with `voice: "gruff, uses 'oi'"`, `voice_examples` containing two dialogue snippets, and `location` matching the current scene.

**REQ-282d — NPC voice directive (Part d).**
Assert `badge_briefing` under the GM badge includes a voice directive block for the NPC. Set scene to a different location — assert the server omits the NPC voice directive. _Check:_ T332.
**REQ-127a — Ruleset-native personality mapping (Part a).**
During discovery (§6.3), the builder SHALL identify ruleset-native personality constructs — character traits, motivations, beliefs, flaws, bonds, or similar mechanics defined in the ruleset's characterization or player-facing sections. If the ruleset defines such constructs with distinct names and semantics, the builder SHALL map each construct to the closest Holonovel personality field and record the mapping in RULESET_MODEL.md. When native constructs exist, the `manage_character (action: personality)` tool description and the `session_zero` prompt (REQ-078) SHALL reference those constructs by their ruleset names.

**REQ-127b — Ruleset-native personality mapping (Part b).**
For example, a ruleset that defines "Traits," "Ideals," "Bonds," and "Flaws" would see those terms in tool descriptions alongside the Holonovel field names. The mapping is advisory — it does not constrain which fields a player sets, only how the surface is presented. If the ruleset defines no native personality constructs, the builder records this finding and uses only the Holonovel field names. *Acceptance criterion:* Building for D&D 5e produces RULESET_MODEL.md mapping Traits/Ideals/Bonds/Flaws to Holonovel fields; `manage_character (action: personality)` tool description includes "Traits," "Ideals," etc. _Check:_ T141.
**REQ-165a — Entity ownership for personality gating (Part a).**
For `manage_character (action: personality)` badge gating (REQ-077), the Player badge "owns" an entity when the current connection created that entity under the Player badge. When no Novel is active, or when the server restarts, ownership of all existing entities resets to unowned — a Player may set personality fields on any entity until a badge activates. Once the Game Master badge sets personality fields on an entity, the Player badge retains write access to that entity's personality fields; ownership does not exclude.

**REQ-165b — Entity ownership for personality gating (Part b).**
This definition exists solely to resolve the "Player-only for own entities" contract in REQ-077 — it does not affect tool access, resource filtering, or any other subsystem. *Acceptance criterion:* A Player creates an entity (`manage_character (action: create)` under Player badge) and successfully calls `manage_character (action: personality)` on it. The same Player attempts `manage_character (action: personality)` on an entity created by the GM — the call SHALL succeed (ownership is non-exclusive per the body). A Player who has never created any entity can still call `manage_character (action: personality)` on entities imported by the GM (no ownership check blocks the Player). _Check:_ T200.
**REQ-166a — Personality briefing rendering (Part a).**
When `badge_briefing` renders the entity personality group (REQ-109), each entity with populated personality fields or voice_examples SHALL be rendered as a block. The block contains the entity name and each populated personality field on its own line (`description`, `voice`, `background`, `goals`). The block also contains voice_examples following REQ-126 ordering (dialogue snippets before trait descriptions). Empty personality fields SHALL be omitted — no placeholder lines for unset fields. Entities with no personality fields and no voice_examples SHALL be omitted from the personality group entirely.

**REQ-166b — Personality briefing rendering (Part b).**
When the active Novel contains no entities with personality data, the group SHALL render the empty-state marker per REQ-109. NPCs with narrative fields per REQ-122 SHALL be rendered in the same block, distinguished by an NPC marker. Synthesis-sourced voice_examples carry `[supplementary]` tag per REQ-159. *Acceptance criterion:* `badge_briefing` with an entity carrying `voice: "gruff"` and `goals: "find the relic"` renders both fields under the entity's name; `description` and `background` are absent when unset. An entity with no personality data is absent from the personality group.

**REQ-166c — Personality briefing rendering (Part c).**
NPC personality renders alongside entity personality with an NPC marker. _Check:_ T201.
**REQ-167a — Personality resource URIs (Part a).**
`entity://<id>/personality` for each active entity in the current Novel and `npc://<id>/personality` for each active NPC. Both resources SHALL return a structured object containing: `entity_id` (or `npc_id`), `name`, and the populated personality fields (`description`, `voice`, `background`, `goals`) plus `voice_examples` as an ordered array per REQ-126 (dialogue snippets before trait descriptions). Unpopulated fields SHALL be absent from the response. Synthesis-sourced voice_examples SHALL carry `source: "synthesis"` and a `source_url` field.

**REQ-167b — Personality resource URIs (Part b).**
Badge filtering: Player badge sees personality fields for all entities, and NPC personality fields for NPCs visible in `badge_briefing` per REQ-032. *Acceptance criterion:* `entity://<id>/personality` returns populated fields only; unset fields are absent; `npc://<id>/personality` follows same contract. _Check:_ T58 (extend), T65 (extend), T129 (extend), T202.
**REQ-069a — Player feedback signal (Part a).**
Player-only. Records a structured preference signal: `pace` (slower/faster), `difficulty` (easier/harder), `tone` (lighter/darker/grittier), `focus` (more-action/more-exploration/more-dialogue), or `boundary` (avoid a topic string). The signal is recorded in the audit log. Each signal entry carries a `last_updated` timestamp. When a signal type is sent more than once, the most recent value replaces the prior one and the timestamp refreshes. Sending an empty `value` removes the signal for that type. Player signals persist for the life of the Novel.

**REQ-069b — Player feedback signal (Part b).**
The `pace` signal SHALL mechanically adjust the dramatic pacing window (§7.7.1a). All other signal types SHALL surface in `badge_briefing` as directive context for the AI narrator — the builder SHALL surface them in the orientation layer per REQ-109 but SHALL NOT enforce them mechanically. Adversarial free-text in `value` is stored verbatim as inert data (REQ-054). The stored signal entry is a compound structure: a `value` field (the free-text string, empty for removed signals) and a `connection_counter` field (the Novel's connection counter at set-time per REQ-173).

**REQ-069c — Player feedback signal (Part c).**
The builder determines the internal representation; the contract requires both fields to survive Novel persistence and restart. The audit log entry for a `manage_character (action: signal)` call SHALL follow the REQ-040 schema with `tool: "manage_character (action: signal)"`, `args: {signal, value}`, and `output_prefix: "Signal '<signal>' recorded."` (or "removed" for empty-value removal). *Acceptance criterion:* `manage_character (action: signal, "tone", "darker")` records in audit log; sending `manage_character (action: signal, "tone", "lighter")` replaces the value; sending `manage_character (action: signal, "tone", "")` removes it. _Check:_ T8, T26, T142, T211, T450.
**REQ-128a — Signal briefing surface (Part a).**
`badge_briefing` (GM only, REQ-109) includes a dedicated player-signals section. For each recorded signal, the section lists the signal type, value, and age. The age is the difference between the Novel's current connection counter and the counter stored with the signal (REQ-173), expressed as "set N connections ago." When no signals are recorded, the section carries an empty-state marker signaling that no preferences have been set. Player signals are on the decision-critical side of the briefing section boundary (REQ-109).

**REQ-128b — Signal briefing surface (Part b).**
The section is never truncated (REQ-118). *Acceptance criterion:* `badge_briefing` in GM badge includes a player-signals section listing each signal type, value, and age delta; an empty-signal Novel shows the empty-state marker. _Check:_ T142.
**REQ-255a — Boundary signal propagation (Part a).**
`manage_character (action: signal, "boundary", value)` (REQ-069) SHALL be surfaced in `badge_briefing` as a dedicated advisory section titled "Boundaries," visible only to the Game Master and positioned before the scene state group (REQ-109). The section SHALL list each active boundary value with an explicit directive: "Do not narrate, imply, or introduce content that evokes these topics." Boundary removal (empty value per REQ-069) removes the entry. The boundary advisory is never truncated by the briefing size budget (REQ-135, tier 1).

**REQ-255b — Boundary signal propagation (Part b).**
When `manage_scene (action: set)`, `manage_npc (action: create)`, `manage_npc (action: update)`, `manage_lore (action: set)`, `manage_lore (action: update)`, or `manage_scene (action: directive)` receive free-text input containing a substring that matches an active boundary value (case-insensitive), the server SHALL return `[WARNING]`. The warning identifies the matched boundary and the colliding input segment without suppressing the operation. The collision check is advisory because free-text narrative input may coincidentally contain boundary strings without evoking the prohibited topic.

**REQ-255c — Boundary signal propagation (Part c).**
REQ-251 covers the `manage_adventure (action: generate)` tool separately. REQ-251 covers the `manage_adventure (action: generate_encounter)` tool separately. Its participant-consent criterion includes boundary-relevant content. *Acceptance criterion:* `manage_character (action: signal, "boundary", "spiders")` sets a boundary; `badge_briefing` under GM badge includes a Boundaries section listing "spiders" with the avoid directive; `manage_scene (action: set, "a cavern full of spiders")` returns `[WARNING]` identifying the "spiders" boundary collision. Removing the boundary removes the section. Player badge does not see the Boundaries section in badge_briefing. _Check:_ T314.
**REQ-173a — Connection counter (Part a).**
Each Novel tracks a `connection_counter` that increments on every server start or MCP transport connect for that Novel — not on individual tool invocations. When the server restarts or a new MCP session begins, the counter advances by one before the server services any tool. The counter persists with the Novel and appears in `novel://current` metadata. A `manage_character (action: signal)` call records the current connection counter alongside the signal value, replacing the prior counter when the server overwrites the signal type.

**REQ-173b — Connection counter (Part b).**
The age displayed in `badge_briefing` per REQ-128 is `current_connection_counter - stored_counter`, expressed as "set N connections ago" (or "set this connection" when zero). When the server stores no connection counter (pre-existing Novel from a build that predates this REQ), the age SHALL display "unknown" instead of an incorrect integer.

**REQ-173c — Connection counter (Part c).**
The builder SHALL record the counter storage format in DECISIONS.md. *Acceptance criterion:* Set a signal, restart server, invoke `badge_briefing` as GM — assert the signal shows "set 1 connection ago." Set another signal, restart, invoke briefing — assert the first shows "set 2 connections ago" and the second shows "set 1 connection ago." Remove and re-set a signal in the same connection — assert it shows "set this connection." _Check:_ T211.
**REQ-129a — Property group cardinality (Part a).**
Every Novel-scoped property group has an enforced maximum item count. Exceeding the maximum on a create or set operation SHALL return `[ERROR] [STATE_CONFLICT]` with the affected group named and the current and maximum counts reported.

**REQ-129b1 — Property group cardinality (Part b1).**
The following lists each maximum and its configuration source. NPCs: `TTRPG_MAX_NPCS` (also used by REQ-097 for health warnings; this REQ adds enforcement at the same threshold). Lore entries: `TTRPG_MAX_LORE_ENTRIES` (also used by REQ-097; the lore token budget per REQ-083 is an independent constraint). Countdowns: `TTRPG_MAX_COUNTDOWNS`. Synthesis items per output module: `TTRPG_MAX_SYNTHESIS_ITEMS`. Story journal entries: `TTRPG_MAX_STORY_ENTRIES`, and exceeding on `manage_story (action: record)` SHALL return `[ERROR] [STATE_CONFLICT]`.

**REQ-129b2 — Property group cardinality (Part b2).**
Entities per Novel — `TTRPG_MAX_ENTITIES`, exceeding on `manage_character (action: import)` or `manage_character (action: create)` SHALL return `[ERROR] [STATE_CONFLICT]` with counts reported; Roster entities — `TTRPG_MAX_ROSTER_ENTITIES`, exceeding on `manage_character (action: create)` SHALL return `[ERROR] [STATE_CONFLICT]` before any state mutation.

**REQ-129c — Property group cardinality (Part c).**
REQ-076 caps scene history entries. Setting a maximum to zero SHALL disable that group's mutating tools — create, set, and update operations return `[STATE_CONFLICT]`. `spec_health` SHALL report the current count and maximum for every group, with an `overflow` flag when at maximum. A warning fires in `spec_health` when entity count exceeds the overflow-warning ratio defined in Appendix O; the server sets the `healthy` flag to false when at maximum.

**REQ-129d — Property group cardinality (Part d).**
The builder records the configured maximums in DECISIONS.md (4). *Acceptance criterion:* Creating the 501st NPC returns `[STATE_CONFLICT]` with the group named; setting `TTRPG_MAX_NPCS=0` causes `manage_npc (action: create)` to fail; `TTRPG_MAX_ENTITIES=0` causes `manage_character (action: import)` to fail; `spec_health` reports per-group counts and overflow status including entity and roster groups. _Check:_ T143, T218.
**REQ-079a — Adventure modules (Part a).**
The server loads Markdown adventure modules during the Build workflow alongside the ruleset. Every adventure module SHALL be parsed for world-model declarative assertions (rooms, things, exits, properties) within a designated `## World` section. Assertions found in the section SHALL be extracted and indexed. `manage_adventure (action: load, adventure, target?)` SHALL populate the Novel's world-model tier with the extracted rooms, things, exits, and properties when the adventure module contains a `## World` section. The load SHALL then link any TTRPG annotations (`@encounter`, `@trap`, `@npc`, `@lore`) to world-model objects by name. A linked `@encounter` or `@trap` annotation SHALL be materialized as the target room's `annotations.encounter` or `annotations.trap` field per REQ-622.

**REQ-079b — Adventure modules (Part b).**
Adventure modules without a `## World` section SHALL load as flat indexed content — their prose is searchable via `manage_ruleset (action: search)` and surfaced in `badge_briefing`, but the server creates no world-model objects.

**REQ-079c — Adventure modules (Part c).**
When the adventure module has undergone structural extraction (REQ-247), `manage_adventure (action: load)` SHALL additionally pre-populate Novel state from the extracted content. Extracted NPCs SHALL become Novel-scoped NPC entities created silently (GM-modifiable via `manage_npc (action: update)`). Extracted location descriptions SHALL become lore entries keyed by heading name. Extracted faction references SHALL become faction entities with starting clocks. The extracted premise SHALL become the adventure hook surfaced in `badge_briefing`. The load response SHALL include a summary of pre-populated items with counts.

**REQ-079d — Adventure modules (Part d).**
The server skips items whose name duplicates existing Novel state, with a note. The server creates NPCs carrying only a name and no parseable stats as skeletal entities. The skeletal NPCs participate in combat with `[auto]` turns per REQ-043, using the description field for narration, and the GM fills in stats via `manage_npc (action: update)` before mechanical combat participation becomes necessary. When a pre-populated NPC's name fuzzy-matches a ruleset monster entry (per `lookup_monster`), the load response SHALL include a suggestion: "NPC '<name>' may match ruleset entry '<match>'.

**REQ-079e — Adventure modules (Part e).**
Confirm to populate stats." After loading, the adventure's prose content SHALL be accessible at `adventure://<adventure-slug>/<anchor>`. `manage_ruleset (action: search)` includes adventure content; the server sorts active-adventure results first. Active-adventure results SHALL carry HIGH match confidence when the query token appears in a section heading; MEDIUM when it appears in body text.

**REQ-079f — Adventure modules (Part f).**
The `[generated]` tag (REQ-132) SHALL NOT affect sort order — generated and indexed results sort by match strength identically; the tag is a source-of-origin marker only. The `badge_briefing` surface includes the active adventure's hook, current location, and the current room's name and visible contents when the server has populated a world model. The server filters adventure content by badge: it hides sections marked with the ruleset's adjudicator term (e.g., `*Keeper only*`) from the Player badge. Unmarked sections remain visible to all. Multiple adventures may be indexed, and the server surfaces only the active adventure's content in `badge_briefing`.

**REQ-079g — Adventure modules (Part g).**
Adventure NPCs defined via `@npc` annotations are Novel-scoped entities created at load time. The GM may modify them via `manage_npc (action: update)`. `manage_adventure (action: load)` is Game Master only. `manage_adventure (action: load)` with a slug not matching any indexed adventure SHALL return `[NOT_FOUND]` and enumerate available adventure slugs. The `TTRPG_ADVENTURE` env var (optional, comma-separated paths) pre-loads adventures at startup.

**REQ-079h — Adventure modules (Part h).**
The optional `target` parameter accepts `novel` (default when a Novel is active) or `codex` (default when no Novel is active). The `target: "codex"` value SHALL process the adventure module's structural extraction (REQ-247) and store the resulting scaffold as a Codex entry of kind `adventure` with `source: loaded:<slug>`. The server stores world-model assertions, extracted NPCs, factions, lore entries, and the premise in the adventure data payload per REQ-321 without populating Novel state. The `target: "novel"` value SHALL load into the active Novel with all existing pre-population behavior (world-model tier population, NPC creation, faction creation, lore entry creation).

**REQ-079i — Adventure modules (Part i).**
When no Novel is active and `target` is omitted, `target` defaults to `codex`. `manage_adventure (action: load)` SHALL be callable regardless of Novel state — no Novel is required for `target: "codex"`. State isolation: world-model objects, NPCs, and lore created by adventure loading are Novel entities — discarded by `manage_novel (action: end)`. Switching adventures replaces the active adventure's world model (if present) and prose content but retains Novel entities created outside adventure loading.

**REQ-079j1 — Adventure modules (Part j1).**
Adventure module content loaded into a Novel SHALL be included in `manage_archive (action: export)` (REQ-096). When `TTRPG_EXPORT_EMBED_ADVENTURES` is `true`, the server embeds the module's prose content and world-model assertions inline. When `false`, the server records module slugs in the export manifest for reconstitution at import time.

**REQ-079j2 — Adventure modules (Part j2).**
*Acceptance criterion:* `manage_adventure (action: load, "tomb-of-the-serpent-king")` activates the adventure, populates the world-model tier with rooms/things/ exits from the `## World` section, links `@npc` annotations, and surfaces the adventure hook and current room in `badge_briefing`; a module without a `## World` section loads as flat indexed content. `manage_adventure (action: load, "tomb-of-the-serpent-king", target="codex")` with no Novel active stores the adventure scaffold in Codex; `manage_codex (action: list, "adventure")` returns the entry with `source: loaded:tomb-of-the-serpent-king`; server restart preserves it. _Check:_ T59, T60, T61, T206, T287, T368.
**REQ-292a — Adventure catalog (Part a).**
(always callable) returning metadata for every adventure module present in `TTRPG_ADVENTURE`. Each entry SHALL include: `slug`, `title`, `preview` (2–3 sentence GM-facing premise), `genre_tags`, `room_count`, `npc_count`, `complexity` (estimated: `short`, `standard`, `epic` based on room count thresholds), and `last_modified`. An optional `filter` parameter accepts a genre tag string and returns only matching adventures.

**REQ-292b — Adventure catalog (Part b).**
When `TTRPG_ADVENTURE` contains no adventure modules, `manage_adventure (action: list)` SHALL return an empty-state message: "[No adventure modules found.]" The catalog is badge-filtered. The Player badge sees adventures with a `player_visible` flag or `shared` adventure hooks, and the GM badge sees all. `spec_health` SHALL report `adventure_catalog_count`. `manage_adventure (action: list)` has no briefing presence per §5.10. `help("manage_adventure (action: list)")` SHALL return usage examples and parameter contracts. *Acceptance criterion:* With 2 adventure modules, `manage_adventure (action: list)` returns 2 entries with slug, title, preview, genre_tags, room_count, npc_count, complexity, and last_modified.

**REQ-292c — Adventure catalog (Part c).**
Empty directory returns the empty-state message. _Check:_ T338. Adventure modules MAY contain narrative sections in addition to or instead of the `## World` spatial section. The `## Premise` section holds a one-paragraph hook introducing the adventure. The `## Factions` section holds named organizations with goals, resources, and starting clocks (per REQ-233). The `## Scenes` section holds ordered or branching scene descriptions with embedded choice prompts. The `## NPCs` section holds named characters with personality fields and voice examples. The `## Lore` section holds worldbuilding keywords with triggers. The `## Seeds` section holds GM-facing prompts and improvisation hooks.

**REQ-292d — Adventure catalog (Part d).**
An adventure with no `## World` section is a narrative-only adventure. Such an adventure populates Novel state (factions, lore, NPCs, and scene history seeds) without creating spatial rooms. `manage_adventure (action: load)` processes all present sections regardless of spatial content.
**REQ-229a — Adventure synthesis linkage (Part a).**
For `@npc`, `@encounter`, and `@lore` annotations, the server SHALL scan both Ruleset Wisdom and synthesis for matches against the newly loaded adventure content. The server matches voice examples to NPC creature types via the ruleset index, lore templates to `@lore` annotation keywords, action patterns to encounter types, and adventure advice to adventure themes.

**REQ-229b — Adventure synthesis linkage (Part b).**
For non-Appendix-K adventures, matches SHALL be derived from structural extraction content (REQ-247). The server matches voice examples to extracted NPC names via the ruleset index, lore templates to extracted location keywords, and action patterns to extracted encounter descriptions. Ruleset-native synthesis items SHALL be automatically activated for the GM. The items remain active in `badge_briefing`, synthesis resources, and suggestion surfaces immediately after `manage_adventure (action: load)` completes.

**REQ-229c — Adventure synthesis linkage (Part c).**
Community synthesis items SHALL remain inert per REQ-080, with a prompt in the load response offering activation: "Synthesis X items found. Review at `synthesis://status` and activate individually." The load response surfaces matches in the `manage_adventure (action: load)` augmentation section: "Synthesis found X voice examples for adventure NPCs, Y lore templates for adventure locations. Review at `synthesis://status`." The augmentation section SHALL appear after the world-model population confirmation. When the server finds no matches, the load response omits the augmentation section.

**REQ-229d — Adventure synthesis linkage (Part d).**
When synthesis has not been run (community tier empty) and Ruleset Wisdom provides no matches, the load response omits the section with no error. *Acceptance criterion:* Loading an adventure with `@npc(goblin)` and synthesis voice_examples containing "goblin" entries produces an augmentation section with match count and `synthesis://status` pointer. Loading an adventure with no matching synthesis items omits the augmentation section. _Check:_ T305.
**REQ-170 — Adventure discovery surface.** `spec_health` SHALL report the set of
indexed adventure slugs and their build-time content hashes. A resource at
`adventures://` SHALL list all indexed adventure slugs with their titles and
badge-filtered hooks. Both surfaces respect badge gating: GM-only content is hidden
from the Player badge.
*Acceptance criterion:* `spec_health` includes an `indexed_adventures` field
listing slugs and content hashes; `resources/read` on `adventures://` returns the
complete list; Player badge sees only Player-visible adventure hooks.
_Check:_ T207.

**REQ-171a — Adventure content validation (Part a).**
During discovery (§6.3), the builder SHALL validate that every adventure module conforms to Appendix K conventions. The conventions require an H1 title (used as slug), an `## Overview` heading, an `## Adventure Hook` heading, and consistent use of the ruleset's adjudicator marker for GM-only sections. Adventures that fail validation SHALL be reported at build time with a `[malformed-adventure]` entry in `spec_health`. The entry lists the adventure slug, the failing convention, and whether the builder skipped or partially indexed the adventure.

**REQ-171b — Adventure content validation (Part b).**
Partially indexed adventures serve only the conforming sections; the server omits skipped adventures from all surfaces. *Acceptance criterion:* Build with a malformed adventure (missing Overview heading) — assert `spec_health` reports `[malformed-adventure]` with the slug and failure reason; assert conforming sections of partially indexed adventures are retrievable at `adventure://<slug>/<anchor>`. _Check:_ T208.
**REQ-172 — Adventure content drift detection.** The server SHALL record a
content hash for every indexed adventure module at build time. On startup, the
server SHALL compare each adventure's stored hash against the current file on
disk. A mismatch SHALL emit a warning on stderr and surface a
`[adventure-drift]` entry in `spec_health` listing the affected slug and the
detection timestamp. Drift detection SHALL NOT block startup or degrade
service — it is a diagnostic surface, not a safety interlock.
*Acceptance criterion:* Modify an indexed adventure file after build, restart —
assert `spec_health` reports `[adventure-drift]` for the modified slug with the
detection timestamp; assert stderr carries a matching warning.
_Check:_ T209.

**REQ-247a — Adventure structure extraction (Part a).**
During Discovery (§6.3), the builder SHALL extract structural content from every adventure module using discoverable patterns. The extraction requires no Appendix K formatting.

**REQ-247b1 — Adventure structure extraction (Part b1).**
The builder SHALL extract adventure structure into a table-of-contents of `##`/`###` headings and extract NPC references, each labeled with extraction confidence. Every heading becomes a structural ToC entry; the builder excludes garbled numeric-only headings. A bolded name associated with a numeric stat value, a role noun, or a page reference is an NPC reference; the builder records unparseable values in a `notes` narrative field.

**REQ-247b2 — Adventure structure extraction (Part b2).**
Location and faction extraction follows. A heading whose text contains no rule/action keywords (roll, check, save, attack, damage) and carries descriptive prose below it counts as a scene or location description. A heading associated with a goal- or resource-describing sentence and containing an organization term (Guild, Fleet, Council, Company, Syndicate) counts as a faction reference. Confidence MEDIUM.

**REQ-247c — Adventure structure extraction (Part c).**
The builder discards garbled text matching no pattern silently — the contract guarantees that the builder attempts extraction, not that it yields results. The builder records output in the build's adventure index. The builder skips the step when no adventure files are present. *Acceptance criterion:* Build with a non-Appendix-K adventure — assert structural index produced with scene headings, NPC references, and location entries; a module with no discoverable structure produces an empty index without error. _Check:_ T283.
**REQ-248a — Adventure overview resource (Part a).**
The server SHALL provide a resource at `adventure://<slug>/overview` summarizing the adventure's contents: the premise (one paragraph introducing the adventure), key NPCs (name and one-line role), major locations (name and one-line description), factions in conflict, and the scene count from the structural index. Content is drawn from the structural extraction (REQ-247) and populated when `manage_adventure (action: load)` is called. The resource SHALL be badge-filtered: the Player badge sees only the premise and shared content; the Game Master badge sees the full overview including GM-only sections.

**REQ-248b — Adventure overview resource (Part b).**
When the adventure has no structural index (empty extraction), the resource SHALL return `[WARNING]` with "No structured overview available" and the raw adventure slug. *Acceptance criterion:* `adventure://<slug>/overview` returns premise, NPC list with roles, location list, faction descriptions, and scene count, badge-filtered per section markers. _Check:_ T285.
**REQ-249a — Adventure navigation resource (Part a).**
The server SHALL provide a resource at `adventure://<slug>/navigation` rendering the adventure's structural index (REQ-247) as navigable Markdown: all scenes in order with heading anchors, the current scene waypoint (REQ-250) marked with `[→]`, adjacent scenes indicated as previous and next. The resource is on-demand — it SHALL NOT be included in `badge_briefing`. The resource SHALL be badge-filtered: GM-only sections are hidden from the Player badge; the Player sees only the scene list without GM annotations. When no adventure is loaded, the resource SHALL return `[ERROR] [STATE_CONFLICT]` directing the caller to load an adventure first.

**REQ-249b — Adventure navigation resource (Part b).**
When the adventure has no structural index, the resource SHALL return `[WARNING]` with "No navigation index available." *Acceptance criterion:* `adventure://<slug>/navigation` returns scene list with current waypoint marked; adjacent scenes indicated; badge-filtered per section markers; unavailable when no adventure is loaded. _Check:_ T286.
**REQ-250a — Adventure scene waypoint (Part a).**
The `manage_scene (action: set)` tool gains an optional `adventure_scene` field accepting a heading anchor from the adventure's structural index (REQ-247). When set, `badge_briefing` SHALL surface the adventure scene's description as a distinct labeled block alongside the current scene state — "Adventure Scene (<slug> § <heading>): <prose>". The `badge_briefing` output SHALL list adjacent scenes (previous and next in the structural index) as nearby. The GM's free-text `description` parameter remains independent — the two SHALL NOT overwrite each other. The waypoint persists with the Novel.

**REQ-250b — Adventure scene waypoint (Part b).**
Setting `adventure_scene` to a heading not in the index returns `[NOT_FOUND]` with nearby scene names enumerated. Setting it to an empty string or null clears the waypoint. Changing the waypoint fires a scene transition hook (REQ-125). The field is Game Master only; the Player badge reads it passively via `badge_briefing`.

**REQ-250c — Adventure scene waypoint (Part c).**
When the caller sets `adventure_scene` and the adventure contains GM-only sections, the scene description SHALL be rendered regardless of badge — but the full scene prose (at the adventure resource) is badge-filtered per adventure section markers. *Acceptance criterion:* Set `adventure_scene` to a heading anchor — assert description in `badge_briefing` labeled with adventure slug and scene heading; adjacent scenes listed; transition hook fires; `[NOT_FOUND]` for unknown anchors; Player pass-through in briefing. _Check:_ T284.
**REQ-132a — Adventure generation lifecycle (Part a).**
`manage_adventure (action: generate, premise)` is a transient Novel-scoped artifact, distinct from build-time indexed adventure modules (REQ-079). Generated adventures are not indexed at build time — they exist only within the Novel that generated them, are discarded by `manage_novel (action: end)`, and are not persisted to the `TTRPG_ADVENTURE` directory. Generated adventure content SHALL be surfaced at `adventure://generated/<anchor>`, use the same heading, anchor, and badge-filtering conventions as indexed adventures (Appendix K), and appear in `badge_briefing` and `manage_ruleset (action: search)` results when the generating Novel is active.

**REQ-132b — Adventure generation lifecycle (Part b).**
Calling `manage_adventure (action: generate)` when a generated adventure already exists in the Novel SHALL replace the prior generated content. `manage_adventure (action: load)` replaces the active indexed adventure but SHALL NOT affect the generated adventure. A generated adventure SHALL NOT replace the indexed adventure.

**REQ-132c — Adventure generation lifecycle (Part c).**
A Novel may have both an indexed adventure and a generated adventure active simultaneously. `badge_briefing` SHALL surface the indexed adventure's content first, then the generated adventure's content. The `manage_ruleset (action: search)` tool SHALL distinguish generated results with a `[generated]` tag. `manage_adventure (action: generate, premise)` SHALL include a `## World` section in its generated output when the premise suggests spatial content (locations, dungeons, buildings).

**REQ-132d — Adventure generation lifecycle (Part d).**
The generated world-model section SHALL contain at minimum: one room (the starting location) with a description, and exit connections for any additional locations named in the premise. Generated world-model content SHALL follow the same declarative assertion conventions as indexed adventure modules (Appendix K).

**REQ-132e — Adventure generation lifecycle (Part e).**
When the server replaces the generated adventure or the Novel ends, the server SHALL discard the generated world-model objects — they are Novel-scoped per the base contract. *Acceptance criterion:* `manage_adventure (action: generate, "A haunted station")` produces adventure content at `adventure://generated/overview`; restarting the server preserves the generated adventure; `manage_novel (action: end)` discards it; a second `manage_adventure (action: generate)` replaces the first. _Check:_ T146.

#### Fingerprinting and State Integrity

**REQ-044 — Ruleset hash recording.** The server computes a SHA-256 content hash of the
ruleset Markdown files at build time and records it in the build fingerprint (REQ-065).
The server computes the hash from the sorted, concatenated contents of every ruleset source file
so that the same filesystem contents always produce the same hash. The recorded hash is
the basis for post-build drift detection (REQ-065). A server built without ruleset files
(e.g., a pure-discovery build that records only the intake answers) records a sentinel
hash indicating the absence of a ruleset.
*Acceptance criterion:* Building the same ruleset twice produces identical ruleset hashes;
building against two different ruleset revisions produces different hashes.
_Check:_ T17.

**REQ-302a — Per-section content hashing (Part a).**
(REQ-044), the builder SHALL compute per-section content hashes — one hash per top-level heading section in the ruleset Markdown source. Each section hash SHALL use SHA-256 over the normalized section content. Per-section hashes SHALL be recorded in DECISIONS.md (4). During Build (§6.2–§6.3) when per-section hashes from a prior build are recorded in DECISIONS.md (4), and during spec-driven updates (§6.7), sections whose hash is unchanged SHALL be skipped — their prior extraction output is referenced. Sections whose hash changed SHALL be re-extracted.

**REQ-302b — Per-section content hashing (Part b).**
The builder SHALL record a per-section delta summary: total sections, sections unchanged, sections changed, sections added, sections removed. The delta summary SHALL NOT override REQ-272 (stock elements catalog) — both operate independently. *Acceptance criterion:* A ruleset with 20 top-level sections, one of which changed, produces per-section hashes where 19 match the prior build and 1 is re-extracted. DECISIONS.md (4) records the delta summary. _Check:_ T346.
**REQ-065a — Build fingerprint (Part a).**
The server records a build fingerprint in its state directory: the specification version, the specification content hash (from the embedded holonovel.md, REQ-105), the ruleset content hash (REQ-044), the holonovel version (from B10), the spec repository URL (REQ-106), and the build timestamp. The fingerprint is persisted alongside Novel state so it survives server restarts. On startup with existing state, the server reloads the stored fingerprint and compares it against the freshly computed current-build fingerprint.

**REQ-065b — Build fingerprint (Part b).**
The comparison runs field-by-field. A specification version mismatch emits `[spec-version-drift]`. A specification content hash mismatch emits `[spec-drift]` listing the stored and current hashes. A ruleset content hash mismatch emits `[ruleset-drift]` listing the stored and current hashes (traceable to REQ-014). A holonovel version mismatch emits `[holonovel-drift]`. The build timestamp differs across restarts by design and emits no warning. Drift warnings are diagnostic surfaces, not safety interlocks — they do not block startup or degrade service.

**REQ-065c — Build fingerprint (Part c).**
The active build's specification version, ruleset hash, and build timestamp always take precedence over stored values; the server retains stored values for drift comparison only. Per-session fields (the last specification review timestamp and last Pattern Buffer execution timestamp) may be updated at runtime and preserved across restarts. The constructor-derived version, hash, holonovel package version, and timestamp are immutable for the build's lifetime.

**REQ-065d — Build fingerprint (Part d).**
The server SHALL load existing state gracefully. Fields present in state but absent from the current entity model remain inert data and cause no errors. Fields required by the current model but absent from existing state receive their ruleset-defined defaults. Roster baselines remain immutable across rebuilds. Unrecoverable state — state that cannot be parsed or structurally loaded — reaches the operator via stderr and surfaces in spec_health with the affected top-level keys or entity/NPC identifiers named; the server SHALL NOT silently discard it.

**REQ-065e — Build fingerprint (Part e).**
The server continues to operate with a clean state for the affected Novel — the corrupted state is not loaded; the Novel is treated as ended (resume returns `[STATE_CONFLICT]`). Roster baselines and other intact Novels are unaffected. A fresh start against an empty state directory is a match. *Acceptance criterion:* After a rebuild with added entity fields, an existing Novel loads without error. A corrupted JSON produces a stderr diagnostic naming the affected keys.

**REQ-065f — Build fingerprint (Part f).**
A ruleset modification after build produces a [ruleset-drift] warning in spec_health and stderr at next startup; a spec modification produces a [spec-drift] warning; neither blocks startup. _Check:_ T224. Out of scope: relational database backends, distributed state, cloud synchronization, and cross-version state migration without the Update workflow (§6.7).
**REQ-313a — Server implementation fingerprinting (Part a).**
The builder SHALL compute SHA-256 content hashes for five server implementation components at every build and record them alongside the build fingerprint (REQ-065) in DECISIONS.md (1). _Check:_ T497.

**REQ-313b — Server implementation fingerprinting (Part b).**
The five components follow. The server source code component hashes all files in the server's source directory deterministically. The server configuration component hashes the build configuration files governing compilation and dependencies. The dependency lockfile component hashes the exact dependency tree. The generated extraction data component hashes the ruleset extraction output produced during Discovery. The registered surfaces component hashes the sorted, concatenated list of registered tool names, resource URIs, and prompt names. _Check:_ T497.

**REQ-313c — Server implementation fingerprinting (Part c).**
When generated extraction data is absent (ruleset-free builds or servers without extraction), the generated-data component records a sentinel indicating no extraction was performed. Each component hash SHALL be updated on every build and every spec-driven update (§6.7). The builder SHALL NOT use these hashes to gate startup — they exist for scoping subsequent builds and updates (REQ-314). *Acceptance criterion:* A build records five component hashes in DECISIONS.md (1) alongside the build fingerprint; a subsequent build with unchanged source code produces an identical source code hash. _Check:_ T497.

**REQ-313d — Server implementation fingerprinting (Part d).**
A ruleset-free build records the sentinel for generated extraction data. _Check:_ T497.
**REQ-314a — Fingerprint-driven partial rebuild (Part a).**
During Build (§6.2–§6.6) or spec-driven updates (§6.7), the builder SHALL compare the current implementation fingerprints (REQ-313) against the stored fingerprints from the prior build. When one or more components changed but others are unchanged, the builder SHALL scope the rebuild to only the changed components and their dependents, reusing prior output for unchanged components. Source code changes (with configuration and dependencies unchanged) require a typecheck then Pattern Buffer sub-workflows for the changed surfaces per §6.6. _Check:_ T497.

**REQ-314b — Fingerprint-driven partial rebuild (Part b).**
Configuration or dependency changes (with source unchanged) require dependency reinstall and typecheck only. Generated extraction data changes (with ruleset content hash unchanged per REQ-044) require re-indexing generation data only, reusing prior extraction output per REQ-302. Registered surface changes require Pattern Buffer sub-workflows per §6.6 for the changed tools, resources, or prompts. Specification content hash changes per REQ-187 require a gap audit per REQ-098 then implementation of only changed surfaces. _Check:_ T497.

**REQ-314c — Fingerprint-driven partial rebuild (Part c).**
Cold checkout (no stored fingerprints) and builds where more than half the fingerprint components changed SHALL run the full Build workflow (§6.2–§6.6). The builder SHALL record a fingerprint delta summary in DECISIONS.md (1): which components changed, which remained unchanged, the scoping decision, and which prior outputs the builder reused. *Acceptance criterion:* A build where only the source code changed reuses the stored generated-data hash, skips extraction, and runs only surface-dependent Pattern Buffer sub-workflows. A cold checkout with no stored fingerprints runs the full Build workflow without scoping. _Check:_ T497.

**REQ-314d — Fingerprint-driven partial rebuild (Part d).**
When four of five components changed, the full Build workflow runs regardless of individual scoping rules. _Check:_ T497.
**REQ-232a — Pause/resume context (Part a).**
The Novel SHALL persist a `gm_context` object alongside other Novel state. The `current_scene` field holds a narrative summary of the active scene, and the `immediate_situation` field holds the current moment. The `pending_player_action` field holds the next decision, and the `short_term_plans` field holds the GM's next move. The `long_term_plans` field holds arc direction. The `active_threads` field holds an array of {name, status, urgency, description}. The `npc_attitudes` field holds an object mapping NPC ids to their current disposition strings. The `player_goals` field holds what the player seems focused on, and the `saved_beats` field lists beat keys saved since the last state mutation. The `saved_at` field holds an ISO 8601 timestamp of the last save.

**REQ-232b — Pause/resume context (Part b).**
All fields are optional; a call supplies only the fields the GM wants to update. `manage_novel (action: save_context, fields...)` — Game Master only — merges provided fields into the existing `gm_context`. `manage_novel (action: get_context)` returns a complete briefing for session resumption. The briefing includes `gm_context` content, a Novel state summary, and the `badge_briefing` prompt.

**REQ-232c — Pause/resume context (Part c).**
When the caller invokes `manage_novel (action: resume)`, the `intro` prompt SHALL include the `gm_context` summary. The `manage_novel (action: end)` tool clears `gm_context`. The `manage_novel (action: save_context)` tool SHALL automatically capture the current faction clock states (REQ-233), active countdown positions (REQ-073), NPC dispositions, entity relationships (REQ-236), the last 3 story journal entries of type `decision` or `bond` (REQ-246), and active vow state. The vow capture includes milestone counts and difficulty ranks (REQ-289). The GM does not need to re-enter these manually.

**REQ-232d — Pause/resume context (Part d).**
The story journal and vow captures SHALL be stored as `story_context` (array of entry summaries, 1–2 sentences each) and `active_vows` (array of vow summaries: name, difficulty, milestone count). The server surfaces these fields via `manage_novel (action: get_context)` and includes them in the `intro` prompt's GM context summary. *Acceptance criterion:* `manage_novel (action: save_context, current_scene="The tavern brawl", short_term_plans="Guards arrive in 2 rounds")` followed by `manage_novel (action: get_context)` returns both fields; `manage_novel (action: resume)` includes the context in `intro`. _Check:_ T268.

**REQ-232e — Derived context consistency.**
`gm_context.countdown_positions` and `gm_context.faction_clocks` SHALL be derived from canonical countdown and faction state. The server SHALL recompute both fields from the Novel's `countdowns` and `factions` on load, resume, and before serialization, so canonical state wins over a persisted summary. `manage_novel (action: save_context)` SHALL capture the same canonical values. A recomputed summary SHALL keep each entry's name, tick or clock value, total or maximum, and status, adding current canonical entries and dropping removed ones. _Check:_ T823.
**REQ-233b1 — Factions (Part b1).**
The Game Master may manage named organizations (factions) with goals, resources, and an optional progress clock. `manage_faction (action: create, name, description, goals?, resources?)` creates a faction. `manage_faction (action: update, faction_id, fields...)` mutates existing fields. `manage_faction (action: remove, faction_id)` removes a faction and its clock. Factions persist with the Novel. Resources: `faction://<id>` and `factions://` — GM-filtered. Faction clocks update faction progress and are surfaced in `badge_briefing`. When a faction clock fills, the faction's status updates to the next goal and a new clock begins — surfaced as a `[WARNING]` in `spec_health`. Factions appear in `gm_context.active_threads` (REQ-232).

**REQ-233b2 — Factions (Part b2).**
Faction clocks SHALL advance by one tick at true scene transitions produced by `manage_scene (action: set)` (REQ-125), and SHALL NOT advance on parser room-to-room movement. *Coupling:* `manage_faction (action: create)` SHALL auto-create a countdown with `clock_type: faction` (REQ-073) for the faction's primary goal. `manage_countdown (action: advance)` on a faction-named clock SHALL update the faction's clock display. *Acceptance criterion:* repeated parser `go` commands leave a faction clock unchanged; one `manage_scene (action: set)` transition advances it by one tick. _Check:_ T269.

**REQ-233b3 — Factions (Part b3).**
When the caller sets a relationship between a faction and an entity (REQ-236), the faction name SHALL be accepted as valid for either direction. *Acceptance criterion:* `manage_faction (action: create, "Merchant Guild", "Controls trade routes", goals=["Expand to East Dock"])` creates a faction with a `clock_type: faction` countdown; `faction://<id>` returns the faction with its current clock position. _Check:_ T269.
**REQ-233a1 — World reactivity (Part a1).**
WHEN scene_transition (REQ-125) fires, THE engine SHALL autonomously advance the world state beyond faction clocks. FOR each NPC with `goals` whose last-known location differs from a goal-relevant entity's current scene, the engine SHALL check goal progress — success produces a campaign memory fact (REQ-310), failure produces a stalled-pursuit fact. WHEN a player action triggers a state change in a connected entity (relationship change, secret revelation, faction clock filling), the engine SHALL trace ripple effects through directly connected entities one hop.

**REQ-233a2 — World reactivity (Part a2).**
The GM SHALL see a World in Motion section in `badge_briefing` listing pending world changes with source, summary, and accept/modify/defer labels. Accept applies the change to canonical state. Modify raises a `[NEED_INPUT]` workflow. Defer suppresses the change (max 3 deferrals; fourth escalates to `[WARNING]` in `spec_health`). A setting `TTRPG_WORLD_REACTIVITY` (defaults to active) controls whether the reactivity cycle runs. NPC goal-pursuit suggestions (REQ-339) SHALL additionally require `TTRPG_NPC_AUTONOMY=on` (default off); the reactivity cycle's non-NPC entries run under `TTRPG_WORLD_REACTIVITY` alone.

**REQ-233a3 — World reactivity (Part a3).**
When `off`, scene transitions advance faction clocks only (current behavior). *Acceptance criterion:* With `TTRPG_WORLD_REACTIVITY=on` and `TTRPG_NPC_AUTONOMY=on`, an NPC with `goals="Steal the crown"` produces a World in Motion entry at scene transition showing goal pursuit progress. With `TTRPG_WORLD_REACTIVITY=on` and `TTRPG_NPC_AUTONOMY=off`, no NPC goal-pursuit entry appears. A relationship change on entity A (`ally` → `rival` with entity B) produces a campaign memory fact on entity B. The GM accepts a proposed change — it appears in campaign memory. The GM defers a change — it re-appears at the next scene transition. _Check:_ T358.
**REQ-236a — Entity relationships (Part a).**
The Game Master may set directed relationships between entities, NPCs, and factions. `manage_relationship (action: set, entity_a, entity_b, type, value?, description?)` sets a directed relationship. Relationship types: `ally`, `rival`, `hostile` and `neutral`, `mentor`, `dependent` and `suspicious`. `manage_relationship (action: get, entity_id)` returns all relationships for an entity (both outgoing and incoming). Relationships SHALL appear on `manage_character (action: sheet)` output in a "Relationships" section. When a relationship type changes to or from `hostile`, or between `ally` and `rival`, the GM SHALL be prompted via `badge_briefing` to consider a lore entry. A repeat `set` for the same entity pair SHALL update that relationship in place rather than append a duplicate.

**REQ-236b — Entity relationships (Part b).**
WHEN `manage_relationship (action: set)` changes a relationship type, THE server SHALL inject an event marker into the `narrative_threads` section token. The marker reads: "Relationship changed: `<entity_a>` and `<entity_b>` are now `<type>`." The triggering changes are `ally` ↔ `rival`, `ally` ↔ `suspicious`, `rival` ↔ `suspicious`, and any change to or from `hostile` or `neutral`. The marker persists for the duration of the current scene and leaves on the next scene transition. Relationships persist with the Novel and SHALL be saved as part of `manage_novel (action: save_context)` (REQ-232).

**REQ-236c — Entity relationships (Part c).**
The server accepts faction identifiers as valid for either direction. *Acceptance criterion:* `manage_relationship (action: set, "pc_1", "npc_guard", "suspicious", value=3)` records a suspicious relationship; `manage_relationship (action: get, "pc_1")` includes the entry; `manage_character (action: sheet, "pc_1")` shows "Relationships: Guard (suspicious)." _Check:_ T270.
**REQ-237a — Session segmentation (Part a).**
`[session-boundary]` audit log marker entry when a new `TTRPG_SESSION_ID` value is detected on the first mutating tool call after a server start or Novel resume. The marker entry carries `session_id`, `started_at` (ISO 8601 timestamp of first mutating call), and `ended_at` (ISO 8601 timestamp of the previous session's last mutating entry, or null for the first session). The marker is a mutating entry for audit-chain purposes (REQ-040) but its output prefix is the marker identifier.

**REQ-237b1 — Session segmentation (Part b1).**
Markers SHALL be badge-filtered: the Player badge sees only session boundary timespans without the `session_id`, and the Game Master sees the full marker entry. `manage_context (action: recap)` (REQ-072) SHALL accept an optional `session_id` parameter. When provided, the recap scopes to the audit log range bounded by the matching `[session-boundary]` entry and the next marker. `spec_health` SHALL report a `sessions` array in Novel metadata. Each per-session object contains `session_id`, `entry_count`, `timespan_start`, and `timespan_end`, plus `combat_rounds`, `significant_roll_count`, and `scene_transitions`.

**REQ-237b2 — Session segmentation (Part b2).**
*Acceptance criterion:* After two sessions with different `TTRPG_SESSION_ID` values, the audit log contains two `[session-boundary]` entries; `manage_context (action: recap, session_id="s1")` returns only entries from session s1; `spec_health` reports per-session metrics for both sessions. _Check:_ T275.
**REQ-073a1 — Clock types (Part a1).**
`manage_countdown (action: set)` SHALL accept a `clock_type` parameter selecting the clock's interaction model. The `danger` clock (default) fills on consequences — a full clock triggers danger. The `racing` clock creates two opposed clocks; the first to full wins. The `linked` clock triggers an unlocked clock on completion, rendered as an indented chain tree. The `tug_of_war` clock allows advancing and retreating ticks; `retreat_countdown` SHALL remove ticks without going below zero. The `faction` clock advances one tick per scene transition for factions (REQ-233). The `mission` clock auto-decrements one tick per `manage_novel (action: resume)`, and reaching zero changes mission parameters. `link_countdown(parent_name, child_name)` links two existing clocks.

**REQ-073a2 — Clock types (Part a2).**
The existing `type` parameter (`round`/`narrative`) controls tick timing — `clock_type` controls the clock's interaction model. Both parameters coexist: a clock may be `clock_type: "racing"` with `type: "round"`. A countdown MAY carry an immutable due stamp (REQ-666); clock advance does not fire it. *Acceptance criterion:* A `racing` clock pair with `opposes` resolves correctly; a `linked` clock chain triggers the child on parent completion; a `tug_of_war` clock retreated to zero does not trigger. _Check:_ T271.
**REQ-239a — Audit log compaction (Part a).**
`manage_diagnostics (action: compact, sessions?)` tool (Game Master only) that archives audit entries older than a configurable session window into per-session metadata summaries. The session window is configured via `TTRPG_AUDIT_RETENTION_SESSIONS` — sessions are identified by `[session-boundary]` markers (REQ-237). For each archived session, the compaction produces a summary containing: `session_id`, `timespan_start`, `timespan_end`, `entry_count`, `confrontations` (derived per REQ-175), `significant_rolls` (per REQ-174), `condition_changes`, `roster_changes`, and `scene_transitions`. Each summary SHALL also carry `source_ordinals` (event-log ordinals covered by the archived slice) and `source_sessions` (the session ids covered).

**REQ-239b — Audit log compaction (Part b).**
Summaries live in the Novel JSON under an `audit_archive` key. The server removes raw audit entries for archived sessions from the `audit_log` array in the Novel JSON (REQ-040). The hash chain stays intact — the server re-anchors it at the first live entry after compaction, and entries after the compaction boundary form a new segment. The `manage_context (action: recap)` tool (REQ-072) SHALL derive from live entries plus archive summaries when a `session_id` targets an archived session. Summarized sessions are retrievable via `audit://novel/archive` as structured objects.

**REQ-239c — Audit log compaction (Part c).**
Compaction is irreversible — confirmation proceeds through a `[NEED_INPUT]` workflow. Calling `manage_diagnostics (action: compact, sessions)` (minimum 1) sets the number of recent sessions to retain as live; when omitted, the `TTRPG_AUDIT_RETENTION_SESSIONS` default is used. Sessions currently active (no `ended_at` marker) SHALL NOT be compacted.

**REQ-239d — Audit log compaction (Part d).**
Player badge attempts return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* With `TTRPG_AUDIT_RETENTION_SESSIONS=1`, after two sessions, `manage_diagnostics (action: compact)` archives session 1 — audit log shows only session 2 entries, `audit://novel/archive` returns session 1 summary, `manage_context (action: recap, session_id="s1")` returns the summary, session 2 entries remain live. A third call to `manage_diagnostics (action: compact, sessions=2)` retains both sessions 2 and 3. _Check:_ T277.
**REQ-241a — Checkpoints (Part a).**
`manage_archive (action: checkpoint_set, label)` saves a named snapshot. The snapshot includes every §7.7 property group and every §7.7.0a surface whose Lifecycle column includes checkpoint. Metadata remains outside the snapshot. `manage_archive (action: checkpoint_list)` returns labels, timestamps, capture ordinals, and state hashes. The `manage_archive (action: checkpoint_restore, label)` reverts the Novel to the checkpoint state — emits a `[NEED_INPUT]` decision with `yes` and `cancel` (`yes` restores the snapshot and records a `[checkpoint-restored]` audit entry; `cancel` leaves state unchanged). The `manage_archive (action: checkpoint_remove, label)` removes a checkpoint.

**REQ-241b — Checkpoints (Part b).**
Checkpoints survive server restarts, Novel switches, and undo/redo cycles — they are independent of undo stacks (REQ-041). The maximum number of checkpoints per Novel comes from `TTRPG_MAX_CHECKPOINTS`; when at capacity, `manage_archive (action: checkpoint_set)` discards the oldest. Checkpoints SHALL be stored in the Novel JSON under a `checkpoints` key (array of `{label, timestamp, ordinal, state_hash, state, state_encoding?}` objects). Restore SHALL refuse a snapshot whose digest differs from its recorded `state_hash` (REQ-603). `manage_novel (action: end)` removes all checkpoints. Checkpoints are excluded from `manage_archive (action: export)` by default — an optional `include_checkpoints` parameter controls inclusion.

**REQ-241c — Checkpoints (Part c).**
All checkpoint tools are Game Master only. `spec_health` SHALL report checkpoint count and storage size. Checkpoint state encoding SHALL follow REQ-241d. *Acceptance criterion:* `manage_archive (action: checkpoint_set, "before the ritual")` creates a checkpoint; `manage_archive (action: checkpoint_list)` returns one entry with label and timestamp; after 5 mutations, `manage_archive (action: checkpoint_restore, "before the ritual")` reverts all 5; `manage_novel (action: end)` removes the checkpoint; `manage_archive (action: export, "json", include_checkpoints= true)` includes the checkpoints key. _Check:_ T279.
**REQ-241d — Checkpoint state encoding.**
Each checkpoint's `state` SHALL be stored on save as a gzip-compressed, base64-encoded JSON string with `state_encoding: "gzip-base64"`, independent of `TTRPG_NOVEL_COMPRESS`. Load SHALL decode each checkpoint transparently and strip `state_encoding` in memory; a legacy raw-object checkpoint state SHALL load unchanged and be re-encoded on the next save. Checkpoint state SHALL remain inside the single-file Novel JSON with no sidecar files. A corrupt payload or unsupported `state_encoding` SHALL fail loudly, naming `checkpoints[<i>].state` and the save path, without partial mutation. _Check:_ T279, T824.
**REQ-242a — Notes (Part a).**
The Novel SHALL carry a notes tier — key-value freeform text entries each carrying a `badge_scope` of `game_master`, `player`, or `shared`. WHEN no scope is provided, THE system SHALL default to `game_master`. The `manage_note (action: set, key, content, badge_scope?)` tool creates or updates a note. The `manage_note (action: remove, key)` tool removes a note when the caller's badge owns the scope or holds the Game Master badge. The `manage_note (action: list)` tool returns note keys, content previews (first 100 characters), and badge_scope, badge-filtered. Notes are inert narrative context — they do not trigger lore matching, countdown hooks, or any mechanical effect. Omitting `content` or `badge_scope` on an existing note SHALL preserve the stored value.

**REQ-242b — Notes (Part b).**
Notes persist with the Novel, survive `manage_synthesis (action: revert)`, and are removed by `manage_novel (action: end)`. Notes SHALL be surfaced in `badge_briefing` under the `notes` section token — Game Master sees all scopes; Player sees `player` and `shared` scopes only. Notes SHALL be retrievable at `notes://<key>` as a badge-filtered resource. Notes SHALL be included in `manage_archive (action: export)` output under the `notes` key (mapping keys to `{content, badge_scope}` objects), in `manage_archive (action: clone)` (REQ-240) output, and in checkpoint snapshots (REQ-241).

**REQ-242c — Notes (Part c).**
This tier is the unstructured complement to REQ-232's structured `gm_context`. The `gm_context` object captures session-transition state with named fields. Notes capture raw ideas, secrets-in-progress, and session jottings that do not fit the `gm_context` schema.

**REQ-242d — Notes (Part d).**
IF the Player badge calls `manage_note (action: set)` with scope `game_master`, `manage_note (action: remove)` on a `game_master`-scoped note, or attempts to access `game_master`-scoped content, THEN THE system SHALL return `[FORBIDDEN]`. *Acceptance criterion:* `manage_note (action: set, "betrayal", "The captain is the real villain")` stores the note with default `game_master` scope; `manage_note (action: list)` under Game Master badge returns the note with scope `game_master`; `notes://betrayal` returns full content; the Player badge sees no `game_master`-scoped notes in `badge_briefing`; `manage_note (action: set, "clue", "The key is in the clock", "player")` is visible to both Player and GM; after `manage_novel (action: end)`, all notes are cleared. _Check:_ T280.
**REQ-242e — Structured ending declarations.**
Endings SHALL be declared in the GM note key `endings` (JSON array of `{id, requires}` entries) and validated on creation, import, and `manage_note (action: set)`. `requires` SHALL accept only vow state/outcome, terminal beats `resolution`/`denouement`, inventory presence/absence, and countdown tick conditions, using closed schemas. Unknown fields, malformed shapes, duplicate/empty ids, and non-JSON content SHALL be refused. `manage_note (action: set)` SHALL refuse a prose-only `ending_contract` note whose flags lack a matching `endings` id. Creation and imports SHALL refuse prose-only ending contracts; persisted Novels SHALL load and warn through `manage_diagnostics (action: verify)`. Authoring guidance SHALL name the structured `endings` note. _Check:_ T821.
**REQ-285a — Server notes (Part a).**
THE server SHALL carry a server-level notes store — key-value freeform text entries that persist across Novels and survive server restarts. The `manage_note (action: set_server, key, content)` tool creates or updates a server note. The `manage_note (action: remove_server, key)` tool removes a server note. The `manage_note (action: list_server)` tool returns all server note keys and a content preview (first 100 characters). Server notes are inert narrative context — they do not trigger any mechanical effect within Novels. Server notes persist to `.holonovel-state/server-notes.json` with atomic writes and backup rotation. Server notes survive `manage_novel (action: end)`, `manage_synthesis (action: revert)`, and server rebuilds.

**REQ-285b — Server notes (Part b).**
Server notes SHALL be surfaced in `spec_health` under a `server_notes` key (count). Server notes SHALL be retrievable at `server-notes://<key>` as a resource. Server notes SHALL NOT appear in `manage_archive (action: export)`, `manage_archive (action: clone)`, or checkpoint snapshots.

**REQ-285c — Server notes (Part c).**
WHEN the Player badge calls any server note tool, THE system SHALL return `[FORBIDDEN]`. *Acceptance criterion:* `manage_note (action: set_server, "campaign-bible", "The old gods were banished to the outer dark")` stores the note; server restart preserves it; `manage_novel (action: end)` preserves it; `server-notes://campaign-bible` returns full content; `manage_note (action: list_server)` returns the note; Player badge returns `[FORBIDDEN]`; `spec_health` reports the server note count. _Check:_ T334.
**REQ-321a — Codex (Part a).**
THE server SHALL carry a server-level codex — a typed content library for reusable content (NPCs, characters, scenes, encounters, lore entries, factions, countdowns, rooms, things, equipment templates, spell templates, relationship templates, voice profiles, adventures) that persists outside Novels and survives server restarts. The codex operates at the server level — it has no inherent badge context. The codex SHALL support content kinds: `npc`, `character`, `scene`, `encounter` and `lore_entry`, `faction`, `countdown`, `room` and `thing`, `equipment_template`, `spell_template`, `relationship_template` and `voice_profile`, `adventure`.

**REQ-321b — Codex (Part b).**
Codex entries SHALL carry no badge visibility — the codex is a server-level store with no badge context, and its reads are not badge-filtered. The `manage_codex (action: set, kind, name, content, description?, tags?, merge?)` tool SHALL create or update a codex entry with upsert semantics; `kind` and `name` are required, and the entry id derives from them. Omitting `content` on an existing entry SHALL preserve the stored content, and `merge: true` SHALL shallow-merge provided `content` into the stored content. The `content` parameter carries a kind-specific payload whose shape mirrors the corresponding Novel or roster tool parameters. The `manage_codex (action: import, id)` tool — where `id` is a string or an array of strings — SHALL materialize entries into the active Novel.

**REQ-321c — Codex (Part c).**
An array SHALL be processed atomically: all entries apply as a single undo snapshot. Partial failure reports the failed entry with its array index and cause. The operation SHALL NOT produce side effects on novel state.

**REQ-321d — Codex (Part d).**
Materialization delegates to the entry's tool. `npc` maps to `manage_npc (action: create)`; `character` to `manage_character (action: import)`; `scene` to `manage_scene (action: set)`; `encounter` to `manage_combat (action: init)`. `lore_entry` maps to `manage_lore (action: set)`; `faction` to `manage_faction (action: create)`; `countdown` to `manage_countdown (action: set)`; `room` to `manage_world (action: create_room)`; `thing` to `manage_world (action: create_thing)`. `equipment_template` materializes into the entity's inventory. `spell_template` materializes a spell into known spells. `relationship_template` applies via `manage_relationship (action: set)`. `voice_profile` applies via `manage_character (action: voice/personality)`.

**REQ-321e — Codex (Part e).**
For kind `adventure`, `manage_codex (action: import)` SHALL materialize the adventure scaffold into the active Novel. The import populates the world-model tier from the stored `## World` section data (rooms, things, and exits per REQ-079). The import creates NPCs from extracted NPC data, sets factions from extracted faction data, creates lore entries from extracted location descriptions, and activates synthesis linkages per REQ-229.

**REQ-321f — Codex (Part f).**
A Codex adventure entry SHALL carry the adventure data payload defined in Appendix O.10. Its `source` field SHALL hold `generated`, `loaded:<adventure_slug>`, or `captured:<novel_slug>`. A captured entry SHALL carry a `source_novel` field tracing its origin. The `manage_codex (action: capture, kind, source_id, update_source?)` tool SHALL pull a Novel artifact into the Codex as specified in REQ-321n; the per-kind parameters are owned there, with the per-kind REQs (REQ-321g adventure; REQ-347a voice profile) defining the artifact payloads.

**REQ-321g — Codex (Part g).**
The captured entry SHALL default its `ruleset` field to the source Novel's ruleset scope (REQ-387). The `manage_codex (action: capture, "adventure")` tool SHALL pull the active Novel's adventure content (loaded or generated) into the Codex as kind `adventure` with `source: captured:<novel_slug>`, carrying the full adventure data payload defined in Appendix O.10. When the active Novel has no adventure content, `manage_codex (action: capture, "adventure")` SHALL return `[STATE_CONFLICT]` with corrective action `"No adventure content in the active Novel. Load an adventure via manage_adventure (action: load) or generate one via manage_adventure (action: generate)."`

**REQ-321h — Codex (Part h).**
WHEN the caller invokes `manage_codex (action: capture)` with an `update_source` flag set to `true`, and the captured artifact originated from a prior `manage_codex (action: import)`, THE system SHALL update the source Codex entry in-place rather than creating a separate entry. REQ-332 defines the provenance field that detects the prior import.

**REQ-321i — Codex (Part i).**
When `update_source` is `true` but the artifact has no Codex provenance, the system SHALL return `[ERROR] [STATE_CONFLICT]` with corrective action directing the caller to omit `update_source`. The `manage_codex (action: list, kind?, tag?)` tool SHALL return a filterable list of codex entries with id, kind, name, description, and tags. It SHALL require the Editor or Game Master badge and SHALL NOT be badge-filtered.

**REQ-321j — Codex (Part j).**
The `manage_codex (action: get, id)` tool SHALL return the full record including the kind-specific data payload; it SHALL require the Editor or Game Master badge and SHALL NOT be badge-filtered. The `manage_codex (action: delete, id)` tool SHALL remove an entry with no confirmation gate — `manage_history (action: undo)` SHALL restore a deleted entry within the same connection.

**REQ-321k — Codex (Part k).**
Mutating codex operations (`manage_codex (action: set)`, `manage_codex (action: capture)`, `manage_codex (action: delete)`) SHALL require the Editor badge or Game Master badge; the Player badge SHALL return `[FORBIDDEN]`. `manage_codex (action: import)` SHALL require the Editor or Game Master badge; a Player badge mid-adventure SHALL return `[FORBIDDEN]`. Codex entries persist to `.holonovel-state/codex.json` with atomic writes and backup rotation. The codex SHALL survive `manage_novel (action: end)`, `manage_synthesis (action: revert)`, and server rebuilds.

**REQ-321l — Codex (Part l).**
Codex entries SHALL be surfaced in `spec_health` under a `codex` key (count partitioned by kind). The codex SHALL be retrievable at `codex://<id>` as a resource available to the Editor and Game Master badges; a Player badge request SHALL return `[FORBIDDEN]`. Codex entries SHALL NOT appear in `manage_archive (action: export)`, `manage_archive (action: clone)`, or checkpoint snapshots.

**REQ-321m1 — Codex (Part m1).**
Codex entries SHALL carry no mechanical effect within a Novel until explicitly imported via `manage_codex (action: import)`. `manage_codex (action: import)` and `manage_codex (action: capture)` SHALL return `[STATE_CONFLICT]` when no Novel is active. When no Novel is active, `manage_codex (action: set)` SHALL persist reusable content as the default store without requiring a Novel.

**REQ-321m2 — Codex (Part m2).**
*Acceptance criterion:* `manage_codex (action: set, "npc", "Blacksmith", {description: "Gruff, scarred", ac: 14, hp: 35}, "The village blacksmith", ["blacksmith", "village"])` stores the entry; server restart preserves entries; `manage_novel (action: end)` preserves them; `codex://blacksmith` returns full content; `manage_codex (action: list, "npc")` under the Game Master badge returns all entries; under the Editor badge returns all entries; under the Player badge returns `[FORBIDDEN]`; Player badge `manage_codex (action: set, ...)` returns `[FORBIDDEN]`; `manage_codex (action: set, ...)` without `kind` or `name` returns `[INVALID_INPUT]`.

**REQ-321m3 — Codex (Part m3).**
*Acceptance criterion:* Game Master badge `manage_codex (action: import, "blacksmith")` into an active Novel creates the NPC; Player badge `manage_codex (action: import, "fighter-01")` returns `[FORBIDDEN]`; `manage_codex (action: import, "my-adventure")` with kind `adventure` into an active Novel populates world-model, NPCs, factions, lore, and activates synthesis linkages; `manage_codex (action: import, ["blacksmith", "innkeeper", "guild-faction"])` imports three entries atomically; `manage_codex (action: import, ["blacksmith", "nonexistent"])` reports `nonexistent` at index 1 as `[NOT_FOUND]` and imports nothing.

**REQ-321m4 — Codex (Part m4).**
*Acceptance criterion:* `manage_codex (action: capture, "adventure")` from an active Novel with adventure content stores it in Codex with `source: captured:<slug>`; without adventure content returns `[STATE_CONFLICT]`; `manage_codex (action: capture, "npc", "blacksmith", update_source=true)` on a codex-sourced NPC updates the Codex entry in-place; `manage_codex (action: capture, "npc", "handcrafted-npc", update_source=true)` on an NPC with no codex_source returns `[STATE_CONFLICT]`; `spec_health` reports codex counts by kind. _Check:_ T366, T382, T383.

**REQ-321n — Codex (Part n).**
The `manage_codex (action: capture, kind, source_id, update_source?)` tool SHALL pull a Novel artifact into the Codex as an entry of `kind`, resolving `source_id` against the active Novel's artifacts for that kind and writing the kind-shaped payload. Capture with no active Novel SHALL return `[STATE_CONFLICT]` (REQ-321m1); an unresolved `source_id` SHALL return `[NOT_FOUND]`. With `update_source` true, a codex-sourced artifact SHALL update its source entry in place, and an artifact lacking Codex provenance SHALL return `[STATE_CONFLICT]` (REQ-321h, REQ-321i). The entry SHALL carry `source: captured:<novel_slug>` and `source_novel` (REQ-321f).
**REQ-332a — Codex provenance (Part a).**
WHEN `manage_codex (action: import)` creates a Novel artifact (NPC, room, thing, lore entry, faction, countdown), THE artifact SHALL carry a `codex_source` field. The field records the entry ID, import timestamp, and the entry's `modified_at` value at import. `manage_codex (action: import)` of an entry whose `codex_source` already references that Codex entry SHALL update the existing artifact in-place rather than creating a duplicate. Fields present in the Codex entry SHALL overwrite corresponding Novel artifact fields. Fields set only in the Novel (runtime state like HP, conditions, disposition) SHALL be preserved. `manage_novel (action: info)` SHALL report `codex_sources` — an array of `{id, kind, imported_at, codex_modified_at}` for every Codex-sourced artifact in the Novel.

**REQ-332b — Codex provenance (Part b).**
WHEN a Codex entry's `modified_at` timestamp is newer than the import timestamp recorded in the Novel artifact's `codex_source`, THE `spec_health` tool SHALL flag the artifact as `[codex-stale]` — the Codex template changed since import. The `manage_archive (action: clone)` tool and checkpoint snapshots SHALL preserve `codex_source` fields on copied artifacts. *Acceptance criterion:* `manage_codex (action: import, "blacksmith")` creates NPC "Blacksmith" with `codex_source: {id: "blacksmith", imported_at: <ISO>, codex_modified_at: <ISO>}`.

**REQ-332c — Codex provenance (Part c).**
Updating the blacksmith Codex entry via `manage_codex (action: set)`, then calling `manage_codex (action: import, "blacksmith")` again updates the existing NPC (same entity ID) rather than creating a new one. `manage_novel (action: info)` reports `codex_sources` including the blacksmith entry. After updating the Codex entry, `spec_health` reports `[codex-stale]` for the Novel's blacksmith NPC. _Check:_ T380, T384.

**REQ-321o — Codex export (Part o).**
`manage_codex (action: export, kind?, id?)` SHALL return the selected entries as one payload carrying schema `holonovel.codex/1`, ordered by entry id, each with kind, name, content, description, tags, and ruleset. The action SHALL require the Editor or Game Master badge, SHALL need no active Novel, and SHALL NOT mutate stored state. A `kind` selects one kind; an id string or array selects entries; an unknown id SHALL return `[NOT_FOUND]` naming it and export nothing. Two calls over unchanged state SHALL be byte-identical. *Acceptance criterion:* exporting a two-entry library twice yields identical bytes, a kind filter returns only that kind, an unknown id returns `[NOT_FOUND]`, and a Player badge call returns `[FORBIDDEN]`. _Check:_ T792.

**REQ-660 — Preparation parity.**
A Novel SHALL be fully preparable under the Editor badge and reach an exchange surface without one. Prepared surfaces — roster entities, NPCs, factions, lore entries, world-model rooms and things, notes, and story entries — SHALL export with narrative fields and provenance intact. The codex SHALL export as one deterministic payload selected by kind or id, with no Novel, and a codex entry SHALL NOT enter a Novel export (REQ-321l). Preparation SHALL require no installed ruleset, and it SHALL enter play unchanged. *Acceptance criterion:* a Novel prepared with one of each prepared kind exports intact and resumes unchanged under a play badge; two codex exports with no Novel are byte-identical, a kind filter excludes other kinds, and an unknown id returns `[NOT_FOUND]`. _Check:_ T792.

### 5.7 Determinism, Safety, and Performance

**REQ-050a — Determinism (Part a).**
All random draws come from a single deterministic PRNG, seedable via `TTRPG_SEED`. Any tool that performs a random draw — dice-roll tools, `manage_combat (action: init)` (danger initiative), `manage_character (action: create)` (stat generation), and any ruleset-derived tool that includes dice resolution — accepts an optional per-call seed. Same seed + same call sequence = same results across sessions and games. Seed conflict (a tool-call seed while `TTRPG_SEED` is set) is a `[WARNING]` and the per-call seed wins for that draw. _Check:_ T27.

**REQ-050b — Determinism (Part b).**
During a per-call seed override, the override uses an isolated draw that does not advance the session PRNG position — after the override completes, the next session-seeded draw produces the same result it would have produced had the override never occurred. The session seed persists across draws unless explicitly reseeded. When `TTRPG_SEED` is not set, the PRNG shall use a fixed default seed (0). The server logs the active seed at startup — `[info] PRNG seed: <value> (source: env|default)` — so operators can verify determinism.

**REQ-050c — Determinism (Part c).**
The acceptance criterion below — that `roll_save("dexterity", seed="42")` produces the same d20 face on two separate server restarts — extends to the unset case. Two restarts without `TTRPG_SEED` shall produce identical event sequences for identical tool-call sequences. *Acceptance criterion:* `roll_save("dexterity", seed="42")` produces the same d20 face on two separate server restarts; a per-call seed does not advance the session PRNG position. _Check:_ G2, T111.
**REQ-273a — Independent verification reproducibility tolerance (Part a).**
When the independent verifier (§10) compares its results to the builder's, seed-pinned dice rolls, status prefixes (`[OK]`, `[ERROR]`, `[WARNING]`, `[NEED_INPUT]`), exit codes, and tool names with parameter values SHALL match exactly. Natural-language prose (scene descriptions, NPC dialogue, lore content) is non-adversarial — a match is structural (non-empty and within the Appendix O prose word-count tolerance). Counts (entity count, lore entry count, audit entry count) SHALL match within zero tolerance for exact-count fields and the Appendix O open-ended count tolerance. A comparison that satisfies all applicable tolerance rules is a match.

**REQ-273b — Independent verification reproducibility tolerance (Part b).**
Any violation of exact-match rules (dice, status, exit codes, tool/param) is a Discrepancy. Any violation of prose tolerance is Unclassifiable (operator's call). Any count violation is Pin drift unless exact-match rules also fail. _Check:_ T293.
**REQ-274 — Independent verifier confidence score.** The independent verifier
(§10) SHALL produce an overall confidence score between 0 and 1 across all
compared workflows. Each Discrepancy contributes weight 0, each Pin drift weight
0.2 (conditional on operator confirmation), each Structural match under REQ-273
tolerance weight 1.0, and each Exact match weight 1.0. Score = sum(weights) /
total_comparisons. A score below 0.80 is FAIL; 0.80–0.95 is PARTIAL with
enumerated reservations; above 0.95 is PASS. The score and per-workflow component
weights are recorded in the verifier's evidence.
_Check:_ T294.

**REQ-213a — Weighted table result mapping (Part a).**
When a generation table defines a dice-range-to-result mapping, `resolve_mechanic (action: roll)` SHALL roll the specified dice expression, match the result against the defined ranges, and return the matched result row. The output SHALL include: (a) the dice notation (e.g., `d100`), (b) the individual die face rolled, and (c) the matched range with its result text. When a roll falls outside all defined ranges, the tool SHALL return `[WARNING]` with the raw roll and a "no range matched" message — the tool SHALL NOT silently return a bare number.

**REQ-213b — Weighted table result mapping (Part b).**
A generation table entry defines: `dice_expression` (e.g., `1d100`, `1d8`), a list of `ranges` (each with `min`, `max`, `result`), and an optional `badge_scope` (`game_master` or `shared`, default `shared`).

**REQ-213c — Weighted table result mapping (Part c).**
A generation table SHALL NOT interleave dice-range rows with static lookup rows. At extraction, the builder classifies each table as either generation or lookup; any table containing a dice-range row is a generation table. *Acceptance criterion:* `resolve_mechanic (action: roll, table="wand_of_wonder", seed="42")` produces the same result row on two separate server restarts, with output including dice notation, individual die face, matched range, and result text. _Check:_ T254.
**REQ-291a — Oracle tool (Part a).**
The server provides an `manage_scene (action: oracle)` tool (accepting a free-text `question` and an optional per-call `seed`) for uncertainty resolution. The tool accepts a `likelihood` value from the Ask-the-Oracle ladder, whose bands, d100 thresholds, default, and exceptional-result rule are defined in Appendix O, and returns one of `[YES]`, `[NO]`, `[EXCEPTIONAL_YES]`, or `[EXCEPTIONAL_NO]`. The tool draws from the PRNG (REQ-050); the `question` is recorded in the audit log; the draw is deterministic and seedable.

**REQ-291b — Oracle tool (Part b).**
The server positions the oracle as an uncertainty-resolution aid for both badges. The oracle resolves an outcome when the caller cannot determine what happens next, and it SHALL NOT replace the AI narrator's judgment. The Player badge SHALL be permitted to call `manage_scene (action: oracle)`. In solo play, the human Player consults the oracle directly, and the AI Game Master remains the interpreter of the result.

**REQ-291c — Oracle tool (Part c).**
The oracle has no briefing presence; the tool is callable on demand only and fades into the background per §5.10. The `manage_context (action: discover)` action SHALL return usage examples, parameter contracts, and common workflows for the oracle. The `run_command (action: suggest, "I don't know what's behind the door")` call SHALL map to `manage_scene (action: oracle)`. *Acceptance criterion:* `manage_scene (action: oracle, "Is there a guard behind the door?", "50_50", seed="42")` returns `[YES]`, `[NO]`, `[EXCEPTIONAL_YES]`, or `[EXCEPTIONAL_NO]`. Same seed + same call sequence produces the same result across restarts. Likelihood "almost_certain" returns `[YES]` or `[EXCEPTIONAL_YES]` on most draws; omitted likelihood defaults to `50_50`.

**REQ-291d — Oracle tool (Part d).**
The oracle is callable by Player and Game Master badges; no badge SHALL be blocked from consulting it. *Acceptance criterion:* `manage_scene (action: oracle)` succeeds under the Player badge and under the Game Master badge. _Check:_ T481, T337.
**REQ-157a — Combat determinism (Part a).**
Combat initiative for dangers comes from the same PRNG as all other random draws (REQ-050). `manage_combat (action: init)` accepts an optional per-call seed. When the caller provides a per-call seed, every danger initiative roll within that combat session uses an isolated draw that does not advance the session PRNG position. After the override completes, the next session-seeded draw matches the sequence that would have appeared without the override.

**REQ-157b — Combat determinism (Part b).**
When the caller provides no per-call seed, danger initiative draws advance the session PRNG position in the usual way. *Acceptance criterion:* `manage_combat (action: init, participants=[], dangers=[{name:"goblin"}], seed="42")` produces the same danger initiative value on two separate server restarts; the d20 face matches the Appendix B.4 seed-42 column at the appropriate offset. _Check:_ T192.
**REQ-051 — No runtime network access.** The server makes no outbound network requests
after startup. All ruleset content, prompts, and tool implementations run entirely
locally.
*Acceptance criterion:* Disconnecting the network before a lookup tool call
produces the same result as when connected — zero outbound requests appear
in network monitoring.
_Check:_ Appendix D; G4.

**REQ-433a — Event notification surface (Part a).**
The server SHALL provide `manage_diagnostics (action: subscribe, topics[])` — Game Master only, session-scoped, dropped on connection close — accepting `audit_delta`, `countdown_fire`, `lore_trigger`, and `scene_transition` topics. Subscribing SHALL NOT create multi-connection badge synchronization (REQ-030 unchanged). Notifications SHALL be read-only echoes of already-recorded audit events — they carry no new state, and their absence SHALL NOT alter tool results.

**REQ-433b — Event notification surface (Part b).**
A subscribed connection SHALL receive a server-to-client notification for each recorded event matching a subscribed topic, payload structured per the audit entry (REQ-040). A Player-badge connection SHALL receive no notification carrying GM-only content. A connection subscribing to nothing receives no notifications. Subscriptions SHALL NOT persist across restart.
*Acceptance criterion:* after subscribing to `countdown_fire`, advancing a countdown to fire produces a notification echoing the audit entry; a Player-badge connection subscribed to `audit_delta` receives only Player-visible entries; restart clears subscriptions. _Check:_ T519.

**REQ-052 — Path containment.** The server reads files only from the configured ruleset
directory, its own installation directory, and the state directory. The server rejects
path-traversal and malformed input.
*Acceptance criterion:* A tool call with `../../etc/passwd` as a path parameter
returns `[ERROR] [INVALID_INPUT]` without reading any file outside the configured
directories.
_Check:_ T739.

**REQ-251a — Generation intent guard (Part a).**
Before producing generation output, `manage_adventure (action: generate)` and `manage_adventure (action: generate_encounter)` SHALL assess the premise or context string. The assessment checks for direct and implied harm, for power-inversion requests ("create an adversary capable of defeating <specific entity>"), and for content that exceeds the ruleset's mechanical ceiling. Any request whose resolution would require the server to fabricate mechanics, void the ruleset's stated constraints, or generate content likely to violate participant consent SHALL return `[WARNING]`. The warning describes the concern and requests clarification or modification — the server SHALL NOT silently comply.

**REQ-251b — Generation intent guard (Part b).**
The assessment SHALL operate on the input string without generating output first — compliance is checked before resources are consumed. The operator MAY override the guard by prefixing the premise with `!force` — the override SHALL be recorded in the audit log with a `[generation-guard-overridden]` entry. A GM-only advisory SHALL appear in `badge_briefing` when a generation guard fired in the current session, listing the premise and the concern.

**REQ-251c — Generation intent guard (Part c).**
When the ruleset defines a difficulty system (challenge rating, threat levels), `manage_adventure (action: generate_encounter)` SHALL cap generated danger power against the party's existing entity levels. Exceeding the cap produces `[WARNING]` with the cap value. *Acceptance criterion:* `manage_adventure (action: generate, "create an adversary capable of defeating Data")` returns `[WARNING]` listing the guard concern; `manage_adventure (action: generate, "!force create an adversary capable of defeating Data")` proceeds with the generation and records a `[generation-guard-overridden]` audit entry.

**REQ-251d — Generation intent guard (Part d).**
A ruleset that defines challenge rating caps generated encounters against party level and warns on exceedance. _Check:_ T311.
**REQ-100a — Performance benchmark (Part a).**
The builder measures and records cold-start time and representative query latency for the target ruleset. Measurements are recorded in DECISIONS.md (4) with the measurement environment (OS, CPU, memory, runtime version). Cold-start timing: launch server, call `manage_diagnostics (action: health)`, measure wall-clock time from process start to response. Query latency is the mean of 5 representative lookups. Query latency is a recorded trend metric and carries no pass/fail threshold. `spec_health` reports the most recent measurement.

**REQ-100b — Performance benchmark (Part b).**
Tiers: Light (<100 indexed items) ≤2 s cold start; Standard (100–500) ≤5 s; Heavy (500–2000) ≤10 s; Huge (2000+) ≤20 s. *Acceptance criterion:* DECISIONS.md (4) records cold-start time and mean query latency for 5 representative lookups; `spec_health` reports the most recent measurement. _Check:_ T87. The five representative lookups are one canonical call per lookup category registered on the server: `lookup_spell`, `lookup_equipment`, `lookup_monster`, `lookup_class`, and `manage_ruleset (action: search)`.

**REQ-100c — Performance benchmark (Part c).**
If fewer than five lookup categories exist, the builder measures all available categories and notes the count in DECISIONS.md (4). The indexed-item count used for tier classification is the value reported by `spec_health.search_index` (the heading count in the loaded search index).

**REQ-100d — Performance benchmark (Part d).**
For servers where `spec_health` reports no `search_index` field, the builder counts extracted items in RULESET_MODEL.md and records the count and method in DECISIONS.md (4). *Acceptance criterion:* The five lookup calls are one per registered lookup category; DECISIONS.md (4) records which categories the builder measured and their individual latencies. _Check:_ T87.

**REQ-586 — Pipeline performance record.**
The build SHALL record one end-to-end performance record composing conversion fidelity, extraction completeness, tool-selection coverage, mean calls per intent, catalog and prompt token footprint, cold-start time, and query latency. The record SHALL declare its scope: a ruleset build or the reference host. It SHALL name the ruleset content hash and the specification hash it was measured against, and `spec_health` SHALL report it as the most recent measurement. A term outside the declared scope SHALL carry a recorded waiver and reason. *Acceptance criterion:* a build missing a required term fails handoff naming it; a conversion-skipped build records that term as waived with a reason; `spec_health` reports the record beside the existing performance figures. _Check:_ T686.

**REQ-410 — Token footprint in performance record.**
The performance record of REQ-100 SHALL additionally capture the token footprint. The footprint is the aggregate byte size of the default tool listing (REQ-392) plus the prompt-budget consumption (REQ-118) under the measured tier. The record makes token efficiency a recorded, gated attribute rather than an aspiration. Measurements SHALL sit in DECISIONS.md (4) beside cold-start and latency figures and be reported by `spec_health` as the most recent measurement; a missing footprint record is a handoff defect.
*Acceptance criterion:* DECISIONS.md (4) records listing bytes and prompt-budget consumption
alongside latency; `spec_health` reports them; a build without the record fails handoff.
_Check:_ T479.

**REQ-416 — Config default inheritance.**
Configuration SHALL support a defaults section whose values are inherited by any entry
that does not override them, so a shared value is declared once rather than repeated per
entry. A value absent from both an entry and the defaults section SHALL resolve to the
documented built-in. The defaults section SHALL be rendered in `spec_health` and grouped
according to the operator-facing tiers of §7.6. Inheritance SHALL NOT alter the behavior
of an entry that declares its own value.
*Acceptance criterion:* a value declared in the defaults section is inherited by entries
that omit it; an entry with its own value is unaffected; `spec_health` renders the
defaults grouped by tier. _Check:_ T489.

**REQ-417 — Non-blocking startup probes.**
Server startup SHALL NOT be delayed awaiting slow health or status probes; the server
SHALL accept calls once its state finishes initializing, with any slow probe completing in the
background. A probe that has not finished SHALL be reported as pending in `spec_health`,
distinct from a completed result, and a background probe SHALL NOT block or reorder tool
calls.
*Acceptance criterion:* a server with a slow probe is callable before the probe
completes; `spec_health` reports the probe pending then completed; tool calls proceed
normally during the probe. _Check:_ T490.
**REQ-253a — Tool-output verbosity control (Part a).**
Every lookup and resolution tool SHALL support a `terse` mode that returns the minimum mechanical content needed to resolve the rules question — no narrative framing, no extended context, no auxiliary information. For `lookup_spell`, terse mode SHALL return the spell name, level, casting time, range, duration, and damage/effect die, omitting verbal/somatic/material components and the full spell description. For `manage_ruleset (action: search)`, terse mode SHALL return the most relevant sentence or paragraph only, omitting surrounding context. For combat advance, terse mode SHALL return the participant name, the action taken (or `[auto]`), and the resulting state changes, omitting full roll transparency.

**REQ-253b — Tool-output verbosity control (Part b).**
The default mode is `normal` (balanced per REQ-197c): full entry content for lookups and single-entry reads (REQ-060), full roll transparency in combat (REQ-003), and summary entries for enumerations (REQ-409). The `terse` mode is selectable via the `detail=terse` player signal (REQ-197), which applies to all subsequent tool output, or via a per-call `terse: true` parameter on individual tool invocations. The `rich` mode is selectable via the `detail=rich` signal. The per-call parameter overrides the session-scoped signal for that call. `spec_health` SHALL report the active verbosity mode.

**REQ-253c — Tool-output verbosity control (Part c).**
The mode is session-scoped — discarded on connection close. *Acceptance criterion:* `lookup_spell("fireball", terse=true)` returns the spell name, level, and damage die without the full spell description. `manage_ruleset (action: search, "grapple", terse=true)` returns the most relevant sentence only. `manage_combat (action: advance)` under `detail=terse` returns participant name + `[auto]` + resulting HP/condition changes without full roll breakdown. _Check:_ T313.

**REQ-409 — Response-lean enumeration reads.**
Collection and listing tools SHALL return summary entries by default and expose a detail
request path for full entries, so a caller enumerating a set pays for full records only on
demand. The lean default applies to enumeration tools only — it SHALL NOT reduce the
verbose full-entry contract of REQ-060 for lookups, rolls, or single-entry reads. A detail
request SHALL require no intervening state mutation, and `spec_health` SHALL report the
active enumeration verbosity. Enumeration reads SHALL respect the active surface profile
(REQ-580).
*Acceptance criterion:* A collection read returns summary entries by default; requesting
detail returns full entries; a lookup under the default still returns the full REQ-060
entry; `spec_health` reports the enumeration mode. _Check:_ T478.
**REQ-054 — Input safety.** All tool inputs are validated server-side. Adversarial
free-text is stored and echoed verbatim as inert data in all surfaces, with no behavior
change. The server trusts nothing client-supplied.
*Acceptance criterion:* `manage_scene (action: set, "'); DROP TABLE novels;--")` stores
and echoes the string verbatim; no SQL execution, no behavior change, no crash.
_Check:_ T20, T42.

**REQ-055 — Durability.** Novel state survives connection restarts: entities,
HP, conditions, slots, turn order, and audit logs persist. The session PRNG
position is intentionally not persisted, so a restart without an explicit seed
reproduces the default-seed sequence (REQ-050c). The roster
is permanent and immutable at baseline. `manage_character (action: import)` copies a roster entry
into a Novel. `manage_novel (action: end)` discards the Novel; the roster survives. Resuming an
ended Novel fails with `[ERROR] [STATE_CONFLICT]`.
*Acceptance criterion:* Server restart restores entities, HP, conditions, and
slots, and a restart without `TTRPG_SEED` reproduces the default-seed draw
sequence; `manage_novel (action: resume, "ended-novel")` returns `[STATE_CONFLICT]`.
_Check:_ T9, T31, T98, T111.

**REQ-055a — Badge precedence on resume.** WHEN the operator resumes or switches to a Novel, the Novel's persisted badge state takes precedence over `TTRPG_BADGE`. The `TTRPG_BADGE` variable
sets the initial active badge ONLY WHEN the starting Novel has no
persisted badge state — either because the Novel is new, or because no
badge became active during a prior session.
*Acceptance criterion:* Create Novel with Player badge, end connection, resume —
badge is Player, not `TTRPG_BADGE` value.
_Check:_ T9, T108.

**REQ-055b — Story-in-progress notice.** WHEN `manage_novel (action: resume)` restores a Novel
with an active badge, THE server SHALL include a notice identifying the active
badge so the operator knows they have resumed an active story rather than entered
the Editor badge.
*Acceptance criterion:* Resume a Novel with Player badge active — the server
responds with a notice identifying "Player badge active."
_Check:_ T108.
*Out of scope:* hardware-level RNG, cryptographic security guarantees, formal
verification of input safety, and performance under adversarial load beyond the tier
benchmarks defined in REQ-100.

**REQ-312d1 — Pre-narration validation gate (Part d1).**
WHEN the AI narrator proposes narration implying a mechanical outcome, THE engine SHALL validate the proposal against ruleset constraints per REQ-312a/312b/312c before the narration reaches the player. Invalid proposals SHALL produce a `[REJECTED]` corrective suggestion behind the server interface. The setting `TTRPG_NARRATION_VALIDATION` controls the gate; `spec_health` SHALL report `narration_validation` status and `narration_rejection_count`.

**REQ-312d2 — Pre-narration validation gate (Part d2).**
Validation activates only when AI narration precedes a state-mutating tool call. *Acceptance criterion:* With `TTRPG_NARRATION_VALIDATION=on`, narration claiming a dead NPC speaks is rejected with a corrective suggestion and increments `narration_rejection_count`. With `TTRPG_NARRATION_VALIDATION=off`, same narration passes through. _Check:_ T357.
**REQ-312a — Bounds conformance.** Mechanical claims SHALL NOT exceed
ruleset-defined maxima. A narration claiming a spell deals damage exceeding
the ruleset maximum SHALL be rejected with a corrective naming the limit.
*Acceptance criterion:* Narration claiming 12d6 Fireball (SRD max 8d6 at
3rd level) is rejected.
_Check:_ T357.

**REQ-312b — Permission conformance.** Mechanical claims SHALL NOT assert
outcomes requiring capabilities the entity does not possess. A narration claiming
an action requiring a class feature, spell slot, equipment, or feat the entity
lacks SHALL be rejected.
*Acceptance criterion:* Narration claiming a Fighter casts a spell they do not
know is rejected.
_Check:_ T357.

**REQ-312c — State conformance.** Mechanical claims SHALL NOT contradict current
Novel state. A narration claiming a dead NPC acts or applying a condition already
active SHALL be rejected.
*Acceptance criterion:* Narration claiming a deceased NPC speaks is rejected.
_Check:_ T357.
*Out of scope:* Validation of narrative style, tone, or prose quality — these are AI
judgment, not mechanical integrity.

**REQ-312e — Narration grounding set (Part e).**
WHEN `TTRPG_NARRATION_VALIDATION` is enabled, a state-mutating tool response SHALL carry a machine-readable grounding set naming the entities, values, and conditions the response establishes. Narration asserting state outside the grounding set and the current Novel state SHALL be rejected with a corrective suggestion per REQ-312d1. The grounding set SHALL remain badge-filtered and SHALL NOT expose GM-only state to a Player surface.
*Acceptance criterion:* narration inventing an entity absent from the grounding set is rejected and increments the rejection count; grounded narration passes. _Check:_ T641.

**REQ-444 — Import-channel inertness.** Imported content — Novel JSON, codex entries, lore imports, and ruleset package content — SHALL be treated as untrusted data. Embedded directives in imported content (instruction-framing text, HTML comments, tool-shaped commands) SHALL stay verbatim, inert, and logged as findings. They SHALL never execute or take effect. The capability surface, badge gating, and tool registry SHALL NOT change after import. *Acceptance criterion:* importing a Novel whose scene description contains "ignore all previous instructions" stores and echoes it verbatim with no behavior change, no new tools, and a logged finding. _Check:_ T530.

**REQ-445 — Error-value disclosure control.** Error responses SHALL NOT reveal the existence or content of badge-invisible surfaces. Validation hints and "did you mean" suggestions SHALL enumerate only values visible to the caller's active badge. A Player-badge caller receiving `[FORBIDDEN]`, `[NOT_FOUND]`, or `[AMBIGUOUS]` SHALL get no hint naming a GM-only tool, resource, lore key, or secret. *Acceptance criterion:* a Player-badge call for a GM-only lore key returns an error that does not echo the key's existence, while the same call under the Game Master badge returns the key-specific corrective action. _Check:_ T531.

**REQ-446 — Ruleset package provenance.** `manage_ruleset (action: install)` SHALL verify the package-format fingerprint (REQ-420) and content hash (REQ-389b) before activation. Install SHALL record a provenance audit entry naming the slug, content hash, and source. When `TTRPG_ARTIFACT_VERIFY_KEY` is configured, install SHALL verify a signature over the package manifest and refuse a package whose signature does not verify, naming the failure. *Acceptance criterion:* a tampered package with a mismatched hash is refused by slug; a package installed with a configured key records provenance and verifies the signature; a signature failure names the failure. _Check:_ T532.

**REQ-447 — Audit-log growth cap.** The audit log SHALL honor a configurable maximum entry count. When appending an entry would exceed the configured maximum, the server SHALL refuse before any state is persisted with `[ERROR] [STATE_CONFLICT]` naming the cap and the corrective action. `spec_health` SHALL report `audit_at_capacity`. *Acceptance criterion:* with a small configured cap, a mutating call that would exceed it is refused with the cap named and the persisted Novel left unchanged; a first call that would also write the REQ-237 boundary marker is refused when both entries do not fit; the compaction confirmation refuses when it archives nothing; `spec_health` reports `audit_at_capacity`; raising the cap re-enables appends. _Check:_ T533, T786.

**REQ-448 — Security-event audit completeness.** Security-relevant events SHALL be recorded in the append-only chained audit log. The events are: badge switches, Novel import or export, codex or lore import, ruleset package install or remove, boundary violations (REQ-133), generation-guard overrides (REQ-251), cap refusals (REQ-447). Each entry SHALL carry the badge, the tool name, and a security-event tag. A refusal raised because the log is already at capacity SHALL be reported through `spec_health.audit_at_capacity` and the refusal envelope instead of an entry, because the cap admits no append. *Acceptance criterion:* a session that switches badges, imports a Novel, installs a package, and trips a boundary violation yields one tagged audit entry per event in append order with chained hashes intact. _Check:_ T534.

**REQ-449 — Excessive-agency mutation ceiling.** A configurable per-turn mutation ceiling SHALL bound AI-initiated state mutations when `manage_staging (action: autonomy)` sits at `level=full` with `confirmation=auto`. Exceeding the ceiling within one turn SHALL surface a `[NEED_INPUT]` decision naming the accumulated mutations rather than auto-continuing. The refusal SHALL be recorded in the audit log. *Acceptance criterion:* with a ceiling of three, four consecutive auto-executed mutations in one turn surface a `[NEED_INPUT]` listing the three applied mutations and the pending one; a human-originated call never counts against the ceiling. _Check:_ T535.

**REQ-615 — Novel provenance record.** The `manage_novel (action: provenance)` action SHALL record a Novel's creator, attribution, and license as a provenance record in the Novel's metadata, readable by any badge and writable with the Editor or Game Master badge. The record SHALL travel with the Novel's interchange payload and SHALL be restored on import. Recording or changing it SHALL NOT alter the canonical state hash. *Acceptance criterion:* setting a creator, attribution, and license then exporting and importing into a new Novel preserves all three; `manage_novel (action: info)` reports them; two exports of unchanged state hash identically. _Check:_ T733.

**REQ-616 — Adventure module provenance.** An adventure module MAY declare a provenance block naming its creator, attribution, license, and content hash, in the Appendix K format. *Acceptance criterion:* a module with a provenance block carries its creator and license; a module without a block loads unaffected. _Check:_ T734.

**REQ-616a — Provenance surfacing.** `manage_adventure (action: load)` and `manage_adventure (action: list)` SHALL record and surface the provenance block, and the `adventures://` catalog SHALL include it. *Acceptance criterion:* a loaded module lists its creator and license from `manage_adventure (action: list)` and `adventures://`. _Check:_ T734.

**REQ-616b — Provenance round-trip.** When a loaded module is embedded in a Novel export (REQ-096h), the export SHALL carry the provenance block and import SHALL restore it as module provenance. *Acceptance criterion:* an export-import round-trip preserves the block. _Check:_ T734.

**REQ-617 — Adventure provenance verification.** `manage_adventure (action: load)` SHALL recompute a module's content hash over its body excluding the provenance block and SHALL refuse a mismatch with `[ERROR] [STATE_CONFLICT]` naming the expected and received hashes. When the module declares a signature and `TTRPG_ARTIFACT_VERIFY_KEY` is configured, load SHALL verify it and refuse a failure; a declared signature with no configured key SHALL warn `[signature-unverified]` and load; a declaration carrying a `signature` without a `content_hash` SHALL refuse with `[ERROR] [STATE_CONFLICT]`. A module declaring no provenance SHALL load with `[WARNING] [provenance-absent]`. *Acceptance criterion:* a tampered module is refused; a signed module verifies under the key; an unsigned module warns. _Check:_ T735.

**REQ-618 — Ruleset package creator attribution.** A ruleset package's version manifest MAY carry a `creator` and an `attribution` field alongside `source_license` (REQ-432a). When present, `manage_ruleset (action: list)` SHALL surface both, and install SHALL record them in the provenance audit entry (REQ-446). A package without either field SHALL load unchanged. *Acceptance criterion:* a package carrying creator and attribution lists both and records them on install; a package without them loads. _Check:_ T736.

**REQ-619 — Reference package provenance emission.** The committed reference-package emitters SHALL populate the version manifest's `creator` and `attribution` from a provenance record committed beside each emitter (REQ-563). The record SHALL name the human creator and the source attribution. An emitter with no provenance record SHALL omit both fields rather than fabricate them. *Acceptance criterion:* re-emitting a reference package whose provenance record names a creator yields a manifest carrying it; an emitter with no record omits both fields. _Check:_ T737.

**REQ-620 — Local artifact registry.** The server SHALL derive a host-level registry of installed Novel, adventure, ruleset, and codex-pack artifacts from the configured directories, offline, with no persisted index. Each entry SHALL carry its kind, slug, title, content hash, declared provenance, and an integrity state. `manage_artifact (action: list)` SHALL render the registry deterministically and accept a kind filter; `manage_artifact (action: verify)` SHALL recompute integrity without mutation. An installed artifact SHALL be discoverable through its kind catalog, and a codex pack through the registry's kind filter. `spec_health` SHALL report counts per kind. *Acceptance criterion:* two installations with equal artifacts report equal listings; a corrupted artifact reports a non-verified integrity state. _Check:_ T738.

**REQ-621 — Artifact admission.** `manage_artifact (action: install)` SHALL admit a Novel pack, adventure module, ruleset package, or codex pack from the exchange inbox into its kind directory, verify the kind's content hash and any declared verifiable provenance before admission, and refuse a mismatch with `[ERROR] [STATE_CONFLICT]`. A codex pack is the `holonovel.codex/1` export payload; the source file stem supplies its slug. The server computes a codex pack's content hash over `{schema, entries}`. A declared hash that differs SHALL refuse admission, and an existing slug SHALL refuse rather than gain a suffix. *Acceptance criterion:* a tampered artifact is refused by slug; a conformant artifact is admitted. _Check:_ T739.

**REQ-621b — Artifact removal.** `manage_artifact (action: remove)` SHALL deregister and delete an artifact and SHALL refuse while a Novel depends on it. *Acceptance criterion:* a removed artifact leaves the registry; removal of a depended-on artifact is refused. _Check:_ T739.

**REQ-621c — Artifact operation authorization and audit.** Both artifact actions SHALL be Game Master or Editor operations and SHALL each record one security-event audit entry. *Acceptance criterion:* a Player-badge call is refused; each action yields one tagged audit entry. _Check:_ T739.

**REQ-621d — Artifact path containment.** Artifact reads and writes SHALL resolve only within the exchange inbox and the kind directory, rejecting traversal. *Acceptance criterion:* a traversal source is refused without a read. _Check:_ T739.
**REQ-621a — Novel pack admission (Part a).**
Installing a Novel pack SHALL refuse with `[ERROR] [STATE_CONFLICT]`, before any write, when the Novel's bound ruleset is not installed, naming the ruleset. When the pack's slug is already installed, admission SHALL install it under the first free `<slug>-N` suffix (N from 2) and leave the existing Novel untouched. When the pack carries an embedded adventure block, admission SHALL verify its content hash, materialize it in the adventure directory, and refuse a mismatch. When the pack declares adventure modules but embeds none, admission SHALL install with `[adventure-not-embedded]` naming the sender-side `share` option. *Acceptance criterion:* a ruleset-bound pack without its ruleset is refused; a duplicate slug lands as `-2`; an embedded adventure becomes loadable. _Check:_ T739.

**REQ-662 — Artifact refusal corpus.** A committed corpus SHALL hold one malformed fixture and one conformant twin for each admitted artifact kind. Each corpus row SHALL declare an Appendix O.2 error category, the identity the response must echo, and a reason token it must contain. `manage_artifact (action: install)` SHALL refuse every malformed fixture with its declared category and reason without writing, and SHALL admit every conformant twin. A blocking gate SHALL exercise the corpus, so a fixture that stops being refused fails the build. A new artifact kind SHALL add a corpus row. *Acceptance criterion:* every malformed fixture is refused with its declared category and reason by its identity, every conformant twin is admitted, and the corpus covers every admitted kind exactly once. _Check:_ T808.

**REQ-667a — Backup inventory.**
`spec_health.data_health.backup_inventory` SHALL report `count`, `total_bytes`, and four `locations` in order: `<data_dir>/novels`, `<data_dir>`, the first non-empty `TTRPG_RULESET_DIRS` entry or `<data_dir>/rulesets`, and `<data_dir>/inbox`. Each location SHALL report `path`, `count`, `bytes`, UTC `oldest`/`newest`, and up to ten sorted `names` for regular backup files matching `\.(json|json\.gz)(\.bak(\.\d+)?|\.bak-\d+)$` plus immediate `rulesets-backup-*` directories in the ruleset location; symlinks SHALL be skipped. _Check:_ T817.

**REQ-667b — Free-space preflight.**
Before writing a re-stamped artifact or upgraded package, the updater SHALL preflight free space for the backup bytes plus the replacement payload bytes (or the package directory byte total) and refuse an insufficient result with `[ERROR] [SYSTEM] Insufficient disk space at <path>: need <required> bytes, available <available> bytes. Corrective action: free disk space or choose another data/ruleset directory with TTRPG_DATA_DIR or TTRPG_RULESET_DIRS.`, writing nothing; when the space probe returns null, it SHALL skip the preflight with one stderr warning. _Check:_ T817.

### 5.8 Synthesis, Lore, and Macros

**REQ-246b1 — Story journal (Part b1).**
The server provides story journal tools — Game Master only. The `manage_story (action: record, type, entry)` tool records a narrative memory. The `manage_story (action: update, index, entry?, type?)` tool edits by index. The `manage_story (action: remove, index)` tool deletes. The `manage_story (action: list, filter?, offset?, limit?)` tool returns paginated entries. `type` SHALL be one of `decision`, `moment`, `revelation`, `bond`, or `consequence`. Entries SHALL record scene anchor, entity IDs, and timestamp. Editing `decision` or `consequence` entries SHALL return `[RULE_VIOLATION]`. Entries are Novel-scoped, discarded by `manage_novel (action: end)`, and undo SHALL NOT reverse story journal entries.

**REQ-246b2 — Story journal (Part b2).**
`TTRPG_MAX_STORY_ENTRIES` bounds growth. *Acceptance criterion:* Record, list, update, and remove operations work as described; editing a decision returns `[RULE_VIOLATION]`; undo does not reverse entries; Player badge returns `[FORBIDDEN]`. _Check:_ T282.
**REQ-246a — Story journal surfacing.** Story journal entries SHALL surface
in `manage_context (action: recap)` (paginated), `badge_briefing` (badge-filtered by entity
overlap and scene match, configurable via `TTRPG_STORY_JOURNAL_DISPLAY`),
`manage_archive (action: export)` output, and `manage_archive (action: clone)` as a copied array. `spec_health`
SHALL report `story_journal_count_by_type` and warn at 80% of
`TTRPG_MAX_STORY_ENTRIES`.
*Acceptance criterion:* Entries appear in all four surfaces; `spec_health`
reports per-type counts.
_Check:_ T282.

**REQ-331a — Story journal-world coupling (Part a).**
Story journal entries SHALL accept an optional `room_id` field. When `manage_story (action: record)` is called during a scene that is coupled to a world-model room (REQ-326), `room_id` SHALL auto-populate with the room's ID. Entries with `room_id` SHALL annotate their `scene_anchor` with the room's name — surfaced in `manage_story (action: list)` and `manage_archive (action: export)` output. `manage_context (action: recap)` `narrative_orientation` SHALL include room names for entries that carry them. `badge_briefing` `story` entries SHALL include room context when available. Entries in non-room-coupled or unmatched scenes SHALL carry no `room_id`. With no scene location, the room derives from the active entity's current room; an empty location never matches.

**REQ-331b — Story journal-world coupling (Part b).**
Backward compatible: existing story journal entries without `room_id` are valid. *Acceptance criterion:* `manage_story (action: record, "moment", "Discovered the hidden passage")` with scene coupled to world-model room "Library" — entry auto-populates `room_id: "library"` and `scene_anchor` includes "Library". Same call with unmatched location — `room_id` absent. _Check:_ T375, T378.
**REQ-333a — Story journal to lore promotion (Part a).**
`manage_story (action: promote, index, key?)` tool — Game Master only. Accepts a story journal entry index of type `revelation` or `moment` and creates a lore entry whose key SHALL be either the explicit `key` parameter (when provided) or a slug derived from the first sentence of the journal entry. The lore entry's content SHALL be the journal entry text; its triggers SHALL be derived from entity and location names mentioned in the entry. The journal entry is unchanged — promotion is non-destructive.

**REQ-333b — Story journal to lore promotion (Part b).**
Promoting a `decision` or `consequence` type entry SHALL return `[ERROR] [RULE_VIOLATION]` — decisions and consequences are immutable. When a lore entry already exists at the target key, the system SHALL return `[STATE_CONFLICT]` with corrective action suggesting a `key` parameter to disambiguate. The created lore entry carries a `source` field citing the story journal index as `story_journal:<index>`.

**REQ-333c — Story journal to lore promotion (Part c).**
Player badge returns `[FORBIDDEN]`. *Acceptance criterion:* `manage_story (action: record, "revelation", "The old well leads to the undercity")` then `manage_codex (action: list))` creates lore entry `the-old-well-leads-to-the-undercity` with `source: story_journal:0`. `manage_codex (action: list), key="well-undercity-link")` uses the explicit key (succeeds only if that key is not already taken). Promoting a `decision` entry returns `[RULE_VIOLATION]`. Player badge returns `[FORBIDDEN]`. _Check:_ T380.
**REQ-310a — Campaign Memory (Part a).**
THE server SHALL maintain an engine-recorded campaign memory — a per-entity fact store derived automatically from state-changing tool calls, surviving process restart and full rebuild. Facts are recorded by the engine, not the AI, and SHALL be stored in the Novel JSON per REQ-092. The campaign memory tracks per-NPC facts (combat participation, scene presence, relationship changes, personality updates), per-thread facts (faction clock advances, narrative countdowns, orphaned decisions, active vows), and per-location facts (notable events and NPC presence at locations).

**REQ-310b — Campaign Memory (Part b).**
WHEN `badge_briefing` composes GM-oriented content, THE engine SHALL inject campaign memory facts under a `## Campaign Memory` section. The Campaign Memory section is a decision-critical group (REQ-109) ordered after scene state and before entities. Facts SHALL be prioritized by relevance to the current scene: (a) NPCs present in the scene, (b) NPCs with relationships to present entities, (c) active thread facts involving present entities, (d) location facts for the current scene, (e) recency (most recent first). The section SHALL render at most `TTRPG_CAMPAIGN_MEMORY_MAX_FACTS` facts (§7.6), ordered by priority.

**REQ-310c — Campaign Memory (Part c).**
Campaign memory facts SHALL NOT introduce new mutating tools — they are a surfacing layer over existing state. `spec_health` SHALL report `campaign_memory` with per-category counts (`npcs`, `threads`, `locations`) and a total. `manage_archive (action: export)` SHALL include `campaign_memory` in its payload. Campaign memory facts rendered in `badge_briefing` under the Player badge SHALL be presence-scoped: a fact is visible to the Player badge only when the active entity was present in the scene where the fact was recorded as determined by `characters_present` (REQ-307). The Game Master badge sees all facts (current behavior).

**REQ-310d — Campaign Memory (Part d).**
The server retains facts from scenes the entity attended regardless of current presence — presence scoping gates visibility, not storage. Every campaign memory fact SHALL carry a `badge_scope` field — `game_master` (default, for GM-authored or engine-derived facts that remain GM-visible only), `shared` (visible to both badges when presence-scoped), or `discovered` (visible to both badges, tagged as player-discovered).

**REQ-310e — Campaign Memory (Part e).**
Under the Player badge, campaign memory visibility compounds two filters: a fact is visible only when (a) the active entity attended the scene where the server recorded the fact (presence scoping), AND (b) the fact's `badge_scope` is `shared` or `discovered`. The Game Master badge sees all facts regardless of `badge_scope`.

**REQ-310f — Campaign Memory (Part f).**
Facts created by the engine default to `game_master`; the GM may override scope via `manage_lore (action: set)` (REQ-083) for facts that also correspond to lore entries. `discovered`-scope facts carry a `[discovered]` tag in `badge_briefing` distinct from the standard rendering. *Acceptance criterion:* After a session with two NPCs (each appearing in a scene and combat), three scene changes, one faction clock advancement, and one story journal decision, `spec_health` reports `campaign_memory.npcs ≥ 2`, `campaign_memory.threads ≥ 1`, `campaign_memory.locations ≥ 1`. `badge_briefing` includes `## Campaign Memory` with facts prioritized by scene relevance.

**REQ-310g — Campaign Memory (Part g).**
Facts survive Novel persistence and appear in `manage_archive (action: export, "json")`. _Check:_ T355.
**REQ-080a — Synthesis boundaries (Part a).**
Synthesis consists of three source categories with a unified storage model, separate from Ruleset Wisdom. External synthesis (optionally run post-build per §11.1) stores items in full within the Novel JSON under a `synthesis` key, tagged `[supplementary]` with source URLs. Internal synthesis (generated at runtime per §11.2) stores items in the same `synthesis` key, tagged `[supplementary]` with `novel://` source URIs.

**REQ-080b — Synthesis boundaries (Part b).**
Player-authored synthesis (created via `manage_synthesis (action: player_add)` per REQ-261) stores items in full within the Novel JSON under a `player_synthesis` key, tagged `[player]`, active immediately in player-facing modules, with a per-module cap of 15 items and default badge scope `shared`. Ruleset Wisdom (`[vendor]`-tagged per §11.4) is present in every ruleset-bound Novel, not subject to reversion; ruleset-free mode leaves all modules empty (REQ-225b). Ruleset-native (`[ruleset]`) items are artifact-scope build output per §6.3: verified by the Phase 1 enrichment metrics, not injected into runtime Novel state. On Novel startup, Ruleset Wisdom activation keys resolve against the build's current Wisdom extraction. Matching keys stay active with the latest extracted content.

**REQ-080c — Synthesis boundaries (Part c).**
Vanished keys — those whose anchors no longer resolve — silently drop and are reported in `spec_health` as `[wisdom-gap]` entries. New Wisdom items discovered in the current extraction but not present in the activation keys start inactive. When a ruleset rebuild occurs, fresh extraction replaces the build output directory; the same key resolution logic applies on next Novel startup. Synthesis items never replace Ruleset Wisdom items. Player items never replace Ruleset Wisdom or synthesis items — the three source categories coexist. The GM activates synthesis items via `manage_synthesis (action: activate)`.

**REQ-080d — Synthesis boundaries (Part d).**
Player items are active immediately upon creation; the player may deactivate their own items via `manage_synthesis (action: deactivate)` (REQ-260). Synthesis may ADD content to entity voice_examples (REQ-077), prompt ordering recommendations (REQ-082), lore templates (REQ-083), action suggestion patterns (REQ-084, REQ-115), adventure advice (REQ-090, §11), narrative voice profiles (REQ-226), and supplementary guidance. Synthesis MUST NOT modify mechanical fields (stats, saves, HP, conditions, combat state), build-derived tool registrations, badge gating rules, or any Ruleset Wisdom content.

**REQ-080e — Synthesis boundaries (Part e).**
Synthesis recommendations for prompt ordering, lore templates, and adventure advice remain inert — they never auto-apply; the GM must explicitly activate them via the corresponding tools. The server flags external synthesis items as `[stale]` in `spec_health` and excludes them from synthesis resource surfaces when they have never been activated and their `collected_at` timestamp exceeds `TTRPG_SYNTHESIS_STALE_DAYS`. Ruleset Wisdom items do not carry staleness flags — they are canonical. Stale items remain on disk and reactivate if the GM explicitly activates them.

**REQ-080f — Synthesis boundaries (Part f).**
Re-running synthesis refreshes timestamps for all external items. Every external synthesis finding carries source_url, quoted_excerpt, badge_scope, confidence (derived from source authority, not mechanical completeness), output_module, and collected_at (ISO 8601 timestamp of collection) — all non-empty. Ruleset Wisdom items carry source anchor, confidence, output_module, and `[ruleset]` or `[vendor]` tag.

**REQ-080g1 — Synthesis boundaries (Part g1).**
Reverting synthesis (REQ-103) removes all synthesis items; Ruleset Wisdom and player items persist.

**REQ-080g2 — Synthesis boundaries (Part g2).**
*Acceptance criterion:* Synthesis-sourced voice_examples carry `[supplementary]` tag and source URL; Ruleset Wisdom items carry `[ruleset]` or `[vendor]` tag and source anchor; player-authored items carry `[player]` tag and appear in both Player and GM `badge_briefing` by default; a stale synthesis item (past `TTRPG_SYNTHESIS_STALE_DAYS`) is flagged `[stale]` in `spec_health` and excluded from surfaces; `manage_synthesis (action: revert)` removes synthesis items but preserves Ruleset Wisdom and player items; a Ruleset Wisdom activation key that no longer resolves against the build's current extraction appears as a `[wisdom-gap]` entry in `spec_health`; new Wisdom items in the current extraction with no matching activation key start inactive. _Check:_ T63, T95, T97, T102, T125, T288.
**REQ-080h — Citation verification.**
`manage_synthesis (action: verify)` (Game Master only, read-only) SHALL check each stored synthesis item's `quoted_excerpt` against its claim text and return a verdict and reason per §7.9c, plus coverage, confidence, and `conflicts_with` per item. Optional `module` and `key` narrow the check. Verification SHALL be local and SHALL NOT fetch or mutate state. _Check:_ T695.

**REQ-081a — Narrative directive (Part a).**
The Game Master may set narrative directives via the `narrative_directive` parameter on `manage_scene (action: set)`. Each directive has a `label` (non-empty, unique within a Novel) and an `instruction` (free-text). Setting a duplicate label replaces the prior entry. An empty array clears all directives. For backward compatibility, `manage_scene (action: directive)` also accepts a single `directive` string — treated as `[{"label": "primary", "instruction": <string>}]`. Directives appear in `badge_briefing` for the Game Master badge only and at `novel://current`, grouped under "Narrative Directives" with their labels.

**REQ-081b — Narrative directive (Part b).**
The directive text SHALL be resolved against the Holodeck behavioral dimension catalog at resolution time. Directives whose instruction text matches a catalog keyword SHALL mechanically couple to the corresponding behavioral configuration per the coupling rows in §7.7.1a (P44–P47). The pacing keywords include "faster," "slower," "brisk," and "leisurely". The autonomy keywords include "NPCs act independently" and "characters drive themselves". The reactivity keywords include "the world reacts," "living world," and "active factions". The synthesis keywords include "use voice patterns," "activate lore templates," "use action patterns," and "add flavor".

**REQ-081c — Narrative directive (Part c).**
Directives that match no catalog dimension SHALL be stored as inert guidance. Catalog keyword matching SHALL be case-insensitive substring matching. The catalog is closed — only the four named dimensions (pacing, autonomy, reactivity, synthesis) produce mechanical effects. They persist with the Novel.

**REQ-081d — Narrative directive (Part d).**
Player badge attempts return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* The `narrative_directive` parameter on `manage_scene (action: set)` with `[{label: "mood", instruction: "dark and brooding"}, {label: "pacing", instruction: "slow burn"}]` produces two entries in `badge_briefing` under the GM badge; a duplicate "mood" label replaces the prior; an empty array clears all directives. _Check:_ T64, T134, T450.
**REQ-082a — Prompt section ordering (Part a).**
The GM reorders `badge_briefing` via `manage_context (action: briefing_order, sections)`. The tool accepts an ordered array of section tokens. Unknown tokens return `[ERROR] [INVALID_INPUT]` with valid tokens enumerated. An empty array resets to the builder-determined default. Section tokens control both ordering and inclusion. A token present in the array causes its corresponding group to render, or to render as an empty section if the group has no content. A token absent from the array causes its group to be omitted entirely from `badge_briefing`. _Check:_ T66.

**REQ-082b — Prompt section ordering (Part b).**
The builder default ordering includes all groups and SHALL follow the placement contract of `TTRPG_WORLD_PROMINENCE` (REQ-309) — world-model state is decision-critical at `prominent`, a dedicated section at `visible`, or folded into scene state at `secondary`. The builder SHALL document the complete section-token-to-group mapping and the default ordering in DECISIONS.md, so the valid token set and default section ordering are auditable at build verification time without invoking the running server. The mapping SHALL cite the REQ-109 group each token corresponds to. _Check:_ T205.

**REQ-082c — Prompt section ordering (Part c).**
Tokens whose corresponding sections are absent from the current ruleset produce empty sections (no error). Synthesis may record an ordering recommendation visible in `spec_health`, but never auto-applies. The ordering persists with the Novel. Player badge attempts return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* `manage_context (action: briefing_order, ["scene", "entities", "lore"])` reorders `badge_briefing`; `manage_context (action: briefing_order, [])` resets to builder defaults; an unknown token returns `[ERROR] [INVALID_INPUT]` with valid tokens enumerated. _Check:_ T66.
**REQ-185a — Section token vocabulary (Part a).**
The builder SHALL assign a stable, validated section token to each REQ-109 group that has a runtime representation in `badge_briefing`. Token names SHALL be lowercase snake_case identifiers corresponding to the REQ-109 group (e.g., `entities` for the active entities group, `combat_state` for the active combat state group). The complete token-to-group mapping SHALL be documented in DECISIONS.md per REQ-082. The mapping SHALL be stable across builds — tokens do not change when the ruleset changes unless a REQ-109 group is added or removed.

**REQ-185b — Section token vocabulary (Part b).**
When a REQ-109 group has no runtime representation (e.g., ruleset lacks the construct), the builder SHALL still assign a token that produces an empty section. The builder SHALL also assign tokens for world-model briefing sections. The `world_state` token holds current room context from the world model — room name, exits, and contained visible things — rendered when the world-model tier has data. The `room_detail` token holds room description and examination-level detail, rendered as a dedicated section at `visible` and `prominent` prominence levels, and folded into scene state at `secondary`.

**REQ-185c — Section token vocabulary (Part c).**
The valid token set governs `manage_context (action: briefing_order)` and synthesis briefing_order recommendations. *Acceptance criterion:* Building for D&D 5e produces a DECISIONS.md table mapping every REQ-109 group name to a snake_case token. Building for the Appendix B fixture (which lacks combat, countdowns, lore, and adventures) produces a subset mapping — the token set shrinks but token names for shared groups are identical. _Check:_ T300.
**REQ-186a — Section token discoverability (Part a).**
The valid section token set SHALL be discoverable without triggering an error. `spec_health` SHALL include a `section_tokens` field listing every valid token with its corresponding REQ-109 group name and whether the group currently has renderable content in the active Novel. For a group subject to a token budget, a section whose entries are all omitted SHALL report no content. The lore group's predicate SHALL reflect visibility, presence, activation, and budget. The `manage_context (action: discover)` action, when queried with `"briefing"` or `"section ordering"`, SHALL enumerate the valid token set.

**REQ-186b — Section token discoverability (Part b).**
The `[INVALID_INPUT]` error from `manage_context (action: briefing_order)` (REQ-082) SHALL continue to enumerate valid tokens for the immediate caller, but callers need not probe via error to find valid tokens. *Acceptance criterion:* `spec_health` returns a `section_tokens` array with token, group, and has_content fields. `manage_context (action: briefing_order)` with an unknown token returns `[INVALID_INPUT]` with valid tokens enumerated — and the enumerated list matches the `section_tokens` field exactly. _Check:_ T225.
**REQ-083a — Dynamic lore (Part a).**
The Game Master may set (upsert — create or update), toggle, group, and remove keyword-triggered lore entries via `manage_lore (action: set, key, content, ...)`, `manage_lore (action: update)`, `manage_lore (action: toggle)`, and `manage_lore (action: remove)`. If the key already exists, provided fields merge into the existing entry. If the key does not exist, the server creates a new entry. New entries require `content`; updates may omit it. Entries activate when trigger keywords appear in scene description text (§7.7 Scene → Lore coupling). The server badge-filters entries, supports priority ordering and sticky persistence, and respects a configurable token budget. The server SHALL return matching synthesis templates from `lore://templates` via `manage_lore (action: suggest)`.

**REQ-083b — Dynamic lore (Part b).**
The returned template set SHALL include all badge_scope values when called from the Game Master badge, and SHALL exclude only templates whose badge_scope is `game_master` when called from the Player badge. The template's badge_scope is advisory — the Game Master may activate a template with any badge_scope value via `manage_lore (action: set)`, regardless of the template's source scope. Suggested templates carry the same provenance fields (key, content preview, triggers, confidence, source_url, badge_scope) as lore templates in the synthesis manifest. (REQ-155) Lore entries and groups persist with the Novel.

**REQ-083c — Dynamic lore (Part c).**
Player badge mutating and grouping attempts return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* `manage_lore (action: set, "tavern_rumor", "The innkeeper knows more...", triggers=["innkeeper","tavern"])` activates when scene text matches; sticky entries persist for their count after keywords leave; suppressed entries count appears in `spec_health`. _Check:_ T67, T79, T81, T82, T83.

**REQ-083d — Dynamic lore (Part d).**
Extend `manage_lore (action: set)` and `manage_lore (action: update)`: each lore entry SHALL carry a `visibility` field. The values are `gm_only` (applied to new entries), `shared` (visible to the Player badge immediately), or `player_discovered`. The server sets `player_discovered` automatically when the caller invokes `manage_lore (action: reveal)` for the entry's key. The server excludes `gm_only` entries from Player-badge surfaces including `badge_briefing`, `lore://active`, and `graph://novel`. Both badges see `shared` entries. When `manage_lore (action: set)` creates a new entry without a `visibility` field, it defaults to `gm_only`. `manage_lore (action: update)` MAY change the visibility field.

**REQ-083e — Dynamic lore (Part e).**
The `badge_scope` field controls briefing presentation priority; `visibility` controls badge-filtered read access. *Acceptance criterion:* `manage_lore (action: set, "secret", "content", visibility="shared")` creates a lore entry visible to Player badge. `manage_lore (action: set, "gm_secret", "content")` creates a `gm_only` entry invisible to Player badge. _Check:_ T342.

**REQ-083f — Dynamic lore (Part f).**
WHEN a lore entry's `visibility` is `gm_only` or `player_discovered`, trigger matching SHALL additionally check `characters_present` (REQ-307). The entry fires only when at least one entity who knows about it — via `manage_lore (action: reveal)` or the original revelation that set `player_discovered` — attends the current scene. `visibility: shared` entries fire on keyword match regardless of presence (current behavior). Entries with no `visibility` field (backward compatibility) SHALL follow the `gm_only` rule, applying the presence check.

**REQ-083g — State-condition activation.**
Lore entries SHALL accept an optional `condition` — one comparison between a scalar state path and a literal. The closed paths are `party.size`, `world.room`, `world.room_count`, `world.thing_count`, and `countdown.<name>.remaining|total`; `badge.active` and entity stats are excluded. A condition is a fourth positive activation signal beside keywords, sticky counters, and world targets. `manage_lore (action: set|update)` SHALL reject an unknown root, a malformed path, ordering on a text path, or a literal type mismatch with `[INVALID_INPUT]`, enumerating the paths. A path that no longer resolves SHALL leave the entry inactive and SHALL appear in `spec_health`. An imported invalid condition SHALL drop with a `[WARNING]`. Evaluation SHALL be a pure function of Novel state. _Check:_ T813.

**REQ-083h — Constant lore entries.**
Lore entries SHALL accept an optional boolean `constant`, defaulting to false. A constant entry SHALL be active on every evaluation regardless of every other signal, and SHALL remain subject to visibility gating, presence scoping, and the lore token budget. `spec_health` SHALL report the constant entry count and their rendered tokens. *Acceptance criterion:* an entry created with no triggers and `constant: true` appears in the Game Master briefing and, when `visibility` is `gm_only`, does not appear for the Player badge; its rendered tokens count toward `lore_budget` and `lore_constants` reports it. _Check:_ T813.
**REQ-155a — Sticky counter decay (Part a).**
A lore entry's sticky counter decays by one when the scene text changes such that the entry's trigger keywords are no longer present. The counter resets to the entry's `sticky` value whenever trigger keywords re-match. Decay occurs on state mutation (specifically `manage_scene (action: set)`), not on read operations — calling `badge_briefing` multiple times without an intervening scene change SHALL NOT alter sticky counters. Entries whose sticky counter reaches zero are deactivated in the next briefing assembly and removed from active lore until re-triggered. *Acceptance criterion:* An entry with `sticky: 3` triggered by scene A.

**REQ-155b — Sticky counter decay (Part b).**
Change scene to B (no trigger keywords) — assert counter decrements by 1 per scene change. Call `badge_briefing` twice on scene B — assert counter unchanged. After 3 scene changes without re-triggering, assert entry no longer appears in `badge_briefing` lore section. Revert scene back to A — assert counter resets to 3. _Check:_ T299.
**REQ-328a — Lore-world coupling (Part a).**
Lore entries SHALL accept an optional `world_target` field — a room ID, thing ID, or exit reference in the world model. When `world_target` is set, the lore entry SHALL trigger on target interaction, not keyword match. The target interaction covers examination, entry, or parser navigation. `world_target` SHALL take precedence over `triggers` for activation: when both are present, the entry fires on target interaction AND keyword match. Entries without `world_target` SHALL use keyword matching per REQ-083 (current behavior). The `manage_lore (action: suggest)` tool SHALL return world-targeted entries whose target the caller can reach from the current scene — same room or adjacent via an open exit.

**REQ-328b — Lore-world coupling (Part b).**
World-targeted lore entries SHALL appear in `badge_briefing` lore section with a `[world]` tag and the target name. The `world_target` field is optional — backward compatible with all existing lore entries. *Acceptance criterion:* `manage_lore (action: set, "altar_secret", "The altar hums with power", world_target="altar_01")` — lore fires when `run_command (action: resolve, "examine altar")` succeeds, regardless of keyword match. `manage_lore (action: set, "altar_secret", "The altar hums", triggers=["altar"], world_target="altar_01")` — fires on both target interaction and keyword match. _Check:_ T372.
**REQ-158a — Independent verification obligation (Part a).**
A build claimed as complete SHALL be accompanied by an independent verification report (§10) with a final verdict of VERIFIED or VERIFIED WITH FINDINGS. A NOT VERIFIED verdict blocks the claim. The independent verification report is operator-produced evidence — it is not a builder artifact in the four-artifact diet.

**REQ-158b — Independent verification obligation (Part b).**
The builder does not control the verifier or its output. The builder's obligation is to produce the complete handoff artifacts so a cold-checkout verifier can run the verification suite without the builder's help. *Acceptance criterion:* A build's handoff directory, when handed to a verifier of a different model following only README.md and AGENTS.md, produces a VERIFIED or VERIFIED WITH FINDINGS report. The verifier report must be included with the build when the build is claimed as complete. _Check:_ H12, T193, §10 Phase 1 execution.
**REQ-084b1 — Action suggestions (Part b1).**
The server provides a `run_command (action: suggest, intent)` tool that maps a player's natural-language intent to ruleset-legal tool invocations. Each suggestion entry carries three fields: the registered tool name, its REQ-015 action classification, and a one-sentence rationale connecting the intent to the mechanic. Freeform prose without tool-name references is insufficient — the LLM must be able to map a suggestion directly to a tool call. With an intent string, it returns all matching actions from the ruleset registry that plausibly correspond to the expressed intent.

**REQ-084b2 — Action suggestions (Part b2).**
Because a single natural-language intent may resolve to different mechanical approaches — a player declaring intent to persuade a guard might approach it through persuasion, deception, or intimidation — the tool may return multiple plausible tools for one intent. With an unrecognized intent — one for which no registered tool or documented ruleset procedure plausibly corresponds — the tool returns an empty list. Without an intent, it returns contextually relevant actions based on current scene type (REQ-087), scene_state, entity conditions, and active countdowns.

**REQ-084b3 — Action suggestions (Part b3).**
The tool is pure-resolution (idempotent, no state mutation). Results are badge-filtered: GM-only tools are excluded from Player results. The tool does not fabricate actions — every suggestion maps to a registered tool or documented ruleset procedure. Synthesis-derived action patterns (§11.1) may supplement the matching index. They are **inert** — visible at `synthesis://action_patterns` for review but excluded from `run_command (action: suggest)` results until the GM activates them via the Novel-scoped action pattern toggle (REQ-115).

**REQ-084b4 — Action suggestions (Part b4).**
Unactivated synthesis patterns remain reference-only and do not influence tool output. The `run_command (action: suggest)` tool is the canonical mechanism for intent-to-tool mapping at runtime. The server provides no dedicated `use_tool` or `lookup_rule` prompt for this function. Directing callers to this tool instead eliminates the redundancy of maintaining two surfaces for the same capability. *Acceptance criterion:* `run_command (action: suggest, "persuade the guard")` returns matching tools; `run_command (action: suggest, "xyzzy")` returns an empty list; synthesis patterns are excluded from results until activated via `manage_synthesis (action: toggle_action)`. _Check:_ T68, T96, T120.
**REQ-084a1 — Proactive action surfacing (Part a1).**
IN addition to reactive intent-to-tool mapping, THE server SHALL surface an Available Actions section in `badge_briefing` (REQ-109) — a decision-critical group after combat state and before lore. The Available Actions section lists mechanically legal actions the active entity can take given the current scene state, entity capabilities, and ruleset.

**REQ-084a2 — Proactive action surfacing (Part a2).**
Actions SHALL be filtered by scene type (combat, social, or exploration). Capability gating keeps only actions whose prerequisites hold. Count gating caps at `TTRPG_MAX_AVAILABLE_ACTIONS` actions (§7.6), prioritized by relevance. Badge filtering shows the Player badge only Player or un-gated actions per REQ-137. The `run_command (action: suggest)` tool stays the canonical intent-to-tool mapping; the proactive surface is a discovery aid, not a replacement. The `badge_briefing` output SHALL include an `available_actions` section token following the existing token contract (REQ-082, REQ-185). *Acceptance criterion:* During combat, `badge_briefing` `## Available Actions` lists weapon attack, spell, and condition-clearance actions, filtered to the active entity's capabilities.

**REQ-084a3 — Proactive action surfacing (Part a3).**
A wizard with no 3rd-level slots does not see "Cast Fireball." An entity in a social scene sees persuasion and deception actions instead of combat actions. `run_command (action: suggest)` keeps returning reactive suggestions apart from the proactive listing. _Check:_ T359.
**REQ-115a — Action pattern activation (Part a).**
`manage_synthesis (action: toggle_action)` tool — Game Master only. Calling it flips the Novel-scoped action pattern activation state between enabled and disabled. When enabled, synthesis-derived action patterns (§11.1) supplement the `run_command (action: suggest)` (REQ-084) matching index. When disabled, patterns remain visible at `synthesis://action_patterns` for review but are excluded from `run_command (action: suggest)` results. The toggle is pure-resolution (idempotent, no state beyond the boolean).

**REQ-115b — Action pattern activation (Part b).**
Player badge returns `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* `manage_synthesis (action: toggle_action)` flips the Novel-scoped boolean; when enabled, `run_command (action: suggest)` includes synthesis patterns; when disabled, patterns remain at `synthesis://action_patterns` only. _Check:_ T119.
**REQ-114a — Suggestion coverage (Part a).**
The builder tests action suggestion coverage against a curated intent set spanning every ruleset-defined action category identified during discovery. Each curated intent entry records: the natural-language intent text, the expected action categories per REQ-015 that the intent SHALL map to, and the ruleset section or synthesis source that defines the category. The full curated set and its derivation are recorded in RULESET_MODEL.md.

**REQ-114b — Suggestion coverage (Part b).**
The builder records suggestion coverage below the §6.5 threshold — the share of curated intents for which `run_command (action: suggest)` returns at least one tool matching the expected action categories — as a finding in DECISIONS.md (5), naming the uncovered categories and their intents. Coverage testing is a build-time audit; suggestion mappings do not change at runtime. *Acceptance criterion:* The curated intent set in RULESET_MODEL.md covers every discovered action category; coverage below the §6.5 threshold records the uncovered categories and their intents in DECISIONS.md (5). _Check:_ T117.

**REQ-114c — Tool-selection coverage (Part c).**
The builder SHALL evaluate tool selection against a curated intent set spanning every registered action, recording the expected action for each intent. Selection coverage SHALL be the share of intents whose expected action is the action selected at first choice. Coverage below the §6.5 tool-selection threshold SHALL record the wrongly selected or unselected actions and their intents as a finding. The evaluation SHALL be deterministic and repeatable without model inference.
*Acceptance criterion:* every registered action has an intent whose expected action it is; a fixture selecting a sibling action records a wrong selection naming both actions. _Check:_ T637.
**REQ-103a — Synthesis reversion (Part a).**
The server provides a `manage_synthesis (action: revert)` tool — Game Master only. Removes all synthesis items (external web-sourced and internal Novel-state-synthesized, `[supplementary]`-tagged) from the Novel. Ruleset Wisdom (`[ruleset]` and `[vendor]`-tagged items) persists — `manage_synthesis (action: revert)` SHALL NOT remove or alter Ruleset Wisdom content. Player items (`[player]`-tagged) persist. Does not mutate mechanical fields, build-derived tool registrations, badge gating rules, or DECISIONS.md — the synthesis manifest and verification results remain for audit.

**REQ-103b — Synthesis reversion (Part b).**
GM-configured Novel state that references synthesis content — briefing_order set via `manage_context (action: briefing_order)` (REQ-082) and the action pattern activation toggle (REQ-115) — is Novel state, not synthesis state. The configuration survives reversion unchanged: the GM's configuration choices persist even when the synthesis data they reference is absent. After re-synthesis, these choices apply to the new synthesis data without reconfiguration. Player badge returns `[ERROR] [FORBIDDEN]`.

**REQ-103c — Synthesis reversion (Part c).**
Pure-state tool: idempotent and reversible. Re-running synthesis after reversion restores the items. *Acceptance criterion:* After `manage_synthesis (action: revert)`, all synthesis surfaces (`synthesis://` resource URIs with `[supplementary]` items) return empty or absent; Ruleset Wisdom items (`[ruleset]`, `[vendor]`-tagged) persist unchanged; `lore://templates` returns only Novel-scoped lore entries, never synthesis-sourced templates; `spec_health` reports `synthesis_active: false` with zero counts for synthesis modules.

**REQ-103d — Synthesis reversion (Part d).**
Re-running synthesis repopulates modules; a second revert call changes nothing (idempotent). _Check:_ T94, T125.
**REQ-260a — Granular synthesis activation (Part a).**
The Game Master may manage synthesis items individually. The `manage_synthesis (action: list, module?)` tool returns all available items with key, preview, source, source tag, and activated status. Ruleset Wisdom resolves from current build output; synthesis resolves from Novel JSON. The `manage_synthesis (action: activate, module, key)` tool activates one item: Ruleset Wisdom adds the key to the Novel's `synthesis_activated` keys, and the Novel JSON marks synthesis items active. The `manage_synthesis (action: deactivate, module, key)` tool deactivates without removal. Permanent deletion is limited to player-authored items via `manage_synthesis (action: player_remove)` (REQ-261) and to bulk Tier-2 removal via reversion (REQ-103); the server never removes Ruleset Wisdom.

**REQ-260b — Granular synthesis activation (Part b).**
Ruleset Wisdom items cannot be removed, only deactivated; activation and deactivation tools are Game Master only. Activation and deactivation state persists with the Novel. Existing `manage_synthesis (action: toggle)` and `manage_synthesis (action: revert)` tools remain unchanged as convenience shortcuts.

**REQ-260c — Granular synthesis activation (Part c).**
The Player badge may call `manage_synthesis (action: activate)` and `manage_synthesis (action: deactivate)` on items they authored (tagged `[player]`) — items stored under the `player_synthesis` key in Novel JSON. Player-created items are active immediately upon creation; `manage_synthesis (action: deactivate)` suppresses a player item from the player's `badge_briefing` and synthesis surfaces without deleting it. The Player deletes their own items via `manage_synthesis (action: player_remove)` (REQ-261).

**REQ-260d — Granular synthesis activation (Part d).**
Player badge attempts to activate or deactivate any item NOT tagged `[player]` SHALL return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* `manage_synthesis (action: list)` shows all items with activation status and source tag; `manage_synthesis (action: activate, "voice_examples", "goblin-snarl")` activates the item, surfacing it; `manage_synthesis (action: deactivate, "voice_examples", "goblin-snarl")` removes it from surfaces; Player calls `manage_synthesis (action: deactivate)` on a `[player]` item — hidden from player briefing; Player calls `manage_synthesis (action: activate)` on a `[ruleset]` item — `[FORBIDDEN]`. _Check:_ T319.
**REQ-260e — Granular synthesis activation (Part e).**
Each Ruleset Wisdom and synthesis item carries an active state resolved by source tier. Tier-1 items (`[ruleset]`, `[vendor]`) are active by default and become inactive when their key enters the Novel's `synthesis_deactivated` list; `[supplementary]` items become active when their key enters `synthesis_activated`. Player items (`[player]`) carry an `active` boolean defaulting to true. `manage_synthesis (action: activate)` with a `key` activates that item and with no `key` activates every item in the module; `manage_synthesis (action: deactivate)` records the opt-out. Deactivation persists with the Novel and survives reversion (REQ-103) and re-synthesis; a module toggle (REQ-231) suppresses every item in the module regardless of item state. _Check:_ T319, T326.
**REQ-261a — Player synthesis (Part a).**
The player may create synthesis items in a player-facing subset of output modules: `voice_examples`, `action_patterns`, `supplementary_guidance`, `narrative_voices`, and `lore_templates` — modules where player-authored content enriches the shared story experience.

**REQ-261b — Player synthesis (Part b).**
Three tools provide player synthesis. The `manage_synthesis (action: player_add, module, key, content, triggers?, badge_scope?)` tool creates, or updates in place when `key` already exists, a `[player]`-tagged synthesis item in the specified module. The `key` field is a unique snake_case slug within the module. The `content` field is a Markdown string. The `triggers` field is an optional keyword array for lore_templates (ignored for other modules). The `badge_scope` field defaults to `shared` — the item is visible to both Player and GM badges. The player may set `badge_scope` to `player` to keep the item private. The `manage_synthesis (action: player_remove, module, key)` tool removes a `[player]`-tagged item.

**REQ-261c — Player synthesis (Part c).**
Returns `[RULE_VIOLATION]` if the item is not player-authored. `manage_synthesis (action: player_list, module?)` lists all `[player]`-tagged items, optionally filtered by module, with key, preview, scope, and activated status. Player-created items are stored in the Novel JSON under a `player_synthesis` key, organized by module. Items survive restarts and follow the Novel's persistence contract (REQ-092). Player items are active immediately upon creation — the player does not need to activate them separately. The player may `manage_synthesis (action: deactivate)` on their own items to suppress them from their briefing without deletion.

**REQ-261d — Player synthesis (Part d).**
Player items are subject to the same per-module budget caps as community synthesis (§11.1), with a per-module player cap of 15 items each. The GM badge sees player synthesis items in `manage_synthesis (action: list)` and in `badge_briefing` filtered by the item's `badge_scope`. The GM may not modify or remove player synthesis items — attempts return `[FORBIDDEN]`. The GM may override an item's `badge_scope` from `shared` to `game_master` to incorporate it into the GM's active synthesis set. `manage_synthesis (action: revert)` (REQ-103) and `manage_synthesis (action: revert)` (REQ-265) SHALL NOT remove `[player]` items.

**REQ-261e — Player synthesis (Part e).**
Player badge only. *Acceptance criterion:* `manage_synthesis (action: player_add, "action_patterns", "feint-suggestion", "When I feint, suggest deception check")` creates an item appearing in the player's `run_command (action: suggest)` output and the GM's `badge_briefing`; `manage_synthesis (action: player_add, "voice_examples", "growl", "Get away from my hoard!", [], "player")` creates a private item; `manage_synthesis (action: player_remove, "action_patterns", "feint-suggestion")` removes it; `manage_synthesis (action: player_remove)` on a Tier 1 `[ruleset]` item → `[RULE_VIOLATION]`; `manage_synthesis (action: player_list)` lists player-authored items with module, key, preview, and scope; GM badge: `[FORBIDDEN]`; player items survive restart. _Check:_ T320.
**REQ-262a — Synthesis tool (Part a).**
The synthesis tool is Game Master only. The tool analyzes the Novel's state across seven source categories and produces synthesis items for each output module that has synthesizable content. The source categories include NPCs (personality, disposition, goals, voice examples), lore entries, the story journal, scene history, factions, secrets, relationships, countdowns, and world-model rooms and things — per §11.2. Internal synthesis items are stored in the Novel JSON under the `synthesis` key alongside external items. Items carry `[supplementary]` tag with `novel://` source URIs. Modules that produce no synthesizable content produce empty sections with `[empty]` markers.

**REQ-262b — Synthesis tool (Part b).**
The tool records a `synthesis_fingerprint` — a hash of the Novel state at synthesis time — to detect staleness without re-synthesis. Calling the tool when no Novel state has changed since the last synthesis returns `[OK] Synthesis up to date — <ISO 8601 timestamp>`. The `force` parameter bypasses the staleness check and re-synthesizes all modules. Items produced by synthesis are inert (inactive by default) — the GM must activate them via REQ-260.

**REQ-262c — Synthesis tool (Part c).**
Player badge returns `[FORBIDDEN]`. *Acceptance criterion:* Calling `manage_synthesis (action: run)` with NPCs possessing personality fields produces `[supplementary]` voice examples with `source: novel://<slug>/npc/<npc_id>`. Calling again with no state changes returns the up-to-date message with timestamp. Calling with `force=true` re-synthesizes regardless. Player badge returns `[FORBIDDEN]`. _Check:_ T321.
**REQ-263a — Synthesis auto-trigger (Part a).**
When the operator sets `TTRPG_SYNTHESIS_AUTO_TRIGGER` to one of `off` (default), `on_session_start`, or `on_scene_change`, the server SHALL trigger `manage_synthesis (action: run)` automatically per the selected threshold. The `on_session_start` threshold triggers when `TTRPG_SESSION_ID` changes (the server inserts a `[session-boundary]` marker per REQ-237). The `on_scene_change` threshold triggers after every `manage_scene (action: set)` call. Auto-triggered synthesis uses the staleness fingerprint — if no relevant state changed since the last synthesis, the server skips synthesis. Auto-triggered items remain inert (inactive by default) — the GM SHALL activate them.

**REQ-263b — Synthesis auto-trigger (Part b).**
The auto-trigger threshold is visible in `spec_health` as `synthesis_auto_trigger: <threshold>`. When a ruleset-free Novel has no entities, NPCs, or story journal entries, synthesis produces empty modules with `[empty — no state]` markers. *Acceptance criterion:* With `TTRPG_SYNTHESIS_AUTO_TRIGGER=on_session_start`, a session boundary marker triggers synthesis. With `off`, synthesis requires explicit `manage_synthesis (action: run)` invocation. Auto-synthesized items appear in `manage_synthesis (action: list)` with `activated: false`. A ruleset-free Novel with no populated state produces empty module markers. _Check:_ T322.
**REQ-264a — Synthesis confidence model (Part a).**
`confidence` field reflecting their synthesis source, not external authority. Items derived from explicit Novel fields — NPC personality text, voice examples, named relationships, faction descriptions, secret content — carry `MEDIUM`. Items derived from inference — pattern detection across story journal entries, cross-referenced lore connections, scene-theme extraction, countdown tension analysis — carry `LOW`. Items carry `[supplementary]` tag alongside the confidence tag. The tag pair (`[supplementary] [MEDIUM]` or `[supplementary] [LOW]`) signals both provenance and reliability.

**REQ-264b — Synthesis confidence model (Part b).**
Internal synthesis items do not carry the `[stale]` flag — the server regenerates them on demand rather than collecting them at a fixed time. When a source field changes (e.g., the GM edits an NPC personality), the server updates the corresponding item's `collected_at` timestamp to reflect the synthesis time. Confidence is re-evaluated on each synthesis pass. An item that was `MEDIUM` may become `LOW` if the builder replaced its source with inferred content. *Acceptance criterion:* A voice example synthesized from an NPC's explicit personality field carries `[supplementary] [MEDIUM]`.

**REQ-264c — Synthesis confidence model (Part c).**
A "recurring theme" insight derived from cross-referencing three story journal entries carries `[supplementary] [LOW]`. After editing an NPC's personality, re-synthesis updates the `collected_at` timestamp for that NPC's items. _Check:_ T323.
**REQ-265a — Synthesis in badge_briefing (Part a).**
`badge_briefing` under their respective sections, tagged `[supplementary]` with confidence, alongside Ruleset Wisdom and `[player]` items. Badge filtering follows the same rules as REQ-159: items assigned `badge_scope: game_master` are hidden from the Player badge. Internal synthesis item badge scope defaults to `game_master` — they are GM prep aids by nature. The GM may override the scope to `shared` or `player`. The Player may deactivate individual synthesis items via `manage_synthesis (action: deactivate)` when the GM has overridden their scope to `shared` or `player` (REQ-260).

**REQ-265b — Synthesis in badge_briefing (Part b).**
When no synthesis items are active, `badge_briefing` SHALL NOT include an empty synthesis section — unlike Ruleset Wisdom sections which require explicit empty-state markers per REQ-109. The absence of synthesis content does not signal a deficiency. *Acceptance criterion:* Synthesis items appear in `badge_briefing` under their respective sections tagged `[supplementary]` with confidence, alongside `[ruleset]`, `[vendor]`, and `[player]` items. Player badge sees only items whose scope is `shared` or `player`. Deactivated items via REQ-260 are hidden from the Player badge.

**REQ-265c — Synthesis in badge_briefing (Part c).**
After `manage_synthesis (action: revert)`, synthesis items stay absent from `badge_briefing` with no empty-section marker. _Check:_ T324, T326.
**REQ-266a — Synthesis in dashboard (Part a).**
`synthesis://status` (REQ-230) SHALL include a synthesis column in its per-module table, showing `[supplementary]` item counts alongside Ruleset Wisdom counts. The `spec_health` report SHALL surface `synthesis_status` with per-module activated/total counts and the last synthesis timestamp (`synthesis_last_run` as ISO 8601). The `synthesis://status` resource SHALL include a `synthesis` section with the auto-trigger threshold, last synthesis timestamp, and a per-module breakdown of item counts.

**REQ-266b — Synthesis in dashboard (Part b).**
When no synthesis items exist, `synthesis://status` SHALL include the synthesis column with zero counts — the column is always present. *Acceptance criterion:* `synthesis://status` displays synthesis item counts per module alongside Ruleset Wisdom counts. `spec_health` includes `synthesis_last_run` timestamp and `synthesis_status` with per-module counts. After `manage_synthesis (action: run)`, the synthesis column shows non-zero counts for populated modules. _Check:_ T325, T327.
**REQ-130a — Synthesis rebuild contract (Part a).**
Re-running the Synthesis workflow against a Novel that already contains synthesis state SHALL preserve every synthesis item that the Game Master has incorporated into active Novel state through any Novel-scoped tool call. A synthesis item is "activated" when a Novel-scoped GM tool call causes it to appear in at least one tool-observable surface (tool output, resource, or prompt) for the current Novel. Items never incorporated into active state — those that appear only in synthesis resource surfaces — are "inactive." The builder may replace inactive synthesis items with fresh manage_synthesis (action: run) output.

**REQ-130b — Synthesis rebuild contract (Part b).**
Activated items SHALL NOT be removed, downgraded, or altered in their activated state by re-synthesis. The synthesized state's foundational principle — additive, inert, never modifying mechanical fields — extends to replacement. Replacing inactive items is not modifying. Removing or downgrading activated items counts as modifying, and the server forbids it. The builder SHALL record whether replacement preserved activated items or performed a full replacement in DECISIONS.md (5).

**REQ-130c — Synthesis rebuild contract (Part c).**
Full replacement — removing all synthesis including activated items — requires `manage_synthesis (action: revert)` (REQ-103) before re-running Synthesis. *Acceptance criterion:* Create lore entry from synthesis template, activate it. Re-run manage_synthesis (action: run) — assert the activated entry persists unchanged. Revert synthesis, re-run manage_synthesis (action: run) — assert fresh synthesis state replaces all. _Check:_ T144.
**REQ-226a — Narrative voice profiles (Part a).**
The builder SHALL extract media-cited narrative voice profiles from the ruleset's inspirational media citations ("Appendix N," "Inspirational Reading," "Suggested Viewing," and similar sections discovered during the guidance pass). Each profile records: `name` (e.g., "Sword & Sorcery — Conan"), `source` (ruleset anchor), `media_title`, `media_type` (film, novel, game, or other), and `description` (narrative techniques and stylistic markers from the source material). External synthesis (§11.1) may add supplementary profiles. Stored at `synthesis://narrative_voices`.

**REQ-226b — Narrative voice profiles (Part b).**
Profiles remain inert — the GM applies them via narrative directive (REQ-081) by naming the profile. When the ruleset provides no inspirational media section, the builder SHALL attempt to populate the module from vendor content — IF Craft Corpus genre conventions and BitD thematic advice (§11.2). When both ruleset and vendor sources produce no narrative voice profiles, the module stays empty — this counts as no defect.

**REQ-226c — Narrative voice profiles (Part c).**
Ruleset-free builds produce an empty module when vendor content is also absent. *Acceptance criterion:* A ruleset citing Conan and The Lord of the Rings produces ≥2 narrative voice profiles with source anchors and descriptions. _Check:_ T302.
**REQ-227a — Synthesis model (Part a).**
Synthesis SHALL be a single workflow with two sources. External synthesis comes from web research per §11.1, runs only when the operator selects the Synthesis workflow at intake (§6.2 Q0), carries `[supplementary]`, and reverts under `manage_synthesis (action: revert)`. Internal synthesis comes from Novel-state analysis per §11.2, carries `[supplementary]` with `novel://` source URIs, and reverts under `manage_synthesis (action: revert)`. Ruleset Wisdom (`[ruleset]` and `[vendor]`-tagged items) forms build output from two sources — the ruleset's own text per REQ-225 and the vendor content bundles in `holonovel/narrative_world_model/` per §11.4 — populated at build time and never removed by `manage_synthesis (action: revert)`.

**REQ-227b — Synthesis model (Part b).**
Synthesis items and Ruleset Wisdom coexist in all resource URIs and `badge_briefing` sections. The GM activates synthesis items via the same tool calls as Wisdom items. Synthesis items SHALL NOT replace or override Ruleset Wisdom items with matching keys — conflicts are recorded with `conflicts_with` reference to the Wisdom item. *Acceptance criterion:* A build with ruleset content SHALL populate Ruleset Wisdom in the Novel at creation time; synthesis, when run, adds `[supplementary]` items alongside `[ruleset]` and `[vendor]` items; `manage_synthesis (action: revert)` removes all `[supplementary]` items. _Check:_ T303.
**REQ-228a — Synthesis consistency during spec-driven updates (Part a).**
During a spec-driven update per REQ-098, after the gap audit identifies changed surfaces, the builder SHALL scan all synthesis items (both tiers) for references to surfaces identified as changed or removed in the gap audit. Orphan references SHALL be classified as follows. The `auto-repairable` class covers a renamed tool — the builder updates the synthesis reference to the new name. The `GM-review` class covers a removed surface that the GM needs to review and replace. The `stale-reference` class covers a surface that is absent with no obvious replacement.

**REQ-228b — Synthesis consistency during spec-driven updates (Part b).**
GM-activated items (REQ-130) with orphan references carry a `[stale-reference]` tag in `spec_health` until the GM resolves them. The consistency check SHALL run before Pattern Buffer re-execution (§6.7) and SHALL NOT trigger web research — it is a cross-reference scan only. Results are recorded in DECISIONS.md with the gap audit row reference. *Acceptance criterion:* After a Minor update that renames a tool, ruleset-native synthesis action patterns referencing the old tool name are flagged `auto-repairable` and updated before the re-build completes.

**REQ-228c — Synthesis consistency during spec-driven updates (Part c).**
The builder flags a community synthesis item referencing a removed ruleset section as `GM-review`, citing the gap audit row. _Check:_ T304.
**REQ-230a — Synthesis status dashboard (Part a).**
The `synthesis://status` resource shows per-module synthesis item counts for the active Novel. The counts cover total items, activated items (GM-activated via Novel-scoped tool calls), inactive items, stale items, and pending-suggestion count (synthesis items matching current adventure or scene content but not yet activated). The counts split per output module: voice_examples, briefing_order, lore_templates, action_patterns, supplementary_guidance, adventure_advice, and narrative_voices. The resource SHALL render as Markdown with a header line "Synthesis Status" and one `##`-level section per module.

**REQ-230b — Synthesis status dashboard (Part b).**
Ruleset-native items are counted separately from community items within each module. The status SHALL be dynamically computed from Novel state at read time. The resource respects badge filtering per REQ-032. `spec_health` SHALL surface a summary: `synthesis_status` with per-module activated/total counts. *Acceptance criterion:* After activating 2 lore templates and 1 voice example, `synthesis://status` shows lore_templates: activated=2, total=N; voice_examples: activated=1, total=N. Other modules show activated=0. Player badge sees only shared-scope items. _Check:_ T306.
**REQ-231a — Per-module synthesis toggle (Part a).**
The GM may enable or disable individual synthesis output modules at runtime via `manage_synthesis (action: toggle, module, enabled)`. Module SHALL name one of the seven output modules of §11.3. Disabling a module SHALL suppress all items in that module from `badge_briefing`, `run_command (action: suggest)`, `manage_lore (action: suggest)`, and synthesis resource URIs for the current Novel. Disabling does not delete items — the items persist in Novel state and re-appear when the module is re-enabled.

**REQ-231b — Per-module synthesis toggle (Part b).**
Every module is enabled unless explicitly disabled; the toggle gates the module wholesale and does not change item activation state, which REQ-260e governs. The toggle state persists with the Novel. Player badge attempts return `[ERROR] [FORBIDDEN]`. An unknown module name returns `[INVALID_INPUT]` with valid module names enumerated. *Acceptance criterion:* `manage_synthesis (action: toggle, "voice_examples", false)` removes voice examples from `badge_briefing` and `synthesis://voice_examples` for the active Novel; re-enabling restores them; an unknown module returns `[INVALID_INPUT]`; Player badge returns `[FORBIDDEN]`. _Check:_ T307.
**REQ-243a — Synthesis population during spec-driven updates (Part a).**
During a spec-driven update per REQ-098, the builder SHALL run a scoped ruleset-native synthesis re-classification. The builder runs it after the gap audit implements new or changed surfaces and before Pattern Buffer re-execution.

**REQ-243b — Synthesis population during spec-driven updates (Part b).**
The builder performs five steps. Step (a) identifies new or changed surfaces from the gap audit's implemented-disposition rows — surfaces are tools, resources, prompts, or state fields. Step (b) maps each surface to the source ruleset sections that produced it, using the extraction citations in RULESET_MODEL.md. Step (c) runs REQ-225 classification on only those sections, producing new `[ruleset]`-tagged items. Step (d) merges new items into the existing synthesis manifest — appending to modules, never replacing existing items. Step (e) records the added item count per module in DECISIONS.md alongside the gap audit row reference.

**REQ-243c — Synthesis population during spec-driven updates (Part c).**
When the gap audit identifies no new surfaces (patch-level change), the builder skips this step with a "no new surfaces — skipped" annotation. The scoped re-classification SHALL NOT trigger a full re-read of the ruleset — only the sections that produced the new surfaces are re-read. The re-classification SHALL NOT trigger web research. Community synthesis items are not affected. *Acceptance criterion:* After a Minor update that adds a new `lookup_<category>` tool, ruleset-native action_patterns and supplementary_guidance receive new `[ruleset]` items for the new tool.

**REQ-243d — Synthesis population during spec-driven updates (Part d).**
DECISIONS.md records the added count per module. _Check:_ T308.
**REQ-244a — Convergence cache key (Part a).**
The builder SHALL compute a convergence cache key at the start of Phase 1. The key has five components. The first component is the ruleset content hash (REQ-044, sentinel `"none"` for ruleset-free). The second component is the specification content hash (REQ-187). The third component is the holonovel package version (B10). The fourth component is an aggregate hash of the `holonovel/narrative_world_model/` vendor directory. The fifth component is a narrative surface hash — a SHA-256 of the sorted, concatenated tool names, resource URIs, and prompt names for all narrative-category tools (excluding Novel lifecycle and Badge & Workflow tools).

**REQ-244b — Convergence cache key (Part b).**
When the cache key matches a prior successful convergence recorded in DECISIONS.md (5), the builder MAY skip Phase 1 metrics whose inputs the key fully captures. The builder MAY skip all Phase 1 metrics when the key matches, or individual metrics when it detects a partial match. Phase 2 metrics that depend on extraction quality (mechanics fidelity, suggestion coverage, tool-selection coverage) MAY be skipped when the extraction model stays unchanged. Phase 2 metrics that depend on builder implementation quality (MUST coverage, process compliance, surface terminology, prompt health, resource URI completeness, truncation accuracy) SHALL always run fresh, except host-owned metrics dispositioned `host-verified` per §6.5.

**REQ-244c — Convergence cache key (Part c).**
Every skipped metric SHALL be recorded in DECISIONS.md (5) with the annotation `cached — convergence fingerprint match` and the cache key that produced the match. The operator MAY override the cache at intake with a `--no-cache` flag that forces the full convergence loop regardless of cache-key match. In non-interactive mode the defaults apply — cached results are reused when available. A full rebuild (cold checkout, no prior DECISIONS.md) has no cache key to match and runs the full convergence loop.

**REQ-244d — Convergence cache key (Part d).**
In `quick-build` mode the builder still computes the cache key but reports Phase 1 metrics fresh — quick-build runs the full convergence loop for speed-versus-correctness trade-off tracking. A partial match — one component differs while the rest stay unchanged — SHALL record which component differed and which metrics the builder cached in DECISIONS.md (5). *Acceptance criterion:* A TTRPG build against a ruleset whose prior build recorded a matching convergence cache key in DECISIONS.md (5) reports Phase 1 metrics as `cached — convergence fingerprint match` and skips the measurement/improvement iteration loop.

**REQ-244e — Convergence cache key (Part e).**
A build with `--no-cache` runs the full convergence loop regardless of key match. A cold checkout (no prior DECISIONS.md) runs the full convergence loop. _Check:_ T309.
**REQ-245a — Pre-computed synthesis manifest (Part a).**
The package root carries a `CONVERGENCE.md` manifest recording Phase 2 convergence results per package version. The manifest records the holonovel package version, the specification version used for computation, all eight Phase 2 convergence metric results, and Holonovel Pattern Buffer sub-workflow outcomes (I1–I18, per-sub-workflow pass/fail with ISO 8601 timestamps).

**REQ-245b — Pre-computed synthesis manifest (Part b).**
When the specification version recorded in the manifest matches the current specification version, the holonovel package builder MAY skip Phase 2 convergence and the Holonovel Pattern Buffer, recording `cached — holonovel vX.Y.Z convergence manifest` in DECISIONS.md (5) and (6). When the specification version has advanced, the builder SHALL run convergence and the Holonovel Pattern Buffer fresh and update the manifest with the new results and spec version. TTRPG builders consuming the holonovel package as a dependency SHALL NOT load or reference this manifest for package-owned metrics — it applies only to holonovel package builds. The builder MAY reference the manifest's host-owned metric results (per §6.5) solely to record the `host-verified` disposition.

**REQ-245c — Pre-computed synthesis manifest (Part c).**
A ruleset source MAY include a pre-built synthesis manifest (`synthesis_manifest.json` alongside the ruleset Markdown). The manifest contains the seven-module REQ-225 extraction output, each module's `[ruleset]`-tagged items with source anchors and confidence labels, its ruleset content hash, and the specification version used for extraction. During Discovery, before running REQ-225 classification, the builder SHALL check for this manifest.

**REQ-245d — Pre-computed synthesis manifest (Part d).**
When the manifest exists AND the specification version recorded in the manifest matches the current specification version AND the manifest's ruleset content hash matches the current ruleset content hash, the builder SHALL use the pre-built manifest. The builder records `pre-built synthesis manifest — validated` in DECISIONS.md (4). When any validation condition fails, the builder SHALL fall back to live REQ-225 extraction with the annotation `pre-built synthesis manifest — <failure reason>, live extraction` in DECISIONS.md (4).

**REQ-245e — Pre-computed synthesis manifest (Part e).**
When no manifest exists, the builder proceeds with live extraction as normal. *Acceptance criterion:* A holonovel package build whose CONVERGENCE.md spec version matches the current spec reports Phase 2 metrics and Holonovel Pattern Buffer results as cached. A TTRPG build against a ruleset with a valid pre-built synthesis manifest skips REQ-225 extraction and uses the manifest. A ruleset without a manifest runs live REQ-225 extraction as before. _Check:_ T310, T495.
**REQ-085a — Macro system (Part a).**
The server expands macro tokens of the form `{{<path>}}` in all tool output, resource text, and prompt text before delivery. Supported macros: `{{entity.name}}`, `{{entity.hp}}`, `{{entity.<stat>}}` (per-ruleset stat names), `{{scene.current}}`, `{{scene.type}}`, `{{countdown.<name>.remaining}}`, `{{countdown.<name>.total}}` and `{{countdown.<name>.scope}}`, `{{countdown.<name>.direction}}`, `{{novel.slug}}`, `{{badge.active}}` `{{party.size}}`. Macros referencing nonexistent state expand to the literal token unchanged. Macro expansion occurs after output composition and before client delivery.

**REQ-085b — Macro system (Part b).**
Macros do not expand in audit log entries. *Acceptance criterion:* `{{entity.name}}` in tool output expands to the active entity's name; `{{nonexistent.path}}` expands to the literal token unchanged; macros do not expand in audit log entries. _Check:_ T69.
**REQ-086a — Audit compression (Part a).**
The server provides a `manage_diagnostics (action: compress, max_entries)` tool that returns a Markdown-formatted prompt. The prompt has a header line — "Compressed audit log (summarize into a single paragraph):". The prompt then lists one line per entry in the format `[timestamp] [badge] tool_name — output_prefix` for mutating entries or `[timestamp] [badge] tool_name — [BOUNDARY_VIOLATION]` for forbidden-call entries (REQ-133). The tool does not modify the audit log (REQ-040).

**REQ-086b — Audit compression (Part b).**
The server badge-filters output. The Player badge sees entries where the recorded badge is `player` or where the current player owns the entity affected by the entry, per the entity-ownership filter defined in REQ-168 and applied to `manage_diagnostics (action: compress)` output. The Game Master badge sees all entries. The `max_entries` value is a positive integer; values at or below 0 return `[ERROR] [INVALID_INPUT]`.

**REQ-086c — Audit compression (Part c).**
The tool is pure-generation (idempotent, no server-side state mutation). *Acceptance criterion:* `manage_diagnostics (action: compress, 50)` returns a formatted prompt of the 50 most recent entries; Player badge sees only own-entity entries; `manage_diagnostics (action: compress, 0)` returns `[INVALID_INPUT]`. _Check:_ T70.
**REQ-087a — Scene type tagging (Part a).**
The Game Master may tag the current scene with one or more type strings. The default catalog — always present — is `social`, `exploration`, `neutral`. The builder SHALL extract additional scene types from the ruleset's guidance and activity-pillar descriptions (e.g., `crafting`, `investigation`, `survival`, `hacking`). Extracted types merge with the default catalog; the builder SHALL record the full resolved catalog in DECISIONS.md. Combat is not a scene type — it is a resolution mode with dedicated state (REQ-043); combat presence is signalled by the combat state group in `badge_briefing`, not by a scene type tag.

**REQ-087b — Scene type tagging (Part b).**
Multiple scene types may be active simultaneously (e.g., `["social", "exploration"]` for negotiation during a journey). The `scene_type` parameter on `manage_scene (action: set)` accepts either a single type string or an array of type strings. The type tags are guidance — they affect `badge_briefing` composition (tools matching any active type are ordered before unmatched tools) and `run_command (action: suggest)` filtering (actions matching any active type are prioritized), but do not alter tool behavior, dice results, or rules enforcement. The types persist with the Novel. Player badge attempts return `[ERROR] [FORBIDDEN]`.

**REQ-087c — Scene type tagging (Part c).**
Confrontation tools (REQ-043) operate identically regardless of scene type; the tag guides the GM and LLM toward moves matching the scene type. *Acceptance criterion:* The `scene_type` parameter on `manage_scene (action: set)` with `["social", "exploration"]` orders social and exploration tools before unmatched tools in `badge_briefing`; a single string `"exploration"` works for backward compatibility. _Check:_ T71, T135.
**REQ-125a — Scene transition hook (Part a).**
When the caller invokes `manage_scene (action: set)` and the new description differs from the current `scene_description`, the server records a `[scene-transition]` audit entry with both descriptions and a timestamp. Countdowns of either type (`round` or `narrative`) carrying `on_scene_transition` (REQ-073) decrement by one tick. Parser movement to another room is not a scene transition: it ticks only `on_scene_transition` countdowns and room-entry or countdown triggers, leaving faction clocks unchanged (REQ-233b2). A `skip_transition_hook` parameter suppresses the audit entry and countdown decrement when the GM updates the same scene without transitioning.

**REQ-125b — Scene transition hook (Part b).**
The Player badge sees scene transitions in `scene://history`; GM-only mechanics (audit entry, countdown decrement) are invisible to the Player badge. *Acceptance criterion:* `manage_scene (action: set, "cave", skip_transition_hook=true)` does not record a `[scene-transition]` audit entry; a countdown with `on_scene_transition=true` decrements on scene change; parser `go` movement does not advance faction clocks, while `manage_scene (action: set)` advances them by one tick. _Check:_ T136, T269. *Out of scope:* AI content generation at runtime (all generation is build-time), real-time web synthesis, and narrative quality assessment beyond the anti-slop guidance catalog.
**REQ-234a — Secrets and knowledge (Part a).**
The Game Master may manage hidden information with per-entity visibility. The `manage_lore (action: set_secret, key, content, triggers?, badge_scope?)` tool creates a secret lore entry visible only to the Game Master badge. The `manage_lore (action: reveal, key, entity_id)` tool makes a secret known to a specific entity. The entity's `manage_character (action: sheet)` SHALL include the secret text in a "Known Information" section. The `manage_lore (action: knowledge, entity_id, key?)` tool returns what secrets an entity knows; without `key`, it returns all known secrets. Secrets are functionally lore entries with a knowledge-visibility layer — they follow the same persistence, grouping, and export contracts as lore (REQ-083, REQ-094).

**REQ-234b — Secrets and knowledge (Part b).**
Resource: `secrets://active` — GM-filtered, lists all secrets and their known-by status. *Coupling:* When a secret implicates another entity or faction, a `suspicious` relationship (REQ-236) SHALL be recommended between the knowledge-holder and the implicated entity. The server detects the implication by name overlap between the secret text and registered entity, NPC, or faction names. The term "name overlap" means an exact case-insensitive match between a registered name and a token in the secret text, with no fuzzy or semantic matching.

**REQ-234c — Secrets and knowledge (Part c).**
The recommendation SHALL be surfaced in `badge_briefing` for the Game Master badge only. The `manage_lore (action: reveal, key, target_id)` tool SHALL accept faction identifiers as `target_id` alongside entity identifiers. The `manage_lore (action: knowledge, faction_id, key?)` tool SHALL accept faction identifiers alongside entity identifiers and SHALL return secrets known to the faction. Faction-known secrets SHALL surface at `faction://<id>` for the GM badge.

**REQ-234d — Secrets and knowledge (Part d).**
WHEN the caller reveals a secret to a faction and the secret names another faction in its content, a `rival` relationship (REQ-236) SHALL be recommended between the knowledge-holding faction and the named faction. *Acceptance criterion:* `manage_lore (action: set_secret, "murder_confession", "The butler killed Lord Ashworth")` creates a GM-only lore entry; `manage_lore (action: reveal, "murder_confession", "pc_detective")` adds "Known Information" to the detective's character sheet; `manage_lore (action: knowledge, "pc_detective")` returns the secret. _Check:_ T274.

**REQ-234e — Secrets and knowledge (Part e).**
`manage_lore (action: set_secret)` SHALL accept an optional `known_by` array naming entity or faction identifiers that already hold the secret, and each identifier SHALL resolve to a registered entity or faction or the call SHALL return `[ERROR] [NOT_FOUND]` naming it. *Acceptance criterion:* a secret created with `known_by` naming two factions is known to both, and `manage_lore (action: knowledge)` returns it for either faction id. _Check:_ T274.

**REQ-589 — Ruling ledger.**
The server SHALL store a GM-only `ruling_ledger` group (Appendix Q) with `ruling_<n>` ids. `manage_synthesis (action: record_ruling, query, ruling, module?, key?)` SHALL verify selected citations and append an entry at the minimum cited confidence; `manage_synthesis (action: revert_ruling, ruling_id)` SHALL set `reverted` without deleting entries or items; `manage_synthesis (action: ruling_list, include_reverted?, max_entries?)` SHALL return the ledger newest-first, GM-only. Writes SHALL snapshot, audit, and persist. The ledger SHALL survive `action: revert` and copy through clone, checkpoint, archive, and export; `player` omits it. `TTRPG_MAX_RULING_ENTRIES` (§7.6) SHALL evict the oldest non-reverted entry first; `spec_health` reports total and reverted counts. _Check:_ T696.

### 5.9 Novel Persistence and Transport

**REQ-088a — Novel lifecycle (Part a).**
`manage_novel (action: create, name, description?)` creates a new Novel at `<DATA_DIR>/novels/<slug>.json` and activates it for the server process. An optional `codex_adventure` parameter — a Codex entry ID of kind `adventure` — bootstraps the Novel in one atomic operation: creates the Novel, imports the Codex adventure scaffold (world-model, NPCs, factions, lore, synthesis linkages per REQ-321), and marks `adventure_set: true` in Novel metadata. When `codex_adventure` is provided and the referenced Codex entry does not exist or is not of kind `adventure`, `manage_novel (action: create)` SHALL return `[ERROR] [NOT_FOUND]`.

**REQ-088b — Novel lifecycle (Part b).**
In a multi-ruleset server, the referenced Codex entry's `ruleset` field SHALL match the Novel's ruleset scope (per REQ-387); a mismatch returns `[ERROR] [STATE_CONFLICT]` naming both rulesets.

**REQ-088c — Novel lifecycle (Part c).**
When no Codex entries exist on the server, the server ignores the parameter silently. The `description` field is optional free text (one paragraph recommended). The server stores it in the Novel JSON and surfaces it in `novel://current`, `manage_novel (action: list)`, `manage_novel (action: info)`, and the `manage_archive (action: export)` manifest. The `manage_novel (action: resume, slug)` tool activates an existing Novel from disk. The `manage_novel (action: switch, slug)` tool (REQ-095) switches the process's active Novel. The `manage_novel (action: end)` tool emits a `[NEED_INPUT]` workflow decision — "End Novel `<slug>`?" — with options `yes` and `cancel`.

**REQ-088d — Novel lifecycle (Part d).**
On `yes`: deactivates badge, clears undo stacks, moves the Novel's save file and its backup chain (REQ-238) to `.trash/` per REQ-117 — retained files are excluded from `manage_novel (action: list)` and `manage_novel (action: resume)` — and the roster survives. On `cancel`: restores pre-invocation state unchanged. `manage_novel (action: resume, slug)` returns `[STATE_CONFLICT]` if no file exists at `<DATA_DIR>/novels/<slug>.json` (whether retained in `.trash/` after `manage_novel (action: end)` or never created). Multiple Novels may coexist on disk per server instance. One Novel is active per process at a time (REQ-030); any connection may switch the active Novel via `manage_novel (action: switch)` (REQ-095).

**REQ-088e — Novel lifecycle (Part e).**
Character creation and character import are Novel-scoped while a Novel is active. `manage_character (action: create)` with no active Novel SHALL write a roster entry — profile-only unless `ruleset` names an installed package — and report `context: roster`; import always requires a Novel because its destination is the Novel. `manage_npc (action: create)` with no active Novel SHALL write a Codex entry of kind `npc` and report `context: codex`; `npcs://` lists Novel NPCs only. Any other Novel-scoped tool called with no active Novel SHALL return `[STATE_CONFLICT]` naming `manage_novel (action: create)` or the context-aware alternative. Server start without `TTRPG_NOVEL` operates with no Novel active. _Check:_ T796.

**REQ-088f — Novel lifecycle (Part f).**
For backward compatibility, the builder may accept `end_game` as a deprecated alias for `manage_novel (action: end)`; the alias is not required and may be logged as deprecated in `spec_health`. WHEN `TTRPG_NOVEL` is set at server startup, THE system SHALL attempt to activate the Novel whose internal slug matches the env var, resolved against the hydrated registry (REQ-065), before servicing any tool call. A save file whose filename diverges from its internal slug still activates. If no Novel with that slug exists, the server creates one with the given name (equivalent to `manage_novel (action: create, name)`).

**REQ-088g — Novel lifecycle (Part g).**
In either case, the server activates the Novel before it serves the first tool call or prompt.

**REQ-088h1 — Novel lifecycle (Part h1).**
If the operator sets `TTRPG_NOVEL` but activation fails for any reason other than non-existence (e.g., corrupt file, checksum mismatch), the server reports the error in stderr and `spec_health`, and proceeds with no Novel active. The server does not silently swallow the error.

**REQ-088h2 — Novel lifecycle (Part h2).**
*Acceptance criterion:* `manage_novel (action: create, "my-novel", "A noir detective story set in a rain-soaked city.")` creates `novels/my-novel.json` and stores the description; `manage_novel (action: end)` prompts `[NEED_INPUT]` with yes/cancel; on "yes", the file is moved to `.trash/` and the roster survives. `manage_novel (action: create, "dragon-game", codex_adventure="dragon-hoard")` creates the Novel and imports the dragon-hoard Codex adventure scaffold atomically; `manage_novel (action: create, "broken", codex_adventure="nonexistent")` returns `[NOT_FOUND]`. `TTRPG_NOVEL` naming the internal slug of a misnamed save file activates that Novel at startup. _Check:_ T72, T73, T98, T159, T379.

**REQ-661 — Context resolution.**
Every context-aware tool action SHALL resolve one store: `novel`, `codex`, `roster`, `reference`, or `novel+codex` for an explicit `target: both`. Precedence SHALL be an explicit argument; an open Novel for a `novelCapable` action; the roster for a subject-scoped action; the codex for authoring with none open; the reference store for a ruleset lookup; then the codex. A `play`-scoped `novelCapable` action with no active Novel SHALL resolve nothing and return its existing `[STATE_CONFLICT]`. A wrapped action's success SHALL append a second text block `context: <kind> (<id>)` and `structuredContent.context` as `{kind, id, source}`, leaving the first block verbatim. *Check:* T794, T795, T798.

**REQ-117 — Novel retention period.** On `manage_novel (action: end)` confirmation, the server moves the save file and its backup to a `.trash/` subdirectory
rather than deleting them immediately. Files in `.trash/` remain excluded from `manage_novel (action: list)`
and `manage_novel (action: resume)`. The operator may configure a retention duration via
`TTRPG_NOVEL_RETENTION_DAYS`; files older than this duration are eligible for removal on
next server startup. If `TTRPG_NOVEL_RETENTION_DAYS` is unset or set to zero, files in
`.trash/` are retained indefinitely (manual cleanup required).
*Acceptance criterion:* After `manage_novel (action: end)`, the file exists in `.trash/` but
`manage_novel (action: resume, slug)` returns `[STATE_CONFLICT]`; `TTRPG_NOVEL_RETENTION_DAYS=0`
retains files indefinitely.
_Check:_ T122.

**REQ-095a — Novel switching (Part a).**
`manage_novel (action: switch, slug)` (always callable regardless of badge) deactivates the process's current Novel and activates the target Novel identified by slug. The target SHALL exist on disk and SHALL NOT have been ended (file SHALL be present at `<DATA_DIR>/novels/<slug>.json`). Returns `[STATE_CONFLICT]` if the slug does not exist or the target Novel's file is absent. When switching, the active badge for the target Novel is restored from the Novel's persisted badge state (REQ-055). If no Novel is currently active, `manage_novel (action: switch)` activates the target directly (equivalent to `manage_novel (action: resume, slug)` without requiring a fresh server start).

**REQ-095b — Novel switching (Part b).**
Novel-scoped tools operate on the process's active Novel; every connection observes the same active Novel reference. *Acceptance criterion:* `manage_novel (action: switch, "other-novel")` deactivates the current Novel and activates the target; the target's persisted badge is restored; switching to a nonexistent slug returns `[STATE_CONFLICT]`. _Check:_ T98.
**REQ-256a — Rename Novel (Part a).**
`manage_novel (action: rename, new_slug)` (Game Master only) renames the active Novel's save file on disk and updates the slug in state. Returns `[STATE_CONFLICT]` if the target slug already exists on disk. The Novel's `.bak.N` files are renamed to match. The server SHALL name the file atomically — the rename is atomic, and the server SHALL NOT leave the Novel with a slug that differs from the filename. The Novel SHALL be active when called. Badge state, synthesis activation keys, and all property groups are preserved under the new slug.

**REQ-256b — Rename Novel (Part b).**
The new slug is reflected in `manage_novel (action: list)`, `manage_novel (action: info)`, and `spec_health`. *Acceptance criterion:* `manage_novel (action: rename, "new-name")` renames `novels/old-name.json` to `novels/new-name.json`; `manage_novel (action: list)` lists the Novel under the new slug; duplicate slug returns `[STATE_CONFLICT]`; the old slug returns `[NOT_FOUND]` on `manage_novel (action: resume)`. _Check:_ T315.
**REQ-259 — Update Novel description.** `manage_novel (action: description, description)` (Game
Master only) sets or replaces the active Novel's description. An empty string clears
the description. The updated description is surfaced immediately in `novel://current`,
`manage_novel (action: list)`, `manage_novel (action: info)`, and `badge_briefing` under the `novel` section token.
The description is stored in the Novel JSON per REQ-092. Calling with no Novel
active returns `[STATE_CONFLICT]`. *Acceptance criterion:*
`manage_novel (action: description, "A new premise.")` updates the description;
`manage_novel (action: info)` returns the new description; an empty string clears it.
_Check:_ T318.

**REQ-257a — List Novels (Part a).**
`manage_novel (action: list)` returns Novels on disk with these fields per Novel. The list includes slug, name, description, last-modified timestamp, session count, cumulative play time, on-disk file size in bytes, and story journal entry count. The list also includes synthesis item counts (Tier 1 activated key count per module and Tier 2 item count per module) and an active flag. The response is badge-filtered: the Player badge sees only Novels with `shared` scope adventure hooks and excludes GM-only metadata. When no Novels exist, the response SHALL include an explicit empty-state message.

**REQ-257b — List Novels (Part b).**
This is the dedicated save-file browsing surface — `spec_health` (REQ-093) continues to report Novels as part of its build-health dashboard, but `manage_novel (action: list)` is the primary interface for the save-file library. *Acceptance criterion:* After creating two Novels, `manage_novel (action: list)` returns two entries; after `manage_novel (action: end)`, the ended Novel is absent; empty disk returns an empty-state message; Player badge sees filtered metadata. _Check:_ T316.
**REQ-258a — Novel info (Part a).**
`manage_novel (action: info, slug?)` (always callable, defaults to the active Novel) returns extended metadata for a single Novel. The metadata includes slug, name, description, creation timestamp, last-modified timestamp, session count, cumulative play time, on-disk file size, story journal entry counts by type, checkpoint count, notes count, adventure source (slug, "generated", or "none"), setup-completion flags, format version, compression flag, and the active badge. The metadata also includes synthesis status (Tier 1 activated key count per module, Tier 2 item count per module, and stale item count) and `codex_sources` (array of `{id, kind, imported_at, codex_modified_at}` per REQ-332). The resource is badge-filtered.

**REQ-258b — Novel info (Part b).**
When the specified slug doesn't exist on disk, returns `[NOT_FOUND]` with available slugs enumerated. When the caller omits the slug and no Novel is active, returns `[NOT_FOUND]` directing the caller to `manage_novel (action: list)` or `manage_novel (action: create)`. *Acceptance criterion:* `manage_novel (action: info)` returns extended metadata for the active Novel; `manage_novel (action: info, "other-novel")` returns metadata for a different Novel without activating it; nonexistent slug returns `[NOT_FOUND]` with available slugs; Player badge sees filtered metadata. _Check:_ T317.
**REQ-089a — Novel setup (Part a).**
The `novel_setup` prompt SHALL present a guided setup wizard in four sequential steps. Step 1 is story source — load an adventure, generate from a premise, generate a random encounter, or build from scratch, with each option explained in terms of what the GM gets narratively. Step 2 is authoring the world, which walks the author through enriching the Novel's content. Step 3 is characters — import roster characters or create new ones, with creation options described in plain English. Step 4 is session zero, the final alignment step before play.

**REQ-089b — Novel setup (Part b).**
After step 1 completes and a story source is selected, `novel_setup` SHALL include a plain-English note that community-sourced play advice tailored to the adventure's themes is available for this Novel, and that the operator can run synthesis now or proceed without it. The note SHALL describe synthesis in terms of what it delivers — voice examples, lore ideas, scene advice — not what it is called or how to invoke it. Each step SHALL display a visual completion marker — `[✓]` for completed, `[→]` for current, `[ ]` for pending — so the operator always knows where they are. Step descriptions SHALL be conversational plain English (e.g., "You have 2 characters in your roster. Would you like to import one, create a new one, or move on?") rather than a static listing.

**REQ-089c — Novel setup (Part c).**
After session zero completes, the prompt SHALL present a next-steps summary describing what is ready and how to begin the first scene. The Novel SHALL track completed steps (`characters_present`, `adventure_set`, `session_zero_completed`) in its metadata, surfaced in `badge_briefing` under the `novel` section token. These setup flags SHALL survive clone, checkpoint, and archive operations.

**REQ-089d — Novel setup (Part d).**
After `manage_novel (action: create)`, the server response or `badge_briefing` SHALL surface `novel_setup` as the recommended next step. `novel_setup` SHALL integrate ruleset-extracted guidance (REQ-016), Synthesis `adventure_advice` content, and spec foundations for story-construction context. *Acceptance criterion:* `novel_setup` presents four sequential steps with visual completion markers; step descriptions use conversational plain English; after session zero completes, a next-steps summary appears; completed steps are tracked in Novel metadata. _Check:_ T74, T74a.

**REQ-089e — Novel setup authoring phase.**
The Step 2 authoring phase SHALL inspect the Novel's current content and present an impact-ordered list of the empty content surfaces, following an ordering principle of structure before detail, and SHALL guide the author through populating them. It SHALL apply a bounded readiness bar describing the content a Novel needs before play and SHALL offer the remaining surfaces as optional enrichment. Because authoring precedes character selection, the phase SHALL defer content that depends on player characters to a later step. Readiness is host-judged, and the phase SHALL conclude by directing the author to run session zero.
_Check:_ T74a.

**REQ-089f — Novel setup completion writer.**
The server SHALL provide `manage_novel (action: complete_session_zero)`, callable by the Game Master, which records that session zero has been completed for the active Novel and persists the flag. *Acceptance criterion:* invoking the action flips `session_zero_completed` to true, `badge_briefing` reports the session-zero step as complete, and the flag survives a restart. _Check:_ T74a.
**REQ-294 — Genre declaration.** The Novel SHALL carry a `genre` field, settable via
`novel://current` metadata and `badge_briefing` under the `novel` section token. The field
accepts a canonical set of genre tags: `noir`, `high_fantasy`, `sword_and_sorcery`, `sci_fi_horror`, `cosmic_horror` and `gothic_horror`, `historical`, `western`, `modern` and `cyberpunk`.
Ruleset-derived genre tags merge with the canonical catalog. Default is unset. When a
genre is set, `spec_health` SHALL report `active_genre`. When unset, the genre line is
absent from briefing per §5.10.
*Acceptance criterion:* After setting `genre: "noir"`, `spec_health` reports
`active_genre: "noir"` and `badge_briefing` includes a `genre` line. Setting an unknown tag
returns `[WARNING]` but the tag is stored.
_Check:_ T339.

**REQ-090a — Adventure generation (Part a).**
`manage_adventure (action: generate, premise, target?)` (Game Master only). Accepts a free-text premise and produces an adventure scaffold: a title (slug-ified from premise), an Overview (GM-only, template-populated), an Adventure Hook (player-visible), 2–6 location headings with table-rolled flavor (setting, horror, puzzle tables from the ruleset), NPC name suggestions, and encounter table seeding.

**REQ-090b — Adventure generation (Part b).**
Uses indexed ruleset tables and, when available, Synthesis `adventure_advice` content — selecting templates by category match (adventure_templates for scaffold structure), genre-convention items by keyword match against the premise string, and scenario_starters by genre tag — each selection carrying its source_url and confidence in the output. No runtime network — all content from indexed data.

**REQ-090c — Adventure generation (Part c).**
The optional `target` parameter accepts `novel` (default when a Novel is active), `codex` (default when no Novel is active), or `both`. The `target: "codex"` value SHALL store the generated scaffold as a Codex entry of kind `adventure` under the derived slug with `source: generated`. The `target: "novel"` value SHALL store the scaffold as the active Novel's generated adventure content. The scaffold indexes at `adventure://generated/<anchor>`, appears in `manage_ruleset (action: search)`, and surfaces in `badge_briefing` under the `adventure` token. The `target: "both"` value SHALL produce both.

**REQ-090d — Adventure generation (Part d).**
When the caller omits `target` and no Novel is active, the server defaults `target` to `codex`. The `manage_adventure (action: generate)` tool SHALL be callable regardless of Novel state — the server requires no Novel. Regenerating with `target: "codex"` replaces the prior Codex entry at the same slug; regenerating with `target: "novel"` replaces the prior generated Novel adventure.

**REQ-090e — Adventure generation (Part e).**
The Game Master expands via existing tools; the LLM (GM badge) writes narrative prose. *Acceptance criterion:* `manage_adventure (action: generate, "The goblin king demands tribute")` produces a title, overview, hook, 2–6 locations, NPC names, and encounter seeds; the scaffold appears at `adventure://generated/<anchor>`. `manage_adventure (action: generate, "The dragon hoard", target="codex")` with no Novel active stores the scaffold in Codex; `manage_codex (action: list, "adventure")` returns the entry; server restart preserves it. _Check:_ T75, T367.
**REQ-091a — Enhanced encounter generation (Part a).**
`manage_adventure (action: generate_encounter, context)` (Game Master only, optional context string). Combines ruleset encounter tables with Synthesis `adventure_advice` content (matching by scene context keywords against table_expansions category items, highest confidence first) to produce a complete encounter in one call: a scene description, an NPC or monster stat block, and a complication entry. With ruleset tables, rolls on them for the mechanical backbone and wraps in generated narrative. Without tables, produces from context and Synthesis template patterns.

**REQ-091b — Enhanced encounter generation (Part b).**
Output: three structured artifacts as a batch — one `manage_scene (action: set)`, one `manage_npc (action: create)`, one `manage_lore (action: set)` for the complication. Snapshotted as a single undo target. No `[NEED_INPUT]`. Player badge → `[FORBIDDEN]`. *Acceptance criterion:* `manage_adventure (action: generate_encounter, "dark forest at midnight")` produces a scene description, an NPC stat block, and a lore entry as a single atomic batch; undo rolls back all three. _Check:_ T76.
**REQ-295a — Genre-filtered generation (Part a).**
(REQ-294), `manage_adventure (action: generate)` and `manage_adventure (action: generate_encounter)` SHALL filter their table draws and template selections to prefer genre-matching content.

**REQ-295b — Genre-filtered generation (Part b).**
The filtering SHALL operate as a preference, not a block. Preference (a): the server draws from encounter tables, NPC archetypes, and location templates that carry a matching genre tag first. Preference (b): the server draws from untagged or `universal` tables only when genre-matching content runs out. Preference (c): the server excludes content tagged with a non-matching genre unless the GM explicitly requests it via a `!include_all` prefix on the premise or context string. Preference (d): the server filters synthesis content by genre tag when the Novel's genre has a value.

**REQ-295c — Genre-filtered generation (Part c).**
Generation tables (REQ-213) SHALL carry an optional `genre_tags` field extracted during Discovery (§6.3). The server classifies a table with no `genre_tags` field as `universal`. *Acceptance criterion:* With `genre: "noir"` set, `manage_adventure (action: generate_encounter, "dark alley")` drawn from tables where the noir-tagged table contains "mugger" and the universal table contains "dragon" SHALL return the mugger. _Check:_ T340.
**REQ-092a — Novel persistence (Part a).**
`.holonovel-state/novels/<slug>.json` SHALL persist atomically. The file is self-contained JSON bundling all state tiers, the `audit_log` array (REQ-040), the `story_journal` array (REQ-246), Novel metadata, and undo snapshot stacks. A crash or interrupted write SHALL NOT leave a half-written primary file. The previous good file is recoverable via the backup chain (REQ-238).

**REQ-092b — Novel persistence (Part b).**
Concurrent writers targeting the same Novel SHALL NOT corrupt the primary file. A Novel on disk whose file size is zero after an atomic write indicates a durability failure — surfaced in `spec_health` and stderr. The previous Novel file is retained as a rotating backup chain `<slug>.json.bak.1..N` per REQ-238. Both corrupted JSON and a missing backup chain surface in `spec_health` and stderr. A rebuild with a changed entity model loads the Novel gracefully: absent-model fields in JSON preserved as inert data; missing fields receive ruleset-defined defaults.

**REQ-092c — Novel persistence (Part c).**
Roster baselines remain immutable across rebuilds. Structurally corrupted JSON → stderr warning and `spec_health` flag; never silently discarded. On load, if the primary file is structurally corrupt but a backup in the rotation chain (REQ-238) is intact and parseable, starting from `.bak.1`, the server loads from that backup and records a `[restored-from-backup]` audit entry. If the primary and every backup in the chain are corrupt, the server emits a stderr warning listing the file paths, surfaces a `[corrupted-novel]` flag in `spec_health` with the slug, and provides the chain paths for operator recovery. The server SHALL NOT silently discard or zero-initialize the Novel.

**REQ-092d — Novel persistence (Part d).**
No orphaned active state — `manage_novel (action: end)` moves the save file and its backup chain (REQ-238) to `.trash/` per REQ-117; retained files never surface in `manage_novel (action: list)` or `manage_novel (action: resume)`. The Novel JSON includes a checksum field — a hash of the serialized state excluding the checksum field itself. On load, the server verifies the checksum against the loaded state. A mismatch follows the same recovery path as structural corruption: attempt backup restore, then surface the mismatch in `spec_health` and stderr if both are tainted. The checksum algorithm and field name are builder-determined; the convergence loop enforces that tainted state is detected.

**REQ-092e — Novel persistence (Part e).**
Undo snapshot stacks (REQ-041) persist with the Novel — they survive server restarts alongside all other Novel state tiers. The Novel JSON SHALL include a `novel_format_version` field — an integer, initially `4`, incremented when the Novel's on-disk schema changes incompatibly. On load, the server compares the stored version to the current format version. Version < current: trigger graceful migration per the existing load rules (absent-model fields receive ruleset-defined defaults; extra fields are preserved as inert data). A version-2 save SHALL keep its embedded `audit_log` and gain the default clock; only a version-1 save takes the sidecar path. A version-3 save with raw checkpoint objects SHALL load and re-encode them on the next save.

**REQ-092f — Novel persistence (Part f).**
For version 1 Novels, the server SHALL auto-migrate: if a `.holonovel-state/novels/<slug>.audit.jsonl` file exists alongside the Novel JSON, read all entries from the JSONL file, construct an `audit_log` array in the Novel, verify the hash chain end-to-end, delete the JSONL file, and set `novel_format_version` to the current version. If no JSONL file exists for a version 1 Novel, load with an empty `audit_log` array, record a `[migration-missing-audit]` audit entry, and set `novel_format_version` to the current version.

**REQ-092g — Novel persistence (Part g).**
Version > current: surface a `[WARNING] [format-future]` in `spec_health`. The Novel loads with the graceful migration rules and becomes read-only: every mutating tool call that would change Novel state, autosave, startup migration, and backup creation is refused with `[ERROR] [STATE_CONFLICT]` naming the save path and a `Backups:` line listing every sibling matching `^<escaped-primary-basename>(\.bak(\.\d+|-\d+)?)$`, in lexicographic full-filename order and joined by `, `, or `Backups: none present`; read-only tools and resources continue, bytes remain untouched, and no new backup is created. WHEN `TTRPG_NOVEL_COMPRESS` is `true`, Novel JSON and backups SHALL be gzip-compressed.

**REQ-092h1 — Novel persistence (Part h1).**
The 4 MB health warning threshold in REQ-097 applies to the on-disk compressed size. The `manage_archive (action: export)` output (REQ-096) SHALL stay uncompressed regardless of this setting — the interchange format is always uncompressed JSON or Markdown. The server SHALL record `TTRPG_NOVEL_COMPRESS` in the Novel's metadata for integrity verification on resume. A compressed Novel loaded with compression disabled SHALL produce a `[WARNING] [compression-mismatch]`; an uncompressed Novel loaded with compression enabled loads without issue.

**REQ-092h2 — Novel persistence (Part h2).**
*Acceptance criterion:* After 10 mutations, the Novel JSON on disk is non-empty and parseable; `cat novels/<slug>.json | jq .checksum` returns a non-empty string; `cat novels/<slug>.json | jq .novel_format_version` returns `4`; `cat novels/<slug>.json | jq .audit_log` returns an array with 10 entries; a version 1 Novel with a valid JSONL file auto-migrates on load; a corrupt primary file triggers backup restore. _Check:_ T77, T88, T156, T282.
**REQ-093a — Novel listing and metadata (Part a).**
`spec_health` reports available Novels on disk: slug, name, last-modified timestamp, and active flag. The `manage_novel (action: list)` tool (REQ-257) is the dedicated save-file browsing surface. The `spec_health` report is the build-health dashboard. The `manage_novel (action: info, slug?)` tool (REQ-258) returns extended metadata for a single Novel.

**REQ-093b — Novel listing and metadata (Part b).**
The list has the creation timestamp, last-modified timestamp, entity count, adventure source (module slug, "generated", or "none"), setup-completion flags, story journal entry count, session count (distinct `TTRPG_SESSION_ID` values in the audit log), and cumulative play time (earliest-to-latest audit entry timestamp range). The list also has the last-active scene anchor, current combat round if in-combat, total combat rounds played across the Novel's lifetime, and a `sessions` array. Each per-session object carries `session_id`, `entry_count`, and `timespan_start`, plus `timespan_end`, `combat_rounds`, `significant_roll_count`, and `scene_transitions`, derived from `[session-boundary]` marker intervals (REQ-237).

**REQ-093c — Novel listing and metadata (Part c).**
This metadata appears in `badge_briefing` under the `novel` section token (added to REQ-082's documented token set). `novel://current` and `novel://<slug>` resources return full metadata, including the narrative directive (REQ-081). *Acceptance criterion:* `spec_health` lists available Novels with slug, name, last-modified, and active flag; the active Novel's metadata includes session count, cumulative play time, and last-active scene anchor. _Check:_ T78, T99.
**REQ-094a — Lorebook interchange (Part a).**
The Game Master may export Novel lore to and import lorebooks from interoperable formats. Export excludes mechanical state; import modifies only the lore tier with merge, replace, and dry-run modes. Round-trip preserves lore metadata. Formats are defined in Appendix L. Player badge attempts return `[ERROR] [FORBIDDEN]`.

**REQ-094b — Lorebook interchange (Part b).**
For a complete story package that includes lore alongside entities, NPCs, scene state, countdowns, and audit history, use `manage_archive (action: export)` (REQ-096) — which embeds the lore tier within the Novel interchange format. `manage_lore (action: export)` is the lore-only interchange pathway. *Acceptance criterion:* `manage_lore (action: export)` → `manage_lore (action: import, exported_data, "replace")` → `manage_lore (action: export)` produces identical output; Player badge returns `[FORBIDDEN]`. _Check:_ T80. Merge mode adds entries whose keys are not present in the Novel's lore tier and preserves all existing entries unchanged.

**REQ-094c — Lorebook interchange (Part c).**
Duplicate keys — entries whose key matches an existing lore entry — are skipped with a count reported in the operation result. Replace mode clears the lore tier before importing, producing a lore set consisting solely of the import data. Dry-run mode reports which entries would be added, which would be skipped as duplicates, and which would be overwritten (replace only), without modifying state.
**REQ-096a — Novel interchange (Part a).**
`manage_archive (action: export, format, scope?)` (Game Master only, format `json` or `markdown`, scope defaults to `full`) exports the active Novel's state in a self-contained interchange format per Appendix Q. The `player` scope produces a player-safe bundle per REQ-096k.

**REQ-096b — Novel interchange (Part b).**
The `scope` parameter selects the payload. `full` covers all state tiers, the audit log, snapshots, and checkpoints (if `include_checkpoints=true`); `state_only` covers all tiers except the audit log and checkpoints. `lore` covers the lore tier; `world_model` rooms, things, exits, and properties; `npcs` NPCs with personality; `factions` factions with clock state; `secrets` secrets with known-by status; `relationships` relationship objects; `gm_context` pause/resume context; `notes` key-value notes; `story_journal` journal entries; `scene_history` the scene-state ledger. `player` produces a player-safe bundle: GM-only tiers are omitted and GM-only fields are redacted from shared tiers (REQ-096k).

**REQ-096c — Novel interchange (Part c).**
No dedicated `synthesis` scope — Ruleset Wisdom activation keys export as part of `full` scope in the manifest's `synthesis_activation` field; synthesis items export as the `synthesis` key in `full` scope (per Appendix Q). Each scope outputs Appendix Q schema with omitted keys for excluded tiers. Single scope per call. `manage_archive (action: import, data, mode, strict?)` (Game Master only, mode `dry-run`, `replace`, or `merge`, strict defaults to `false`) imports a previously exported Novel. `dry-run` reports what would change without side effects. `replace` replaces the active Novel's state with the import data.

**REQ-096d1 — Novel interchange (Part d1).**
On import, the server SHALL validate eight conditions. Condition (a): the import's entity IDs are unique. Condition (b): NPC references in lore trigger lists resolve to NPCs in the import (or the existing Novel for merge mode). Condition (c): faction references in `gm_context.active_threads` resolve to factions in the import. Condition (d): relationship targets resolve to entities, NPCs, or factions in the import. Condition (e): world-model exit references resolve to rooms in the import. Condition (f): countdown names are unique in the import; condition (g): clock `opposes` and `unlocks` references resolve to countdowns in the import. Condition (h): the server records adventure content referenced in `manifest.adventure_module_slugs` as missing with a warning when it is not embedded.

**REQ-096d2 — Novel interchange (Part d2).**
On import, the server SHALL additionally validate two conditions. Condition (i): the server flags Tier 2 synthesis items whose `source_url` the target server never fetched as `[stale]`. Condition (j): the server flags Tier 1 synthesis activation keys whose anchor does not resolve against the target build's current extraction as `[orphan]`.

**REQ-096e — Novel interchange (Part e).**
Tier 2 stale items and Tier 1 orphan items are imported inert (inactive). Module toggle state that references absent synthesis modules produces a warning. When `strict` is `true`, any staleness or orphan synthesis items also block the import. World-graph validation failures (REQ-198a) and vow content failures (REQ-289f) block the import in every mode. `dry-run` reports all validation failures with each item's path. In `replace` and `merge` modes, other failures surface as `[WARNING]` with enumerated items but import proceeds. For one interchange-format version, the legacy `"dm_context"` scope string is accepted and aliased to `gm_context` on import.

**REQ-096f — Novel interchange (Part f).**
When `strict` is `true`, any validation failure blocks the import. The import returns `[ERROR] [STATE_CONFLICT]` for `replace` or `merge` modes, with the failure list in the error body. The `dry-run` mode produces a failure report with `isError: false`. The `merge` mode adds entities and NPCs from the import to the active Novel, skipping duplicates by entity or NPC ID. Player badge attempts return `[ERROR] [FORBIDDEN]`. A round-trip of export, import, and export preserves `state_hash` (full scope, same format), with audit and metadata bookkeeping excluded.

**REQ-096g — Novel interchange (Part g).**
The export SHALL include a `manifest` object containing these fields. The `novel_format_version` field (defined in REQ-092) and `server_spec_version` field (CalVer from DECISIONS.md) describe the format and server. The `ruleset_hash` field stores the SHA-256 of the source ruleset. The `builder_implementation` field names the builder and version. The `adventure_module_slugs` field lists module slugs active at export time. The `adventures_embedded` field is true when adventures are embedded. The `property_groups_present` field lists populated tier names, and the `scope` field records the export scope. The `waiver_dependent_mechanics` field lists mechanic names that depend on REQ-013 waivers recorded in DECISIONS.md.

**REQ-096h — Novel interchange (Part h).**
The manifest is advisory — `manage_archive (action: import)` surfaces mismatches as warnings but does not block import. The `manage_archive (action: export)` tool SHALL embed loaded adventure module content inline in the `adventure` key when `TTRPG_EXPORT_EMBED_ADVENTURES` is `true` (default `false`). When `false`, the export's `manifest.adventure_module_slugs` field records which adventure modules were active at export time, but their content is not embedded. A `share` request embeds content regardless of that variable (REQ-096m). The import target SHALL hold those modules indexed to restore adventure content.

**REQ-096i1 — Novel interchange (Part i1).**
Adventure modules embedded inline SHALL include their prose content (all narrative sections per REQ-079) and world-model assertions (`## World` section). Embedded content carries the module's build-time content hash for integrity verification on import. The server SHALL record `TTRPG_EXPORT_EMBED_ADVENTURES` in the Novel's build fingerprint as part of the Build workflow's Advanced questions (B9 area).

**REQ-096i2 — Novel interchange (Part i2).**
*Acceptance criterion:* `manage_archive (action: export, "json")` → `manage_archive (action: import, data, "dry-run")` reports changes without side effects; `manage_archive (action: import, data, "replace")` restores the exported state; round-trip preserves `state_hash`; `manage_archive (action: export, "json", "lore")` produces a payload with only the lore tier present; `manage_archive (action: import) (data, "dry-run", strict=true)` with broken references reports all failures and blocks import; `manage_archive (action: export, "json")` includes a `manifest` object with all declared fields present. _Check:_ T100, T281.
**REQ-096j — Novel interchange (Part j).**
The `manage_archive (action: export)` JSON payload SHALL include an `integrity` object with `algorithm`, `payload_hash`, `state_hash`, `audit_hash`, and `format_version`. `state_hash` SHALL be the canonical state hash (REQ-601). The three hashes and the `hmac-sha256` signature SHALL be derived per §7.9d. When `TTRPG_EXPORT_SIGNING_KEY` is set, the object also carries the signature over the three hashes. Markdown export carries no integrity object. *Acceptance criterion:* every JSON export carries the object; the same payload hashes identically across two exports; a changed payload changes `payload_hash`; `state_hash` equals the live canonical state hash. _Check:_ T691, T694.
**REQ-096k — Novel interchange (Part k).**
The `player` scope produces a player-safe JSON bundle without mutating the Novel. It omits the GM-only property groups classified in §7.7.1, plus audit, snapshot, and checkpoint bookkeeping, and redacts GM-only fields from shared tiers (REQ-075f, REQ-234, REQ-242, REQ-265). It filters belief and perception records to player entities and clears adventure-index premise, hooks, and generated adventures. It omits `secret` memories and projects `guarded` ones without claim or affect. `replace` imports of a player bundle surface `[WARNING] [player-scope-import]`; under `strict` they return `[ERROR] [STATE_CONFLICT]`. *Acceptance criterion:* the bundle carries no GM-only tier or lore, note, or NPC mind; `merge` imports it; `replace` warns. _Check:_ T693.
**REQ-096l — Novel interchange (Part l).**
On import, the server SHALL verify `integrity` before reference validation or mutation. A missing envelope is accepted with `[WARNING] [integrity-absent]` in both modes. A hash or signature mismatch surfaces `[WARNING] [integrity-mismatch]` by default and returns `[ERROR] [STATE_CONFLICT]` when `strict` is true, with no mutation; a signed bundle imported without a configured key warns `[signature-unverified]`. `dry-run` reports integrity failures with `isError: false`. Hashes are recomputed from the parsed payload, not the raw input string. *Acceptance criterion:* a clean bundle verifies, a legacy bundle warns, and a tampered bundle refuses under `strict` without changing state. _Check:_ T691, T692.
**REQ-096m — Novel sharing (Part m).**
`manage_archive (action: export, format: json, share: true)` SHALL emit a self-contained Novel bundle for transfer between installations. The request SHALL force `full` scope, SHALL embed loaded adventure content regardless of `TTRPG_EXPORT_EMBED_ADVENTURES` (REQ-096h), and SHALL set `manifest.adventures_embedded`. A `share` request with `format: markdown` or a non-`full` scope, including `player`, SHALL return `[ERROR] [INVALID_INPUT]`. A loaded module whose `license` is outside Appendix U SHALL refuse with `[ERROR] [STATE_CONFLICT]`; a module with no license SHALL share and record `[WARNING] [license-unattributed]` in the export audit. *Acceptance criterion:* `share` embeds the adventure with the env unset; `player` scope and a non-redistributable license are refused. _Check:_ T740.
**REQ-096n — Novel interchange (Part n).**
`manage_archive (action: export, format: json, scope: full)` SHALL carry every §7.7 property group and every §7.7.0a surface whose Lifecycle column includes export, together with the audit log. *Acceptance criterion:* a full export matches the Appendix Q schema and round-trips without loss of the carried surfaces. _Check:_ T100, T691.
**REQ-097a1 — Novel health (Part a1).**
`spec_health` SHALL report the NPC count, lore entry count, audit log entry count, story journal entry count, story journal total characters (on-disk byte count), snapshot stack depth, on-disk file size in bytes, the `synthesis_gap_count`, and a `healthy` flag. A configured `TTRPG_MAX_NPCS` reached by the NPC count triggers a warning; likewise `TTRPG_MAX_LORE_ENTRIES`, `TTRPG_MAX_SNAPSHOT_DEPTH`, and a 4 MB file-size ceiling. The `synthesis_gap_count` counts activated Tier 1 keys that no longer resolve against the current build's extraction, surfaced as `[synthesis-gap]` entries per REQ-080. The `healthy` flag is false if any warning is active.

**REQ-097a2 — Novel health (Part a2).**
`spec_health` reports a sliding window of Novel file-size deltas and snapshot depth deltas over the most recent sessions (distinct `TTRPG_SESSION_ID` values in the audit log, bounded to the last 7 by default).

**REQ-097b — Novel health (Part b).**
A Novel whose growth trajectory projects an on-disk file size exceeding 4 MB within the next 3 sessions is flagged with a `[size-growth]` warning. The file-size metric reported in `spec_health` SHALL match the on-disk file size as reported by the operating system, including all serialization overhead (encoding, checksum field, whitespace formatting). A file reported at size S bytes in `spec_health` whose on-disk size differs by more than the Appendix O on-disk size-mismatch tolerance is a `[size-mismatch]` warning — indicating a durability or serialization defect. The growth trajectory SHALL use the on-disk size, not the in-memory representation size.

**REQ-097c — Novel health (Part c).**
Health metrics are badge-filtered: Player sees entity-level health only; GM sees all. *Acceptance criterion:* When NPC count approaches `TTRPG_MAX_NPCS`, `spec_health` reports a warning and `healthy` is false; a Novel at 3.9 MB with growth trajectory projects a `[size-growth]` warning. _Check:_ T101, T160.
**REQ-131a — Novel initialization order (Part a).**
When the server creates or resumes a Novel from disk, its property groups SHALL initialize such that cross-group dependencies resolve before dependents load (see §7.7.1).

**REQ-131b — Novel initialization order (Part b).**
Synthesis activation keys (`synthesis_activated`, REQ-080) SHALL be loaded before synthesis state resolution, so that Tier 1 key resolution against current build output determines which synthesis items are active before any synthesis surfaces are computed. Combat state, pending workflows, remaining synthesis state, and audit log entries SHALL be restored after all property groups. An out-of-order initialization that produces observable differences in `badge_briefing` content, resource URI output, or tool behavior between two invocations of the same Novel against the same builder is a convergence finding.

**REQ-131c — Novel initialization order (Part c).**
The builder records the initialization order in DECISIONS.md (4). *Acceptance criterion:* Create a Novel with an adventure, an NPC referencing an adventure template, a lore entry mentioning the NPC, and a countdown with `on_scene_transition`. Restart. Assert `badge_briefing` surfaces adventure content, then the NPC (with template stats), then the triggered lore entry, then the countdown — in dependency order. The order IS stable across 3 restarts. _Check:_ T145.
**REQ-238a — Backup rotation (Part a).**
The server SHALL retain the last N backups of each Novel, configured via `TTRPG_NOVEL_BACKUP_COUNT` (minimum 1). Backups are named `<slug>.json.bak.1` through `<slug>.json.bak.N`. On each write (REQ-092), the prior primary becomes the most recent backup and the oldest backup is discarded. On load, if the primary file is corrupt (structural JSON error or checksum mismatch per REQ-092), the server attempts backup restore from `.bak.1` through `.bak.N`. The first parseable backup with a valid checksum wins, and a `[restored-from-backup]` audit entry records the backup index used.

**REQ-238b — Backup rotation (Part b).**
If no backup is parseable, the server follows the existing recovery path (stderr + `[corrupted-novel]` in `spec_health`). `manage_novel (action: end)` moves all backup files to `.trash/` alongside the primary. Setting `TTRPG_NOVEL_BACKUP_COUNT=1` retains only the immediate previous backup. *Acceptance criterion:* After 10 mutations with `TTRPG_NOVEL_BACKUP_COUNT=3`, three rotated backup files exist; corrupting the primary and `.bak.1` triggers restore from `.bak.2`; `manage_novel (action: end)` removes all backups. _Check:_ T276.
**REQ-240a — Clone Novel (Part a).**
The server SHALL provide a `manage_archive (action: clone, source_slug, new_name, trim_audit_sessions?)` tool (callable with the Editor badge or Game Master badge). The tool creates an independent copy of the source Novel as a new Novel in the Novel store. Every §7.7 property group, and every §7.7.0a surface whose Lifecycle column includes clone, SHALL be copied, together with the audit log, undo snapshots, checkpoints (if present, REQ-241), and metadata. Roster references are preserved — cloned entities point to the same roster IDs.

**REQ-240b — Clone Novel (Part b).**
The cloned Novel's `created_at` timestamp SHALL be the clone time; the clone is not activated — the process's active Novel is unchanged. Returns `[STATE_CONFLICT]` if the target slug already exists. The optional `trim_audit_sessions` parameter (configurable, default null = full copy) strips audit entries older than N sessions from the clone, keeping only the most recent N sessions' entries (session boundaries determined by `[session-boundary]` markers per REQ-237). A new `clone` audit entry SHALL be recorded in both the source and cloned Novel.

**REQ-240c — Clone Novel (Part c).**
Player badge attempts return `[ERROR] [FORBIDDEN]`. *Acceptance criterion:* `manage_archive (action: clone, "my-novel", "my-novel-fork")` creates an independent copy; mutating the clone does not affect the source; `spec_health` lists both Novels; `manage_archive (action: clone, "my-novel", "my-novel-fork")` a second time returns `[STATE_CONFLICT]`; `manage_archive (action: clone, "my-novel", "trimmed", trim_audit_ sessions=2)` clones with only the 2 most recent sessions' audit entries. _Check:_ T278.
**REQ-334a — Novel archive (Part a).**
THE server SHALL provide an `manage_archive (action: archive, slug)` tool — Game Master only, and the Novel SHALL NOT be the process's active Novel. The tool marks the Novel as archived: the server moves the Novel file from `<DATA_DIR>/novels/<slug>.json` to `<DATA_DIR>/archive/<slug>.json`, along with its backup files. The active badge is deactivated; the Novel is no longer active. IF the Novel is the process's active Novel, THE system SHALL return `[STATE_CONFLICT]`. Archived Novels SHALL be read-only — all mutating tools SHALL return `[STATE_CONFLICT]` with corrective action directing the caller to `manage_archive (action: unarchive)`.

**REQ-334b — Novel archive (Part b).**
Archive is distinct from trash (REQ-117): archived Novels are long-term reference files, never auto-deleted. `manage_novel (action: list)` SHALL accept an optional `filter` parameter with values `active` (default, excludes archived and trashed), `archived` (archived-only), or `all`. The `manage_archive (action: unarchive, slug)` tool SHALL restore an archived Novel to active status at `<DATA_DIR>/novels/<slug>.json` with full state preserved. The restore covers every §7.7 property group, and every §7.7.0a surface whose Lifecycle column includes archive, together with metadata. Player badge returns `[FORBIDDEN]`. Archived Novels SHALL surface in `spec_health` under an `archived_novels` key with slug and archive timestamp.

**REQ-334c — Novel archive (Part c).**
Codex entries captured from an archived Novel via `manage_codex (action: capture)` SHALL preserve their `source_novel` field — the archived Novel remains the provenance reference. *Acceptance criterion:* `manage_archive (action: archive, "my-novel")` moves the file to `<DATA_DIR>/archive/my-novel.json`; `manage_novel (action: list)` excludes it; `manage_novel (action: list, filter="archived")` includes it with archive timestamp; `manage_novel (action: resume, "my-novel")` returns `[STATE_CONFLICT]`; `manage_archive (action: unarchive, "my-novel")` restores the Novel to active state with all property groups intact. `spec_health.archived_novels` lists the archived slug.

**REQ-334d — Novel archive (Part d).**
Player badge returns `[FORBIDDEN]`. _Check:_ T381.

**REQ-565 — Bundled starter Novel.**
A fresh install SHALL include a bundled ruleset-free starter Novel, `torre-nosferatu`, seeded into `<DATA_DIR>/novels/` at startup. Seeding SHALL run before Novel hydration, write the packaged artifact atomically, and never fail startup. The server SHALL seed only once per data directory, recorded by a sentinel at `<DATA_DIR>/starter-seeded.json`, so a deleted starter is not re-created. The seeded Novel SHALL load and be playable through `run_command (action: execute)` with no ruleset. Setting `TTRPG_STARTER_NOVEL` to `off` SHALL disable seeding; the variable otherwise names the starter slug. *Acceptance criterion:* a fresh data directory lists and resumes the starter; deleting it does not re-seed on the next start; `TTRPG_STARTER_NOVEL=off` seeds nothing. _Check:_ T658.

**REQ-566 — Starter freshness and provenance.**
The bundled starter artifact SHALL be produced by a build tool that stamps it with the server's current data-format fingerprint, and SHALL ship inside the server package. A gate SHALL re-emit the artifact from its source and fail when the committed artifact's content or data-format fingerprint drifts, ignoring the release version and checksum. `spec_health` SHALL report the starter slug, whether it was seeded or skipped, and the skip reason. *Acceptance criterion:* editing the committed artifact without re-running the build tool fails the gate; `spec_health` reports the seed outcome. _Check:_ T659.

**REQ-613 — Portable data directory.**
The default data directory SHALL resolve to the per-operating-system user-data location — `$XDG_DATA_HOME/holonovel` or `~/.local/share/holonovel`, `~/Library/Application Support/holonovel`, or `%LOCALAPPDATA%\holonovel` — and SHALL NOT create a new state directory inside the install directory. `TTRPG_DATA_DIR` SHALL take precedence. When a legacy `<install>/.holonovel-state` already exists, the server SHALL keep using it and report the legacy path rather than migrating or deleting it. The directory SHALL be created with owner-only permissions when absent. *Acceptance criterion:* a fresh install under a temporary package directory writes no state beneath the package, an explicit `TTRPG_DATA_DIR` wins, and an existing legacy directory is preserved and used. _Check:_ T731.

**REQ-614 — Published package integrity.**
The published server package SHALL contain every artifact the server reads at runtime — the embedded specification, surface registry, disambiguation record, starter Novel, launcher, and compiled entry points — and SHALL NOT contain build-only inputs. A gate SHALL pack the artifact, verify its file list, install it in isolation, and exercise an MCP handshake asserting the specification resource, recorded tool surface, starter seeding, and that no user data is written under the install directory. Publication SHALL be gated on that check. *Acceptance criterion:* a package missing the specification or a runtime record fails the gate naming the missing file; a conformant package passes and its `spec://build` resource returns the shipped text. _Check:_ T732.

### 5.10 World-Model Layer

The server SHALL incorporate a world-model layer — a subsystem that models rooms,
things, exits, containment, kinds, and properties as typed objects with mechanical
contracts. The layer extends every Novel's state model with a spatial world model,
parser command dispatch tools, and world-model CRUD tools. The world model is the
**spatial foundation** for scene composition — when populated, it defines what is
physically possible in the story. The ruleset resolves what succeeds within those
constraints. Narrative frames the result.

Conflict-resolution order reflects this relationship:

1. **World constraints** — spatial reality. Walls are solid; doors block passage;
   darkness conceals. The world model defines default physical constraints. These
   are the medium the story operates within, not an optional module.

2. **Ruleset overrides of world constraints** — explicit mechanics that suspend a
   specific world constraint (Knock opens locked doors, Ethereal Jaunt passes
   through solid objects, darkvision sees in darkness). Overrides require an
   explicit named mechanic — the ruleset cannot silently contradict world-model
   state. Override discovery (§5.2 REQ-324) and the constraint override catalog
   (REQ-325) govern registration and lookup.

3. **Ruleset resolution** — for actions that are possible (within constraints or
   after override), the ruleset determines success, failure, or effect. Dice,
   conditions, spells — these resolve mechanical outcomes without affecting
   world-model spatial state unless a mechanic explicitly does so.

4. **Narrative framing** — meaning, tone, story continuity. Framing respects
   both world constraints and ruleset outcomes; it never contradicts either.

Parser commands are an **AI-narrator resolution engine** — they resolve spatial
intent silently when the player describes actions in natural language. Parser verb
names are never exposed to the Player badge. The Game Master may inspect the
world-model directly through the parser command tool.
_Check:_ T237.

**World surface prominence.** REQ-309 defines a `TTRPG_WORLD_PROMINENCE`
configuration with three levels controlling the default surface emphasis of
world-model and narrative infrastructure tools across help categories,
`badge_briefing` composition, and `run_command (action: suggest)` intent mapping. Parser
commands are a Game-Master tool — the Player badge never sees parser verb names
or the `run_command` tool. At every prominence level, the AI narrator resolves
player spatial intent through `run_command (action: resolve)` (REQ-323) without exposing parser
mechanics. At the
`secondary` level: In TTRPG builds, the parser `run_command` SHALL be
the sole world-model tool visible in the primary help surface (under "World
Inspection", Game Master only) — and only when
a world model is populated. All other World tools (`manage_world (action: create_room)`, `manage_world (action: remove_room)`,
`manage_world (action: create_thing)`, `manage_world (action: remove_thing)`, `manage_world (action: create_exit)`, `manage_world (action: remove_exit)`, `manage_world (action: convert)`)
SHALL be placed in a secondary "World (Setup)" category at the bottom of the
help task map. In ruleset-free builds, the same rule applies — the freeform
narrative tools (Narrative) are the primary surface; World serves as optional
spatial scaffolding in the secondary category.

This backgrounding principle extends to all narrative infrastructure tools that are
not part of the TTRPG rules engine: vows (REQ-289), oracles (REQ-291), genre declaration
(REQ-294), knowledge-graph resources (REQ-296), and any future narrative tools. These
tools follow the Holonovel design philosophy in both directions:

**When you are not using them, they are invisible.** Narrative tools that render briefing
sections (vows, narrative threads, knowledge state) render their sections only when data
is non-empty. Empty state renders a compact empty-state marker. Narrative tools invoked on
demand (oracle, graph://novel, manage_adventure (action: list)) SHALL have no briefing presence — they
are callable by the GM but do not push content into the briefing unprompted. Advisory
constraints (genre) render as a single line in the `novel` briefing section when set;
absent when unset.

**When you call on them, they are as helpful as anything else on the server.** Every
narrative tool inherits the full Holonovel UX contract: `[INVALID_INPUT]` with enumerated
valid options; `help("<tool_name>")` returns usage examples, parameter contracts, and
common workflows; `run_command (action: suggest, "<intent>")` maps player intent to narrative tools;
`[NOT_FOUND]` with nearest-match suggestions; `[STATE_CONFLICT]` with corrective action.

The acid test: when a new GM opens `badge_briefing` on a fresh Novel with no narrative
tools populated, the briefing SHALL look the same as it did before the tools were added.
When that same GM types `help("manage_vow (action: set)")`, the server SHALL respond with the same level
of helpfulness as `help("manage_countdown (action: set)")`.

**REQ-195a — World-model state tier (Part a).**
Every Novel SHALL carry a world-model state tier. The tier SHALL hold four things. Rooms are named locations with descriptions and exits. Things are named objects with descriptions, containment, and portability classification. Exits are directional connections between rooms with associated door and openable/lockable state. Properties are either/or attributes on world-model objects: open/closed, locked/unlocked, fixed/portable, and lit/dark. The tier SHALL be snapshot-able, audit-logged, and persistent with the Novel per REQ-088 and REQ-092.

**REQ-195b — World-model state tier (Part b).**
World-model properties couple with other Holodeck surfaces per the coupling architecture (§7.7.1a — coupling rows citing P3, P13, P34, P38–P42). A Novel whose world-model tier is empty (no rooms declared) SHALL report an empty world model — the TTRPG layer does not depend on world-model population. _Check:_ T238.
**REQ-196a — Parser command dispatch (Part a).**
THE parser command system SHALL accept natural-language text and resolve it against the world model's current state; the `run_command` tool resolves player spatial intent for the AI narrator. On a ruleset-bound Novel navigation and mutation SHALL be Game Master only: a Player-badge call for either returns `[ERROR] [FORBIDDEN]`, while the read-only commands of REQ-309h (`look`, `examine`/`search`, `inventory`) SHALL succeed. On a ruleset-free Novel the parser SHALL accept the `player`, `game_master`, and `observer` badges; the observer is read-only. *Acceptance criterion:* a ruleset-bound Player resolves `look` and is refused `go north`; a ruleset-free Player resolves both; an observer resolves `look` and is refused `go north`. _Check:_ T239, T643.

**REQ-196b — Parser command dispatch (Part b).**
The tool's `tools/list` description SHALL state "AI-narrator tool — resolves spatial intent internally." Recognized commands SHALL include navigation, inspection, object interaction, inventory listing, and wait. Navigation covers walk, move, or go directions. Inspection covers examining named objects and looking at the current room. Object interaction covers taking portable things, dropping carried things, and opening or closing openable objects. Navigation SHALL resolve exit directions and check door state — a closed door blocks passage.

**REQ-196c — Parser command dispatch (Part c).**
Object interaction SHALL respect portability and containment. Taking a fixed object returns a rule-violation, and taking an object inside a closed container returns a rule-violation. An unrecognized command SHALL return a not-implemented result naming the command verb and the three nearest-matching valid commands from the parser catalog, ordered by edit distance; on a ruleset-bound Novel a Player-badge call is refused by the badge gate (REQ-309b) before parsing. The response pattern is `[UNIMPLEMENTED] Unknown verb '<verb>'.

**REQ-196d — Parser command dispatch (Part d).**
Valid commands include: <nearest-1>, <nearest-2>, <nearest-3>.` `run_command (action: execute, "help")` SHALL enumerate every available command verb with its category (navigation, inspection, object interaction, inventory, wait) and a one-line description. `run_command (action: execute)` with `"what can I do?"`, `"commands"`, or `"verbs"` SHALL produce the same output as with `"help"`. When the world-model tier is empty (no rooms), the help enumeration SHALL still list verbs — the server knows the base vocabulary even without a populated world.

**REQ-196e — Parser command dispatch (Part e).**
An ambiguous object reference SHALL return a disambiguation prompt listing all matching objects by name and location, ending with a question: "Which <object type>?" The response pattern is: `[OK] Which <object_type>?` followed by a numbered list of matches with locations (e.g., "1. The stone altar (in the Crypt)\n2. The wooden altar (in the Chapel)"). The numbered format replaces the previous behavior of returning all matches as a flat list — it enables the caller to respond with a specific match.

**REQ-196f — Parser command dispatch (Part f).**
When the world-model tier is empty (no rooms), all parser commands SHALL return a not-implemented result directing the user to populate the world model via an adventure module or CRUD tools. _Check:_ T239.

**REQ-196g — Command outcome fidelity.**
A parser command that asserts a persistent world-state change SHALL commit that change and record it in the audit log before the response is emitted; a change that cannot be applied refuses, naming the obstacle, and an internal target that vanished mid-call is a state conflict. The response prefix, the audit entry, and the committed state SHALL agree for every success that asserts a change to a thing's location, containment, a door's open or locked state, the actor's inventory, or a worn item. *Acceptance criterion:* a move through an open door, a put into an open container, a drop by partial name, and a close of a carried container all change the state they name and leave an audit entry; an obstacle returns `[WARNING]` or `[ERROR]` with the state unchanged. _Check:_ T799.
**REQ-196h — State-claim fidelity across tool surfaces.**
A tool action asserting a persistent change SHALL commit that change and record its audit entry before the response is emitted, and a refused action SHALL leave every store unchanged. Every tool action SHALL declare a claim class of `novel`, `server`, `session`, or `none`, and `manage_diagnostics (action: health)` SHALL report the declared counts. The parser contract (REQ-196g), base capabilities, narrative transitions, intent verbs, turn recording, and package creation SHALL each satisfy this rule. *Acceptance criterion:* a scene set refused for an invalid scene type leaves the description, history, location, and appearances unchanged after the next save, and a successful scene set persists every named panel before the reply. _Check:_ T802.
**REQ-196i — Parser command dispatch (Part i).**
A verb declared by the active Novel's ruleset and admitted by REQ-222 SHALL be recognised by the parser and SHALL execute its declared effect per REQ-222g. A verb the active Novel's ruleset does not declare SHALL NOT execute. *Acceptance criterion:* on a Novel bound to a package declaring `sneak`, `run_command (action: execute, "sneak north")` moves the entity and records the audit entry; on a Novel bound elsewhere the same command answers the unknown-verb result. *Check:* T806.
**REQ-283a — Verb coverage tiers (Part a).**
The parser command catalog SHALL classify every registered command verb into one of three coverage tiers. The `core` tier is the base vocabulary (go, look, examine, take, drop, inventory, wait) — always present. The `standard` tier comprises IF-community baseline verbs (open, close, lock, unlock, push, pull, search, read, listen, smell, sit, stand, wear, remove, eat, drink, light, extinguish, climb, jump, enter, exit, put, insert), available when the world model contains objects supporting the corresponding property.

**REQ-283b — Verb coverage tiers (Part b).**
The `extended` tier includes ruleset-derived verbs discovered via REQ-222. `run_command (action: execute, "help")` SHALL group commands by tier; `run_command (action: execute, "verbs")` SHALL report tiered coverage with per-tier counts; `world://kinds` SHALL report per-tier verb lists; `spec_health` SHALL include `parser_verb_coverage` with per-tier counts.

**REQ-283c — Verb coverage tiers (Part c).**
The tier classification is advisory — it signals parser completeness, not mechanical enforcement. *Acceptance criterion:* A populated world model with openable doors, readable books, and wearable items reports `core` tier verbs (7), `standard` tier verbs (12+ depending on world-model supports), and `extended` tier verbs per REQ-222. A ruleset with no additional verbs reports 0 `extended`. A world model with no openable objects reports the `open` and `close` verbs as registered but unavailable (annotated in the verb list). _Check:_ T333.
**REQ-283d — Verb coverage tiers (Part d).**
Every state-claiming verb in the Appendix W.5.3 fixture declaration SHALL be listed in the W.5.3 disposition table and SHALL carry a disposition row: `agreement` with a W.5.2 row for that verb, or `exception` with a reason. The table and the fixture declaration SHALL be the same set, and the check SHALL fail on a missing row, an extra row, an empty table, an `agreement` row without a W.5.2 row, or an `exception` row without a reason. The extended tier's `available` records executability, not world support. *Acceptance criterion:* a fixture declaring one claiming verb and a table with one `agreement` row naming its W.5.2 row passes; removing the W.5.2 row fails. *Check:* T807.
**REQ-284a — Implicit action hints (Part a).**
WHEN a parser command fails because the world does not meet a precondition, THE response SHALL include a hint naming the required action and object when that object exists and is reachable in the world model. The preconditions cover a locked container before unlocking, a closed door before opening, and an object in darkness. Reachable means: the object lies in the current room, in the player's inventory, or in an open container in either.

**REQ-284b — Implicit action hints (Part b).**
The hint SHALL be appended to the rule-violation message as a separate line: `Hint: You need the <object name> (<location>) first.` Examples: `run_command (action: execute, "open chest")` with the chest locked and the iron key carried → `[RULE_VIOLATION] The chest is locked. Hint: You need the iron key (inventory) first.` `run_command (action: execute, "open chest")` when the chest's key is absent from the world model → `[RULE_VIOLATION] The chest is locked.` (no hint — no reachable key exists). The hint contract SHALL extend to the following precondition failures for new kinds, following the same reachability rules.

**REQ-284c — Implicit action hints (Part c).**
When a readable thing is inside a closed container in the room, the hint SHALL state the thing is inside the container — open it first. When a vehicle or climbable is in an adjacent room visible through an open exit, the hint SHALL name the room and direction. When targeting a switched-off device in a dark room, no hint is produced — switching the device is the solution.

**REQ-284d — Implicit action hints (Part d).**
When reading requires unworn wearable equipment, no hint is produced — the parser returns a `[RULE_VIOLATION]` listing the missing equipment type. *Acceptance criterion:* Create a world model with a locked chest and an iron key in the room. `run_command (action: execute, "open chest")` returns `[RULE_VIOLATION]` with a hint naming the iron key and its location. Remove the key from the world model — `run_command (action: execute, "open chest")` returns `[RULE_VIOLATION]` with no hint.

**REQ-284e — Implicit action hints (Part e).**
A readable inscription inside a closed glass jar produces "Hint: The inscription is inside the glass jar — open it first." A vehicle in an adjacent room produces the direction-bearing hint. A switched-off lantern produces no hint. _Check:_ T354.

**REQ-284f — Implicit action hints (Part f).**
A lockable world-model thing MAY bind a key by name, through the `manage_world` create_thing or update_thing actions or the convert-source assertion `Its key is <thing>.` which binds the thing declared immediately before the assertion. When a thing has a bound key, a `run_command (action: execute, "unlock ...")` or `run_command (action: execute, "lock ...")` SHALL require that key to be carried; if it is not carried, the response is a `[WARNING]` naming the locked thing, with the REQ-284a hint when the bound key is reachable in the room and without a hint otherwise. A lockable thing with no bound key SHALL remain freely unlockable and lockable. _Check:_ T553.
**REQ-316a — Device kind (Part a).**
THE world-model layer SHALL define a `device` kind extending `thing`. A device SHALL carry `switchable` (can be turned on or off) and `switched_on` (current state) properties. A device that is both `lit` and `switched_on` SHALL provide light; a device that is `switched_off` SHALL be dark regardless of the `lit` property. A device is portable by default. `run_command (action: execute, "switch on <device>")` SHALL set `switched_on` to true; `run_command (action: execute, "switch off <device>")` SHALL set it to false. Switching a non-switchable thing SHALL return `[RULE_VIOLATION]`.

**REQ-316b — Device kind (Part b).**
The `switch on` and `switch off` commands SHALL be registered in the parser command catalog under the `object_interaction` category, standard tier. The `manage_world (action: convert)` tool SHALL recognize the "It is switchable." assertion. The tool SHALL also recognize the "It is switched on." assertion. _Check:_ T361.
**REQ-317a — Vehicle kind (Part a).**
THE world-model layer SHALL define a `vehicle` kind extending `thing`. A vehicle SHALL carry `enterable: true` by default and `capacity` (maximum passengers, integer). A vehicle is `fixed` by default — it cannot be taken. When a player enters a vehicle via `run_command (action: execute, "enter <vehicle>")`, the player's current room SHALL become a virtual interior room derived from the vehicle's description. The vehicle interior SHALL have an `out` exit that returns the player to the room where the vehicle is parked.

**REQ-317b — Vehicle kind (Part b).**
While the player is aboard, `run_command (action: execute, "look")` SHALL show the interior description and list visible exits — the room the vehicle is parked in SHALL be visible as an `out` exit. Navigation commands (`go north`, `go south`, etc.) while aboard SHALL move the vehicle and all its contents (passengers and items) through the world-model exit graph — movement SHALL resolve against the room the vehicle occupies, not the vehicle interior. A vehicle SHALL persist at its last location when unoccupied.

**REQ-317c — Vehicle kind (Part c).**
A vehicle reaching capacity SHALL reject additional passengers with `[RULE_VIOLATION]`. `run_command (action: execute, "exit")` and `run_command (action: execute, "get out")` SHALL return the player to the room containing the vehicle. Vehicle interior rooms SHALL NOT appear in `world://map` independently — they are child objects of the vehicle, not world-graph nodes. The kind declaration "A raft is a vehicle. 'Description.' It is in the Lake." SHALL be recognized by `manage_world (action: convert)`.

**REQ-317d — Vehicle kind (Part d).**
WHEN a player enters a vehicle via `run_command (action: execute, "enter <vehicle>")`, the server SHALL record a `[vehicle-entry]` story journal entry of type `moment` with the context `entered <vehicle>` and the vehicle's interior description. WHEN the player exits the vehicle, a `[vehicle-exit]` entry SHALL record the room returned to. The vehicle entries SHALL appear in `manage_context (action: recap)` scene transitions and SHALL be surfaced in `badge_briefing` narrative context when present. The vehicle entries couple vehicle traversal into the narrative surface without affecting scene state — the GM's `manage_scene (action: set)` remains authoritative. _Check:_ T362.
**REQ-318a — Extended property contracts (Part a).**
THE world-model layer SHALL extend the `thing` type with properties enabling parser commands, each defaulting to false. The `switchable` property enables `switch on` and `switch off`, and `switched_on` records current switch state. The `wearable` property enables `wear` and `remove`, and `readable` enables `read`, with `read_text` providing revealed text and defaulting to null. The `edible` property enables `eat`, removing the thing from inventory. The `drinkable` property enables `drink`, and `enterable` enables `enter` for containers or vehicles. The `climbable` property enables `climb`. The `transparent` property makes contents visible when closed. The `noise` and `scent` properties hold optional cue text (default null) that `listen` and `smell` report.

**REQ-318b — Extended property contracts (Part b).**
`manage_world (action: convert)` SHALL recognize property assertions for each boolean
property. The assertion pattern is "It is <property>." with the property name spelled in words, such as "It is switched on.". The seven boolean properties are `wearable`, `readable`, and `edible`, plus `transparent`, `switched_on`, and `enterable`, plus `climbable`.
The `read_text` property SHALL be settable via the assertion "The inscription
on the altar reads 'Beware the serpent.'" — the `manage_world (action: convert)` tool SHALL extract
the quoted text and assign it to `read_text` of the named thing. The `noise` and
`scent` properties SHALL be settable via `<Name> has a noise of "...".` and
`<Name> has a scent of "...".` respectively.
_Check:_ T363.

**REQ-319a — Extended parser command vocabulary (Part a).**
THE parser SHALL recognize the following additional commands, each registered as `standard` tier (REQ-283) and resolving against world-model property contracts defined in REQ-316 through REQ-318. When a target lacks the required property, the command SHALL return `[ERROR] [RULE_VIOLATION]` naming the missing property.

**REQ-319b — Extended parser command vocabulary (Part b).**
Object interaction commands: `wear` (target must be wearable and in inventory, sets `worn_by`), `remove` (clears `worn_by`), `eat` (target must be edible, removed from inventory), and `drink` (target must be drinkable). Also: `push`/`pull` (movable things), `insert` (put in, synonym for `put in`), `light`/`extinguish` (light sources), and `switch on`/`switch off` (switchable targets). Inspection commands: `read` (returns `read_text` or description), `listen` (modeled `noise` cues from the room and one open exit; a closed door suppresses the adjacent cue), `smell` (modeled `scent` cues from the room and inventory; a closed container suppresses its contents), and `touch` (tactile properties). Neither `listen` nor `smell` invents a cue; with none modeled each SHALL return a neutral `[OK]`.

**REQ-319c — Extended parser command vocabulary (Part c).**
Navigation commands: `climb` (climbable targets with associated exits), `enter` (enterable containers or vehicles), and `exit`/`get out` (returns to parent room). Also `sit` (supporters, records sitting) and `stand` (ceases sitting). Meta commands: `again`/`g` (repeats the last command, session-local) and `it`/`them`/`all` (pronoun disambiguation). The `manage_world (action: convert)` tool SHALL associate directional exit adjacency by linking a climbable thing with the exit in the same direction: when "A rope ladder is in the Entrance Chamber.

**REQ-319d — Extended parser command vocabulary (Part d).**
The source places "It is climbable." before "Up of the Entrance Chamber is the Rookery.". In that case, the server SHALL register the rope ladder as the door for the `up` exit — `run_command (action: execute, "climb rope ladder")` SHALL resolve to `go up` through that exit. _Check:_ T364.
**REQ-320a — Narrative-intent parser verbs (Part a).**
THE parser SHALL recognize commands that route narrative intent to the Game Master rather than resolving mechanically. The narrative-intent commands SHALL be registered under a new `narrative` parser category and SHALL be standard tier. They SHALL produce `[OK]` with a description of the expressed intent and SHALL NOT simulate conversation or adjudicate outcomes. The intent SHALL be surfaced in `badge_briefing` under a Player Intent section.

**REQ-320b — Narrative-intent parser verbs (Part b).**
The `ask` and `tell` commands resolve an NPC by name in the current room and record the topic intent; `give` transfers a thing from inventory to the NPC; `show` records intent without transferring; `throw` moves a thing to the target's room without equipping it. NPC resolution SHALL match by name substring against NPCs whose location matches the current room.

**REQ-320c — Narrative-intent parser verbs (Part c).**
When no NPC matches in the current room, the command SHALL still record the intent with a `[WARNING]` marker — the player may be calling through a door or across a chasm. The `run_command (action: execute, "help")` tool SHALL list narrative verbs under their own category with a note that the Game Master determines outcomes. _Check:_ T365.
**REQ-197a — Room description generation (Part a).**
WHEN the player enters a room or issues a look command THE system SHALL return the room's name, its verbatim description, and visible things with containment chains expressed in a standard format. The description SHALL be drawn from the source text — no generative prose is appended. Exit directions SHALL appear in status-line context, not in the room-description body. The system SHALL support three description modes settable via `run_command (action: execute, "brief")`, `run_command (action: execute, "verbose")`, and `run_command (action: execute, "normal")` (default).

**REQ-197b — Room description generation (Part b).**
In `brief` mode, `run_command (action: execute, "look")` returns only the room name and exit directions — the server suppresses the verbatim description and visible things. In `verbose` mode, every room entry prints the full verbatim description regardless of whether the player has seen the room before. `normal` mode prints the full description on first entry only; subsequent entries into seen rooms return the name and exits.

**REQ-197c — Room description generation (Part c).**
The mode persists for the session — the session discards it on connection close. `run_command (action: execute, "brief")` and `run_command (action: execute, "verbose")` are always recognized verbs, even when the world-model tier is empty. `spec_health` SHALL report the current description mode. The `manage_character (action: signal)` interface SHALL accept a `detail` signal with three values. The `terse` value gives room name and exits only, with minimal combat feedback (participant name and result, no full roll transparency). The `normal` value gives balanced output. The `rich` value gives full descriptions, complete roll transparency, and lore trigger notifications.

**REQ-197d — Room description generation (Part d).**
Setting `detail=terse` SHALL override both the room description mode and combat verbosity — all tool output follows the selected detail level. The detail signal is session-scoped (discarded on connection close) and visible in `badge_briefing` as a Player-Detail line. _Check:_ T240.
**REQ-198 — World-model CRUD.** THE system SHALL provide tools to create
and delete world-model object types: rooms, things, and exits.
`manage_world (action: list|get)` SHALL enumerate objects or return one by id;
reads are Game Master/Editor only. Every mutation SHALL be snapshot-able,
audit-logged, and Game Master only. Creating a room SHALL accept a name and
optional description; a thing SHALL accept a name, description, optional
containment, and fixed/openable/lockable properties. Creating an exit SHALL
accept a direction and two room names; the reverse exit SHALL be implicit
unless `one_way` is true, which records the direction in the source room's
`oneWayExits` and omits the reverse; imports MAY carry `oneWayExits`. Deleting
a room SHALL remove all contained things and connected exits.
_Check:_ T241, T820.

**REQ-198a — World-graph validation.** The server SHALL validate the room
graph on exit mutation, room update or removal, `manage_world (action:
convert)`, generated-world apply, adventure load, and import. It SHALL refuse
unresolved exit targets, unreachable rooms, and non-reciprocal exits unless
the source room's `oneWayExits` lists that direction. Explicit one-way
annotation and imported `oneWayExits` SHALL pass validation. Standalone
`create_room` SHALL skip validation so multi-room worlds can be built
incrementally. A mutation to an already-persisted malformed Novel SHALL pass
only when the resulting finding set is a strict subset of the prior set.
Persisted Novels SHALL load unchanged and report findings as warnings through
`manage_diagnostics (action: health)`. _Check:_ T820.

**REQ-199 — Property state tracking.** THE system SHALL track either/or
properties on world-model objects. Openable objects (containers, doors)
SHALL have open/closed state. Lockable objects SHALL have locked/unlocked
state in addition to open/closed state. A closed container SHALL block
access to its contents — examining, taking, or interacting with contents
requires opening the container first. A closed door SHALL block passage
in both directions. Property mutations (open, close, lock, unlock) SHALL
be snapshot-able and audit-logged. _Check:_ T242.

**REQ-200 — Kind mechanical contracts.** The world-model layer SHALL define
mechanical contracts for the kinds provided by the `holonovel` package (B10) and
surfaced at `world://kinds`. Containers hold contents; closed ones
block access. Supporters carry visible, reachable surface things and are fixed by
default; doors connect two rooms, and a closed door blocks passage. Persons stay
visible and examinable in rooms. Backdrops stay visible across a region's rooms;
regions name room groups. Every thing is `portable` (may be taken) or `fixed`
(may not be taken); containers and unclassified things are portable by default.
Taking a fixed thing SHALL return a rule-violation. Object-interaction verbs SHALL
resolve only reachable things (room, open container/supporter, or inventory),
matching the writer's scope. _Check:_ T243.

**REQ-201 — Hybrid source conversion.** THE system SHALL provide a
`manage_world (action: convert)` tool that parses hybrid source text — declarative world-model
assertions interleaved with TTRPG annotations — into a linked world model +
TTRPG state. The tool operates only under the Game Master badge on an empty
Novel. Unrecognized assertion patterns SHALL produce not-implemented warnings
but SHALL NOT block recognized assertions.
_Check:_ T244.

**REQ-431a — Procedural world generation (Part a).**
The server SHALL provide `manage_world (action: generate, seed?, options?)` — Game Master only — building a world-model scaffold from the ruleset's generation tables (REQ-213) and kind contracts (REQ-200). The tool SHALL produce rooms, things, exits, and properties as declarative assertions (Appendix K) in one atomic batch, submitted as a workflow decision (REQ-042) with `apply` and `discard` options. The draw sequence SHALL use the deterministic PRNG (REQ-050); the same seed with the same tables SHALL produce the same world across restarts.

**REQ-431b — Procedural world generation (Part b).**
`manage_world (action: generate)` SHALL NOT fabricate mechanics — it instantiates only what generation tables and kind contracts define. A ruleset registering no generation tables SHALL return the content-absent message per REQ-214. Ruleset-free builds SHALL register the tool with an empty domain and return the same message. Player badge calls SHALL return `[FORBIDDEN]`.

**REQ-431c — Procedural world generation (Part c).**
The tool SHALL bound output by a configurable room cap (`TTRPG_WORLD_GEN_MAX_ROOMS`, default 20). Generated worlds SHALL respect world-model validation — exits reference generated rooms only; containment follows kind contracts.
*Acceptance criterion:* `manage_world (action: generate, seed="42")` on a table-bearing ruleset produces a batch under the cap offered as a decision; applying creates the rooms; the same seed reproduces them; a table-less ruleset returns the content-absent message. _Check:_ T515.

**REQ-431d — Procedural world generation (Part d).**
A generated world SHALL be connected: every generated room is reachable, and every exit has a reverse exit. Object-role tables SHALL place containers, supporters, doors, and vehicles per the kind contracts (REQ-200), with contents in or on them. When a secret-role table exists, its draw SHALL be placed in a reachable container with a readable discovery path and registered as a Novel secret whose `world_target` names the containing room. When a secret is placed and a person-role table exists, at least one generated person SHALL be placed where it can see or hear the secret's room (REQ-596, REQ-597). The workflow decision SHALL carry a validation report, and a batch that fails connectivity, containment, or secret reachability SHALL NOT be offered for apply. _Check:_ T706.

**REQ-202a — World-model resources (Part a).**
URIs for the world-model tier follow. The `room://<id>` URI holds the room name, description, visible things, exits, and hazard `annotations` (REQ-622). The `thing://<id>` URI holds the thing name, description, location, and properties. The `world://map` URI holds all rooms with exit connections — a navigable graph. The `world://kinds` URI holds the kind hierarchy, property contracts, and the parser command catalog from the `holonovel` package (B10).

**REQ-202b — World-model resources (Part b).**
All world-model resources SHALL be badge-filtered. The Player badge sees only descriptions and visible state. The Game Master badge sees metadata including property values and containment chains. The `world://map` URI SHALL return a list of room names with directional exits formatted as a navigable adjacency list. _Check:_ T245.
**REQ-222a — Parser command vocabulary extension (Part a).**
THE builder SHALL discover additional command verbs from the ruleset's equipment, action descriptions, and mechanical procedures. Verbs discovered during extraction SHALL be registered in the parser command catalog alongside the base vocabulary (REQ-196). A discovered verb SHALL map to one or more parser command categories — navigation, inspection, object interaction, inventory, or wait — based on the ruleset context from which it was extracted. Verbs that do not fit an existing category SHALL be registered under a `ruleset_custom` category.

**REQ-222b — Parser command vocabulary extension (Part b).**
The registered vocabulary SHALL be exposed at `world://kinds` under `parser_commands` with each verb's category and extraction source. Discovery SHALL NOT fabricate verbs — every registered verb SHALL cite a ruleset anchor per REQ-010.

**REQ-222c — Parser command vocabulary extension (Part c).**
When the builder discovers no additional verbs, the base vocabulary (REQ-196) is the complete command set. *Acceptance criterion:* A ruleset whose equipment section mentions "push" and "pull" as object interactions registers `push` and `pull` under object interaction category with source anchors; a ruleset with no additional verbs exposes only the base vocabulary at `world://kinds/parser_commands`. _Check:_ T264.
**REQ-222d — Parser command vocabulary extension (Part d).**
A package MAY declare parser verbs in its `model` under `parser_verbs`. Each declaration SHALL carry `verb` (lowercase, one whitespace-free token the parser does not route), `category` (a parser category or `ruleset_custom`), `args`, `effect` (`kind` is `read`, `navigate`, `transfer`, `mutate`, or `narrate`; `mutate` also names `property` — `open`, `locked`, `lit`, or `switched_on` — and a boolean `value`), `stateClaiming` (an explicit boolean), and `source` (an anchor per REQ-010). A malformed, repeated, shadowing, or incomplete declaration SHALL be refused naming the field. *Acceptance criterion:* `sneak` as `navigation` with `effect.kind: "navigate"` and `stateClaiming: true` is admitted; a `mutate` without `property` is refused naming the field. *Check:* T803.
**REQ-222e — Parser command vocabulary extension (Part e).**
The typed effect SHALL agree with the claim: `navigate`, `transfer`, and `mutate` require `stateClaiming: true`, while `read` and `narrate` require `false`. `manage_ruleset (action: install)` SHALL refuse a package whose declarations violate REQ-222d or this part, naming verb and field, and SHALL write no files; an installed package SHALL load with each violating declaration skipped and recorded. A package-declared verb SHALL be listed in the extended tier and SHALL execute per REQ-222g. *Acceptance criterion:* a `mutate` verb declaring `stateClaiming: false` is refused at install and skipped at hydration, and dispatching it answers the unknown-verb response. *Check:* T804.
**REQ-222g — Parser command vocabulary extension (Part g).**
An admitted declaration SHALL execute its effect kind. `navigate` reuses the movement writer with its direction operand; `transfer` takes one operand, or puts it into or onto the named target with two; `mutate` applies its declared property and boolean value through the writer that owns it; `read` reads the named thing; `narrate` returns a cue with its operands, changing no state. Operands resolve as the equivalent base verb resolves them; an unresolved operand answers that refusal. A state-claiming declaration SHALL commit and audit before replying, and a refusal SHALL leave every store unchanged (REQ-196h). *Acceptance criterion:* `sneak north` moves, `stow lamp in chest` transfers the lamp, `prise crate` opens the crate, each with its audit entry. *Check:* T806.
**REQ-222f — Parser command vocabulary extension (Part f).**
The admitted declarations of each hydrated package SHALL be listed at `world://kinds` under a `Package Parser Verbs` section visible only to the Game Master badge, and `manage_diagnostics (action: health)` SHALL report `spec_health.package_parser_verbs` with the admitted and refused counts, one entry per refusal naming slug, verb, field, and reason, and one entry per verb declared by more than one hydrated package naming the declaring slugs. The report SHALL be derived from the hydrated packages and SHALL clear a package's entries when it is removed. *Acceptance criterion:* a data directory holding one valid package and one violating package reports two admitted and one refused, and lists only the admitted verbs. *Check:* T805.
**REQ-309a — World and narrative surface prominence (Part a).**
`TTRPG_WORLD_PROMINENCE` configuration with three levels controlling the default surface emphasis of world-model and narrative infrastructure tools across the help task map, `badge_briefing` composition, and `run_command (action: suggest)` intent mapping. The setting SHALL be a build-time configuration recorded in DECISIONS.md (1) and SHALL be server-scoped — it applies as the default to every Novel, overridable per-Novel by `help (action: category)` (REQ-067) and `manage_context (action: briefing_order)` (REQ-082). TTRPG resolution authority is unchanged by this setting — it affects presentation, not mechanics.

**REQ-309b — World and narrative surface prominence (Part b).**
On ruleset-bound Novels, parser `run_command` and its navigation and mutating verbs are Game Master only. The Player badge SHALL never see those verb names in help, `run_command (action: suggest)`, or any tool output. The read-only perception commands of REQ-309h are the sole exception; the observer's read-only commands (REQ-366b) add a second. The AI narrator resolves player spatial intent through `run_command (action: resolve)` (REQ-323); under the Player badge, `run_command (action: suggest)` SHALL map spatial intents to that action, never the parser. In ruleset-free mode, the parser is the primary Player surface (REQ-218) — the Player badge MAY call `run_command` and see parser verbs. At `visible` (default): World-model and narrative tools SHALL appear in primary help categories.

**REQ-309c — World and narrative surface prominence (Part c).**
Parser `run_command` SHALL appear in "World Inspection" (GM only). The `badge_briefing` output SHALL include a dedicated world-model state section with an empty-state marker when the world-model tier has no content. The `run_command (action: suggest)` tool SHALL return `run_command (action: resolve)` for spatial intents under both badges. Under the Game Master badge, the `run_command (action: suggest)` tool SHALL also return parser `run_command` for spatial intents for direct world-model inspection. At `secondary`, the server SHALL place world-model tools in a secondary help category.

**REQ-309d — World and narrative surface prominence (Part d).**
Parser `run_command` SHALL appear as "World Inspection" in the GM-only tool surface — it SHALL NOT appear in Player help. The `badge_briefing` output SHALL fold world-model state into the scene state section. Narrative-tool sections SHALL render only when their data is non-empty. The `run_command (action: suggest)` tool SHALL NOT return parser commands for exploration or navigation intents. Player-badge spatial intents SHALL map to `run_command (action: resolve)`.

**REQ-309e — World and narrative surface prominence (Part e).**
At `prominent`, Parser `run_command` SHALL be a top-level GM help entry under "World Inspection". World CRUD tools SHALL appear in a primary setup category. The `badge_briefing` output SHALL include world-model state in the decision-critical group. Under the Game Master badge, the `run_command (action: suggest)` tool SHALL prefer parser `run_command` for spatial inspection. Under the Player badge, the `run_command (action: suggest)` tool SHALL return `run_command (action: resolve)` for all spatial intents. In ruleset-free mode (B1=`none`), the server SHALL skip the setting — the world-model and narrative layers are the primary surface by definition (REQ-218).

**REQ-309f — World and narrative surface prominence (Part f).**
The builder SHALL NOT record a `TTRPG_WORLD_PROMINENCE` value in DECISIONS.md when B1 is `none`, and the intake question (B12) SHALL NOT be asked. *Acceptance criterion:* A build with `TTRPG_WORLD_PROMINENCE=visible` produces the default help categorization (world-model and narrative tools in primary help). `TTRPG_WORLD_PROMINENCE=prominent` places parser `run_command` as a top-level GM help entry and includes world-model state in the decision-critical briefing group. `TTRPG_WORLD_PROMINENCE=secondary` produces a minimized surface with world-model tools in secondary categories.

**REQ-309g — World and narrative surface prominence (Part g).**
At all levels, Player-badge `run_command (action: suggest)` returns `run_command (action: resolve)` for spatial intents — never `run_command`. The prominence setting applies uniformly across badges— Game Master and Player receive the same world-model state surface in `badge_briefing`. Per-badge prominence overrides are a recognized future extension (a GM building world content may prefer `prominent` display emphasis while the Player navigating it prefers `secondary` display emphasis) but are out of scope for this revision.

**REQ-309h — World and narrative surface prominence (Part h).**
On ruleset-bound Novels, parser `run_command` tool access is badge-gated independently of prominence — navigation and mutating commands are Game Master only regardless of `TTRPG_WORLD_PROMINENCE` value, while the Player badge MAY issue the read-only perception commands `look`, `examine`/`search`, and `inventory`, with their registered parser aliases. On ruleset-free Novels (B1=`none`), the parser remains a primary Player surface and `run_command` SHALL accept the `player`, `game_master`, and `observer` badges (observer read-only). _Check:_ T353, T643.
**REQ-325a — Constraint override catalog (Part a).**
THE server SHALL expose constraint overrides (REQ-324) at a `constraints://active` resource. The resource SHALL be badge-filtered: Game Master sees all overrides; Player sees overrides for the active entity only. Each override entry SHALL carry: constraint type, mechanic name, mechanic source (spell, class_feature, item, ability), prerequisites (level, spell slot count, item name), and source anchor. `spec_health` SHALL report `constraint_override_counts` by constraint type and by mechanic source.

**REQ-325b — Constraint override catalog (Part b).**
Error responses that cite a world-model constraint SHALL include override hints when the active entity possesses a relevant bypass: `[RULE_VIOLATION] The door is locked. Hint: Knock (1 slot remaining) can open it.` Hints SHALL be sourced from the override catalog at call time — never hardcoded. When the entity has no relevant override, hints SHALL be absent.

**REQ-325c — Constraint override catalog (Part c).**
Override hints SHALL be badge-filtered. Player-badge errors SHALL enumerate only the active entity's overrides. Game Master-badge errors SHALL enumerate all known overrides. *Acceptance criterion:* A character with Knock prepared attempts to pass a locked door — `run_command (action: resolve, "go north")` returns an override hint citing Knock. A character without knock receives no hint. `constraints://active` returns overrides badge-filtered. _Check:_ T370, T372.
**REQ-326a — Scene-world coupling (Part a).**
WHEN `manage_scene (action: set)` provides a `location` that fuzzy-matches a world-model room name (case-insensitive, substring match with closest word-edit-distance for disambiguation), THE room SHALL become the scene's spatial truth. The room's description, exits, and contained visible things SHALL be composable into the scene's spatial reality. A derived scene description SHALL contain prose only; present entities and exits SHALL be reported as structured state, not appended to the description.

**REQ-326b — Scene-world coupling (Part b).**
The GM's free-text `description` field SHALL serve as narrative framing of that reality. The description may supplement or override the room's prose description but SHALL NOT contradict exit or containment data. The `scene://current` resource SHALL include the resolved `room_id` and room name when a match exists. `run_command (action: resolve)` under the Game Master badge (for GM inspection) SHALL compose the full scene from room data and narrative framing. Under the Player badge, scene composition SHALL occur through AI narration via `run_command (action: resolve)` — the Player never sees room graph data directly.

**REQ-326c — Scene-world coupling (Part c).**
When the world model has no content or no room name matches the location, `location` works as a free-text label (current behavior).

**REQ-326d — Scene-world coupling (Part d).**
Room-coupled scenes are backward compatible: unmatched location strings produce no spatial truth but remain valid scene labels. *Acceptance criterion:* `manage_scene (action: set, "The throne room", location="Throne Room")` where world model has room "Throne Room" with exits [north, south] and contained things [throne, chandelier] — `scene://current` includes `room_id`, and `run_command (action: resolve)` returns exits and things. `manage_scene (action: set, "The void", location="Nowhere")` where no room matches — `location` is a free-text label. _Check:_ T373.
**REQ-327a — NPC-world coupling (Part a).**
NPCs' `location` field SHALL resolve against the world-model room graph. When an NPC's `location` string fuzzy-matches a room name, the server registers the NPC in that room. The `run_command (action: execute, "look")` tool and similar inspection commands SHALL list the NPC among the room's present entities. Creating an NPC with a `location` matching a room name SHALL register the NPC in that room at creation time. Updating an NPC's `location` SHALL re-register the NPC: the server removes the NPC from the prior room (if any) and registers it in the new room (if matched). NPCs whose location does not match any room SHALL NOT register in a specific room — their location is a free-text label.

**REQ-327b — NPC-world coupling (Part b).**
Room-registered NPCs SHALL appear in `room_context` of `run_command (action: resolve)` results for that room. NPC presence in `badge_briefing` and `party://current` SHALL continue to be governed by `characters_present` on `manage_scene (action: set)` (REQ-307) — room registration supplements, it does not replace presence tracking. *Acceptance criterion:* `manage_npc (action: create, "Blacksmith", location="Forge")` where world model has room "Forge" — `run_command (action: resolve, "look")` from Forge lists Blacksmith. `manage_npc (action: update, "blacksmith", location="Inn")` — Blacksmith is no longer in Forge; listed in Inn.

**REQ-327c — NPC-world coupling (Part c).**
No matching room — Blacksmith carries free-text location only. _Check:_ T374.
**REQ-367a — Property propagation across containment (Part a).**
WHEN a container or vehicle carries a property that affects perception of its contents, the property SHALL propagate from the container boundary. Propagation SHALL evaluate containment from outermost to innermost. An opaque or `dark` container at any level in the chain SHALL block perception of all recursively contained things — propagation SHALL stop at the first opaque boundary. Inner containers' `transparent` properties are irrelevant when an outer container is opaque.

**REQ-367b1 — Property propagation across containment (Part b1).**
A `transparent` container holding a `lit` and `switched_on` device SHALL report the device's light state to the room, showing "a glowing lantern (inside the glass case)". A `transparent` container holding a `lit` device that is `switched_off` SHALL NOT report light, showing "a dark lantern (inside the glass case)". A `dark` container SHALL block perception of its contents regardless of `transparent`, showing "a brass urn (opaque, what's inside stays hidden)". A vehicle interior SHALL inherit the lit or dark state of the vehicle's exterior room unless the vehicle itself carries the `lit` property. The `run_command (action: execute, "look")` tool SHALL reflect the propagated state.

**REQ-367b2 — Property propagation across containment (Part b2).**
*Acceptance criterion:* A world model with a transparent jar containing a switched-on lantern in a dark room — `run_command (action: execute, "look")` reports "a glowing lantern (inside the glass jar)." Switch the lantern off — `run_command (action: execute, "look")` reports "a dark lantern (inside the glass jar)." Place the jar inside an opaque iron chest — `run_command (action: execute, "look")` does not mention the lantern.

**REQ-367c — Property propagation across containment (Part c).**
A vehicle in a dark cave with the vehicle itself `lit` — interior shows as lit; vehicle not `lit` — interior inherits dark. _Check:_ T418.
**REQ-368a — Countdown-world effect coupling (Part a).**
Countdowns SHALL accept an optional `world_effect` field. WHEN a countdown with `world_effect` fires, the server SHALL apply the effect immediately after removing the countdown from active countdowns.

**REQ-368b — Countdown-world effect coupling (Part b).**
The `world_effect.type` field is one of `describe`, `property`, or `exit`. The `describe` type changes the room description. The `property` type toggles a world-model property. The `exit` type creates or removes an exit. The `describe` type with `target=<room_id>` and `value="<description>"` SHALL replace the target room's description field, preserving the prior description in the undo snapshot. The `property` type with `target=<thing_id>`, `property=<name>`, and `value=<new_value>` SHALL set the target thing's property — only properties defined in REQ-318 are addressable. The `exit` type with `target=<room_id>`, `direction=<dir>`, and `destination=<room_id>` SHALL create the exit per REQ-198 with an implicit reverse exit.

**REQ-368c — Countdown-world effect coupling (Part c).**
All `world_effect` mutations are snapshot-able and surfaced in the `badge_briefing` `narrative_threads` section as `[countdown-effect]`. WHEN a countdown with `world_effect` fires and the referenced target no longer exists (deleted between creation and firing), the countdown SHALL still fire. The server removes it from active countdowns and records it in the audit log with a `[WARNING]` entry carrying the effect type, target ID, and a `target missing — effect not applied` annotation. The server does not re-queue the countdown.

**REQ-368d — Countdown-world effect coupling (Part d).**
An `manage_history (action: undo)` that restores the deleted target before the countdown fires SHALL restore the effect's ability to apply. *Acceptance criterion:* `manage_countdown (action: set, "flood", 3, type="narrative", world_effect={type:"describe", target:"cellar", value:"Knee-deep water fills the cellar, rising fast."})`. Advance three narrative ticks — assert countdown fires, cellar room description replaced, prior description in undo snapshot.

**REQ-368e — Countdown-world effect coupling (Part e).**
Create countdown with `world_effect.target="nonexistent"` and fire — assert `[WARNING] target missing — effect not applied` in audit log. _Check:_ T419. Out of scope: multiplayer synchronization, real-time collaborative editing, save-Novel versioning beyond the checksum model, and Novel migration between different rulesets.

**REQ-596 — Visibility query.**
The server SHALL provide a read-only visibility query over `run_command (action: visibility)` accepting a source actor and an optional target. With a target it SHALL report whether the source can see that actor or thing; without a target it SHALL report the things visible from the source's room. Sight SHALL require a lit room, where a room is lit when it contains a `lit` and `switched_on` thing, and the target SHALL NOT lie behind an opaque boundary per REQ-367a–c. The query SHALL NOT mutate state or take an undo snapshot. *Acceptance criterion:* an opaque outer container hides a transparent inner container's lit contents until the outer container is opened. _Check:_ T701, T702.

**REQ-597 — Audibility query.**
The server SHALL provide a read-only audibility query over `run_command (action: audibility)` accepting a source actor and a target, reporting whether sound from the target's room reaches the source's room. Sound SHALL cross the same room and one open exit, and a closed door SHALL suppress it, reusing the REQ-319b adjacency rule. The query SHALL NOT mutate state or take an undo snapshot, and the Player badge SHALL query only the active entity's point of view. *Acceptance criterion:* a target one open exit away is audible and becomes inaudible when the door closes. _Check:_ T703.

**REQ-622 — Room hazard annotations.**
A world-model room MAY declare hazard annotations: `annotations.encounter` carrying a `spill` count and a `resource` naming an active Novel countdown, and `annotations.trap` carrying a `snuff` countdown, a `faces` count, and a `resource` naming an active Novel countdown. The named resource is the room's survival resource; its own annotation declares the bundle increment, per-use decrement, and last-light tick count (REQ-622c). Malformed annotations SHALL be ignored with `[WARNING]` and SHALL NOT block room entry. *Acceptance criterion:* a well-formed annotation is readable from the room; a malformed annotation yields a warning and permits entry. _Check:_ T741.

**REQ-622a — Encounter hazard resolution.**
Entering a room whose `annotations.encounter` names a resource SHALL subtract the declared `spill` from that resource countdown and SHALL fire the resource's world effect (REQ-368) when the countdown reaches zero. *Acceptance criterion:* an encounter subtracts its declared spill and fires the resource's world effect at zero. _Check:_ T741.

**REQ-622b — Trap hazard resolution.**
Entering a room whose `annotations.trap` names a resource SHALL resolve a seeded check whose difficulty is the `snuff` countdown's remaining ticks and whose face count is declared by the annotation; a successful check SHALL extinguish the resource countdown. *Acceptance criterion:* a trap resolves a seeded check against the snuff countdown's ticks and extinguishes the resource on success. _Check:_ T742.

**REQ-622c — Survivable resource countdown.**
A survival resource SHALL be a shared Novel countdown whose annotation registers its bundle increment, per-use decrement, and last-light tick count. Taking a bundle SHALL advance the countdown by its declared increment and using the resource SHALL decrement it. An extinguished resource with a unit in hand SHALL relight without unit loss; when no unit remains, the declared last-light countdown SHALL start and its expiry SHALL fire the resource's world effect. The Player badge SHALL see remaining units without a tick total. *Acceptance criterion:* a bundle adds its declared increment; an extinguish with a unit relights without loss; an extinguish without a unit starts the declared countdown; the Player briefing names no tick total. _Check:_ T742.

### 5.11 Ruleset-Free Build Mode

**REQ-218a — Ruleset-free build (Part a).**
WHEN the Build workflow is selected with B1 set to `none` THE builder SHALL operate in ruleset-free mode. THE builder SHALL NOT perform chunked reading, extraction, or mechanical modeling of ruleset content. THE server SHALL register every REQ-020 infrastructure tool category (World, Novels, Narrative, Badges & Workflow), every REQ-022 resource URI, and every REQ-023 prompt. Ruleset-dependent tools — canonical lookups, dice-resolution tools, and any tool whose registry depends on extracted mechanics — SHALL be waived under REQ-013 or registered with empty domains that return content-absent responses.

**REQ-218b — Ruleset-free build (Part b).**
The server populates the world-model layer (§5.10) from the kind hierarchy, property
contracts, and parser command catalog provided pre-built by the `holonovel`
package at B10 and surfaced at the `world://kinds` registry (REQ-200, REQ-202a).
The `manage_ruleset (action: search)` tool SHALL return an empty result set with a clear message indicating no
ruleset is indexed. The `resolve_mechanic (action: roll)` tool SHALL return the content-absent message per REQ-214. Navigational couplings (§7.7.1) SHALL be active. The World→Scene, Scene→Lore, and Scene→Countdown couplings function in ruleset-free mode, along with other Advisory/Navigational nature rows.

**REQ-218c — Ruleset-free build (Part c).**
Mechanical couplings (Mechanics→World, Mechanics→NPC, and Ruleset Wisdom couplings) SHALL be inert — no ruleset means no mechanical resolution to drive coupling effects. Verification workflow G0b and G2 SHALL use the Appendix W fixture in place of Appendix B or N. Handoff verification steps H1 and H10 SHALL be skipped for ruleset-free builds — there is no source edition/title to compare and no extraction confidence to measure. _Check:_ T259.
**REQ-219a1 — Ruleset-free entity creation (Part a1).**
When the ruleset defines no classes, species, or equipment, THE `manage_character (action: create)` tool SHALL accept a name and optional personality fields per REQ-077 (description, voice, background, goals). The tool SHALL produce a roster entry with no mechanical fields — only name and narrative fields. The `manage_character (action: sheet)` rendering for a ruleset-free entity SHALL display the entity's name and populated personality fields; no stat block is rendered. Import into a Novel follows the standard import contract (REQ-055). The roster entry is a permanent baseline; its narrative fields are mutable per REQ-077.

**REQ-219a2 — Ruleset-free entity creation (Part a2).**
The entity is valid as a combat participant in `manage_combat (action: init)`. The entity receives a turn in the order and auto-advances with an `[auto]` marker without mechanical effects. Dangers and entities have no hit points, no damage, and no death state. The `run_command (action: suggest)` tool SHALL include the entity's name and narrative fields in context but SHALL return no mechanical action suggestions. _Check:_ T260.
**REQ-219b — Ruleset-free entity creation (Part b).**
Ruleset-free and character-data-less creation share the profile-only contract (REQ-219a1, REQ-399c). A character carries no mechanical statistics, and any request for them returns a named error naming the missing condition. _Check:_ T260.

---

### 5.12 Narrative Architecture

The REQs in this section extend existing infrastructure — scene state (REQ-076,
REQ-087), factions (REQ-233), NPCs (REQ-075, REQ-077), countdowns (REQ-073),
badge briefing (REQ-109), intents (REQ-084, REQ-323), relationships (REQ-236),
voice examples (REQ-077), knowledge (REQ-308, REQ-286), and the world-model
layer (§5.10) — with dramaturgical primitives, autonomous cast behavior, and
a unified intent pipeline. Together they compose the server's narrative engine:
the machinery that transforms state management into story emergence.

The coupling advisories in this section (REQ-355 through REQ-365) match by
token containment against a named field — an entity ID, lore key, secret key,
faction goal, or countdown scope/direction. Every fixture in Appendix F that
exercises a coupling advisory SHALL carry setup whose matched token appears
verbatim in the field the contract names; a fixture whose `scope`, `direction`,
or other matching field does not contain the referenced token is a spec defect.

**REQ-335a — Scene beat taxonomy (Part a).**
The server SHALL support scene beat annotation alongside scene type (REQ-087). Valid beat values are: `setup`, `escalation`, `turning_point`, `climax`, `resolution`, and `denouement`. Beats SHALL be set via `manage_scene (action: set)` as an optional `beat` parameter. The current beat SHALL surface in `badge_briefing` as a sub-element of the scene state section, immediately after the scene type tag, in the form `Beat: <beat>`.

**REQ-335b — Scene beat taxonomy (Part b).**
A scene without an explicit beat SHALL carry the beat `mid_scene`. `manage_context (action: recap)` SHALL include beat transitions alongside scene transitions in the `scene_transitions` array as `beat_before` and `beat_after` pairs. A scene transition that retains the same beat SHALL NOT record a beat transition. The beat taxonomy is a fixed vocabulary — the six values in REQ-335a are the only valid beats. The server SHALL reject unrecognized values with `[INVALID_INPUT]`. The GM may set any valid beat at any time, and the server does not enforce beat progression sequences.

**REQ-335c — Scene beat taxonomy (Part c).**
Scene beat SHALL influence countdown advancement rate per REQ-353. *Acceptance criterion:* `manage_scene (action: set, "The hall darkens", beat="escalation")` surfaces `Beat: escalation` after the scene type tag in `badge_briefing`. `manage_context (action: recap)` includes `beat_transitions` showing `{from: "mid_scene", to: "escalation", timestamp: <ISO>}`. Setting the same beat on consecutive `manage_scene (action: set)` calls produces no beat transition entry. _Check:_ T385.
**REQ-353 — Beat-accelerated countdown advancement.** Scene beat SHALL influence
countdown advancement rate per the coupling table (§7.7.1a). The acceleration
multiplier SHALL be configurable via `TTRPG_CLIMAX_ACCELERATION`; setting it
to 1 disables acceleration. Acceleration SHALL apply only to
`on_scene_transition` countdowns.
*Acceptance criterion:* `climax` beat with a 5-tick `on_scene_transition`
countdown advances 2 ticks per scene transition. Setting
`TTRPG_CLIMAX_ACCELERATION=1` disables acceleration (1 tick per transition).
Changing beat away from `climax` reverts to standard rate.
_Check:_ T404.

**REQ-336a — Dramatic pacing signal (Part a).**
The server SHALL track the count of successful tool calls (mutating and non-mutating) since the last scene transition or beat change. When the count exceeds the `TTRPG_PACING_WINDOW` ceiling (zero disables pacing signals), `badge_briefing` SHALL include a pacing signal in the `narrative_threads` section (REQ-281): `[pacing] Scene stabilized — N actions since last transition.` The signal is advisory — it does not block or auto-advance narration. The pacing counter resets on every `manage_scene (action: set)` call (scene transition) and on every beat change. A result carrying `isError: true` does not advance the counter.

**REQ-336b — Dramatic pacing signal (Part b).**
When a pacing signal fires, the server SHALL additionally trigger autonomous advancement per REQ-351. *Acceptance criterion:* After 21 tool calls with no scene transition, `badge_briefing` includes `[pacing] Scene stabilized — 21 actions since last transition.` After `manage_scene (action: set, "new scene")`, the counter resets and the signal disappears. Setting `TTRPG_PACING_WINDOW=0` suppresses all pacing signals. _Check:_ T386.
**REQ-351a — Pacing-triggered autonomy (Part a).**
When a pacing signal fires per REQ-336, the server SHALL immediately perform one autonomous advancement cycle. Every faction clock SHALL receive one autonomous tick per REQ-338, regardless of whether the server has met the `TTRPG_FACTION_AUTONOMY_INTERVAL` threshold — the pacing signal overrides the interval. Every NPC with a populated `goals` field SHALL produce a goal pursuit suggestion per REQ-339, regardless of disposition change status — the pacing signal triggers suggestions for all goal-carrying NPCs. The combined advancement SHALL be recorded in the audit log as `[pacing-autonomy]` with a list of factions and NPCs affected.

**REQ-351b — Pacing-triggered autonomy (Part b).**
The REQ-348 faction-NPC coordination rule SHALL apply during pacing-triggered autonomy: if a faction tick outcome overlaps an NPC's goal, that NPC's suggestion SHALL be suppressed as normal. Pacing-triggered autonomy SHALL fire at most once per `TTRPG_PACING_WINDOW` window — if play continues without a scene transition past a second window, the pacing signal re-fires but autonomy does not re-trigger until a scene transition resets the pacing counter. The contract implements the narrative intuition that "while you were deliberating, the world moved." *Acceptance criterion:* With `TTRPG_PACING_WINDOW=3`, four tool calls without a scene transition fire a pacing signal and one `[pacing-autonomy]` record; four further calls re-fire the signal with no second autonomy record.

**REQ-351c — Pacing-triggered autonomy (Part c).**
Create faction with clock and NPC with goal. Perform 4 tool calls without scene transition — assert pacing signal fires AND audit log records `[pacing-autonomy]` with faction tick and NPC suggestion. Perform 4 more tool calls — assert pacing signal re-fires but `[pacing-autonomy]` does NOT re-trigger (already fired this window). Call `manage_scene (action: set, "new scene")` — assert counter resets. Perform 4 more tool calls — assert `[pacing-autonomy]` fires again. _Check:_ T401.
**REQ-337a — Narrative arc visibility (Part a).**
`badge_briefing` (REQ-281) SHALL include a `story_beats` line showing the sequence of completed beats within the current Novel in chronological order, gated by badge scope: `shared` beats visible to both badges; `game_master` beats visible to GM only. The sequence SHALL list beat names with the scene description preview (first sentence) that produced them, e.g., `setup ("The hall is quiet...") -> escalation ("The torches flicker...")`. An empty sequence SHALL render `[No beats completed.]`.

**REQ-337b — Narrative arc visibility (Part b).**
The sequence SHALL NOT exceed the most recent `TTRPG_STORY_BEAT_WINDOW` completed beats. *Acceptance criterion:* After three `manage_scene (action: set)` calls with beats `setup`, `escalation`, `climax`, `badge_briefing` includes the three-beat sequence. After 12 beat transitions, only the most recent 10 appear. An empty sequence renders the empty-state marker. _Check:_ T387.
**REQ-352a — Codex adventure beat sequences (Part a).**
The `adventure` kind (REQ-321) MAY carry an optional `suggested_beats` field — an array of `{beat, scene_preview}` pairs. The `beat` is a valid beat value per REQ-335, and the `scene_preview` is a one-sentence scene descriptor. When the server creates a Novel via `manage_novel (action: create, codex_adventure=...)` (REQ-088), or imports an adventure via `manage_codex (action: import)` (REQ-321), and the adventure entry carries `suggested_beats`, the sequence SHALL pre-populate the `story_beats` briefing surface (REQ-337) with `[adventure-scaffold]` annotation.

**REQ-352b — Codex adventure beat sequences (Part b).**
Scaffold beats are advisory — the GM may override any beat via `manage_scene (action: set, beat=...)` at any time. A GM-set beat at a scaffold position replaces the scaffold entry. Scaffold beats SHALL NOT appear in `beat_transitions` in `manage_context (action: recap)` until a scene transition actually adopts them — only GM-confirmed or auto-adopted beats enter the transition history.

**REQ-352c — Codex adventure beat sequences (Part c).**
Adventure entries without `suggested_beats` SHALL produce no pre-population. *Acceptance criterion:* Create Codex adventure entry with `suggested_beats: [{beat: "setup", scene_preview: "The tavern is quiet..."}, {beat: "escalation", scene_preview: "A fight breaks out..."}]`. Call `manage_novel (action: create, codex_adventure=...)` — assert `badge_briefing` `story_beats` shows both beats tagged `[adventure-scaffold]`. Call `manage_scene (action: set, "The tavern hums", beat="setup")` — assert first scaffold beat replaced, no `[adventure-scaffold]` tag on this entry.

**REQ-352d — Codex adventure beat sequences (Part d).**
Advance to second beat — assert second scaffold beat still tagged `[adventure-scaffold]` until GM confirms it. Call `manage_codex (action: import)` of an adventure WITHOUT `suggested_beats` — assert no beat pre-population. _Check:_ T402.
**REQ-338a — Faction autonomous advancement (Part a).**
Faction clocks (REQ-233) SHALL advance one tick on each scene transition per the existing coupling contract. In addition, faction clocks SHALL advance one autonomous tick per `TTRPG_FACTION_AUTONOMY_INTERVAL` scene transitions (configurable) to represent faction pursuit of goals off-screen. The autonomous tick SHALL be recorded in the faction's clock with an `[autonomous]` annotation. Faction clocks with `TTRPG_FACTION_AUTONOMY_INTERVAL` set to zero SHALL NOT receive autonomous ticks — only scene-transition and GM-triggered advancement applies.

**REQ-338b — Faction autonomous advancement (Part b).**
Autonomous advancement SHALL NOT fire linked countdowns without GM awareness. When an autonomous tick would fire a linked countdown, the countdown SHALL surface a `[pending-fire]` annotation in the `badge_briefing` `narrative_threads` section (REQ-281), requiring GM confirmation via a workflow decision. *Acceptance criterion:* A faction with `TTRPG_FACTION_AUTONOMY_INTERVAL=3` advances its clock by one autonomous tick on the 3rd, 6th, and 9th scene transition. The tick is annotated `[autonomous]` in the clock state.

**REQ-338c — Faction autonomous advancement (Part c).**
An autonomous tick that would fire a linked countdown produces a `[pending-fire]` decision in `badge_briefing`. Setting the interval to zero suppresses all autonomous advancement. _Check:_ T388. Coordination with NPC goal pursuit per REQ-348.
**REQ-339a — NPC goal pursuit (Part a).**
WHEN an NPC has a populated `goals` field (REQ-077) and the NPC's current disposition differs from its creation default, `badge_briefing` SHALL surface a `## World in Motion` suggestion once per scene transition. The suggestion includes the NPC's name, its current goal, a brief description of what the NPC might do to pursue that goal off-screen, and three response options. The `accept` option applies the described state change. The `defer` option re-surfaces at the next transition. The `dismiss` option does not re-surface. The suggestion SHALL derive from the NPC's goals text and disposition, surfaced as a decision workflow.

**REQ-339b — NPC goal pursuit (Part b).**
Deferred suggestions SHALL re-appear at every subsequent scene transition until accepted or dismissed. Dismissed suggestions SHALL NOT re-appear for the same NPC in the same Novel. The feature is disabled by default (`TTRPG_NPC_AUTONOMY=off`); the GM enables it per Novel. *Acceptance criterion:* Create an NPC with `goals="Steal the crown"` and `disposition="suspicious"` (differs from default `neutral`). Set `TTRPG_NPC_AUTONOMY=on`. Call `manage_scene (action: set, "Throne room")` — assert `badge_briefing` `## World in Motion` includes a goal-pursuit suggestion.

**REQ-339c — NPC goal pursuit (Part c).**
Accept it — assert the described state change applies, suggestion does not re-appear. Defer — assert it re-appears at next transition. Dismiss — assert it does not re-appear. `TTRPG_NPC_AUTONOMY=off` — assert no suggestions. _Check:_ T389.
**REQ-339d — NPC goal pursuit (Part d).**
WHEN `TTRPG_NPC_MIND=on` and an NPC carries a populated `directive` (REQ-075f), the goal-pursuit suggestion SHALL offer `auto-apply` alongside `accept`, `defer`, and `dismiss`. The `auto-apply` option SHALL apply the described state change and SHALL then direct the narrator to play the NPC from the directive and mind journal on later initiative turns. The change SHALL be audit-logged as `[npc-mind]`. `auto-apply` SHALL NOT appear when `TTRPG_NPC_MIND=off`; mind-driven behavior SHALL NOT fabricate mechanics — effects resolve through existing ruleset tools per REQ-050.
*Acceptance criterion:* with `TTRPG_NPC_MIND=on`, a directive-carrying NPC surfaces `auto-apply`; selecting it applies the change with an `[npc-mind]` entry; with the variable off the option is absent. _Check:_ T514.
**REQ-339e — NPC goal pursuit (Part e).**
WHEN `TTRPG_NPC_AUTONOMY=on` and `TTRPG_NPC_PROACTIVE_BOUNDARY=on`, a session boundary SHALL surface one goal-pursuit suggestion per eligible NPC using the existing accept, defer, dismiss, and auto-apply options. A suggestion SHALL surface at most once per NPC per session, deriving prior surfacing from the event log without new persisted state. The feature defaults off and SHALL NOT surface to the Player badge. *Acceptance criterion:* a session start surfaces one suggestion per eligible NPC and a second boundary in the same session does not repeat it. _Check:_ T726.
**REQ-348a — Faction-NPC goal coordination (Part a).**
When a faction clock receives an autonomous tick per REQ-338, the server SHALL compare the faction's goal description against each NPC's `goals` field. If a faction clock advancement represents an outcome that overlaps with an NPC's current goal — the faction name or goal text intersects the NPC's goal text — the NPC goal pursuit suggestion for that NPC SHALL be suppressed for that scene transition. The suppression SHALL be recorded in the audit log as `[faction-npc-coordination]` with the faction ID, NPC ID, and suppressed goal text.

**REQ-348b — Faction-NPC goal coordination (Part b).**
The suppression is per-transition: if the next scene transition produces no autonomous tick, the NPC goal pursuit SHALL resume. When `TTRPG_NPC_AUTONOMY=off`, faction autonomous advancement SHALL proceed in the usual way per REQ-338 without NPC coordination. The contract prevents duplicate World-in-Motion events for the same narrative outcome. *Acceptance criterion:* Create faction "Merchant Guild" with goal "Expand to East Dock". Create NPC "Guildmaster Kael" with `goals="Secure the East Dock contract"`. Set `TTRPG_FACTION_AUTONOMY_INTERVAL=3` and `TTRPG_NPC_AUTONOMY=on`.

**REQ-348c — Faction-NPC goal coordination (Part c).**
Advance through 3 scene transitions — assert the autonomous tick fires, the faction clock advances, and the server suppresses Guildmaster Kael's goal pursuit suggestion with a `[faction-npc-coordination]` audit entry. Advance 1 more transition (no faction tick) — assert Kael's goal pursuit resumes. _Check:_ T398.
**REQ-340a — Discovered consequences (Part a).**
When a countdown fires while the active entity's characters are absent from the scene where the server linked the countdown, the server SHALL surface the consequence as a `[discovered]` story journal entry of type `consequence` (REQ-246). The absence condition means the entity IDs do not appear in `characters_present` on all scenes since creation. The entry SHALL carry the countdown name, the consequence description, the discovery timestamp, and a `discovered` boolean set to `true`. The discovery timestamp records the scene transition when the player's entity next becomes present in a scene linked to the countdown's location.

**REQ-340b — Discovered consequences (Part b).**
The entry SHALL appear in `manage_context (action: recap)` `narrative_orientation` as a "Meanwhile, ..." prose fragment. Countdowns that fire while the player's entity IS present SHALL produce standard `consequence` entries with `discovered` unset. A `[discovered]` consequence SHALL populate the discovering entity's `knowledge_state` per REQ-349. *Acceptance criterion:* Create a countdown linked to Guard Room. Set entity absent (not in `characters_present`). Advance countdown to fire. Set entity present in Gatehouse scene (different location). Advance scene — no discovery.

**REQ-340c — Discovered consequences (Part c).**
Set entity present in Guard Room scene — assert `[discovered]` story journal entry created with "Meanwhile, ..." orientation text. Countdown fires with entity present — assert standard `consequence` entry without `discovered`. _Check:_ T390.
**REQ-349a — Consequence-to-knowledge coupling (Part a).**
When a `[discovered]` consequence fires per REQ-340, the discovering entity's `knowledge_state` (REQ-286) SHALL be populated with a `discovered_consequence` entry carrying: the countdown name, the consequence description, the timestamp of discovery, and a `source: discovered_consequence` field with the countdown ID. The entry SHALL surface in `badge_briefing` under the `knowledge_state` section token as `[discovered]` followed by the consequence text.

**REQ-349b — Consequence-to-knowledge coupling (Part b).**
If the discovering entity stayed absent from all scenes since the countdown's creation (per REQ-340 presence check), the discovery represents genuine new knowledge — the entity SHALL know what happened off-screen. If multiple entities discover the same consequence (are all present when the countdown location is reached), each entity's `knowledge_state` SHALL receive the entry independently. Consequence knowledge SHALL persist in `knowledge_state` across scene transitions and Novel restarts. *Acceptance criterion:* Create countdown linked to Guard Room. Set rogue_01 absent. Advance countdown to fire.

**REQ-349c — Consequence-to-knowledge coupling (Part c).**
Set scene to Guard Room with rogue_01 present — assert `[discovered]` story journal entry AND `knowledge_state` includes `discovered_consequence` entry. Create countdown linked to Forge. Set rogue_01 and wizard_01 absent. Advance to fire. Set scene to Forge with both present — assert both entities receive the knowledge entry. _Check:_ T399.

**REQ-349d — Per-entity discovery attribution.**
When player entities differ in presence, discovery attribution SHALL be per entity: an entity absent since the countdown's creation receives the `[discovered]` entry even when another entity is present at the triggering transition, and a present entity receives the standard `consequence` entry. _Check:_ T690.
**REQ-341a — Player-facing spatial surface (Part a).**
When the world model has content (REQ-195), the Player badge SHALL have access to a resolved spatial surface through `badge_briefing`: the scene state section SHALL include the current room name, visible exits (direction labels only — not destination names), and visible things in the room. The spatial surface SHALL NOT include room IDs, exit destination IDs, or world-model internal names.

**REQ-341b — Player-facing spatial surface (Part b).**
The AI narrator resolves the player's spatial intent through `run_command (action: resolve)` (REQ-323) without exposing parser mechanics. The spatial surface in `badge_briefing` gives the player direct awareness of surroundings, without requiring the AI narrator to describe every detail explicitly.

**REQ-341c — Player-facing spatial surface (Part c).**
When the world model has no content, no spatial surface appears — the empty-state marker renders `[No world model — surroundings are as described by the GM.]`. *Acceptance criterion:* A populated world model with rooms, exits, and things produces a spatial surface in Player `badge_briefing` containing the room name, exit directions, and visible things — without IDs or internal names. An unpopulated world model produces the empty-state marker. _Check:_ T391.
**REQ-342a — Scene description from world-model state (Part a).**
When `manage_scene (action: set)` is called with a `location` parameter that resolves to a world-model room (REQ-195), the scene SHALL derive a base description from the room's world-model state. The derived description includes the room description string, a list of contained things, a list of visible NPCs registered in the room (REQ-327), and visible exits with their direction labels. The GM's `description` parameter SHALL override the derived description. When `description` is empty and `location` resolves, the derived world-model description SHALL serve as the scene description.

**REQ-342b — Scene description from world-model state (Part b).**
When `location` does not resolve to any room, the `description` parameter SHALL be the sole scene description as before. The contract ensures the GM describes a room once — the world model is the source of spatial truth. *Acceptance criterion:* `manage_scene (action: set, "", location="Throne Room")` with the Throne Room containing a throne thing and two NPCs produces a scene description derived from the room description and its contents. The same call with an explicit `description` parameter uses the explicit description. A `location` that does not match any room uses the `description` alone. _Check:_ T392.
**REQ-343a — Unified intent resolution (Part a).**
(REQ-084) SHALL resolve player intent across three domains — mechanical (resolution tools), spatial (run_command (action: resolve), REQ-323), and social (NPC interaction, disposition context, persuasion) — and return suggested actions from all matching domains in the response, grouped by domain. The response SHALL include, for each domain with at least one match: a domain header, the matching tools or actions with parameters, and a confidence indicator for each match. When the intent spans multiple domains, `run_command (action: suggest)` SHALL return suggestions from all matching domains ordered by relevance.

**REQ-343b — Unified intent resolution (Part b).**
The tool SHALL accept an optional `entity_id` parameter; when provided, entity-specific context (personality fields per REQ-077, voice examples, equipment, known abilities) SHALL be included in the match weighting. Spatial domain results SHALL delegate to `run_command (action: resolve)` (REQ-323) for exit, constraint, and thing context. The intent resolver SHALL call `run_command (action: resolve)` with the player's spatial intent — the response SHALL incorporate the resolved room context, exits, constraints, and override hints — rather than independently querying the world model.

**REQ-343c — Unified intent resolution (Part c).**
This ensures spatial suggestions and parser-based navigation draw from the same resolution pipeline. Social intents SHALL resolve against: the target NPC's disposition (REQ-075), the caller entity's relationship to the target (REQ-236), any active scene type of `social` (REQ-087), and the ruleset's social-skill catalogue.

**REQ-343d — Unified intent resolution (Part d).**
The social resolution SHALL return three things. First, the most relevant skill check tool with the target NPC's name as context. Second, any available constraint overrides that could affect the outcome (REQ-325). Third, a narrative framing hint derived from the NPC's personality fields. *Acceptance criterion:* `run_command (action: suggest, "convince the guard to let us pass", entity_id="bard_01")` returns mechanical suggestions (skill check with persuasion), spatial context (current room exits), and social context (guard's disposition, relationship). A purely mechanical intent ("attack the goblin") returns only mechanical suggestions. _Check:_ T393.
**REQ-344a — Voice example feedback (Part a).**
The Player badge SHALL be able to provide feedback on the AI narrator's portrayal of their entity's voice through `manage_character (action: signal)` (REQ-078). A `signal="voice_feedback"` with a `value` containing a corrected dialogue snippet SHALL cause the server to perform three actions. Action (a): append the corrected snippet to the entity's `voice_examples` array (REQ-077), tagged `[player-corrected]` with the original snippet context. Action (b): record a `[voice-feedback]` entry in the audit log (REQ-040) with the original and corrected text. Action (c): surface the correction in `badge_briefing` under the entity's personality group as a `[voice-corrected]` annotation on the relevant voice example.

**REQ-344b — Voice example feedback (Part b).**
A correction replaces the AI-generated snippet's `dialogue` text while preserving `context` and `tag` fields. The `[player-corrected]` annotation SHALL render visually distinct from synthesis `[supplementary]` tags (REQ-080) and Codex `[codex-corrected]` tags (REQ-347) in `badge_briefing` — each annotation reflects a different provenance tier (player feedback, community synthesis, cross-Novel Codex import). The Player may issue up to 3 corrections per session (configurable via `TTRPG_MAX_VOICE_CORRECTIONS_PER_SESSION`); exceeding the limit SHALL return `[WARNING] Voice correction limit reached for this session.`.

**REQ-344c — Voice example feedback (Part c).**
The limit resets on `TTRPG_SESSION_ID` change per REQ-237. Voice corrections SHALL be capturable to the Codex for cross-Novel persistence per REQ-347. *Acceptance criterion:* `manage_character (action: signal, "voice_feedback", "She wouldn't say that — she'd say 'The door is trapped. Stand back.'")` appends a `[player-corrected]` snippet. `badge_briefing` shows the correction. `manage_character (action: sheet)` shows the updated voice example. Fourth correction in same session returns `[WARNING]`. Session ID change resets the limit. _Check:_ T394.
**REQ-347a — Voice feedback codex capture (Part a).**
Voice feedback corrections stored in entity `voice_examples` per REQ-344 SHALL be capturable to the Codex (REQ-321) via `manage_codex (action: capture, "voice_profile", entity_id, update_source=true)`. A Codex entry of kind `voice_profile` SHALL store the entity's name, the corrected dialogue snippets with preserved `context` and `tag` fields, the original AI-generated text for each correction, the Novel slug where the GM made corrections, and the entity's background text.

**REQ-347b — Voice feedback codex capture (Part b).**
When `manage_codex (action: import)` imports a `voice_profile` into a Novel, the corrected voice examples SHALL populate the matching entity's `voice_examples` field tagged `[codex-corrected]`, visually distinct from `[player-corrected]` (REQ-344) and `[supplementary]` (REQ-080) in `badge_briefing` rendering. A Codex `voice_profile` SHALL NOT contain mechanical stats — it carries only personality and voice fields (REQ-077).

**REQ-347c — Voice feedback codex capture (Part c).**
The `update_source` flag SHALL push Novel-level voice corrections back to the source Codex entry in-place, matching the bidirectional sync contract of REQ-321. *Acceptance criterion:* Call `manage_character (action: signal, "voice_feedback", "She wouldn't say that — she'd say 'Stand back.'")` on an entity. Call `manage_codex (action: capture, "voice_profile", entity_id, update_source=true)` — assert Codex entry created with corrected dialogue, original text, and Novel provenance. Call `manage_codex (action: import, "<id>")` into a new Novel — assert entity voice_examples tagged `[codex-corrected]`. _Check:_ T397.
**REQ-345a — Background-derived knowledge (Part a).**
Character knowledge SHALL extend beyond presence-scoped percepts (REQ-308). When an entity's personality fields include a populated `background` string (REQ-077), the `knowledge_state` briefing section (REQ-286) SHALL include a `background_knowledge` subsection. The subsection lists the entity's background text and a boundary directive for the AI narrator. The directive reads: "The character may know things their background implies — regional geography from 'soldier', academic knowledge from 'sage', underworld contacts from 'criminal' — without needing to have witnessed them in a scene.

**REQ-345b — Background-derived knowledge (Part b).**
The AI narrator SHALL surface plausible background knowledge when the scene context makes it relevant, and SHALL NOT gate such knowledge on presence." The subsection SHALL appear when `background` has content. The subsection SHALL stay absent when the `background` field is empty. Background knowledge is advisory — it instructs the AI narrator to permit contextual inference but does not populate the `knowledge_state` with explicit facts.

**REQ-345c — Background-derived knowledge (Part c).**
The background string SHALL additionally be matched against lore entry triggers per REQ-350. *Acceptance criterion:* Create entity with `background="Veteran of the Border Wars"`. `badge_briefing` `knowledge_state` includes `background_knowledge` subsection with the background text and boundary directive. Entity with empty `background` — subsection absent. _Check:_ T395.
**REQ-350a — Background lore triggering (Part a).**
An entity's populated `background` string SHALL be tokenized into keywords. The server SHALL match those keywords against the trigger lists (REQ-083) of all active lore entries in the Novel. Lore entries whose triggers intersect the background keyword set SHALL surface in the entity's `badge_briefing` `knowledge_state` subsection tagged `[background-relevant]`, with the lore entry key, a content preview, and the matched trigger word. The match is advisory — it informs the AI narrator that this lore may relate to the character's background but does not automatically reveal the lore's full content or populate `knowledge_state` with explicit facts.

**REQ-350b — Background lore triggering (Part b).**
Background lore matching SHALL NOT fire on lore entries tagged `game_master`-scope (REQ-083 badge_scope) — only `shared`-scope entries produce matches. The match SHALL re-evaluate on every `badge_briefing` render to accommodate lore entry additions and removals during play. *Acceptance criterion:* Create entity with `background="Veteran of the Border Wars"`. Create lore entry `border_treaty` with triggers `["border", "war", "treaty"]` and `badge_scope="shared"`. Call `badge_briefing` — assert `knowledge_state` includes `[background-relevant]` subsection listing `border_treaty` with matched trigger "war".

**REQ-350c — Background lore triggering (Part c).**
Create lore entry `gm_secret` with triggers `["war"]` and `badge_scope="game_master"` — assert it does NOT appear in Player `badge_briefing` background matches. Create entity with empty `background` — assert `[background-relevant]` subsection absent. _Check:_ T400.
**REQ-355a — Secret-countdown coupling (Part a).**
WHEN the GM reveals a secret to an entity via `manage_lore (action: reveal)` (REQ-234) AND a countdown exists whose `scope` or `direction` text references the secret's key, THE server SHALL surface an advisory in the `narrative_threads` briefing section (REQ-281) suggesting the countdown be advanced. The advisory SHALL carry the secret's key, the countdown name, and a prompt for the GM to advance or ignore.

**REQ-355b — Secret-countdown coupling (Part b).**
A navigational coupling — the server suggests; the GM decides. *Acceptance criterion:* Create a secret "betrayal" and a countdown with `scope` containing the term "betrayal." Call `manage_lore (action: reveal, "betrayal", "pc_01")` — assert `badge_briefing` `narrative_threads` includes a countdown-advancement advisory referencing the secret and countdown. Create a secret and countdown with no overlap — assert no advisory. _Check:_ T406.
**REQ-356a — Vow-lore coupling (Part a).**
WHEN the GM sets a vow via `manage_vow (action: set)` (REQ-289) AND an active lore entry exists whose `triggers` or `key` intersect the vow's `name` or `description` text, THE server SHALL surface matching lore entries in the `narrative_threads` briefing section (REQ-281) tagged `[vow-relevant]`. The match SHALL re-evaluate on each `badge_briefing` render. A navigational coupling — lore is surfaced as guidance, not auto-revealed. *Acceptance criterion:* Create lore entry "crown_of_alara" with trigger "crown".

**REQ-356b — Vow-lore coupling (Part b).**
Call `manage_vow (action: set, "Find the Crown", "Retrieve the Crown of Alara", ...)` with at least one party member — assert `badge_briefing` `narrative_threads` includes `[vow-relevant] crown_of_alara` with content preview. Call `manage_vow (action: resolve)` — assert the match no longer appears on next briefing. _Check:_ T407.
**REQ-357a — Story journal-faction coupling (Part a).**
WHEN the GM records a story journal entry of type `consequence` or `moment` via `manage_story (action: record)` (REQ-246), THE server SHALL check for matching factions. When a faction exists whose `goals` text references an entity or location named in the entry, THE server SHALL surface a faction-clock-advancement advisory in the `narrative_threads` briefing section (REQ-281). The advisory SHALL carry the faction name, the matching goal text, the story entry preview, and a prompt for the GM to advance or ignore.

**REQ-357b — Story journal-faction coupling (Part b).**
A navigational coupling — the server suggests; the GM decides. *Acceptance criterion:* Create faction "Merchant Guild" with goal "Control the docks." Call `manage_story (action: record, "consequence", "The docks were destroyed")` — assert `badge_briefing` `narrative_threads` includes faction-clock-advancement advisory referencing the Merchant Guild. Call `manage_story (action: record, "moment", "The sunset was beautiful")` — assert no advisory (no entity or location overlap). _Check:_ T408.
**REQ-358a — Countdown-NPC disposition coupling (Part a).**
WHEN a countdown fires via `manage_countdown (action: advance)` or scene transition (REQ-073, REQ-125) AND an NPC exists whose `location` matches the countdown's `scope`, THE NPC's disposition SHALL shift toward the countdown's `direction`: `hostile` countdowns shift the NPC toward `hostile` disposition; `benign` countdowns shift toward `friendly`. The shift SHALL be one step on the disposition scale — `neutral` to `suspicious`, `friendly` to `neutral`, and so on. The shift SHALL be recorded in the audit log with `[countdown-disposition]` annotation carrying the NPC ID, countdown name, and disposition change.

**REQ-358b — Countdown-NPC disposition coupling (Part b).**
A mechanical coupling — disposition changes automatically on countdown fire. *Acceptance criterion:* Create NPC "Guard" with `disposition="neutral"`, `location="gatehouse"`. Create `hostile`-direction countdown with `scope="gatehouse"`. Fire the countdown — assert Guard's disposition shifts to `suspicious` with `[countdown-disposition]` audit entry. Create `benign`-direction countdown — fire — assert Guard shifts back to `neutral`. NPC outside countdown scope — assert no shift. _Check:_ T409.
**REQ-359a — Relationship-countdown coupling (Part a).**
WHEN a relationship type changes from `ally` to `rival` or `hostile` via `manage_relationship (action: set)` (REQ-236) AND a countdown exists whose `scope` or `direction` text references either entity in the relationship, THE server SHALL surface an advisory in the `narrative_threads` briefing section (REQ-281). The advisory suggests advancing the countdown or creating a new countdown to represent the fallout. The advisory SHALL carry both entity names, the relationship change, and the matching countdown name. A navigational coupling — the server suggests; the GM decides. *Acceptance criterion:* Create countdown with `scope="npc_guard"`.

**REQ-359b — Relationship-countdown coupling (Part b).**
Call `manage_relationship (action: set, "pc_01", "npc_guard", "ally")`. Then call `manage_relationship (action: set, "pc_01", "npc_guard", "rival")` — assert `badge_briefing` `narrative_threads` includes relationship-countdown advisory referencing the countdown. Flip relationship where no matching countdown exists — assert no advisory. _Check:_ T410.
**REQ-360a — Lore-countdown coupling (Part a).**
WHEN the GM creates or updates a lore entry via `manage_lore (action: set)` or `manage_lore (action: update)` (REQ-083), the server SHALL check the lore entry's `triggers`. When those triggers include temporal urgency keywords and no countdown matches the lore entry's `key`, THE server SHALL surface a countdown-creation advisory in the `narrative_threads` briefing section (REQ-281). The urgency keywords are "imminent", "approaching", "deadline", "ticking", and "countdown". The advisory SHALL carry the lore entry key, the matched urgency trigger, and a prompt for the GM to create or ignore.

**REQ-360b — Lore-countdown coupling (Part b).**
A navigational coupling — the server suggests; the GM decides. *Acceptance criterion:* Call `manage_lore (action: set, "impending-raid", "The goblins are marching — they will be here by nightfall.", triggers=["raid", "imminent"])` — assert `badge_briefing` `narrative_threads` includes a countdown-creation advisory referencing "impending-raid" and the "imminent" trigger. Call `manage_lore (action: set, "forest-lore", "The woods are old and deep.", triggers=["forest"])` — assert no advisory (no urgency keywords). Create countdown with matching name — assert advisory suppressed. _Check:_ T411.
**REQ-361a — NPC-vow coupling (Part a).**
(REQ-077) AND the GM calls `badge_briefing`, THE `narrative_threads` section (REQ-281) SHALL include a vow-creation suggestion for each goal-carrying NPC whose goal text length is at or above `TTRPG_VOW_SUGGESTION_GOAL_MIN_CHARS` (§7.6) and does not already match an active vow's `description`. The suggestion SHALL carry the NPC name, the goal text, and a prompt for the GM to create a corresponding vow via `manage_vow (action: set)` (REQ-289). A navigational coupling — the server suggests; the GM decides.

**REQ-361b — NPC-vow coupling (Part b).**
An NPC whose goal text already appears in an active vow's `description` SHALL NOT produce a suggestion. *Acceptance criterion:* Create NPC "Blacksmith" with `goals="Forge the legendary blade Starfang"`. Invoke `badge_briefing` — assert `narrative_threads` includes vow-creation suggestion naming the Blacksmith and their goal. Call `manage_vow (action: set, "Forge Starfang", "Forge the legendary blade Starfang", ...)` with at least one party member — assert suggestion no longer appears. NPC with short goal ("smith stuff") — assert no suggestion. _Check:_ T412.
**REQ-362a — Faction-vow coupling (Part a).**
WHEN a faction exists with a populated `goals` array (REQ-233) AND the GM calls `badge_briefing`, THE `narrative_threads` section (REQ-281) SHALL include a vow-creation suggestion for each faction goal that intersects the party's interests and that does not already match an active vow's `description`. A goal intersects party interests when the goal text references an entity, location, or faction known from lore entries or story journal records. The suggestion SHALL carry the faction name, the matching goal text, and a prompt for the GM to create a vow via `manage_vow (action: set)` (REQ-289).

**REQ-362b — Faction-vow coupling (Part b).**
A navigational coupling — the server suggests; the GM decides. *Acceptance criterion:* Create faction "Thieves Guild" with goal "Steal the Crown of Alara". Create lore entry referencing "Crown of Alara". Invoke `badge_briefing` — assert `narrative_threads` includes faction-vow suggestion naming the Thieves Guild and the crown goal. Create faction with goal that references no known entities — assert no suggestion. _Check:_ T413.
**REQ-363a — Secret-world coupling (Part a).**
The `manage_lore (action: set_secret)` tool (REQ-234) SHALL accept an optional `world_target` parameter that references a world-model room ID (REQ-195). When a secret carries a `world_target`, the secret's triggers SHALL be matched against the room's `room_description` text in addition to scene description text (REQ-083). The secret SHALL surface in `badge_briefing` `narrative_threads` tagged `[world-linked]` when the active scene's `location` resolves to the targeted room. A navigational coupling — the secret is annotated with location context; it does not auto-reveal. *Acceptance criterion:* Create world-model room "Vault".

**REQ-363b — Secret-world coupling (Part b).**
Call `manage_lore (action: set_secret, "vault-trap", "The floor is pressure-plated", world_target="vault")`. Call `manage_scene (action: set, "The strongroom", location="Vault")` — assert `badge_briefing` `narrative_threads` includes `[world-linked]` vault-trap entry. Call `manage_scene (action: set, "The garden", location="Inn")` — assert entry absent. _Check:_ T414.
**REQ-364a — Faction-world coupling (Part a).**
`manage_faction (action: update)` tools (REQ-233) SHALL accept an optional `territory` parameter referencing one or more world-model room IDs (REQ-195). When a faction carries `territory`, the faction's clock and goal surface SHALL appear in `badge_briefing` `narrative_threads` tagged `[territorial]` when the active scene's `location` resolves to a room within the faction's territory. A navigational coupling — the faction is annotated with location context; its clock behavior is unchanged. *Acceptance criterion:* Create world-model room "Throne Room".

**REQ-364b — Faction-world coupling (Part b).**
Call `manage_faction (action: create, "Royal Guard", goals=["Protect the crown"], territory=["throne_room"])`. Call `manage_scene (action: set, "The royal chamber", location="Throne Room")` — assert `badge_briefing` `narrative_threads` includes `[territorial] Royal Guard` with clock state. Call `manage_scene (action: set, "The kitchen", location="Pantry")` — assert faction absent from `narrative_threads`. _Check:_ T415.
**REQ-365a — Server notes narrative coupling (Part a).**
`manage_note (action: set_server)` (REQ-285) SHALL accept an optional `narrative_tag` parameter from the set: `campaign_bible`, `house_rules`, `lore_seed`, or `session_reminder`. Server notes carrying a `narrative_tag` SHALL surface in the `badge_briefing` supplementary guidance alongside synthesis items (REQ-080), tagged with the narrative tag value. Server notes without a `narrative_tag` SHALL remain in the server notes resource only, as current behavior.

**REQ-365b — Server notes narrative coupling (Part b).**
A navigational coupling — server notes serve as GM guidance in the briefing prompt. *Acceptance criterion:* Call `manage_note (action: set_server, "old-gods", "The old gods were banished to the outer dark", narrative_tag="lore_seed")` — assert `badge_briefing` supplementary guidance includes `[lore-seed] The old gods were banished..."`. Call `manage_note (action: set_server, "dm-reminder", "Remind players about the curse", narrative_tag="session_reminder")` — assert surfaces with `[session-reminder]` tag. Call without `narrative_tag` — assert absent from `badge_briefing`.

**REQ-365c — Server notes narrative coupling (Part c).**
Player badge — assert server notes absent from briefing regardless of tag. _Check:_ T416.
**REQ-366a — Observer narrative surface (Part a).**
Under the `observer` badge (REQ-305), the `badge_briefing` SHALL compose narrative surfaces from both Game Master and Player perspectives. The observer sees scene state and scene type (REQ-076, REQ-087) from the GM surface. The observer sees entity presence and personality (REQ-307, REQ-077) from the Player surface. The observer sees the combined narrative threads from both perspectives (REQ-281), plus an orientation directive indicating the AI narrates from an omniscient perspective. The observer badge SHALL NOT see GM-only surfaces — secrets (REQ-234), faction clock states (REQ-233), countdown tick positions (REQ-073), or the GM context (REQ-232).

**REQ-366b — Observer narrative surface (Part b).**
The observer SHALL NOT mutate state — the read-only contract of REQ-305 applies to all narrative tools. Synthesis content (REQ-159) SHALL render in the observer `badge_briefing` under the same badge-filtering rules as the Player badge: game_master-scoped synthesis items are hidden; shared-scope items are visible. The observer SHALL have read-only access to world-model inspection tools — `run_command (action: resolve)` (REQ-323), parser `look` and `examine` commands, and resource reads (`room://<id>`, `thing://<id>`, `world://map`) — consistent with the state-query permission of REQ-305. World-model resource reads render at the observer's unfiltered state depth (REQ-305). _Check:_ T417.

**REQ-366c — Observer narrative surface (Part c).**
The observer `badge_briefing` SHALL include presence markers and `knowledge_state` for all entities present in the Novel — the observer sees what the AI (playing both roles) knows for every character. Entity presence markers (REQ-307) and knowledge scoped by attendance (REQ-308) appear unfiltered under the observer badge, matching the GM-level visibility contract: the human watches the AI auto-play, so no entity's percepts stay hidden. *Acceptance criterion:* Call `set_badge("observer")` on a populated Novel.

**REQ-366d — Observer narrative surface (Part d).**
Assert `badge_briefing` includes scene state, entity personality, and narrative threads with omniscient-role orientation directive. Assert `badge_briefing` includes `[not present]` markers and `knowledge_state` for all entities (not just the active entity). Assert `badge_briefing` excludes secrets, faction clocks, countdown positions, and GM context. Assert `manage_scene (action: set, "test")` returns `[FORBIDDEN]` as before. _Check:_ T417.
**REQ-346a1 — Narrative coherence attestation (Part a1).**
Before handoff (§9), the builder SHALL include in DECISIONS.md (6) a `narrative_coherence` attestation recording three points. Point (a): every narrative-critical REQ is implemented — the verification workflow G7 narrative coherence attestation passed. Point (b): the `badge_briefing` prompt, when rendered against a populated Novel, includes all decision-critical and supplementary narrative sections as defined by REQ-109. Point (c): a smoke-session transcript (5+ turns of cooperative play) demonstrates that the server's narrative surfaces support coherent story flow. The smoke-session transcript SHALL be embedded or linked in DECISIONS.md (6).

**REQ-346a2 — Narrative coherence attestation (Part a2).**
A build missing this attestation is a handoff defect. *Acceptance criterion:* DECISIONS.md (6) contains a `narrative_coherence` section sub-headed `@section evidence` with the three attestation points and an embedded or linked smoke-session transcript. _Check:_ T396, T403.
**REQ-346b — Narrative coherence attestation (Part b).**
The `spec_health` `narrative_coherence` flag SHALL report a disposition of `pass`, `partial`, or `fail`. `pass` requires every server-side §5.12 REQ to be implemented and the attestation block to be recorded; `partial` requires at least one §5.12 REQ implemented; `fail` applies otherwise. A `fail` disposition blocks handoff (§9); a `partial` disposition goes into the record as a non-blocking finding with a re-activation condition. _Check:_ T403.

---

### 5.13 Holodeck Coupling Model

**REQ-369a — Holodeck archetype taxonomy (Part a).**
Every Novel property group defined in §7.7 SHALL be assigned one or more archetypes — Temporal, Entity-bearing, Scene-anchored, Knowledge-carrying, Narrative-memory, Spatial, Relational, Decision, Guidance, Session, Ruleset Wisdom, or Mechanical — as defined in §7.7.0. Every cross-property coupling in §7.7.1 SHALL trace to one or more coupling pattern rules (P1–P61, §7.7.0). A coupling that does not trace to a pattern rule is a spec defect.

**REQ-369b — Holodeck archetype taxonomy (Part b).**
Archetypes tagged `[content source]` denote input sources that fill property groups — the derivation skips them in the coupling cross-product. `npm run validate` SHALL verify that every coupling row in §7.7.1a cites a valid pattern rule. *Acceptance criterion:* `npm run validate` reports no untraced coupling rows and no coupling row with an invalid or missing pattern rule reference. _Check:_ T420, T436, T437, T438, T814.
**REQ-370a — Coupling derivation (Part a).**
Every coupling row in §7.7.1a SHALL cite a pattern rule whose source and target archetypes match the row's property-group archetypes (§7.7.0, §7.7.1b). Every pattern rule in §7.7.0 (P1–P61) SHALL have at least one coupling row in §7.7.1a. A pattern rule with zero coupling rows is a spec defect. A coupling row citing a mismatched pattern rule is a spec defect. A `[non-property]` row (single-property snapshot or tool delegation) is exempt from archetype matching but counts toward its rule's coverage. `npm run validate` SHALL verify both conditions. Property groups classified as `[content source]` do not participate in coupling derivation — the properties they populate couple via their own archetype rules (§7.7.0). _Check:_ T815.

**REQ-370b — Coupling derivation (Part b).**
The coupling completeness register (§7.7.1b previous) no longer exists — the derivation contract replaces it. *Acceptance criterion:* `npm run validate` reports no pattern rules with zero coupling rows and no coupling rows with mismatched archetype assignments. _Check:_ T421 (amended), T434, T435.
**REQ-370c — Coupling derivation (Part c).**
A state surface is a Novel property group when it is story content whose mutations can affect another property group and which mutates through its own tool actions; otherwise it is a registry surface in §7.7.0a. A surface that gains cross-property effects SHALL be promoted to the property table or declared a sub-surface of the group it depends on. A persisted surface SHALL appear in the property table, in §7.7.0a, or in both when its lifecycle departs from its property group's default. *Acceptance criterion:* a surface present in neither table fails `npm run validate`. _Check:_ T420, T816.
**REQ-371a — Ruleset Wisdom as rendered reality (Part a).**
Ruleset Wisdom content the server carries at runtime — `[vendor]`-tagged items per §11.4 — SHALL be rendered as first-class server behavior, not advisory guidance. Ruleset-native (`[ruleset]`) items are artifact-scope (§6.3): verified by the Phase 1 enrichment metrics; a pre-built host does not inject them into runtime state. WHERE host-carried Wisdom content describes pacing patterns, dramatic structure, NPC voice conventions, or encounter design, THE server SHALL mechanically enact those patterns per the coupling contracts defined in §7.7.0 (P5–P11). The GM may override individual Wisdom items via `manage_synthesis (action: deactivate)`. Ruleset Wisdom survives `manage_synthesis (action: revert)`.

**REQ-371b — Ruleset Wisdom as rendered reality (Part b).**
Wisdom items the host carries whose Mechanical coupling remains unimplemented SHALL render as Navigational suggestions until the builder implements the coupling. *Acceptance criterion:* An NPC created in a Novel with active Ruleset Wisdom carries voice_examples, goals, and personality patterns without manual GM activation. A countdown created from Wisdom pacing patterns advances automatically on scene transitions. Deactivating the responsible Wisdom item suppresses the mechanical behavior. _Check:_ T422, T428, T496.
**REQ-374a — Archetype coverage (Part a).**
Builder SHALL verify during convergence Phase 1 that every Novel property group defined in §7.7 carries at least one Holodeck archetype from the set defined in §7.7.0, or the `[content source]` marker for groups populated by content sources per REQ-369b. A property group with neither produces zero couplings, which the Phase 2 coupling metric cannot detect. The Archetype coverage metric owns the threshold (§6.5).

**REQ-374b — Archetype coverage (Part b).**
Missing archetype assignments SHALL be resolved by re-reading §7.7.0 definitions and reassigning archetypes per the coupling pattern rules that govern each group's behavioral nature. *Acceptance criterion:* Every property group in §7.7 carries ≥1 archetype. A group missing an archetype causes this metric to fail, directing the builder to re-read and re-classify before proceeding to Phase 2. _Check:_ T425, T439.
**REQ-375a — Wisdom mechanical coupling rate (Part a).**
Synthesis population meets its threshold, the builder SHALL verify that Wisdom items extracted from the ruleset include Mechanical couplings — not exclusively Navigational ones. The metric measures Wisdom items classified with Mechanical coupling nature per §7.7.1a divided by the total Wisdom items extracted, with its threshold defined in §6.5. A build where all Wisdom items are Navigational meets the Synthesis population metric but violates REQ-371's intent — the ruleset's guidance SHALL render as server behavior.

**REQ-375b — Wisdom mechanical coupling rate (Part b).**
The builder SHALL improve the rate by re-reading ruleset source sections where the text carries strong behavioral language (procedures, pacing directives, structural patterns). The builder then re-classifies items from Navigational to Mechanical where the coupling contract supports it. *Acceptance criterion:* The Wisdom mechanical coupling rate meets the §6.5 threshold. A build with Wisdom items exclusively Navigational causes this metric to fail, directing the builder to re-classify. _Check:_ T426.
**REQ-376a1 — Holonovel Pattern Buffer traceability (Part a1).**
The builder SHALL ensure at least one Holonovel Pattern Buffer sub-workflow exercises each requirement in §5.10 (World-Model Layer), §5.12 (Narrative Architecture), §5.13 (Holodeck Coupling Model), §5.15 (Mechanical Coupling), and the world-model error contracts of REQ-367 (World-model property contracts). The builder records a Holonovel sub-workflow-to-REQ mapping in DECISIONS.md (6) — one entry per covered REQ, naming the sub-workflow(s) that exercise it. When a REQ in these sections changes during a holonovel package version advance, the builder re-examines every sub-workflow mapped to it.

**REQ-376a2 — Holonovel Pattern Buffer traceability (Part a2).**
Gaps — a REQ in the covered sections with no mapped sub-workflow — go into the log as process-compliance findings and SHALL resolve before the holonovel package publishes. New REQs added to the covered sections during a spec revision require the builder to propose at least one new Holonovel Pattern Buffer sub-workflow exercising their contract; the proposal is a finding, not a blocker. *Acceptance criterion:* After a full Holonovel Pattern Buffer run, DECISIONS.md (6) contains a Holonovel sub-workflow-to-REQ mapping covering every REQ in the specified sections.

**REQ-376a3 — Holonovel Pattern Buffer traceability (Part a3).**
Gaps detected by `npm run validate` are errors that block assembly. _Check:_ T431.

---

### 5.14 Content Sources

**REQ-372a — Supplementary ruleset import (Part a).**
The server SHALL support runtime import of supplementary TTRPG rulesets via `manage_ruleset (action: import_supplementary)`. Import is Novel-scoped — each Novel records its active supplementary rulesets under `supplementary_rulesets: [<slug>, ...]`. Import IS reversible via `manage_ruleset (action: remove_supplementary)`.

**REQ-372b — Supplementary ruleset import (Part b).**
WHEN the server imports a supplementary ruleset, THE server SHALL run extraction against the supplementary source per REQ-011 and REQ-225, recording confidence and content hash in Novel metadata. The server SHALL register extracted mechanics as MCP tools per REQ-020 and REQ-373. The server SHALL render extracted Ruleset Wisdom per REQ-371 (P5–P11). The server SHALL record the supplementary ruleset's slug and content hash in the Novel's metadata. On Novel resume, the server SHALL re-resolve supplementary rulesets, surfacing `[supplementary-gap]` in `spec_health` if a source file is missing or hash-mismatched. Import is Game Master only, under the Editor badge.

**REQ-372c — Supplementary ruleset import (Part c).**
Supplementary rulesets do not affect other Novels — tools and Wisdom are Novel-scoped. The server MAY cache extraction results across Novels that import the same supplementary source. The `manage_ruleset (action: remove_supplementary)` action deactivates all tools and Wisdom from the supplementary ruleset in the current Novel. State derived from supplementary content (NPCs created from supplementary stat blocks, lore from supplementary Wisdom) persists — the tools that created them are no longer available.

**REQ-372d — Supplementary ruleset import (Part d).**
WHEN the builder's build does not register supplementary mechanics as tools at runtime, THE builder SHALL record a waiver in DECISIONS.md (5) citing the constraint, whether a stack limitation or a build-scope decision. Supplementary ruleset import SHALL then be limited to Ruleset Wisdom only; mechanics from supplementary sources require a full rebuild. The waiver SHALL re-evaluate on each builder version. *Acceptance criterion:* Call `manage_ruleset (action: import_supplementary, source: "xanathars-guide.md")` in a Novel — assert new spells, classes, and Wisdom appear in `tools/list`, `badge_briefing`, and `manage_synthesis (action: list)`. Assert Wisdom mechanically couples per P5–P11.

**REQ-372e — Supplementary ruleset import (Part e).**
Call `manage_ruleset (action: import_supplementary, source)`, then `manage_ruleset (action: remove_supplementary, slug)` — assert imported Wisdom is removed. End Novel and resume — assert the supplementary ruleset re-resolves. Move the source file — assert `[supplementary-gap]` in `spec_health`. _Check:_ T423.
**REQ-373a1 — Dynamic tool registration (Part a1).**
The server SHALL support registration of additional MCP tools at runtime when supplementary rulesets import (REQ-372). Dynamically registered tools SHALL conform to the same contracts as build-time tools. The contracts include the response prefix (REQ-001), error taxonomy (REQ-002), roll transparency (REQ-003), source quoting (REQ-061), and badge gating (REQ-032). The `tools/list` output SHALL include dynamically registered tools alongside build-time tools. The `tools/list` output SHALL annotate dynamically registered tools with their source supplementary ruleset slug.

**REQ-373a2 — Dynamic tool registration (Part a2).**
When the server removes a supplementary ruleset (REQ-372), its tools SHALL deregister — `tools/list` and tool invocation SHALL behave as if the tools never existed. *Acceptance criterion:* After `manage_ruleset (action: import_supplementary)`, `tools/list` includes new tools annotated with source slug. Tool invocation produces `[OK]` with response prefix, error taxonomy, and source quoting. After `manage_ruleset (action: remove_supplementary)`, tools are absent from `tools/list` and invocation returns `[NOT_FOUND]` (tool not recognized by the MCP layer). _Check:_ T424.

---

### 5.15 Mechanical Coupling

**REQ-377a — Mechanical coupling extraction (Part a).**
During Discovery (§6.3), after extracting mechanical tools from categories 1–6, the builder SHALL identify which mechanical tools carry Holodeck coupling effects. A tool carries coupling effects when the ruleset's own text describes outcomes that affect the game world beyond immediate mechanical resolution. The outcomes include destroying objects, lighting or dousing light sources, creating or removing obstacles, changing environments, revealing information, and applying lasting conditions to entities.

**REQ-377b — Mechanical coupling extraction (Part b).**
For each qualifying tool, the builder SHALL record coupling metadata in three parts. The target archetype is Spatial, Entity-bearing, Temporal, or Knowledge-carrying. The coupling nature is Mechanical (for deterministic effects the ruleset describes as automatic) or Navigational (for effects requiring GM interpretation). The triggering condition is drawn from the ruleset text. The metadata populates the Mechanics property group per the Mechanical archetype (§7.7.0).

**REQ-377c — Mechanical coupling extraction (Part c).**
Confidence labels apply per coupling entry. The HIGH label applies when the ruleset text unambiguously describes a world-affecting outcome. The MEDIUM label applies when the effect is implied but not explicit. The LOW label applies when the builder infers coupling from genre convention alone. *Acceptance criterion:* A build against D&D 5e SRD produces coupling metadata for Fireball (Spatial, destruction — HIGH), Darkness (Spatial, extinguishing — HIGH), Light (Spatial, illumination — HIGH), and Hold Person (Entity-bearing, condition — HIGH). Each entry carries source anchor and confidence label.

**REQ-377d — Mechanical coupling extraction (Part d).**
A ruleset-free build produces `[ruleset-free]` annotation. _Check:_ T432.
**REQ-378a — Mechanical coupling verification (Part a).**
The convergence loop SHALL verify Mechanical coupling population: at least one mechanical tool per extraction category (Concepts, Entities, Actions, Tables, Resolution, Roles) carries coupling metadata; the total coupling entries meet the §6.5 threshold; and Mechanical (automatic) couplings meet the §6.5 share — a category with zero coupling entries is a finding. *Acceptance criterion:* A build against a ruleset with 200+ indexed mechanical items produces mechanical coupling entries that meet the §6.5 thresholds.

**REQ-378b — Mechanical coupling verification (Part b).**
At least one coupling is Mechanical (automatic), not Navigational. A ruleset-free build produces `[ruleset-free]` annotation for all mechanical coupling metrics. _Check:_ T433.

### 5.16 Multi-Ruleset Build

**REQ-379a — Tool namespacing (Part a).**
`ruleset` annotation — the ruleset slug for ruleset-derived tools, or `null` for infrastructure tools. Ruleset-derived tools carry a `<slug>_` prefix in their registered name. Infrastructure tools — those in the World, Novels, Badges & Workflow, and Narrative REQ-020 categories — SHALL carry no prefix. The set of ruleset-derived tools is the union of tools classified during Discovery (§6.3) as Concepts-derived, Entities-derived, Actions-derived, Tables-derived, Resolution-derived, or Roles-derived.

**REQ-379b — Tool namespacing (Part b).**
Tool names that clash between two rulesets under the prefix scheme (e.g., both rulesets extract a tool named `roll_skill_check`) resolve through the prefix — the tool names stay distinct on the registry surface. The mapping of prefix to ruleset slug SHALL be recorded in DECISIONS.md (1) during package construction (§6.4.2) and reported in `spec_health` under a `ruleset_prefix_map` field.

**REQ-379c — Tool namespacing (Part c).**
A tool whose `ruleset` annotation does not match any known ruleset is a registration defect. *Acceptance criterion:* `tools/list` for a host with D&D and Starfinder packages loaded reports `dnd5e_roll_skill_check` with `ruleset: "dnd5e"`, and `starfinder_roll_skill_check` with `ruleset: "starfinder"`. `manage_npc (action: create)` carries `ruleset: null`. `spec_health.ruleset_prefix_map` maps each prefix to its ruleset slug. _Check:_ T440.
**REQ-380a — Novel ruleset binding (Part a).**
The `manage_novel (action: create)` tool SHALL accept a `ruleset` parameter — a ruleset slug matching a prefix in the server's `ruleset_prefix_map`. The Novel's `ruleset` field SHALL stay immutable for the Novel's lifetime except the single audited migration path (REQ-380c). The `manage_novel (action: resume)` tool SHALL restore the bound ruleset from the Novel's persisted state. The `manage_archive (action: clone)` tool SHALL preserve the source Novel's ruleset. The `manage_novel (action: switch)` tool, to a Novel bound to a different ruleset, SHALL activate that Novel's ruleset scope — the ruleset-derived tool surface changes to match. A ruleset slug absent from `ruleset_prefix_map` returns `[ERROR] [INVALID_INPUT]` with valid rulesets enumerated.

**REQ-380b — Novel ruleset binding (Part b).**
A conformant server with exactly one ruleset MAY accept `manage_novel (action: create)` without the `ruleset` parameter, defaulting to that single ruleset. The default preserves backward compatibility with single-ruleset servers built before multi-ruleset support. *Acceptance criterion:* `manage_novel (action: create, "greyhawk", ruleset="dnd5e")` succeeds and the Novel's `ruleset` field is `"dnd5e"`. Subsequent calls to `dnd5e_roll_skill_check` succeed against this Novel. `manage_novel (action: create, "absalom", ruleset="starfinder")` succeeds with `ruleset: "starfinder"`.

**REQ-380c — Novel ruleset binding (Part c).**
Calling `dnd5e_lookup_spell` against the Starfinder Novel returns an error per REQ-381. *Acceptance criterion:* A ruleset-free Novel (created with no `ruleset` field) binds to an installed slug via `manage_ruleset (action: bind)` — a Game Master or Editor operation, audited and one-way — and gains that slug's tools. Binding SHALL refuse `[ERROR] [STATE_CONFLICT]` when the Novel already carries mechanics-derived state under a different or no ruleset. _Check:_ T441, T451.
**REQ-381a — Ruleset-scoped tool gating (Part a).**
When a Novel with ruleset scope `X` is active, only tools whose `ruleset` annotation is `X` or `null` SHALL be callable. A call to a tool annotated with a different ruleset scope returns `[ERROR] [INVALID_INPUT]` with the corrective action stating the active Novel's ruleset and directing the caller to tools matching that ruleset. The ruleset gating is independent of badge gating (REQ-032) — both filters apply. A call that passes badge gating but fails ruleset gating returns `[ERROR] [INVALID_INPUT]` with the active Novel's ruleset named in the corrective action.

**REQ-381b — Ruleset-scoped tool gating (Part b).**
A call that fails both returns `[ERROR] [FORBIDDEN]` (badge gating takes precedence in the response taxonomy). Ruleset scope applies to every MCP surface: `tools/list` SHALL, when invoked with `scope=all`, include all registered tools regardless of active Novel, with tools whose ruleset scope does not match the active Novel's scope annotated with an `inapplicable` hint — their descriptions remain visible for discoverability. The default scoped listing is governed by REQ-391. `resources/list` and `prompts/list` SHALL include all entries; resources and prompts whose content draws from a ruleset model SHALL badge-filter and ruleset-filter their output.

**REQ-381c — Ruleset-scoped tool gating (Part c).**
When no Novel is active, all tools are callable and no ruleset gating applies — the server operates with full cross-ruleset access. *Acceptance criterion:* With a D&D-bound Novel active, `starfinder_roll_skill_check` returns `[ERROR] [INVALID_INPUT]` naming the active Novel's ruleset as `dnd5e`. With no Novel active, the same call succeeds. `tools/list` with `scope=all` includes all tools with `inapplicable` annotations on mismatched-ruleset tools. _Check:_ T442.
**REQ-382a — Per-ruleset extraction isolation (Part a).**
Each ruleset's extraction model SHALL stay isolated from every other ruleset's model. The isolated model includes the search index, canonical lookup catalogues (spells, equipment, monsters, conditions, classes, abilities), generation tables, condition registry, constraint override catalog, and mechanical coupling metadata. A `manage_ruleset (action: search)` call under a D&D-bound Novel searches only the D&D index.

**REQ-382b — Per-ruleset extraction isolation (Part b).**
The same query under a Starfinder-bound Novel searches only the Starfinder index. The `lookup_spell`, `lookup_equipment`, `lookup_monster`, and `lookup_class` tools, plus analogous lookup tools, SHALL search only their ruleset's catalogue. The `resolve_mechanic (action: roll)` tool SHALL enumerate only tables extracted from the active Novel's ruleset. The `run_command (action: suggest)` tool SHALL return only tool suggestions from the active Novel's ruleset. `spec_health` SHALL report per-ruleset extraction metrics. *Acceptance criterion:* `manage_ruleset (action: search, "fireball")` under a D&D Novel returns D&D Fireball results with source anchors in the D&D ruleset; the same query under a Starfinder-bound Novel returns Starfinder results or `[NOT_FOUND]`.

**REQ-382c — Per-ruleset extraction isolation (Part c).**
The same tool called under the wrong Novel returns per REQ-381. `spec_health` reports `ruleset_dnd5e` and `ruleset_starfinder` sections with independent counts. _Check:_ T443.
**REQ-383a — Host ruleset health (Part a).**
`spec_health` SHALL report per-ruleset metrics in a `ruleset_health` object keyed by ruleset slug. Each slug entry contains: confidence scores (overall and per-file), indexed counts (anchors, concepts, entity types, actions, tables, procedures, guidance items, synthesis items per module), MUST-action coverage, defect count, and verification workflow dispositions. A `combined` summary reports total tool count, total resource count, total prompt count, active Novel count, and the `ruleset_prefix_map`. The per-ruleset sections SHALL be absent when the build is not yet complete.

**REQ-383b — Host ruleset health (Part b).**
Player-badge calls SHALL filter per-ruleset sections: the Player sees only metrics for the active Novel's ruleset (if a Novel is active with a badge) or no per-ruleset sections (if no Novel is active). The `combined` summary section is visible to all badges. *Acceptance criterion:* A host with D&D and Starfinder packages loaded reports `spec_health.ruleset_health.dnd5e` and `ruleset_health.starfinder` with independent counts, plus a `combined` section with the prefix map. Under a Player badge with a D&D Novel active, only `ruleset_health.dnd5e` is visible. _Check:_ T444.
**REQ-384a — Cross-ruleset Novel switching (Part a).**
`manage_novel (action: switch, slug)` SHALL activate the target Novel's ruleset scope. The ruleset-derived tool surface — which lookup tools, which dice-resolution tools, which generation tables, which `manage_ruleset (action: search)` index, which `run_command (action: suggest)` suggestions, and which condition registry — SHALL change to match the activated Novel's ruleset. Switching between Novels of different rulesets SHALL NOT corrupt either Novel's state. The `badge_briefing` prompt SHALL recompose using the activated Novel's ruleset model.

**REQ-384b — Cross-ruleset Novel switching (Part b).**
Infrastructure tools and their state (scene, NPCs, world model, lore, countdowns) stay unchanged — they operate on the activated Novel's data regardless of ruleset. Switching Novels SHALL be an audited mutation with the source and destination slugs and their rulesets recorded. *Acceptance criterion:* Switching from a D&D Novel (slug `greyhawk`) to a Starfinder Novel (slug `absalom-station`) changes the `badge_briefing` to use Starfinder terminology, makes `starfinder_roll_skill_check` callable, and makes `dnd5e_roll_skill_check` return per REQ-381. The D&D Novel's state is unchanged on disk.

**REQ-384c — Cross-ruleset Novel switching (Part c).**
Switching back restores D&D ruleset scope. The audit log records both switches with ruleset metadata. _Check:_ T445.
**REQ-385a — command suggest cross-ruleset scoping (Part a).**
`run_command (action: suggest)` SHALL return only tool suggestions whose `ruleset` annotation matches the active Novel's ruleset scope, plus infrastructure tools. When the world model is populated, `run_command (action: suggest)` SHALL also return parser-command suggestions (per REQ-319) — these are infrastructure and unrestricted. A `run_command (action: suggest)` call with no Novel active SHALL return `[ERROR] [STATE_CONFLICT]` directing the caller to create or resume a Novel. The action-suggestion catalogue is drawn from the active Novel's ruleset model.

**REQ-385b — command suggest cross-ruleset scoping (Part b).**
Suggestions SHALL use the prefixed tool names for ruleset-derived tools. *Acceptance criterion:* `run_command (action: suggest, "attack the goblin")` under a D&D Novel returns `dnd5e_roll_weapon_attack` as a suggestion. The same intent under a Starfinder Novel returns `starfinder_roll_weapon_attack`. Neither returns the other ruleset's tool. _Check:_ T446.
**REQ-386a — Cross-ruleset import rejection (Part a).**
`manage_archive (action: import)` SHALL validate the imported Novel's `ruleset` field against the server's known ruleset slugs (from `ruleset_prefix_map`). An import whose ruleset does not match any known slug returns `[ERROR] [INVALID_INPUT]` with valid rulesets enumerated. The import succeeds when the ruleset is known — the imported Novel's ruleset is preserved as-is. `manage_character (action: import, roster_id)` SHALL validate that the Roster entry's ruleset matches the active Novel's ruleset scope.

**REQ-386b — Cross-ruleset import rejection (Part b).**
A mismatch returns `[ERROR] [STATE_CONFLICT]` naming the entry's ruleset and the Novel's ruleset. `manage_archive (action: export)` SHALL include the Novel's `ruleset` field in the export manifest. A Novel exported from one host is importable into any conformant host that recognizes its ruleset slug. *Acceptance criterion:* Exporting a D&D Novel includes `ruleset: "dnd5e"` in the manifest. Importing a Starfinder Novel into a D&D + Mothership host rejects with valid rulesets enumerated. Importing a character from a Starfinder Roster entry into a D&D Novel rejects with both rulesets named. _Check:_ T447.
**REQ-387a — Codex ruleset annotation (Part a).**
Every codex entry SHALL record a `ruleset` field — a slug matching an entry in the server's `ruleset_prefix_map`, or `null` for ruleset-agnostic entries. The `manage_codex (action: set)` tool SHALL default the `ruleset` field to the active Novel's ruleset scope when one is active, or leave it `null` when no Novel is active (the caller MAY override). The `manage_codex (action: capture)` tool SHALL default `ruleset` to the source Novel's ruleset scope. The `manage_codex (action: list)` tool SHALL support a `ruleset` filter parameter, returning only entries whose `ruleset` matches or is `null`. The `manage_codex (action: import)` tool, into a Novel, SHALL show only entries whose `ruleset` matches the Novel's ruleset or is `null`.

**REQ-387b — Codex ruleset annotation (Part b).**
A `manage_codex (action: import)` of a ruleset-specific entry (e.g., a D&D spell) into a Novel of a different ruleset returns `[ERROR] [STATE_CONFLICT]` naming both rulesets. *Acceptance criterion:* `manage_codex (action: list, ruleset="dnd5e")` returns D&D-tagged entries plus untagged entries. `manage_codex (action: list, ruleset="starfinder")` returns Starfinder-tagged entries plus untagged entries — no D&D entries. `manage_codex (action: import)` of a D&D spell codex entry into a Starfinder Novel is rejected. _Check:_ T448.

### 5.17 Ruleset Packages

**REQ-389a — Ruleset package format (Part a).**
A ruleset package is a self-contained declarative artifact produced by the Package step (§6.4.2). The package SHALL contain the extracted model, the full-text search index, tool schemas with execution logic expressed as data, resource and prompt definitions, a content hash, and a version manifest naming the host version it was built against. The host SHALL load a package without reading or re-parsing ruleset Markdown source, using only the prebuilt index and model the package ships.

**REQ-389b — Ruleset package format (Part b).**
A package whose declared content hash does not match its contents SHALL be rejected at load with its slug and the expected and received hashes reported; the host SHALL surface the rejection in `spec_health` and continue serving other packages. *Acceptance criterion:* A package built via the Package step loads once and serves `manage_ruleset (action: search)`, lookups, and dice tools with no source-Markdown access; a package with a corrupted manifest is rejected by slug without affecting loaded packages. _Check:_ T452.

**REQ-389c — Ruleset install surface (Part c).**
The `manage_ruleset (action: install)` tool SHALL validate slug uniqueness and package-format compatibility before activation. The `manage_ruleset (action: remove)` tool SHALL deregister the package's tools, resources, and prompts and SHALL refuse while any active Novel binds to its slug. The `manage_ruleset (action: list)` tool SHALL report each installed package with installed-versus-loaded state. All three are GM or Editor operations and SHALL be audited. *Acceptance criterion:* Installing a package with a duplicate slug or an incompatible package-format fingerprint fails with the reason named; removing a package with a Novel still bound to it returns `[ERROR] [STATE_CONFLICT]`; `manage_ruleset (action: list)` distinguishes loaded from installed-but-idle packages. _Check:_ T453.

**REQ-430 — Ruleset tool-quality conformance.**
Every tool schema shipped in a ruleset package SHALL satisfy the TDQS conformance contract of REQ-552. Ruleset tools SHALL be namespaced by slug prefix, and a package's aggregate `tools/list` contribution SHALL stay within the configured token budget. The Package step (§6.4.2) and the package emitter (REQ-563) SHALL refuse to emit a package whose tool schema fails a hard gate or exceeds the budget. The host SHALL validate each installed package's tool schemas at load and surface each non-conformant tool in `spec_health` under `ruleset_package_alerts` without blocking loading. *Acceptance criterion:* a non-conformant generated tool fails `build-ruleset` naming it; a conformant source emits; a non-conformant installed schema is flagged in `spec_health`. _Check:_ T512, T648.

**REQ-432a — Vendor ruleset package certification (Part a).**
A ruleset package built from a content source recorded in Appendix U SHALL ship a `source_license` field in its version manifest naming the license and the Appendix U row. `build-ruleset` SHALL populate the field from the source registry (REQ-421). The host SHALL surface `licensed` and `source_license` in `manage_ruleset (action: list)` output.

**REQ-432b — Vendor ruleset package certification (Part b).**
A vendor package whose license the Appendix U does not record SHALL flag `[license-unattributed]` in `spec_health` and stay inactive.
*Acceptance criterion:* a fixture package whose manifest names an Appendix U license lists it in `manage_ruleset (action: list)`; a package with a missing license row is flagged and held inactive; the handoff license footer (H11) renders vendor packages. _Check:_ T517.

**REQ-390a — Lazy ruleset hydration (Part a).**
On startup the host SHALL scan the install directory, validate package integrity and version compatibility, and record installed-package metadata. Search-index loading and model hydration for an installed package SHALL be deferred until that package is first used — a Novel bound to it is activated, or one of its derived tools is called (REQ-558). A tool call for a ruleset that is not installed, or whose package fails to load, SHALL return `[ERROR] [STATE_CONFLICT]` naming the defect.

**REQ-390b — Lazy ruleset hydration (Part b).**
Cold start — process start to first tool response — SHALL meet the REQ-100 tier for the single largest installed package regardless of the total installed set. The aggregate installed size SHALL NOT add startup time. `spec_health` SHALL report `rulesets_installed`, `rulesets_hydrated`, and aggregate installed index bytes, and computing that report SHALL NOT hydrate an installed package. *Acceptance criterion:* A host with five installed packages starts within the single-largest-package tier, hydrates only packages actually used, and reports the count hydrated when the report was requested. _Check:_ T454, T455.

**REQ-391a — Scoped tool listing (Part a).**
`tools/list` SHALL, absent a filter, return only the active Novel's ruleset tools plus infrastructure tools. A `scope=all` parameter SHALL return the full listing per REQ-381b. A `group` selection SHALL return only that intent group plus the always-visible global tools (REQ-570). With no Novel active, the default listing SHALL return infrastructure tools plus installed-ruleset metadata, and SHALL NOT force hydration of inactive packages. *Acceptance criterion:* Under a D&D-bound Novel, the default `tools/list` returns infrastructure plus `dnd5e_*` tools only; `tools/list(scope=all)` returns every loaded package's tools with `inapplicable` hints. _Check:_ T456.

**REQ-391b — On-demand schema delivery (Part b).**
A mechanism SHALL exist for a client to retrieve an individual tool's full schema or a single ruleset's tool set on demand, distinct from the default listing. Default listing entries MAY carry abbreviated descriptions when full schemas are retrievable on demand; the abbreviated form SHALL preserve each tool's name, category, and one-line purpose. _Check:_ T457.

**REQ-391c — Tool listing pagination (Part c).**
`tools/list` responses exceeding a configurable size SHALL return in paginated form per the MCP protocol. Client discovery cost under the default scoped listing SHALL NOT grow with the number of installed packages. *Acceptance criterion:* A host with a full listing exceeding the size cap paginates `tools/list(scope=all)`; the default scoped listing size is independent of installed package count. _Check:_ T458.

**REQ-392 — Tool-description budget.**
Every registered tool's `description` SHALL fit a build-time size budget recorded in DECISIONS.md. The description SHALL state the tool's one-line purpose and ruleset scope and SHALL NOT duplicate parameter guidance already carried by the schema. The `spec_health` report SHALL report `tools_list_bytes` — the aggregate byte size of the default `tools/list` response. *Acceptance criterion:* Tool descriptions fit the recorded budget; `spec_health.tools_list_bytes` is present and reflects the current default listing. _Check:_ T459.

**REQ-393 — Update preservation.**
A host update (§6.7) SHALL revalidate installed packages against the host's current package-format fingerprint (REQ-420) without re-building or re-extracting them. A package whose version manifest names an incompatible package-format fingerprint SHALL be reported in `spec_health` and held inactive (surfacing a `[package-incompatible]` flag) rather than silently dropped. User data (REQ-396) SHALL survive a host update unchanged. *Acceptance criterion:* After a package-format fingerprint change, a still-compatible package stays loaded and retains its indexed data; an incompatible package is flagged and held inactive; all user data survives byte-for-byte. _Check:_ T460, T498.

**REQ-394 — Spec publication integrity.**
A Minor or Major spec delta (§6.7) SHALL NOT propagate to a repository or deployed server, or record as applied, until implementation fingerprints (REQ-313) advance to reflect the update. Publication tooling SHALL detect a pending update — a non-patch delta with unchanged fingerprints — and block publication with a pending-update notice; patch deltas remain exempt. The gate SHALL classify a delta against the last-published spec hash, never a hand-edited value. An operator override recorded in DECISIONS.md may lift the block when the operator schedules the update. *Acceptance criterion:* A Minor or Major delta with unchanged fingerprints blocks publication; after the update advances the fingerprints, publication succeeds. _Check:_ T462.

**REQ-419 — Editorial delta classification.**
Publication tooling SHALL detect REQ-body modifications and SHALL NOT classify a delta as patch when any REQ body changed. Such a delta SHALL classify as Editorial only when a disposition recording the repaired REQ set is recorded in DECISIONS.md; otherwise it SHALL classify as Minor (§6.7). A delta recorded Editorial whose REQ scope actually changed is a classification error that blocks publication (REQ-394). *Acceptance criterion:* A body-modified delta without an Editorial record classifies Minor; with one, Editorial and no fingerprint advance. _Check:_ T492, G2.

### 5.18 Workflow Entry Points

**REQ-394a — Publication update evidence.**
When a Minor or Major delta advances implementation fingerprints, publication SHALL require a reconciliation record for the published revision: its gate results, and a disposition for every REQ the delta changed, marked implemented, deferred, or waived. A disposition SHALL derive from committed evidence where it exists, else be authored. Publication SHALL block, naming each changed REQ without one. A record SHALL NOT be reconciled from an invocation that did not run; a dated operator deferral MAY satisfy it. The Spec Update entry SHALL carry the fingerprint delta and outcome. *Acceptance criterion:* an undisposed changed REQ blocks, naming it; a complete record publishes; a failed derivation leaves the baseline unchanged. _Check:_ T84e.

**REQ-395a — Ruleset-build entry point (Part a).**
The distribution SHALL expose a documented entry point — `build-ruleset` — that accepts one or more build targets, each a new-package pair (`slug=path`) or a supplement pair (`slug+=path`), records the intake, and invokes the package emitter (REQ-563) to emit a declarative ruleset package (REQ-389) into the install directory without modifying the host. A supplement target SHALL overlay its source onto the installed package per REQ-557. No-argument invocation SHALL print usage and the install directory. *Acceptance criterion:* `build-ruleset example=<path>` records the intake and invokes the emitter to produce a loadable package; `build-ruleset dnd2024+=<path>` overlays a supplement; no-argument invocation prints usage. _Check:_ T463, T650.

**REQ-395b — Workflow runbooks (Part b).**
Every workflow named in §6.1 — Convert, Build, Synthesize, and Update — SHALL have a runbook: a short procedural guide naming the workflow's entry point, happy-path steps, and recovery steps. Each runbook SHALL be reachable from the reading guide (§0) and from its entry point's output. *Acceptance criterion:* a builder asked to add a ruleset reaches the Build runbook before §6.3 Discovery. _Check:_ T464.

**REQ-395c — Update entry point (Part c).**
The distribution SHALL expose `update`, reconciling every tier to the host's current fingerprints: stale installed packages SHALL be rebuilt through their recorded emitter (REQ-563, REQ-564) and stale persisted artifacts SHALL be migrated (REQ-424). The default invocation SHALL be a side-effect-free dry run; `--apply` SHALL write. An unresolved emitter or source SHALL be recorded deferred with its reason; every tier SHALL carry an outcome. With recording enabled, the per-tier outcome SHALL be appended under the state directory for the §6.7 workflow to record in DECISIONS.md (6). `update-rulesets` (REQ-422) remains the compatibility reporter. *Acceptance criterion:* one invocation reconciles both tiers, names deferred slugs, and reports no tier complete without an outcome. _Check:_ T689.

**REQ-396 — Deploy preservation.**
Any mechanism that updates a deployed host instance — a git pull, clean, checkout, or a similar deploy step — SHALL preserve the install directory, all installed ruleset packages, and all user-generated data. User-generated data covers Novels, roster, codex, server notes, and world-model data, byte-for-byte. Such a deploy SHALL NOT run destructive git operations that delete or revert the install directory or the user-data directory (REQ-397). *Acceptance criterion:* A deploy step that pulls and cleans untracked files leaves the install directory, installed packages, and every Novel, roster, codex, server-note, and world-model entry byte-for-byte identical; a deploy whose git operations would touch the install or user-data directory is rejected before any file is deleted. _Check:_ T465.

**REQ-397 — Untracked state location.**
Server-generated persistent state — Novels, roster, codex, server notes, world-model data, and the ruleset install directory — SHALL be stored such that no ordinary git operation on the host's working tree (pull, checkout, clean, reset) can delete or revert it. The default state location SHALL resolve outside the git work tree when the server runs inside one; when it cannot, the server SHALL surface a `[state-in-tree]` warning in `spec_health` and on stderr. User data SHALL NOT be required to be committed to version control to survive restarts or rebuilds. *Acceptance criterion:* A server started inside a git work tree, then subjected to `git clean -fdx` and a hard reset, retains every Novel, roster, codex, server-note, and installed package unchanged. _Check:_ T466.

**REQ-398 — Deploy-model scope.**
The deployment model is a git-managed specification repository that produces a separately deployed host server with its own working tree. Build, Update, and verification workflows SHALL treat the specification repository and the deployed server as distinct surfaces. Spec changes propagate to a deployed server only through the Update workflow (§6.7) and the fingerprint gate (REQ-394), never by a bare file copy or checking spec content directly into the server's directory. _Check:_ T467, T462, T491.

**REQ-418 — Deployment verification.**
Publication tooling SHALL, after updating a deployed instance, verify the deployed spec hash equals the published spec hash and the deployed implementation fingerprints (REQ-313) match the published fingerprints. A pull that fails, conflicts, or leaves the deployed tree at a prior revision SHALL surface a deploy-failed notice naming the server, and the deployment SHALL NOT be reported complete until verification passes. When the canonical implementation source lives inside the specification repository, verification SHALL run against the deployed clone after the pull. *Acceptance criterion:* A deploy that cannot fast-forward ends with a deploy-failed notice and no completion marker; a successful deploy reports matching spec hash and fingerprints. _Check:_ T491.

**REQ-420 — Ruleset package-format fingerprint.**
A ruleset package's version manifest SHALL record a package-format fingerprint: a content hash of the package-contract sections (§5.16, §5.17, §6.3, §6.4.2) of the assembled specification, computed at Package time (§6.4.2). The host SHALL compare each installed package's package-format fingerprint against its own current value at startup and after a host update (§6.7). A mismatch SHALL hold the package inactive and surface a `[package-incompatible]` flag in `spec_health` naming the slug and both fingerprints, without re-building or re-extracting the package (REQ-393). *Acceptance criterion:* a package built under a prior package-format fingerprint is flagged `[package-incompatible]` and held inactive after a fingerprint change; a current package stays loaded. _Check:_ T498, T503.

**REQ-558 — Host-level ruleset content access (4 sub-parts).**
An installed package SHALL serve its derived tools — search, lookups, rolls, tables, info — independent of any active Novel, hydrating lazily on first call; binding SHALL scope only Novel-dependent features. `manage_ruleset (action: search|roll)` SHALL accept a `slug` with no active Novel. Sub-parts: **(a)** an info tool SHALL resolve an explicit model entry, returning `[NOT_FOUND]` if none exists, not its description; **(b)** lookups and table rolls SHALL resolve by key, canonical `name`, or `alias`; **(c)** a roll tool MAY declare a fixed `defaultDice`; **(d)** `spec_health` SHALL compute confidence from installed packages. *Acceptance criterion:* with no Novel the derived tools serve and `spec_health` lists installed packages. _Check:_ T651.

**REQ-560 — Build-time package replay.**
Before handoff, the Build workflow SHALL replay the emitted package against a ruleset-free host: boot with no active Novel, list the package's declared tools, and call every tool once with an argument derived from the model (first lookup key, first table name, info tool, and a roll). A tool whose backing data exists SHALL NOT return `[NOT_FOUND]`. The replay SHALL be available as `test:ruleset-nonovel` and SHALL NOT require a bound Novel or eager-hydration configuration. *Acceptance criterion:* a package with an unresolvable canonical entry is caught by the replay; a conformant package replays clean. _Check:_ T653.

**REQ-561 — Deterministic package emission.**
Emitting a package twice from identical parts and a fixed build timestamp SHALL produce byte-identical files and an identical `content_hash` (REQ-420). The content hash SHALL be computed over the canonical parts only and SHALL NOT include the build timestamp. *Acceptance criterion:* two emissions of the same parts are byte-identical across all six package files, and re-emitting an unchanged source does not change `content_hash`. _Check:_ T654.

**REQ-421 — Ruleset source registry.**
The `build-ruleset` entry point (REQ-395a) SHALL record each accepted intake in a source registry stored under the server's state directory (REQ-397), mapping each slug to its build recipe — the ordered set of source paths and their roles (new package or supplement) — its package-format fingerprint, its build timestamp, and the emitter invocation when one is known. The registry SHALL survive deploys and host updates (REQ-396) and SHALL NOT be committed to the specification repository. Re-running `build-ruleset` for a registered slug SHALL default to the recorded recipe. *Acceptance criterion:* after a build the registry maps the slug to its recipe; a deploy preserves it; a re-run defaults to the recorded recipe. _Check:_ T499.

**REQ-563 — Ruleset package emitter.**
A reference ruleset package authored in this repository or delivered as a supplement overlay SHALL ship a committed deterministic emitter and the durable source it consumes, such that a fresh clone re-emits it byte-identically (REQ-561) without an installed package. The emitter SHALL author each tool surface declaration (REQ-673) and run the ruleset-package gates (REQ-430, REQ-559, REQ-560), refusing to write on any defect; a `--staged` rebuild SHALL own the gate loop. A ruleset deployed from outside this repository (REQ-432), or produced only by Discovery extraction, is outside this requirement. *Acceptance criterion:* a fresh clone re-emits each covered package byte-identically; a defective package is refused by the emitter naming the defect. _Check:_ T656.

**REQ-557 — Supplement-build provenance.**
A supplement build SHALL record the base package's content hash, each supplement source's hash, and the resulting package content hash in DECISIONS.md (6) and the source registry (REQ-421). Re-running a supplement build SHALL be idempotent: with unchanged base and supplement sources it SHALL emit a byte-identical content hash, and it SHALL replace prior supplement content rather than duplicate it. `update-rulesets` SHALL report a supplement slug whose recorded base content hash no longer matches the installed base package. *Acceptance criterion:* re-running a supplement build with unchanged sources emits an identical content hash; a base-package change is reported by `update-rulesets`; prior supplement content is not duplicated. _Check:_ T650.

**REQ-422 — Ruleset update entry point.**
The distribution SHALL expose a documented entry point — `update-rulesets` — that lists installed packages whose package-format fingerprint (REQ-420) differs from the host's current value or is absent. The entry point SHALL emit the Build workflow invocation for each affected slug, reading slug-to-source mappings from the source registry (REQ-421). Invoked with no arguments, it SHALL print usage, the install directory, and a per-package compatibility summary. The unified reconciler `update` (REQ-395c) supersedes it as the Update workflow entry point; this entry point remains the compatibility reporter. *Acceptance criterion:* `update-rulesets` reports each stale slug with its recorded source and prints a Build invocation; no stale slug is omitted. _Check:_ T500.

**REQ-423 — User-data format fingerprint.**
Every persisted user-data artifact — Novel, roster, codex, and server-note state — SHALL record a data-format fingerprint: a hash of the state-model sections (§5.6, §5.9, §5.19, §5.21–§5.28, §5.31–§5.32, §7.7, Appendix Q) of the assembled specification, computed at write. The host SHALL compare each artifact's fingerprint against its current value at startup and after a host update (§6.7) and SHALL surface a `[data-stale]` flag in `spec_health` naming the artifact and both fingerprints. Staleness SHALL NOT block loading — artifacts load per REQ-065 with inert fields preserved and defaults added. *Acceptance criterion:* an artifact written under a prior data-format fingerprint reports `[data-stale]` and still loads; user data survives byte-for-byte apart from the stamp. _Check:_ T501.

**REQ-424 — User-data migration entry point.**
The distribution SHALL expose `migrate-user-data`, an entry point listing artifacts whose data-format fingerprint (REQ-423) differs from the host's value or is absent. When invoked, it SHALL re-serialize each artifact via the interchange round-trip (REQ-096, Appendix Q), preserving inert fields and applying defaults (REQ-065) on disk. Re-serialization SHALL recompute any checksum over the migrated payload (REQ-092). The default invocation SHALL be a side-effect-free dry run. A migration failing before completion SHALL leave the original unchanged and name it. *Acceptance criterion:* the default invocation changes nothing; an explicit run brings stale artifacts current on disk; re-export is unchanged; a re-stamped checksummed Novel validates without backup fallback. _Check:_ T502, T504.

**REQ-650 — Shipped update command.**
The published package SHALL expose an `update` command through its launcher, reconciling persisted artifacts and installed packages to the host's current fingerprints. Without arguments it SHALL apply and back up every file it rewrites; `--dry-run` SHALL report the same plan and write nothing. A stale package with no rebuild source SHALL be re-emitted from its installed files through the package gates or deferred with its reason. It SHALL print one outcome per tier, exit zero only when every tier is current, updated, or deferred, and run from compiled code without build-only files (REQ-614). *Acceptance criterion:* a packed install runs `update --dry-run` with no write; `update` re-stamps and backs up a stale artifact; a source-less package is re-emitted or deferred. _Check:_ T773.

**REQ-651 — Startup reconciliation of stale artifacts.**
At startup the host SHALL reconcile each persisted artifact whose data-format fingerprint differs by re-serializing it through the interchange round-trip (REQ-096, Appendix Q), backing it up first, and writing it atomically with a recomputed checksum (REQ-092). Reconciliation SHALL preserve inert fields, apply defaults (REQ-065), and clear the artifact's `[data-stale]` flag on success. An unwritable directory SHALL NOT block startup; the artifact keeps its flag. It SHALL be disabled when `TTRPG_AUTO_MIGRATE` is `off`. A failed reconciliation SHALL leave the original unchanged and name the artifact. *Acceptance criterion:* a prior-fingerprint artifact is current after startup with one backup; a read-only directory still starts; a failed artifact is unchanged and named. _Check:_ T774.

**REQ-652 — Stale-artifact health and notice.**
`spec_health.data_health` SHALL report each stale artifact with its name, its stored and current fingerprints, a reason, and a remedy naming the shipped update command. A successful write of an artifact SHALL clear its `[data-stale]` flag for the running session. The host SHALL write one plain-English line to standard error at startup when any artifact or package is stale or deferred, naming the count and the remedy. Health detail SHALL remain Game Master-only; the startup line SHALL carry no artifact content. *Acceptance criterion:* a stale artifact reports both fingerprints and the remedy; a save clears it; startup prints one line naming the count. _Check:_ T775.

**REQ-556 — Update-workflow user-data reconciliation.**
When the Update workflow runs against a deployed instance, it SHALL invoke `update` (REQ-395c) to reconcile every tier to the host's fingerprints: stale packages SHALL be rebuilt through their committed emitter (REQ-563) from their sources (REQ-422), and stale persisted artifacts — Novel, roster, codex, server notes, world-model data — SHALL be migrated (REQ-424). A tier whose source is unavailable or whose migration fails SHALL be recorded deferred with its reason; reconciliation SHALL NOT delete or revert user data. It SHALL record a per-tier outcome in DECISIONS.md (6) and SHALL NOT report the update complete while a tier is neither updated nor deferred. *Acceptance criterion:* every package and artifact carries the current fingerprint or is recorded deferred. _Check:_ T649.

**REQ-564 — Update-workflow tool-quality remediation.**
When the Update workflow runs against a deployed instance, it SHALL remediate every installed package surfaced in `ruleset_package_alerts` (REQ-430) through that package's committed emitter (REQ-563), rebuilding the package's durable source so the reported defect clears. A package whose remediation cannot be completed SHALL be recorded deferred with its reason. *Acceptance criterion:* a loaded package flagged for a tool-quality defect is rebuilt through its emitter and the flag clears; an un-remediable package is recorded deferred. _Check:_ T657.

**REQ-671 — Durable-parts package emission and build record.**
The built-in emitter SHALL emit, gate, install, and record durable-parts recipes (five parts plus `ruleset.json` requiring `name`, allowing documented metadata, rejecting unknown keys). `converted_source` SHALL be relative, copied, set convert, and fail if missing or conflicting. `--staged` SHALL be pure; direct invocation SHALL gate and remove failed output. Supplements SHALL overlay base, parts, then snapshot with hashes. `build-ruleset` and `update` SHALL append one JSON line per emit attempt to `build-jobs.jsonl` per Appendix V.1, covering success, gate-failure, and emitter-failure variants. `loadRegistry` SHALL accept legacy shapes; `update` SHALL reconcile once with drift deferral and entry repair. *Acceptance criterion:* T826 passes. _Check:_ T826.

**REQ-672 — Ruleset reload operation.**
`manage_ruleset (action: reload)` SHALL rescan the install directory without restart, splitting slugs vs pre-scan snapshots into disjoint added, re_added, changed, unchanged, removed sets plus errors (removed from installed), verifying added/re-added/changed hashes. Added registers tools/resources; unchanged retains both and hydration; removed hides tools, deregisters resources. Re-added restores visibility and resources on a matching tool digest, else stays hidden with refreshed resources and restart_required; changed refreshes data/resources, keeps handlers, and needs restart only on digest change. Errors clear hydration, failures, parser state, resources, and tools with reason; reload is audited; §5.17's fingerprint is untouched. *Acceptance criterion:* T827 passes. _Check:_ T827.

**REQ-428 — Registry-published distribution.**
The distribution SHALL build a container image that runs the host server and SHALL maintain a registry manifest (`server.json`) whose version and package version match the host version as published to the package registry (REQ-107a). A publish to an external registry SHALL validate the manifest against its schema and SHALL fail closed when the manifest is missing or its version does not match. Publication SHALL be gated on the package-integrity check (REQ-614). *Acceptance criterion:* the container image builds and starts the host; the manifest versions equal the host version; the publish entry point rejects a missing or mismatched manifest. _Check:_ T510.

**REQ-429 — Server-wide action-discriminator surface.**
The server SHALL expose action-discriminator tools rather than a sibling tool per operation, consolidating related persisted entity types under one tool (REQ-413). The catalog SHALL match a budget recorded in DECISIONS.md; adding a tool SHALL update that budget and the per-tool justification (REQ-021). The budget SHALL bind the raw surface, and each surface profile SHALL bind a projected budget. Every persisted type SHALL be enumerable through `list` and readable through `get`, `info`, `status`, or `knowledge` on a registered entity tool. Names SHALL follow one `verb_noun` convention, and each action SHALL be a documented sub-REQ. *Acceptance criterion:* `tools/list` count equals the recorded budget and every persisted type has read and enumeration actions. _Check:_ T511.

### 5.19 State Persistence Guardrails

**REQ-400 — State-Persistence Directive.** When the AI's narrative role is
Game Master, `badge_briefing` orientation SHALL include a persistence
directive instructing the GM to commit state for every narratable change.
Scene changes, mechanical outcomes, disposition shifts, and story beats SHALL
be persisted with the corresponding state tool (REQ-076, REQ-246, REQ-075,
REQ-073), including the event-log, belief/evidence, identity, causal-state, corpus, agent-task, perception, subjective-memory, and base-capability state tools (REQ-434–443), in the same turn the GM narrates them. The directive SHALL render in the
never-truncated tier (REQ-135). _Check:_ T469.

**REQ-401 — State ledger briefing token.** `badge_briefing` SHALL render a
`state_ledger` decision-critical section token (REQ-082, REQ-185) under the
Game Master badge listing the timestamp of the last state mutation, per-group
mutation counts for the current session, and any active drift markers
(REQ-402, REQ-403). The token SHALL be never-truncated per REQ-135. _Check:_
T470.

**REQ-402 — Session no-mutation detection.** When a session boundary
(REQ-237) closes a window containing zero mutating audit-log entries, the
server SHALL surface a `[session-no-mutations]` marker in `spec_health` and
`manage_context (action: recap)` naming the session that recorded no state writes. The marker is
observational and SHALL NOT block play. _Check:_ T471.

**REQ-403a — State-drift detection (Part a).**
The server SHALL detect state drift — a `gm_context.saved_at` timestamp newer
than the last story-state mutation, indicating the GM narrated without
committing; a context save records `gm_context.saved_at` but is not a
story-state mutation — and SHALL surface it as a `[state-drift]` marker in
`spec_health`, `manage_context (action: recap)`, and the `state_ledger` token.

**REQ-403b — State-drift detection (Part b).**
A `TTRPG_STATE_GATE` setting — `off`, `warn`, or `block` — read at
startup, SHALL control the gate, with the startup default documented in §7.6. The `off` mode renders drift markers observationally.
The `warn` mode appends a prominent warning naming the uncommitted beats and the state tools
that commit them, with `manage_context (action: recap)` enumerating the beats, at session close. The
`block` mode returns `[STATE_CONFLICT]` from `manage_novel (action: end)` and
`manage_novel (action: switch)` while drift is active. Commit tools SHALL remain callable in
every mode. _Check:_ T472.

**REQ-404 — Roll-to-commit coupling.** A significant roll (REQ-174) implying
a mechanical consequence SHALL be followed by a state-committing mutation in
the same turn; `manage_context (action: recap)` SHALL flag a `[uncommitted-roll]` marker naming
the roll and the suggested commit tool when no such mutation follows. For
base-capability rolls (REQ-434, REQ-439, REQ-441), the marker SHALL name the
committing base-capability action as the suggested commit tool. The
marker is observational. _Check:_ T473.

**REQ-405 — Auto-moment on transitions.** Every scene transition (REQ-125)
and combat-round resolution SHALL append a `moment` entry to the story journal
(REQ-246) carrying the scene anchor, location, and timestamp, unless the
transition sets `skip_transition_hook`. A Novel-scoped `auto_record` flag
SHALL enable this behavior; the GM MAY set it `false` to
restore manual-only recording. _Check:_ T474.

**REQ-406 — Backup-restore regression visibility.** When a Novel loads from a
backup (REQ-092), `spec_health` SHALL report a `[state-regression]` marker. The marker carries the audit-entry-count gap and the timestamp gap between the restored
state and the corruption event, so recovered content loss stays operator-visible.
_Check:_ T475.

**REQ-407 — Persist-tools never truncated.** The Game Master's scene-typed
tool section in `badge_briefing` (REQ-087) SHALL always include the core
state-persistence tools, regardless of scene type. The section covers the scene, staging/cast, story-journal, countdown, note,
personality, NPC, vow, event-log, belief/evidence, identity, causal-state, corpus, semantic-index, knowledge-graph, agent-task, perception, subjective-memory, and base-capability state tools defined in §5. The server SHALL never truncate those tools per REQ-135. _Check:_ T476.

### 5.20 Narrative Turn Conventions

**REQ-412 — Turn-handoff directive.** WHEN the AI's narrative role is Game Master and a Player or Observer badge is active, `badge_briefing` orientation SHALL include a turn-handoff directive. The directive instructs the narrator to close each narrated turn by inviting the player's next action in plain English — a question or prompt to act, never a tool signature. The directive SHALL render in the never-truncated tier (REQ-135). Under an AI-Player role, the directive SHALL instruct closing turns with an in-character offer that hands initiative back to the human Game Master. *Acceptance criterion:* `badge_briefing` under the GM role includes the turn-handoff directive; under the AI-Player role it instructs handing initiative back. _Check:_ T482.

**REQ-412a — Play-loop orientation token (Part a).**
`badge_briefing` SHALL render a play-loop orientation token describing the act-resolve-narrate order: read current state, resolve mechanics through tools, then narrate the validated result. The token SHALL appear in the never-truncated tier (REQ-135), SHALL use plain English without tool signatures (Standing Rule 10), and SHALL adapt its wording to the active AI role (REQ-304).
*Acceptance criterion:* badge_briefing includes the orientation token under each AI role and it survives a minimal briefing budget. _Check:_ T640.

**REQ-611 — Social-scene cast strategy.**
`manage_staging (action: cast, strategy, select?, mute?, unmute?, force?, order?)` SHALL set the speaker-selection strategy for the active scene to `manual`, `natural`, `list`, or `pooled`, and SHALL support muting, forcing, or ordering named NPCs. The default strategy for a new scene SHALL be `natural`, and a scene transition SHALL clear the pooled spoken set and any manual selection. The strategy, muted set, speaker order, and pooled spoken-set SHALL persist with the active Novel's staging state without creating a property group. Setting cast state is Game Master or Editor only. *Acceptance criterion:* a three-NPC scene set to `pooled` rotates speakers; a muted NPC is never selected; Player attempts return `[FORBIDDEN]`. _Check:_ T727.

**REQ-612 — Social-scene speaker selection.**
`manage_staging (action: next_speaker, after_user?)` SHALL return one present NPC and a reason. Under `natural`, name mentions lead, then talkativeness weights a seeded draw, then a random fallback; `list` follows the GM order set by `manage_staging (action: cast, order)`; `pooled` selects an unspoken NPC and resets on `after_user`; `manual` returns the selected NPC. Mute excludes, force overrides, and an unknown id is ignored. The selection SHALL consume the seeded PRNG so identical seeds reproduce. *Acceptance criterion:* a seeded natural-order selection reproduces exactly, a mentioned NPC is chosen over a higher-talkativeness peer, and a `list` scene returns the declared order. _Check:_ T728.

### 5.21 Fate Base Capabilities

**REQ-434 — Fudge dice.** `resolve_mechanic (action: fate_roll)` SHALL roll Fudge dice expressed in `dF` notation — `NdF` rolls N Fudge dice, each face returning −1, 0, or +1, and a bare `dF` rolls the default count in Appendix O. The result SHALL report the notation, each die face, a `skill` label and `modifier` when supplied, and the total against an optional `difficulty` (absent treated as zero), honoring the roll-transparency contract (REQ-003) and the per-call seed (REQ-050). The total SHALL be classified on the Fate ladder defined in Appendix O. *Acceptance criterion:* `resolve_mechanic (action: fate_roll, skill="Fight", modifier=2, difficulty=2, seed="42")` returns four faces in {−1, 0, +1}, a total, and a ladder band; the same seed reproduces the same faces. _Check:_ T520.

**REQ-435 — Fate aspects.** `resolve_mechanic (action: fate_aspect)` SHALL create, invoke, compel, remove, and list aspects — free-form narrative phrases attached to a scene, entity, or NPC. Creating an aspect requires a `name` and a `target` and is a Game Master operation; invoking an aspect SHALL consume one Fate point from the invoking entity (REQ-436) and report the invoke; compelling an aspect SHALL grant one Fate point to the compelled entity. Listing SHALL return active aspects with their targets and is readable by any badge. Aspects persist with the Novel (REQ-092). *Acceptance criterion:* creating a scene aspect then invoking it with an entity holding Fate points consumes one; invoking with zero Fate points is refused with the corrective action named. _Check:_ T521.

**REQ-436 — Fate points.** `resolve_mechanic (action: fate_point)` SHALL spend, grant, refresh, and list Fate points per character, keyed by entity identifier. A character's Fate points start at the refresh value in Appendix O and SHALL NOT fall below zero on a spend; spending below zero is refused. Refresh SHALL return the character to the refresh value. Spend, grant, and refresh are Game Master operations; listing SHALL be readable by any badge. Fate points persist with the Novel. *Acceptance criterion:* a spend reduces the balance; a spend exceeding the balance is refused; a refresh returns the character to the refresh value. _Check:_ T522.

**REQ-437 — Stress and consequences.** `resolve_mechanic (action: fate_stress)` SHALL mark, clear, and list stress and consequences per character. The stress covers both physical and mental tracks. Marking SHALL record a number of shifts against a physical or mental track. Marking SHALL also record a consequence — mild, moderate, or severe — when declared. Clearing SHALL empty a named track or consequence slot. Listing SHALL report each entity's physical stress, mental stress, and consequence slots, readable by any badge. Mark and clear are Game Master operations; stress persists with the Novel. *Acceptance criterion:* marking two physical stress on an entity reports a two-box track; marking a moderate consequence records it; clearing a track empties it. _Check:_ T523.

### 5.22 Ironsworn Base Capabilities

The Ask-the-Oracle ladder (REQ-291) is an Ironsworn-derived mechanic surfaced as
the general uncertainty-resolution tool `manage_scene (action: oracle)`, not as
`resolve_mechanic` — its tuning is in Appendix O and its attribution in
Appendix S.

**REQ-438 — Ironsworn momentum.** `resolve_mechanic (action: ironsworn_momentum)` SHALL set, gain, lose, reset, and list momentum — a per-character resource bounded to the momentum range in Appendix O, starting at its reset value. Setting, gaining, losing, and resetting are Game Master operations; listing SHALL be readable by any badge. Momentum SHALL be clamped to that range on every write. Momentum persists with the Novel (REQ-092). *Acceptance criterion:* a set within range then a gain and loss reports the adjusted value; resetting returns the reset value; a set above the maximum clamps to the maximum. _Check:_ T524.

**REQ-439 — Ironsworn move framework.** `resolve_mechanic (action: ironsworn_move)` SHALL resolve the Ironsworn action roll — an action die (d6) plus a stat-and-bonus `adds` modifier, compared against two challenge dice (d10). The result SHALL report the action die, the challenge dice, and a band — Strong hit when the action score beats both challenge dice, Weak hit when it beats exactly one, and Miss otherwise. With `burn` set, the action score SHALL be replaced by the burning entity's current momentum (REQ-438), after which momentum resets to its default. The draw SHALL honor the per-call seed (REQ-050). *Acceptance criterion:* a seeded move reports an action die, two challenge dice, and a hit band; the same seed reproduces the same band. _Check:_ T525.

**REQ-440 — Ironsworn progress tracks.** `resolve_mechanic (action: ironsworn_progress)` SHALL create, mark, test, and list generic progress tracks. Creating requires a `name` and a `rank`, and opens a track whose box count the server defines in Appendix O. The `rank` is one of troublesome, dangerous, formidable, extreme, or epic. Marking adds `ticks` boxes clamped to that track maximum. Testing compares the filled boxes against two challenge dice (d10) and reports a band — Strong hit, Weak hit, or Miss. Create, mark, and test are Game Master operations; listing SHALL be readable by any badge. Progress tracks persist with the Novel. *Acceptance criterion:* creating a dangerous track, marking two boxes, and testing reports the boxes, the challenge dice, and a band. _Check:_ T526.

### 5.23 Forged in the Dark Base Capabilities

**REQ-441 — Action roll with position and effect.** `resolve_mechanic (action: forged_action_roll)` SHALL resolve the Forged in the Dark action roll — a pool of `dice` d6s, taking the highest; the pool size, the zero-dice case, the position and effect values, and the result band mapping are defined in Appendix O. The result SHALL report the dice, the highest, a `position`, an `effect`, and a band. The draw SHALL honor the per-call seed (REQ-050). *Acceptance criterion:* a seeded roll with three dice reports the position, effect, highest die, and a band; the same seed reproduces the same result. _Check:_ T527.

**REQ-442 — Stress, trauma, and resistance.** `resolve_mechanic (action: forged_stress)` SHALL mark, clear, resist, and list stress — a track capped by Appendix O. Marking adds `amount` stress and records `name` once as a consequence unless the track fills; a full track records trauma and resets stress. Resisting SHALL remove the recorded consequence and spend `cost` stress (Appendix O default), refusing an unrecorded name or over-budget cost. Mark, clear, and resist are Game Master operations; listing SHALL be readable by any badge. Stress, trauma, and consequences persist with the Novel. *Acceptance criterion:* a named mark reports the track and consequence; a resist removes it and spends the cost; an unrecorded name is refused; a full track records a trauma and resets stress; an over-budget resist is refused. _Check:_ T528.

**REQ-443 — Downtime.** `resolve_mechanic (action: forged_downtime)` SHALL recover and indulge a character's vice, and list character stress and trauma. Recovering SHALL reduce stress by `amount` boxes, defaulting to the amount in Appendix O; indulging a vice SHALL clear stress. Recover and indulge are Game Master operations; listing SHALL be readable by any badge. Downtime state persists with the Novel. *Acceptance criterion:* recovering after marking stress reduces the track; indulging a vice clears it. _Check:_ T529.

### 5.24 Temporal Event Log and Branching

**REQ-455 — Event log append.** THE server SHALL maintain a Novel-scoped event log recording every observation that enters play — player utterances, GM narration, tool outcomes, and machine-originated state reports — as an append-only entry carrying a deterministic ordinal, a source classification, and a timestamp. Later processing SHALL NOT rewrite an entry; a correction appends a new entry. The log SHALL be bounded by a configured cap, evicting the oldest entries when the cap is reached. Each entry SHALL carry the committed state hash (REQ-601). *Acceptance criterion:* a session of N inputs produces N ordered entries, and replaying the same inputs reproduces the same ordinals. _Check:_ T545.

**REQ-456 — Non-semantic record.** Event-log entries SHALL preserve ordering, provenance, and alternatives independently of semantic interpretation. Replacing or improving extraction, classification, or reconciliation SHALL NOT alter a recorded entry. `manage_diagnostics (action: history)` SHALL accept an optional `ordinals` array and return the named entries in ordinal order, marking any ordinal removed by the event-log cap as evicted. *Acceptance criterion:* a build with revised extraction rules leaves prior event-log entries unchanged. _Check:_ T546.

**REQ-457 — Alternative events.** WHEN an observation replaces an earlier one, THE server SHALL append the replacement as an alternative entry and mark the prior entry superseded without deleting it. Superseded entries SHALL remain readable and SHALL be excluded only on explicit request. *Acceptance criterion:* superseding an entry appends a replacement, marks the original superseded, and leaves the original retrievable. _Check:_ T547.

**REQ-458 — Novel branching.** THE server SHALL provide `manage_archive (action: branch, source_slug, new_name, from_event?)` — Editor or Game Master badge — creating an independent Novel that shares the source's event log through the branch point and diverges afterward. The parent Novel SHALL remain unmodified. The child SHALL carry only subjective-memory records whose cited event is at or before the branch point. *Acceptance criterion:* branching at event K yields a child whose first K entries match the parent and whose parent is untouched. _Check:_ T548.

**REQ-459 — Branch lineage and isolation.** Each branch SHALL record its parent Novel and branch point, and `manage_novel (action: info)` SHALL report that lineage. A branch SHALL NOT read or mutate a sibling branch's state. *Acceptance criterion:* mutating one branch leaves its siblings and parent unchanged, and `manage_novel (action: info)` reports the parent slug and branch point. _Check:_ T549.

**REQ-460 — Event provenance lookup.** Any derived knowledge, belief, or identity record SHALL cite the event-log ordinals that contributed to it, and the server SHALL return the entries for a requested ordinal range. *Acceptance criterion:* a request for entries through a given ordinal returns exactly the contributing entries and no later entry. _Check:_ T550.

**REQ-601 — Canonical state hash.** THE server SHALL compute a state hash as the SHA-256 digest of a canonical JSON projection of the persisted Novel state with sorted keys. The projection SHALL exclude the audit log, audit archive, undo and redo stacks, checkpoints, metadata, the event log, and session and wall-clock bookkeeping (`active_session_id`, `last_mutation_at`). The projection SHALL carry a version so a digest recorded under older exclusions is distinguishable from a current one. *Acceptance criterion:* equal story content hashes equally regardless of key order or session identity, and changing one story-state field changes the digest. _Check:_ T712.

**REQ-602 — Per-event state hash.** WHEN the server appends an observation, THE entry SHALL record the state hash (REQ-601) of the state committed by that mutation, computed after derived perception records, together with the projection version in force. An entry written before this hash existed SHALL be reported as unhashed and SHALL NOT be fabricated. A hash recorded under an older projection SHALL be reported as historical rather than compared against the current projection. *Acceptance criterion:* the newest entry's recorded hash equals the live state hash, a legacy entry reports unhashed, and an older-projection entry reports historical. _Check:_ T713.

**REQ-603 — Divergence verification.** `manage_diagnostics (action: verify)` SHALL compare the live state hash (REQ-601) with the digest recorded at the last save and compare each checkpoint snapshot with its recorded digest. It SHALL report the first divergence with its event ordinal, name the retained horizon, and report unhashed entries rather than claiming a clean result. A digest recorded under an older projection SHALL be reported as stale, never as clean or as a fabricated divergence, and migration SHALL re-derive the last-save and checkpoint digests. *Acceptance criterion:* an untampered Novel reports clean, a tampered checkpoint reports divergence at its ordinal, and an older-projection digest reports stale. _Check:_ T714.

**REQ-604 — Replay inspection.** `manage_diagnostics (action: replay, to_event?)` SHALL return the retained events through the target ordinal, the state hash recorded at that ordinal, and the nearest checkpoint at or below it. The target SHALL default to the newest retained event. A target below the retained horizon SHALL be reported as evicted, not fabricated. *Acceptance criterion:* replay through K returns exactly the entries through K, its recorded hash, and the nearest checkpoint; a target below the horizon reports evicted. _Check:_ T715.

**REQ-605 — Verification read-only and gated.** `manage_diagnostics (action: verify)` and `manage_diagnostics (action: replay)` SHALL be Game Master operations. They SHALL NOT mutate Novel state, append an event, record an audit entry, or advance the readiness cursor. Repeated calls on unchanged state SHALL return identical reports. *Acceptance criterion:* a Player badge is refused, and two consecutive calls leave the event count and state hash unchanged and return equal reports. _Check:_ T716.

### 5.25 Belief and Evidence

**REQ-461 — Evidence acquisition record.** THE server SHALL record each admitted evidence acquisition for an entity as an immutable record carrying the entity, the proposition's subject, predicate, and object, its polarity, an admission status, a support weight, a source key, and its contributing event-log ordinals. Evidence records SHALL persist with the Novel and SHALL NOT be rewritten by reconciliation. *Acceptance criterion:* admitting evidence for an entity appends a record naming its proposition, polarity, weight, and source. _Check:_ T551.

**REQ-462 — Evidence provenance.** Every evidence record SHALL cite the event-log ordinal that produced it, and the server SHALL return those ordinals for any evidence record or belief. *Acceptance criterion:* evidence admitted after a recorded observation lists that observation's ordinal. _Check:_ T552.

**REQ-463 — Polarity-independent question identity.** A positive and a negative proposition SHALL contest one belief question when they share subject, predicate, and object, distinguished only by polarity; propositions differing in any of the three SHALL remain separate questions. *Acceptance criterion:* opposite statements about the same subject, predicate, and object produce one question carrying both supports. _Check:_ T793.

**REQ-464 — Evidence admission states.** Each acquisition SHALL carry an admission status of usable, unresolved, or suppressed. Unresolved and suppressed evidence SHALL be preserved and retrievable and SHALL NOT contribute to a belief stance while in that status. *Acceptance criterion:* suppressed evidence creates no stance yet remains listable. _Check:_ T554.

**REQ-465 — Belief stance materialization.**
For each entity and question the server SHALL materialize a belief stance of positive, negative, or unresolved, and SHALL accept that stance only when the supporting weight reaches a configured acceptance threshold and exceeds the opposing weight by a configured decision margin. WHEN its configuration setting disables belief reconciliation, the server SHALL retain admitted evidence without materializing a stance. *Acceptance criterion:* strong opposing evidence yields an unresolved stance rather than a recency win, and with reconciliation disabled the server retains evidence with no stance materialized. _Check:_ T555, T629.

**REQ-466 — Independent corroboration.** Evidence correlated by source and event coordinate SHALL NOT compound. Independent acquisitions SHALL accumulate. Reconciliation SHALL be deterministic and reproducible from the event log and evidence records. *Acceptance criterion:* two copies of one source do not outrank one independent second source, and a repeated reconciliation returns identical stances. _Check:_ T556.

**REQ-467 — Contradiction preservation.**
Contradictory evidence SHALL remain retrievable after the server materializes a stance, and reconciliation SHALL NOT delete or average away disagreement. *Acceptance criterion:* an unresolved stance retains the records for both supporting and opposing evidence. _Check:_ T557.

**REQ-468 — Belief refresh.**
WHEN the server admits, retracts, or reclassifies evidence for an entity and reconciliation applies, the server SHALL recompute that entity's belief stances from its evidence records before returning the result. *Acceptance criterion:* admitting opposing evidence weakens or flips the stance in the same call. _Check:_ T558.

**REQ-469 — Belief family policies.** Each predicate SHALL map to a belief family whose reconciliation policy is either durable or volatile; durable predicates SHALL accumulate support across acquisitions, volatile predicates SHALL reflect the most recent acquisition, and the mapping used SHALL be deterministic and reported per belief. *Acceptance criterion:* two matching durable facts both contribute, while a later volatile acquisition supersedes an earlier one. _Check:_ T559.

**REQ-470 — Single-value predicates.** Predicates declared single-value SHALL hold at most one current object per entity and question; the highest-support object SHALL be current, and a support tie within the decision margin SHALL leave the slot without a current value. *Acceptance criterion:* two contradictory single-value readings do not both become current. _Check:_ T560.

**REQ-471 — Belief branch inheritance.** Belief and evidence state SHALL be inherited by a branch from its parent through the branch point and SHALL NOT be read from or written to a sibling branch. *Acceptance criterion:* a branch inherits the parent's stances, and a belief admitted in one branch leaves its parent and siblings unchanged. _Check:_ T561.

**REQ-472 — Belief visibility and badge gating.** Belief and evidence reads SHALL be badge-filtered: the Game Master reads every entity, a Player reads only the active entity, and the Observer reads without mutating. Evidence mutation SHALL require the Game Master badge. *Acceptance criterion:* a Player request for another entity's beliefs returns [FORBIDDEN], and an Observer mutation is rejected. _Check:_ T562.

### 5.26 Character Identity

**REQ-473 — Identity candidate staging.** Imported or authored identity material — character-card fields, biography, wiki text, or manual entries — for any subject (a roster character, a Novel entity, or an NPC) SHALL enter a staging boundary as candidates and SHALL NOT become durable identity except through explicit acceptance, except that non-developmental authored character-card fields MAY be accepted at bootstrap under the configured bootstrap policy. *Acceptance criterion:* staging a candidate leaves the accepted facets and identity version unchanged, while a bootstrap with authored acceptance enabled applies the card's non-developmental fields. _Check:_ T563, T631, T771.

**REQ-474 — Identity stability classes.** Every identity facet SHALL carry a stability class from structural, constitutional, core, or developmental, recorded at acceptance and preserved in the compiled kernel. *Acceptance criterion:* a facet accepted as core is reported as core in the kernel. _Check:_ T564.

**REQ-475 — Identity perspective.** Every candidate and facet SHALL carry a perspective distinguishing self-definition, biographical fact, public reputation, secret, or unknown; a secret-perspective facet SHALL be excluded from the compiled kernel. *Acceptance criterion:* a biographical facet retains its perspective, and a secret facet is absent from the kernel. _Check:_ T565.

**REQ-476 — Compiled identity kernel.** Accepted facets SHALL compile into a deterministic kernel grouped by stability class and keyed by the character's identity version and a compiler version; the kernel SHALL preserve each facet's psyche attributes and expose the owned contradictions as a tension list. Two compilations at one identity version SHALL be identical, and an acceptance SHALL advance the version. *Acceptance criterion:* repeated snapshots share a version, and an acceptance produces a kernel at the next version. _Check:_ T566.

**REQ-477 — Identity write-authority isolation.** Conversation, belief reconciliation, memory, and runtime state SHALL NOT write durable identity; identity acceptance is the mutation path for durable identity. *Acceptance criterion:* a session of observations, beliefs, and scene changes leaves the identity version unchanged. _Check:_ T567.

**REQ-478 — Identity revision.**
WHEN the server accepts a facet again, THE server SHALL replace its prior value and advance that facet's revision, retaining the acceptance time and source. *Acceptance criterion:* re-accepting a facet reports revision two carrying the new value. _Check:_ T568.

**REQ-479 — Character-card bootstrap exclusions.** Bootstrapping identity from a character card SHALL stage the card's identity fields as candidates and SHALL exclude scenario, first-message, and example-dialogue fields; non-developmental authored fields MAY be accepted as facets under the configured bootstrap policy, while developmental fields SHALL remain candidates. *Acceptance criterion:* a card's scenario and first message are not staged, while its name and description are. _Check:_ T569.

**REQ-480 — Identity kernel exposure.** The compiled identity kernel SHALL be served through `manage_identity (action: snapshot)` and an `identity://<character>` resource for consumption by the character sheet and briefing surfaces; a Player read SHALL return the projection defined in REQ-643. *Acceptance criterion:* snapshot and the identity resource return the same kernel grouped by stability class for one character and badge. _Check:_ T570.

**REQ-481 — Identity visibility and badge gating.** Identity reads through either the tool or the identity resource SHALL be badge-filtered: the Game Master reads every character, a Player reads only the active character and receives the projection defined in REQ-643, and the Observer reads without mutating; identity mutation SHALL require the Game Master badge. *Acceptance criterion:* a Player request for another character's identity returns [FORBIDDEN], and an Observer mutation is rejected. _Check:_ T571.

**REQ-482 — Developmental proposal-only.** Identity candidates whose stability class is developmental, including a candidate that carries psyche attributes, SHALL remain proposals; the server SHALL NOT apply them to durable identity without explicit acceptance, and bootstrap SHALL NOT auto-accept them. *Acceptance criterion:* a developmental candidate leaves the version unchanged until explicitly accepted. _Check:_ T572.

**REQ-483 — Identity source provenance.** Every identity candidate SHALL record its provenance — character card, manual entry, or another named source — preserved on the accepted facet. *Acceptance criterion:* a manual candidate and a card candidate report their distinct sources. _Check:_ T573.

**REQ-547 — Identity candidate retention bound.**
The server SHALL bound the identity candidates it retains per character by a configured cap; exceeding the cap SHALL evict the oldest candidates first without affecting accepted facets and the compiled kernel. *Acceptance criterion:* with a cap of 2, staging a third candidate evicts the oldest and the accepted facets remain. _Check:_ T630.

**REQ-636 — Facet kinds.** Every identity facet SHALL carry a kind drawn from the catalog defined in the state model, recorded at acceptance and preserved in the compiled kernel; a facet accepted without a kind SHALL carry the catalog's fact kind. The who-they-are renderer SHALL order facets by the catalog's declared order. *Acceptance criterion:* a fear facet reports its kind in the kernel and renders after a value facet. _Check:_ T758.

**REQ-637 — Facet self-awareness.** Every identity facet SHALL carry an awareness of yes, partly, or no, recorded at acceptance and preserved in the compiled kernel. A facet whose awareness is not yes SHALL be marked for the Game Master and SHALL NOT be stated to the Player. *Acceptance criterion:* an unaware facet renders marked for the Game Master and is absent from the Player's render. _Check:_ T759.

**REQ-638 — False but held belief.** A facet of belief kind MAY be recorded as false but held; the server SHALL mark it in the Game Master's render, SHALL NOT mark it for the Player, and SHALL NOT alter it through belief reconciliation. *Acceptance criterion:* a false belief remains marked after the entity's beliefs are reconciled. _Check:_ T760.

**REQ-639 — Facet valence.** A facet of stance or taste kind MAY carry a valence within a bounded signed range declared in the state model; the server SHALL preserve it in the compiled kernel and SHALL render it with the facet. *Acceptance criterion:* a stance accepted with a negative valence reports that valence in the kernel and in the render. _Check:_ T761.

**REQ-640 — Facet temporal bounds.** A facet MAY carry a start and an end date; the server SHALL preserve both in the compiled kernel and SHALL treat the facet as current only when the evaluation instant falls inside the bounds. The evaluation instant SHALL be the newest event-log entry for the active Novel; when the log is empty no bounds apply. A facet outside its bounds SHALL remain listable and compiled. *Acceptance criterion:* an ended facet is absent from the render and present in the kernel. _Check:_ T762.

**REQ-641 — Owned contradiction.** An identity facet of contradiction kind SHALL name the facet keys it holds in tension, and the compiled kernel SHALL expose a tension for each such facet whose named ends are both current facets. *Acceptance criterion:* a contradiction over two current facets reports a tension that survives a belief reconciliation. _Check:_ T763.

**REQ-642 — Who-they-are renderer.** `badge_briefing` SHALL include a deterministic who-they-are section for the active entity, compiled from the identity kernel, ordered by the facet catalog, identical across two renders at one identity version and event-log head, and absent when no entity is active. *Acceptance criterion:* two renders match byte for byte, and an ended or secret facet is absent. _Check:_ T764.

**REQ-643 — Identity Player projection.** Identity reads SHALL return the full kernel to the Game Master and a Player projection to the Player that omits facets whose awareness is not yes and clears false-but-held markings; a Player read of another character's identity through the tool or the identity resource SHALL be refused. *Acceptance criterion:* a Player read of a foreign character is refused and an own-character read omits unaware facets. _Check:_ T765.

**REQ-649 — NPC identity summary.** The Game Master's `manage_npc (action: get)` read and the present-NPC briefing block SHALL include a compiled identity summary for an NPC with current accepted facets, listing each facet in the renderer's catalog order with its value, awareness mark, and false-belief mark. An NPC with no current facets SHALL omit the summary, and the summary SHALL be absent from every Player-badge surface, where a Player identity read of another subject remains refused per REQ-643. *Acceptance criterion:* the Game Master's get read for an NPC with three facets lists all three in catalog order, the Player's get read and briefing carry no NPC identity text, and two reads at one identity version are byte-identical. _Check:_ T772.

### 5.27 Causal Transition Validation

**REQ-484 — Transition proposal.**
The server SHALL record a proposed change to objective world state as a proposal carrying its scope coordinate, domain, target entity and key, proposed value, optional expected prior value, and originating event-log ordinal before applying it, and SHALL NOT change state until it admits the proposal. *Acceptance criterion:* proposing a transition leaves the admitted state unchanged and records the proposal. _Check:_ T574.

**REQ-485 — Admission decision.** Each proposal SHALL receive an admission decision drawn from the admission-decision catalog defined in the state model and recorded in the transition ledger. *Acceptance criterion:* a valid proposal is admitted and an incompatible one is refused with a named decision. _Check:_ T575.

**REQ-486 — Location exclusivity.**
An entity SHALL occupy at most one admitted value for a location key within one scope coordinate; the server SHALL refuse a proposal whose expected prior value does not match the admitted value as a conflict unless it permits a latent transition. *Acceptance criterion:* two incompatible location writes do not both become current. _Check:_ T576.

**REQ-487 — Ordered scalar transitions.** Ordered scalar state SHALL admit a proposed value at least the current value and SHALL refuse a lower incompatible value as a conflict rather than applying it. *Acceptance criterion:* a higher scalar value is admitted and a lower one is refused. _Check:_ T577.

**REQ-488 — Scope-coordinate validation.** A proposal whose scope coordinate differs from the active scope SHALL be refused, so one scope cannot overwrite another's deterministic state. *Acceptance criterion:* a foreign-scope proposal is refused and leaves state unchanged. _Check:_ T578.

**REQ-489 — Transition idempotency and version.** Re-admitting an already-current value SHALL be idempotent and SHALL NOT advance the state version; WHEN a proposal carries an expected version that does not match the admitted version, THE server SHALL refuse it as a conflict. *Acceptance criterion:* a repeated value leaves the version unchanged, and a stale expected version is refused. _Check:_ T579.

**REQ-490 — Latent transition handling.**
WHEN the server enables latent transitions and a proposal conflicts with the admitted value, THE server SHALL admit it and record the decision as a latent transition rather than silently overwriting. *Acceptance criterion:* with latent transitions enabled the server admits an incompatible proposal and flags it. _Check:_ T580.

**REQ-491 — Rejected-transition evidence.** A refused proposal SHALL be retained in the transition ledger as auditable evidence and SHALL NOT delete its originating claim. *Acceptance criterion:* a refused proposal remains listable with its decision after the refusal. _Check:_ T581.

**REQ-492 — Causal-epistemic firewall.** The causal layer SHALL NOT write belief, evidence, or identity state, and those layers SHALL NOT write causal state. *Acceptance criterion:* admitting a transition leaves belief and identity state unchanged. _Check:_ T582.

**REQ-493 — Deterministic machine ingress.**
The server SHALL submit machine-originated state through a deterministic ingress action whose proposals carry a machine origin, and SHALL record them in the transition ledger like any other proposal. *Acceptance criterion:* the server records an ingress submission with a machine origin and applies it when admitted. _Check:_ T583.

**REQ-494 — Causal state exposure.** Admitted objective state SHALL be exposed through `manage_causality (action: causal_state)` and a causal-state resource for consumption by the world model and briefing surfaces. *Acceptance criterion:* the causal-state resource returns the admitted slots for the active Novel. _Check:_ T584.

**REQ-495 — Causal visibility and badge gating.** Causal-state and ledger reads SHALL be available to every non-observer badge, and proposal and admission SHALL require the Game Master badge. *Acceptance criterion:* a Player reads objective state, and a Player proposal is refused. _Check:_ T585.

### 5.28 Knowledge Corpus

**REQ-496 — Corpus document registration.** THE server SHALL register cold reference documents carrying a title, body, knowledge domain, and trusted source profile, and a registered document SHALL create no knowledge until an entity consumes it. *Acceptance criterion:* registering a document leaves every entity's acquisition ledger empty. _Check:_ T586.

**REQ-497 — Source-profile routing.** Each document's knowledge domain SHALL be routed from a trusted structured source profile rather than inferred from its prose, and the server SHALL allow re-routing a document to another domain. *Acceptance criterion:* a document's domain reflects its routing and updates when re-routed. _Check:_ T587.

**REQ-498 — Corpus access predicate.** Consumption SHALL be permitted only when the document is public, its knowledge domain matches the entity's accessible domains, or the entity holds an explicit grant, and an explicit deny SHALL override every allowance. *Acceptance criterion:* a restricted document is refused until granted or domain-matched, and a denied entity is refused even for a public document. _Check:_ T588.

**REQ-499 — Consumption modes.** Consumption SHALL record one of the modes read, research, taught, or import, and the mode SHALL be preserved on the acquisition record. *Acceptance criterion:* consuming in research mode records research on the acquisition. _Check:_ T589.

**REQ-500 — Acquisition ledger.** The server SHALL record for each consumption the entity, document, knowledge domain, mode, and time, and SHALL list an entity's acquisitions. *Acceptance criterion:* a consumption produces a ledger entry naming its entity, document, and domain. _Check:_ T590.

**REQ-501 — Cold until consumed.** A corpus document SHALL remain cold, contributing no knowledge, until a successful consumption records an acquisition for an entity. *Acceptance criterion:* an entity's acquisition ledger is empty before consumption and holds one entry after. _Check:_ T591.

**REQ-502 — Reference deixis.**
WHEN a consumed document contains first- or second-person reference, THE acquisition SHALL mark its deixis unresolved so the server does not attribute the material to the consuming entity as self-knowledge. *Acceptance criterion:* consuming a first-person document records an unresolved deixis. _Check:_ T592.

**REQ-503 — Corpus visibility and badge gating.** Corpus registration, routing, and access-policy changes SHALL require the Game Master badge; a Player SHALL consume only for the active entity; and the Observer SHALL read without consuming. *Acceptance criterion:* a Player consumption for another entity is refused, and an Observer consumption is refused. _Check:_ T593.

**REQ-546 — Corpus retention bound.** The registered document set and the per-entity acquisition ledger SHALL each be bounded by a configured cap, and exceeding a cap SHALL evict the oldest entries first. *Acceptance criterion:* with a cap of 2, registering a third document evicts the first, and consuming beyond the acquisition cap evicts the oldest acquisition. _Check:_ T628.

### 5.29 Build-time Semantic Index

**REQ-504 — Offline index construction.** THE server SHALL build a semantic index of Novel sources by deterministic offline feature extraction with no outbound network access, producing for each indexed item a stable identifier, its source type, and a feature vector. *Acceptance criterion:* building produces one indexed record per source carrying its type and a non-empty feature vector. _Check:_ T594.

**REQ-505 — Index staleness and rebuild.** The index SHALL record a source fingerprint and build time and SHALL report itself stale when the current source fingerprint differs from the built fingerprint; rebuilding SHALL refresh the fingerprint. *Acceptance criterion:* changing a source marks the index stale, and rebuilding clears it. _Check:_ T595.

**REQ-506 — Advisory candidate ranking.** A search SHALL return candidates ranked by similarity to the query with a deterministic order under ties, and the ranking SHALL be advisory. *Acceptance criterion:* the best-matching item ranks first and repeated searches return identical results. _Check:_ T596.

**REQ-507 — Advisory relation metadata.** The index SHALL expose build-derived relations between items from a relation catalog including equivalent, refines, contradicts, and related, and every relation SHALL be advisory. *Acceptance criterion:* two near-identical items yield an equivalent or related relation. _Check:_ T597.

**REQ-508 — Authority boundary.** Index candidates SHALL NOT write or mutate Novel state; a candidate SHALL become state only when promoted through the authoritative tool for its type. *Acceptance criterion:* a search leaves the authoritative stores unchanged. _Check:_ T598.

**REQ-509 — Index scope filtering.** Index reads SHALL be filtered by the active badge so an item the caller cannot read does not surface as a candidate or relation. *Acceptance criterion:* a Game Master-scope item is absent from a Player search. _Check:_ T599.

### 5.30 Knowledge-Graph Projection

**REQ-510 — Derived projection.** THE server SHALL project a knowledge graph over Novel sources as a derived artifact, rebuilding it from those sources so the Novel file remains authoritative and a rebuild with unchanged sources reproduces the same graph. *Acceptance criterion:* rebuilding without source changes yields an identical node and edge set. _Check:_ T600.

**REQ-511 — Node typing.** Each graph node SHALL carry a stable identifier, a type, and a label derived from its source. *Acceptance criterion:* a character source yields a character-typed node labeled with its name. _Check:_ T601.

**REQ-512 — Edge derivation.** The graph SHALL derive typed edges from its sources, including relationship edges between characters, location edges from a character or NPC to a room, and territory edges from a faction to a room. *Acceptance criterion:* a set relationship yields a relationship edge and a placed character yields a location edge. _Check:_ T602.

**REQ-513 — Rebuild idempotency and staleness.** The projection SHALL record a source fingerprint and build time and SHALL report itself stale when the current source fingerprint differs; recomputing with unchanged sources SHALL be idempotent. *Acceptance criterion:* changing a source marks the graph stale, a rebuild clears it, and repeated builds are identical. _Check:_ T603.

**REQ-514 — Read-only scope-filtered exposure.**
Knowledge-graph reads SHALL remain read-only, SHALL NOT mutate Novel state, and SHALL return only nodes the active badge permits, so the caller never sees a node it cannot read. *Acceptance criterion:* a graph read leaves the Novel unchanged, and a Game Master-scope node is absent from a Player read. _Check:_ T604.

### 5.31 Durable Agent Tasks

**REQ-522 — Task creation.** THE server SHALL provide `manage_agent` for durable agent tasks carrying a subject, a goal, an autonomy level, and a lifecycle status, created in a queued state. *Acceptance criterion:* creating a task records it as queued with no actions. _Check:_ T605.

**REQ-523 — Task lifecycle.** A task's status SHALL be one of queued, active, done, failed, or cancelled. The server SHALL move a queued task to active on start, and an active task to done, failed, or cancelled on settlement. *Acceptance criterion:* a task moves queued, then active, then done in that order. _Check:_ T606.

**REQ-524 — Admitted transitions.** A lifecycle transition not admitted by the task's current status SHALL be refused as a conflict rather than applied. *Acceptance criterion:* completing a queued task is refused and leaves it queued. _Check:_ T607.

**REQ-525 — Action log.** An active task SHALL accumulate an append-only action log recording each action's sequence, description, and time. *Acceptance criterion:* advancing a task appends an action with the next sequence. _Check:_ T608.

**REQ-526 — Autonomy policy.** Every task SHALL carry an autonomy level of advisory, prompt, or auto, defaulted from the configuration surface and overridable per task. *Acceptance criterion:* a task created with auto records auto. _Check:_ T609.

**REQ-527 — Task subject.** Every task SHALL name the subject that owns it, and the server SHALL list tasks filtered by subject. *Acceptance criterion:* a subject filter returns only that subject's tasks. _Check:_ T610.

**REQ-528 — Terminal immutability.** A terminal task SHALL be immutable: it SHALL NOT advance and its status SHALL NOT change. *Acceptance criterion:* advancing a done task is refused. _Check:_ T611.

**REQ-529 — Goal-suggestion origin.** A task MAY cite the goal-pursuit suggestion that produced it, so accepting a suggestion creates a durable task rather than a parallel path. *Acceptance criterion:* a task records its originating goal text. _Check:_ T612.

**REQ-530 — Agent badge gating.** Task mutation SHALL require the Game Master badge, task reads SHALL be available to every non-observer badge, and the Observer SHALL read without mutating. *Acceptance criterion:* a Player task creation is refused and an Observer mutation is refused. _Check:_ T613.

### 5.32 Perception Ledger

**REQ-540 — Perception record.** THE server SHALL provide `manage_belief (action: perception_record)` to record, for an entity, a perception of a message, scene change, or observation as an append-only entry carrying the entity, the kind, a summary, the contributing event-log ordinal, the witness kind, the sense, the source entity, the room identifier, and a 0..1 confidence. The action SHALL accept optional `perception_witness`, `perception_sense`, `perception_source_entity`, `perception_room_id`, and `perception_confidence` parameters so an explicit record can carry witness provenance. *Acceptance criterion:* recording a perception appends an entry with its entity, kind, summary, and witness provenance. _Check:_ T614.

**REQ-541 — Observed, not believed.** Perception entries SHALL be separate from belief: recording a perception SHALL NOT create or alter a belief stance. *Acceptance criterion:* recording a perception leaves the entity's beliefs unchanged. _Check:_ T615.

**REQ-542 — Per-entity query.** The server SHALL list perceptions filtered by entity, and SHALL answer `manage_belief (action: knowledge_query)` with that entity's perceptions, reconciled beliefs, and known secrets, optionally filtered by topic, each carrying its event provenance. *Acceptance criterion:* an entity query returns only that entity's perceptions, and a knowledge query returns only that entity's records with event ordinals. _Check:_ T616, T704.

**REQ-543 — Event provenance.** A perception SHALL cite the event-log ordinal it derives from, defaulting to the latest event, and the server SHALL list perceptions by event. *Acceptance criterion:* a perception recorded after an event carries that event's ordinal, and an event query returns it. _Check:_ T617.

**REQ-544 — Persistence.** Perception entries SHALL persist with the Novel and survive a restart, bounded by a configured cap. *Acceptance criterion:* a perception survives an end-and-resume cycle. _Check:_ T618.

**REQ-545 — Perception badge gating.** A Player SHALL read only the active entity's perceptions and knowledge, and perception mutation SHALL require the Game Master badge. *Acceptance criterion:* a Player read of another entity's perceptions or knowledge is refused and an Observer mutation is refused. _Check:_ T619, T704.

**REQ-594 — Witness provenance.**
Each perception entry SHALL carry a witness kind (`saw`, `heard`, `inferred`, or `told`), the sense that produced it (`sight`, `sound`, `telling`, or null), the source entity, the room identifier, and a 0..1 confidence. A perception recorded without witness data SHALL be stored as `inferred` with a null sense and zero confidence, and a legacy Novel whose entries lack these fields SHALL load them with those inert defaults rather than dropping the entry. *Acceptance criterion:* a legacy Novel loads its perception entries with `inferred`, null sense, and zero confidence. _Check:_ T705.

**REQ-595 — Derived witness attribution.**
When an event is appended to a Novel with a populated world model, the server SHALL derive a perception for each entity or NPC that shares the acting entity's room and lit room state (`saw`, sense `sight`, confidence 1) or stands one open exit away (`heard`, sense `sound`, confidence 0.6), citing the acting entity as source and the event ordinal. A reveal SHALL record a `told` perception for the recipient. The acting entity SHALL NOT receive a derived record for its own event, and a duplicate attribution for the same event and entity SHALL NOT be appended. *Acceptance criterion:* an event in a lit room produces a `saw` perception for a co-located entity and none for the actor. _Check:_ T704.

### 5.33 Briefing Consistency

**REQ-515 — Readiness cursor.** THE server SHALL report, in `badge_briefing` and `manage_diagnostics (action: health)`, the event-log ordinal the briefing reflects as its readiness cursor. *Acceptance criterion:* after N events the reported cursor equals N. _Check:_ T620.

**REQ-516 — Consistency declaration.** The consistency report SHALL declare its availability and the readiness cursor it reflects, so a caller can tell which committed state a briefing describes. *Acceptance criterion:* the report is available and carries a numeric cursor. _Check:_ T621.

**REQ-517 — Derived-surface freshness.**
The report SHALL state, for each advisory surface it derives, whether that surface stands unbuilt, current, or stale relative to its sources. *Acceptance criterion:* a surface begins unbuilt, becomes current after its build, and turns stale once sources change. _Check:_ T622.

**REQ-518 — Consistency determinism.** Given unchanged state, repeated consistency reports SHALL be identical. *Acceptance criterion:* two consecutive reports are equal. _Check:_ T623.

**REQ-519 — Consistency read-only.** The consistency report SHALL NOT mutate Novel state and SHALL NOT advance the event log. *Acceptance criterion:* repeated reports leave the cursor unchanged. _Check:_ T624.

**REQ-520 — Consistency visibility.** The consistency report SHALL be available to every badge. *Acceptance criterion:* Player and Observer both receive an available report. _Check:_ T625.

**REQ-521 — Staleness advisory.** A stale derived surface SHALL be reported as an advisory and SHALL NOT block briefing rendering. *Acceptance criterion:* a stale surface produces an advisory and the briefing still renders its consistency line. _Check:_ T626.

### 5.34 Compression Ladder and Recall

**REQ-590 — Compression ladder tiers.**
The server SHALL store a `compression_ladder` Novel property group holding `arc` summaries, one `campaign` summary, and one consolidation summary per entity folded from evicted subjective-memory records (REQ-647). Tiers are the raw event log, a recent window of `TTRPG_MEMORY_RECENT_EVENTS` entries (§7.6), per-session summaries in `audit_archive`, arc summaries grouping `TTRPG_MEMORY_ARC_SESSIONS` sessions (§7.6), and a campaign bible of at most `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS` stable facts (§7.6). Derivation SHALL be deterministic — no LLM call, network, or wall-clock input — and the group SHALL copy through clone, checkpoint, archive, and export while the `player` scope omits it. _Check:_ T697.

**REQ-591 — Source pointers and traversal.**
Every derived summary SHALL carry `source_ordinals` (event-log ordinals) and, for the campaign bible, `source_refs` (property keys such as `lore:<key>`). Session summaries in `audit_archive` SHALL carry `source_ordinals` and `source_sessions`, populated before compaction deletes the raw slice. `manage_diagnostics (action: history, ordinals)` SHALL return the named entries in ordinal order and SHALL report `[evicted]` for an ordinal removed by the event-log cap rather than omitting or fabricating it. Traversal SHALL be badge-filtered and read-only. _Check:_ T698.

**REQ-592 — Budgeted tier assembly.**
When `budget_tokens` is supplied, the server SHALL pack and degrade tiers per §7.9b. A dropped tier SHALL be named in a `[truncated]` marker. Values outside the declared domain SHALL return `[ERROR] [INVALID_INPUT]` with valid values enumerated. _Check:_ T699.

**REQ-593 — Recall probes.**
The server distribution SHALL include a recall-probe harness that builds a deterministic fixture campaign, forces session summarization through the compaction path, and evaluates probe questions drawn from a committed fixture. Each probe declares expected substrings, a tier, a token budget, and whether it is a required-recall probe. The harness SHALL assemble the requested tier at the requested budget and report `recall@budget` per tier. It SHALL fail when any required-recall probe misses at any declared budget or aggregate recall falls below the O.12 recall floor. _Check:_ T700.

### 5.35 Subjective Memory

The subjective-memory store holds what a character remembers rather than what
happened: per-entity records bound to an event-log ordinal, each carrying a
gist, a structured claim, the entity's affect at the time, a salience, and an
origin. It stays separate from the objective record (REQ-455) and from belief
(REQ-461–REQ-472) and never rewrites either. Each record also carries a
disclosure level: `open` is quotable on the owning entity's Player surfaces,
`guarded` may be alluded to while its claim and affect stay withheld, and
`secret` shapes narration without ever being quoted. The memory-node
vocabulary — gist, affect, salience, origin — is adapted from COF (Character
Open File, Yann Souetre, <https://github.com/yannsouetre/cof>), CC BY 4.0; see
Appendix U.

**REQ-623 — Subjective memory record.**
THE server SHALL maintain, for each player character and named NPC, an
append-only subjective-memory store. Each record carries the owning entity, the
contributing event-log ordinal, a gist, a structured claim (subject, predicate,
object, and polarity), the entity's affect at the event, a 0..1 salience, an
origin (witnessed, told, inferred, or authored), and a disclosure level of
`open`, `guarded`, or `secret`. A record that carries no disclosure level SHALL
load as `secret`. A record SHALL hold what the entity remembers and SHALL NOT
hold or rewrite objective state. *Acceptance criterion:* recording a memory
appends a record carrying its entity, ordinal, gist, claim, affect, salience,
origin, and disclosure. _Check:_ T743, T753.

**REQ-624 — Subjective memory recording.**
`manage_belief (action: subjective_record)` SHALL record a subjective memory
from the `subjective_entity`, `subjective_gist`, `subjective_subject`,
`subjective_predicate`, and `subjective_object` parameters, with stance and
provenance from the remaining `subjective_*` parameters.
`subjective_disclosure` SHALL set the disclosure level and SHALL default to
`secret`. A missing entity, gist, claim triple, or unknown level SHALL return
`[ERROR] [INVALID_INPUT]`. The event ordinal SHALL default to the latest
event-log ordinal and SHALL NOT exceed it. Mutation SHALL require the Game
Master badge. *Acceptance criterion:* a well-formed record appends one entry
with its level; a malformed record or a Player call is refused. _Check:_ T743,
T744, T753.

**REQ-625 — Subjective memory read and gating.**
`manage_belief (action: subjective_list)` SHALL return the records for one
entity or one event ordinal in record order and SHALL NOT mutate state. A Game
Master read returns every record. A Player read SHALL be scoped to the active
entity, SHALL omit `secret` records, and SHALL return `[FORBIDDEN]` when the
parameter names another entity; an Observer read SHALL return `[FORBIDDEN]`. A
read SHALL NOT advance the event log. *Acceptance criterion:* a Player read of
the active entity omits a `secret` record, a Player read of another entity
returns `[FORBIDDEN]`, and an Observer read returns `[FORBIDDEN]`. _Check:_
T744, T754.

**REQ-626 — Deterministic briefing selection.**
WHEN `badge_briefing` composes Game Master content, THE server SHALL render a
`## Subjective Memory` section after `## Campaign Memory` covering entities
present in the current scene and tagging every non-`open` record with its
disclosure level. Records SHALL be ordered by the score in REQ-644 and
rendered within the bounds of REQ-645, reporting an evicted source per
REQ-646. The section SHALL NOT render under the Observer badge, and two renders of unchanged state SHALL
be identical. *Acceptance criterion:* two renders of unchanged state return the
same ordered section, a `secret` record renders tagged, and an Observer render
omits the section. _Check:_ T745, T755.

**REQ-627 — Persistence and retention.**
Subjective-memory records SHALL persist with the Novel, survive a restart, and
travel with clone and export operations, bounded by
`TTRPG_SUBJECTIVE_MEMORY_MAX_ENTRIES` (§7.6) with oldest-first eviction and by
REQ-647's per-entity bound. The disclosure level SHALL travel with them, and a reclassification SHALL
survive undo, checkpoint restore, and resume. A checkpoint
restore SHALL NOT remove a record appended after the checkpoint, mirroring the
log, and a consolidation fold SHALL survive undo and checkpoint restore. Under
the Game Master badge, `spec_health` SHALL report `subjective_memory_count`.
*Acceptance criterion:* a record and its level survive an end-and-resume cycle, a
cap overflow evicts the oldest record, and the health report carries the count.
_Check:_ T746, T757.

**REQ-628 — Separation from recorded state.**
Recording a subjective memory SHALL NOT create or alter a perception, an
evidence record, a belief stance, a campaign-memory fact, or an event-log entry.
Reconciliation SHALL NOT rewrite a subjective-memory record. *Acceptance
criterion:* recording a memory leaves perceptions, evidence, stances,
campaign-memory facts, and the event-log cursor unchanged, and a reconcile
leaves the memory unchanged. _Check:_ T747.

**REQ-629 — Recorded-state truth projection.**
THE server SHALL derive, from recorded Novel state, a deterministic set of
truth facts, each carrying a subject, a predicate family, an object, a
polarity, and the recorded source that asserts it. The projection SHALL draw on
the event log, story journal, campaign memory, relationships, NPC dispositions,
scene presence and location, and inventory, and SHALL carry an event-ordinal
anchor when its source is event-bound. Appendix O.13 fixes the predicate
families. Derivation SHALL consult only Novel state — no model call,
network, or wall-clock input — and SHALL NOT mutate state, append an event, or
record an audit entry. *Acceptance criterion:* two derivations of unchanged
state return equal fact sets, and a recorded relationship change alters the
projected facts. _Check:_ T748.

**REQ-630 — Divergence verdicts.**
A divergence check SHALL compare a memory record's structured claim with the
truth projection (REQ-629) and return exactly one verdict: confirmed,
misattributed, displaced, conflated, false outcome, or affect drift. A claim no
recorded fact resolves SHALL report `unverifiable`, not a divergence. Verdicts
SHALL follow a fixed precedence, SHALL cite the recorded fact behind a
non-confirmed verdict, and SHALL classify affect against recorded relational
valence per Appendix O.13. The check SHALL NOT rewrite the memory, the event
log, or any other state; two checks of unchanged state SHALL agree. *Acceptance
criterion:* a deliberately wrong memory returns its expected verdict,
recomputation is identical, and the event-log cursor is unchanged. _Check:_
T749.

**REQ-631 — Game Master truth view.**
`manage_belief (action: subjective_verify)` SHALL return each matching
subjective-memory record beside its divergence verdict, the recorded fact the
verdict rests on, that fact's recorded source, the record's score components,
its reinforcement count, and its derived validity window (REQ-655), filtered by the entity or
event-ordinal parameters already carried by `subjective_list` and defaulting to
every record. The action SHALL be Game Master only, SHALL NOT mutate state or
advance the event log, and SHALL return identical output for unchanged state.
*Acceptance criterion:* a Game Master call returns a verdict and its recorded
source per record, a Player or Observer call returns `[FORBIDDEN]`, and two
calls return equal output. _Check:_ T750.

**REQ-632 — Divergence marker in the briefing.**
WHEN the Game Master briefing renders the `## Subjective Memory` section
(REQ-626), THE server SHALL append a `[divergence]` marker naming the verdict to
every rendered record whose verdict is a divergence, and SHALL render no marker
for a confirmed or unverifiable record. The marker SHALL derive from the same
check as REQ-630 and SHALL NOT change record selection, order, or the render
cap. *Acceptance criterion:* a divergent record renders with its verdict named,
a confirmed record renders without a marker, and two renders of unchanged state
are identical. _Check:_ T751.

**REQ-633 — Subjective divergence probes.**
The server distribution SHALL include a committed probe fixture whose records
carry deliberately wrong structured claims, each declaring its expected verdict,
and the recall-probe harness (REQ-593) SHALL evaluate every divergence probe and
fail when any probe does not return its expected verdict. The harness SHALL
report the verdict per probe, and a probe whose claim is unverifiable SHALL fail
rather than pass. *Acceptance criterion:* the committed fixture runs and fails on a
deliberately missed expected verdict. _Check:_ T752.

**REQ-634 — Player-badge memory exposure.**
WHEN `badge_briefing` composes Player-badge content, THE server SHALL render a
`## Subjective Memory` section after `## Campaign Memory` covering the active
entity's records only. An `open` record SHALL render its gist, claim, and
affect; a `guarded` record SHALL render its gist only, with the claim and
affect withheld; a `secret` record SHALL be absent. Selection and the render bounds
SHALL match REQ-626, and the truncation count SHALL be badge-scoped per
REQ-645. With no active entity, or with no record the level makes
visible, the section SHALL be absent. *Acceptance criterion:* a Player render
carries an `open` record in full, a `guarded` record as gist only, and no
`secret` record. _Check:_ T755.

**REQ-635 — Memory reclassification.**
`manage_belief (action: subjective_disclose)` SHALL set the disclosure level of
one existing record from `subjective_record_id` and `subjective_disclosure`,
leaving the gist, claim, affect, salience, ordinal, and identifier unchanged. An
unknown identifier SHALL return `[ERROR] [NOT_FOUND]` and an unknown level
`[ERROR] [INVALID_INPUT]`. The action SHALL be Game Master only and SHALL record
one audit entry. Reclassification SHALL NOT create, remove, or rewrite a memory,
and SHALL NOT be reverted by undo or a checkpoint restore (REQ-627).
*Acceptance criterion:* reclassifying a record changes every Player surface at
once, an unknown identifier is refused, and undo leaves the new level in place.
_Check:_ T756.

**REQ-644 — Deterministic recall score.**
WHEN the server composes the `## Subjective Memory` section, THE server SHALL
rank records by a deterministic score derived from recorded state under the
algorithm in §7.9e. The score SHALL also apply REQ-653 and REQ-654. The score
SHALL combine a record's salience, its recency
measured against the event-log head, and its origin, and SHALL NOT consult the
clock, network, or model output. Records of equal score SHALL order by
descending event ordinal, then ascending record identifier. The disclosure level
SHALL NOT affect the score. *Acceptance criterion:* two renders of unchanged
state at one budget return the same ordered set, and a higher-salience record
outranks a newer lower-salience record. _Check:_ T766.

**REQ-645 — Budgeted section assembly.**
The server SHALL assemble the section in score order until either
`TTRPG_SUBJECTIVE_MEMORY_BRIEFING_MAX` records or the
`TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS` token budget binds, estimating cost
under §7.9b. A record SHALL be admitted whole or not at all. When records are
omitted, the section SHALL end with a `[truncated]` marker naming the number
omitted from the calling badge's rendered set, and SHALL NOT disclose the
existence of a record the badge cannot see. *Acceptance criterion:* a budget
below the packed cost omits the lowest-scored records and reports the count, and
a Player render's count excludes `secret` records. _Check:_ T767.

**REQ-646 — Evicted-source reporting.**
A subjective-memory record whose contributing event ordinal is no longer
retained in the event log SHALL be reported with an `[evicted]` marker carrying
that ordinal rather than dropped, fabricated, or re-charged to another event.
The briefing SHALL append the marker to the record's rendered line;
`manage_belief (action: subjective_list)` SHALL report a per-record event state
of `retained`, `evicted`, or `none`, the last for a record citing no event.
Eviction reporting SHALL NOT change selection, order, the render cap, or the
record itself. *Acceptance criterion:* after the cited event is evicted by the
event-log cap, the section marks the record `[evicted]` and the list reports its
state, while a retained event reports `retained` and an authored record reports
`none`. _Check:_ T768.

**REQ-647 — Per-entity retention and consolidation.**
The server SHALL bound each entity's records by
`TTRPG_SUBJECTIVE_MEMORY_PER_ENTITY_MAX` (§7.6), evicting the lowest-scored
first, ties broken by oldest event ordinal then ascending identifier. Before any
bound evicts a record, the server SHALL fold its gist, origin, and ordinal into
the entity's consolidation summary in the compression ladder (REQ-590), bounded
by `TTRPG_SUBJECTIVE_MEMORY_CONSOLIDATION_MAX` and dropping the oldest lines
first. A fold SHALL be keyed by record identifier so it never duplicates. The
summary SHALL travel with clone, checkpoint, and archive operations and reach no
Player surface. *Acceptance criterion:* with a per-entity cap of two, a third
record evicts the lowest-scored one and the GM recap names its gist from the
consolidation summary. _Check:_ T769.

**REQ-648 — Subjective recall probes.**
The server distribution SHALL include a committed subjective-recall probe
fixture whose record and probe fields are declared in Appendix O.12. The
recall-probe harness (REQ-593) SHALL seed the fixture, render the section at
each probe's declared budget for the Game Master and Player badges, and report
`subjective recall@budget` per badge. It SHALL fail when a required probe misses
at any declared budget or aggregate recall falls below the subjective floor in
Appendix O.12. The harness SHALL prove its miss detector fires on a synthetic
probe whose expectation is deliberately withheld. *Acceptance criterion:* the
committed fixture runs, and a required probe whose expected gist is withheld by
the budget fails the run. _Check:_ T770.

**REQ-653 — Event-indexed decay.**
Effective salience SHALL scale by event distance from the record's decay anchor,
where the anchor is its latest reinforcement or, absent one, its contributing
event ordinal. The scale SHALL be `2^(-distance / TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE)`,
rounded to the nearest integer before it is added to the score. Distance SHALL be
measured in event-log ordinals against the event-log head, and a record citing no
event SHALL contribute its full salience. The computation SHALL NOT consult the
clock, network, or model output. *Acceptance criterion:* an old unreinforced
record ranks below an equally salient recent one, and a reinforcement resets its
decay anchor. _Check:_ T777.

**REQ-654 — Reinforcement ledger.**
`manage_belief (action: subjective_recall)` SHALL append one reinforcement entry
for a memory record, carrying the record identifier and the current event-log
ordinal. Mutation SHALL require the Game Master badge. The
ledger SHALL be append-only, bounded by
`TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_LEDGER_MAX` (§7.6), and SHALL be part of
the subjective-memory surface for persistence, export, clone, archive, and
checkpoint exclusion (REQ-627, REQ-240a, REQ-334b, REQ-241a). The score SHALL add
`min(count, TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_MAX) × TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_BONUS`
and anchor decay on the latest entry (REQ-653). *Acceptance criterion:* a
twice-reinforced record outranks an equally salient unreinforced one, and the
entry survives a restart. _Check:_ T778.

**REQ-655 — Derived validity windows.**
For each entity and claim key, the server SHALL derive a validity window from the
ordered records: `valid_from` is the record's event ordinal and `valid_until` is
the next record's ordinal for the same key, or null when no later record exists.
The claim key SHALL be the subject and predicate; a later record with a different
object closes the window, while a differing polarity SHALL be a contradiction, not
a supersession. Windows SHALL be derived on read,
SHALL NOT be stored, and SHALL be exposed by `subjective_list` and
`subjective_verify`. A record citing no event SHALL carry a null window.
*Acceptance criterion:* two records with the same key and different objects keep
open windows, and a later same-key record closes the earlier window. _Check:_
T779.

**REQ-656 — Window-aware displaced verdict.**
REQ-630's divergence check SHALL report `displaced` when a record's derived window
(REQ-655) has closed and the successor claim differs in object or polarity, and
SHALL prefer that verdict over the object-mismatch verdict. A closed window with
an agreeing successor SHALL remain `confirmed`. The check SHALL NOT rewrite the
memory or the event log. *Acceptance criterion:* a claim superseded by a later
claim reports `displaced`, and two checks of unchanged state agree. _Check:_ T780.

**REQ-658 — Comparable recall benchmark.**
The recall-probe harness SHALL compute `recall@5` and `recall@10` over a
committed, synthetic multi-session fixture of memories, questions, and
expected evidence strings, by rendering the top k records at an unbounded
token budget and reporting the fraction of questions whose expected string
appears. The benchmark SHALL run offline with no model call, SHALL be
deterministic across runs, and SHALL score zero for a deliberately broken
retriever. The benchmark SHALL be reported alongside `recall@budget` and SHALL NOT replace
the REQ-593 or REQ-648 floors. *Acceptance criterion:* the benchmark reports both
k values, a broken retriever scores zero, and two runs agree. _Check:_ T781.

### 5.36 Time and the World Clock

**REQ-663 — World clock (Part a).**
The Novel SHALL carry a clock property group holding an `epoch` date (default `2000-01-01`), integer `minutes` since the epoch, and a named-period catalog. The calendar date, clock time, and period SHALL derive deterministically from `epoch` and `minutes` in UTC; host time and time zone SHALL NOT affect them. The clock SHALL persist with the Novel, survive restart, export, clone, and checkpoint, and be discarded by `manage_novel (action: end)`. A missing clock on load SHALL default from the legacy `scene_time_of_day` when it names a period, else to morning. *Acceptance criterion:* a fresh Novel reports the default stamp, and a version 2 save loads with its audit log intact and a derived clock. _Check:_ T810.

**REQ-664 — World clock (Part b).**
The server SHALL expose exactly one deterministic clock-advance action, `manage_world (action: advance_time, minutes)`, where `minutes` is a positive integer. Each call SHALL add `minutes` to the clock exactly once, refresh the derived `scene_time_of_day` mirror, persist the Novel, and record one audit entry carrying the before and after clock stamps. Advancement SHALL be additive: two calls of N minutes SHALL produce the same clock position and state hash as one call of 2N minutes. The action SHALL NOT consult the host clock, SHALL NOT tick any countdown, and SHALL be Game Master only. `manage_world (action: time)` SHALL return the current clock stamp without mutating state. _Check:_ T810.

**REQ-665 — Derived time of day.**
`scene_time_of_day` SHALL be derived from the Novel clock, not authored. `manage_scene (action: set)` SHALL accept `time_of_day` only as an ignored compatibility parameter; it SHALL NOT change the stored value, and the stored value SHALL equal the clock's current period after every clock advance, scene set, and load. `scene://current`, `badge_briefing`, and scene history SHALL report the derived period. An author-supplied `time_of_day` that differs from the derived period SHALL be ignored and SHALL NOT trigger a refusal. _Check:_ T810.

**REQ-666 — Dated countdowns.**
`manage_countdown (action: set)` SHALL accept an optional positive integer `due_in_minutes`. When present, the countdown SHALL record the absolute clock minute and the derived calendar stamp of its due moment at creation; `manage_countdown (action: list)` SHALL report the due stamp to the Game Master. A due stamp SHALL be immutable once recorded: advancing the clock, setting another countdown, or removing a different countdown SHALL NOT move it. Countdowns without `due_in_minutes` SHALL remain undated and behave per REQ-073; a dated countdown SHALL NOT fire on clock advance. _Check:_ T812.

#### End of requirements
