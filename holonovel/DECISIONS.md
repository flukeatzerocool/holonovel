# DECISIONS.md — holonovel MCP Server

**Spec hash:** d64e19e65b5648a47a045bdb30442f85b1f5ef6032d1f1e0348635e7feb3a77f

**Recorded tool budget:** 37 listed (249 canonical actions; 4 retired hidden tools + 1 retired hidden action carrying 54 tombstone declarations) (REQ-429, REQ-581)

**Recorded description budget:** 1000 bytes (REQ-024c)

**Recorded surface budgets:** full 31,890 tokens; standard 26,738; small 1,180; estimator UTF-8 bytes / 4, rounded up (REQ-571, Appendix T.3)

**Roadmap rule:** `ROADMAP.md` holds scheduled work only — one section per item, 1–3 bullets, and a `**Trigger:**` line. Standing facts live here; `npm run check-roadmap` enforces the split and resolves the `## Non-goals` pointer.

## Non-goals

Authoritative out-of-scope list. Each entry cites the governing requirement;
dated entries below record changes to this list.

- **Platform and delivery.** Hosted platform, multiplayer, discovery,
  monetization, and a default HTTP/WebSocket transport are out of scope; the
  single-user connection and no-runtime-network rules stay authoritative
  (REQ-030, REQ-051). A domain-shaped transactional turn API and real-time or
  rendered presentation are not planned. Revisit only with a concrete
  requirement.
- **Compact default tool surface.** A curated compact default remains rejected:
  the tool-count dimension is 7.5% of the overall TDQS score, and the same
  evaluator may read a compact default as incomplete. The full default stays;
  improve disambiguation and per-tool quality instead. (REQ-429, REQ-554,
  REQ-580)
- **Non-Novel store audit chain.** A second tamper-evident audit chain for
  roster and Codex mutations is out of scope; a mutation made with no active
  Novel is not recorded in `audit://novel`, and the roster and Codex entry
  carry their own provenance instead (REQ-040a).

### Play-quality baseline gate — 2026-12-21

`scripts/check-play-quality.ts` compares a deterministic walk of the bundled
tower (`scripts/fixtures/quality/deterministic-walk.json`) with the committed
baseline `spec/audit/play-quality-baseline.json`. The walk is fixed seed 1,
29 examine steps, 40 look/inventory steps, and no model calls.

- **Baseline:** `escape_completion` true; `unrecovered_defect_turns`,
  `fingerprint_breaks`, `room_drift` 0 (lower, tolerance 0); `anchor_ratio` 1
  (higher, tolerance 0.02); `unique_answers` 0 (higher, tolerance 0);
  `player_driven_changes_per_10_turns` 0 (higher, tolerance 0.1);
  `bound_hazards` 7 (exact).
- **Rejected alternative:** blocking on stochastic playtest or blind-critic
  scores; their outputs vary between runs, so only the fixed deterministic walk
  gates.

### Checkpoint state encoding and measured storage change — 2026-12-22

Checkpoint states are stored on disk as gzip-base64 with `state_encoding:
"gzip-base64"` inside the single-file Novel JSON (`NOVEL_FORMAT_VERSION` 3 → 4,
REQ-241d). In-memory `Checkpoint.state` stays the decoded object; legacy v3 raw
checkpoints load and re-encode on the next save; no sidecar files are created.

- **Before:** synthetic large-history fixture (10 checkpoints, deep undo stacks)
  `checkpoint_bytes` 900,663; `save_payload_bytes` 2,169,331;
  `save_writes_per_operation` 2; median write latency 41.85 ms (advisory).
- **After:** `checkpoint_bytes` 82,878 (−90.8%, target ≥70%);
  `save_payload_bytes` 751,428 (−65.4%); `save_writes_per_operation` 2
  (unchanged); median write latency 39.92 ms in the final verification run
  (+4.6%, advisory only; runs varied 35.28–40.39 ms / +3.5–15.7% — the ≥50%
  latency target is not a gate and is not claimed as met).
- **Rejected alternative:** keep raw checkpoint objects and cap checkpoint
  history. A cap reduces growth but discards user history; encoding preserves
  history inside the same single-file layout.
- **Rule:** records before/after figures and the rejected alternative in this
  file and `CHANGELOG.md` even though no configuration default changed; the
  measured storage behavior is a measured-default-class change.

### Ruleset reload operation — 2026-12-28

`manage_ruleset (action: reload)` rescans the install directory without restart
and applies a per-class surface update (REQ-672). Against pre-scan snapshots it
classifies slugs into disjoint sorted `added`, `re_added`, `changed`,
`unchanged`, and `removed` sets plus separate `errors` (rejected slugs removed
from `installed`). Added, re-added, and changed packages verify their five parts
against `manifest.content_hash` before acceptance. `added` registers tools and
resources immediately; `re_added` with the registered tool digest restores
visibility and resources, while a changed digest stays hidden and refreshes
resources; `changed` refreshes data and resources, keeps handlers/visibility,
and warns only on a tool-digest change; `removed` and `errors` hide tools and
deregister resources; `unchanged` retains hydration, tools, and resources. The
honest limit is the running-transport constraint: a changed tool digest cannot
swap handlers in place, so it reports `restart_required` naming both digests and
a restart registers the fresh schemas. The hidden-pending-restart marker is
in-memory only and empty on start. §5.17's package-format fingerprint is
untouched (a §5.18 requirement does not enter `PACKAGE_FORMAT`), and no numeric
default changed: the description budget stays 1000B and the inherited surface
budgets moved only by the added action (canonical 248 → 249; full 31,857 →
31,892 tokens; standard 26,704 → 26,740; small 1,180 unchanged).
`reload_rulesets` is a REQ-448 security event and is audited with the
classification counts. Rejected alternative: claiming a changed tool
description reloads live; a running server cannot safely swap tool behavior in
place, so reload warns and a restart registers it.

### Gate truthfulness, roll-tool rule, and actionable diagnostics — 2026-12-28

The deterministic TDQS mutation detector, the package gates, and the replay
harness now report truthful results and name a remedy for every failure
(REQ-553, REQ-559a). `applyHardGates` evaluates mutation claims per sentence
and semicolon clause, strips negated verbs (`writes no`, `persists nothing`,
`does not create`, `without updating`), removes the fixed descriptive compounds
(`install location`, `write path`, `update history`, `delete marker`, and their
listed variants), treats `makes`/`mutates` as change predicates, and scopes
read-only claims to a sentence that asserts the tool or operation itself is
read-only (so `list is read-only` and `Read-only actions ...` stay guards).
Every hard-gate finding carries a `remedy` reported alongside tool, gate, and
detail; every `check-ruleset-package` and `check-ruleset-model` violation and
aggregate-budget failure carries a `— fix:` remedy; replay failures carry a
next-step fix for the tool kind. `check-ruleset-model` enforces REQ-559a: a
`roll` tool with an optional `dice` or `notation` input parameter must declare
a valid `defaultDice`, while required-dice and no-dice roll tools may omit it.
`scripts/check-ruleset.ts` (`npm run ruleset:check -- <package-dir>`) runs the
three package checks, forwards failing output verbatim, and prints a PASS/FAIL
summary. No numeric default changed: `defaultDice` was already a declared tool
field and the host fallback stays `1d20`; description and package budgets are
unchanged, and §5.17's package-format fingerprint and persisted Novel format
are untouched. Rejected alternative: keeping raw defect strings without
remedies and letting an optional-dice roll tool silently fall through to the
`1d20` host default, which hides an unintended die from the package author.

### Operator command map and source-vs-deployed guidance — 2026-12-28

Increment E is guidance-only: the Appendix V.1/V.2/V.7 command maps,
source-vs-deployed notes, recovery commands, and reload-before-restart guidance,
the `AGENTS.md` and `holonovel/AGENTS.md` Convert/Build command maps, and the
`manage_ruleset` description change add operator guidance without adding or
amending a requirement or numeric default. The `manage_ruleset` description
moves from 995 to 989 bytes (within the 1000-byte budget); the measured surface
budgets move from full 31,892 to 31,890 tokens and standard 26,740 to 26,738,
small 1,180 unchanged. §5.17's package-format fingerprint and the persisted
Novel format are untouched, and the tool surface, contract fingerprints, and
requirement count (1362 rows; 622 REQs) are unchanged. Rejected alternative:
leaving the runbooks outcome-only and letting operators mix the source
repository with the deployed copy; the reload-before-restart guidance reflects
REQ-672's honest limit (a changed tool schema digest still requires a restart).

### Package surface declarations and group balance — 2026-12-28

Ruleset package tools now declare `group`, `phases`, and `mutation_class`
(`read` for lookup/search/info/roll/table, `write` for create), while the host
derives `entry:false`, `ruleset:slug`, and empty preconditions, successors,
and edges and rejects non-default explicit values (REQ-673, REQ-578). The
package gate refuses a group over ten tools; the host flags an over-ten or
missing-field installed package in `spec_health` without blocking loading.
Compatibility decision: a legacy package missing `mutation_class` (or the
existing group/phases declarations) still loads, is reported in
`ruleset_package_alerts` and `legacy_package_rebuilds` without hydration, and
`upgradeInstalledPackage` treats those legacy surface defects as alert-only so
format migration is not blocked; other schema defects still defer. Packages
permit groups below two tools; the one-entry-per-group rule binds host actions
and the under-two merge rule binds host proxies only, while package extension
groups are out of scope (host-only for now). No numeric default changed: the
ten-tool group limit is inherited from Appendix T.3; the package-format
fingerprint and persisted Novel format are untouched.

### Performance record refresh and measured-default rule — 2026-12-21

`spec/audit/performance-record.json` was refreshed by the new host benchmark so
the record matches the assembled spec and current tool footprint. The record
moved from the stale 2026-10-22 measurement to a ruleset-free measurement on
2026-12-21.

- **Before:** `spec_hash` `6b361b0af4767689…`; `ruleset_content_hash`
  `e398c8b0b3b7e6e4…`; `tools_list_bytes` 103,424; `catalog_tokens` 25,856;
  `cold_start_ms` 1214; `query_latency_ms` 35.
- **After:** `spec_hash` `9a14ea02d72ed677…`; `ruleset_content_hash` empty-string
  SHA-256 `e3b0c442…`; `tools_list_bytes` 122,630; `catalog_tokens` 30,658;
  `cold_start_ms` 592; `query_latency_ms` 1; `measurement.ruleset_scope`
  `ruleset-free`; reason recorded in the record.
- **Rejected alternative:** leaving the stale record in place; the freshness
  gate now rejects it.
- **Rule:** a cost, latency, recall, token, or quality-default change records
  before/after figures and the rejected alternative in this file and
  `CHANGELOG.md`.

### G2 golden fixture replay — 2026-11-27

Workflow G2 now replays from the specification: the gate harness
(`npm run test:appendix-w`) reads Appendix W.1 and W.3 out of
`spec/appendices-fixtures.md` and executes every interaction against a spawned
server with a cold data directory, so the published fixture and the test cannot
drift (REQ-277).

- Pins: Node v24.18.0; linux x64; protocol 2025-06-18; spec hash 1e59bf4a.
- Transcript: 32 interactions, every expected prefix matched; 12 of 12 W.4
  contracts asserted (REQ-001, REQ-032, REQ-041, REQ-042, REQ-055, REQ-072,
  REQ-073, REQ-092, REQ-196, REQ-198, REQ-199, REQ-201).
- Fixed in this increment: W.1 declarations are unwrapped and both doors bound
  to their exits (REQ-196, REQ-199, REQ-201); W.3 creates the active character
  and uses the current `context` and `end_novel` surfaces (REQ-277);
  `resolveGoMovement` no longer blocks an open door while the response path
  passes it (REQ-196b); the property grammar reaches its `unlocked` case
  (REQ-199); every advertised keyed resource address is percent-encoded
  (REQ-022b).
- Coverage gaps, recorded for operator disposition per G2 coverage
  completeness: REQ-043 (the fixture has no conditions) and REQ-050 (the
  fixture has no dice).
- Command: `npm --prefix holonovel run test:appendix-w` → 16 passed, 0 failed.

### G2 B/N/X replay readiness and coverage gaps — 2026-11-27

This is a **readiness and coverage-gap record, not a workflow-G2
attestation**. §8 G2 requires a server built from a fixture; the Appendix B,
N, and X fixtures now each have a committed emitter and package
(`scripts/ruleset-builds/tin-lanterns/`, `captain-proton/`, `court-intrigue/`,
REQ-563), and all three transcripts replay against them.

- Pins: Node v24; linux x64; protocol 2025-06-18; spec hash
  `4a02e5e3e196c7cb17a66f1755a5509ef2ad8879610f9e9e95f2ac2f76e20378`;
  `TTRPG_SEED=20261127`.
- Appendix B: 24 replayed, 1 `[ruleset-package]`, 1
  `[ruleset-vocabulary]`; every replayed prefix and `isError` agrees.
- Appendix N: 27 replayed, 0 `[ruleset-package]`, 1
  `[ruleset-vocabulary]`; every replayed prefix and `isError` agrees.
- Appendix X: 18 replayed, 0 `[ruleset-package]`, 1
  `[ruleset-vocabulary]`; every replayed prefix and `isError` agrees.
- Coverage gaps, recorded for operator disposition per G2 completeness:
  REQ-043 (the custom condition vocabulary is not generic) and REQ-050 (the
  ruleset move rolls are package-derived and `roll_move` stays skipped).
- Command: `npm --prefix holonovel run test:golden-replay` → PASS.
- The roadmap item that tracked this readiness record has retired; the two
  register findings are `Resolved` in `spec/audit/review-register.md`.

### Input-contract guard — 2026-11-16

An independent sweep of all 241 tool action values, called with only `{action}`,
found 22 that returned `[OK]` while persisting a record keyed `undefined`, and
three that returned raw JavaScript exception text. `[MISSING_PARAM]` is defined
in Appendix O.2 and required by T177, and no surface emitted it. Two decisions
carry the repair.

- **D1 — an unexpected handler throw is `[ERROR] [SYSTEM]`.** The envelope is
  `isError: true` and carries no corrective action, matching O.2's "absent" for
  the category. The exception text goes to stderr and never into the tool
  result, so an internal error cannot leak through a response. A thrown
  `McpError` and a thrown refusal envelope (`[FORBIDDEN] …`) pass through
  unchanged: the former is a deliberate protocol answer, and the latter is
  converted by `normalizeRefusal`.
- **D2 — one dispatch table, not per-action schemas.** The MCP input schemas
  declare only `action` as required because one tool carries several actions.
  `REQUIRED_PARAMS` in `holonovel/src/core/param-contract.ts` is keyed
  `${tool}:${action ?? ""}` — action-discriminated and action-less tools share
  one lookup — and is consulted in `guardToolCall` before badge authorization.
  A requirement may name an alternate (`unless`), because
  `manage_countdown (action: set)` accepts `link_countdown` in place of `name`.
  Per-action zod discriminated unions remain deferred: the dispatch guard closes
  the contract without moving `tool-definitions.json`, the surface budget, or
  any fingerprint.

Scope: the table names the surfaces whose absent-parameter behaviour was
demonstrated (or structurally identical) to create an undefined-keyed record or
throw. An unclassified surface is still swept by the adversarial tier, which
asserts that the sweep leaves no undefined-keyed record; a new mutating action
without a table entry therefore fails loudly. Evidence: T177 in
`scripts/test-backfill.ts`, the generated battery in
`scripts/lib/holosuite-adversarial.ts`, and the `[MISSING_PARAM]` refusals cited
by `spec/audit/req-coverage.md`.

### Synthesis fingerprint, persistence, and budgets — 2026-11-15

Internal synthesis (§11.2/§11.3) now records a fingerprint, keeps its items with
the Novel, and enforces the budget table. Three decisions carry the shape.

- **DP-1 — fingerprint composition.** `synthesisFingerprint` hashes
  `syn1|<rulesetHash>|<intake>|<novelHash>`, where `novelHash` covers a
  synthesis-relevant projection (scene, entities, NPCs, lore, the last ten
  journal entries, scene anchors, factions, secrets, relationships, countdowns,
  rooms, things) rather than the whole Novel, so narration bookkeeping alone
  never invalidates synthesis. `intake` is the runtime-observable synthesis
  configuration (`TTRPG_SYNTHESIS_AUTO_TRIGGER`, `TTRPG_MAX_SYNTHESIS_ITEMS`,
  `TTRPG_SYNTHESIS_STALE_DAYS`): the E1–E4 intake answers are build-time answers
  with no runtime representation, and the gap is recorded rather than invented.
- **DP-2 — the Novel stores internal items only.** The Novel's `synthesis` key
  holds `fingerprint`, `module_hashes`, `empty`, `collected_at`, and the items
  whose `source_url` starts `novel://`. Vendor/ruleset content is build output
  and is never read back from the Novel, so a ruleset bind cannot be shadowed by
  a stale persisted copy (REQ-080). Hydration rebuilds the build-time tier then
  re-merges the persisted internal items; it runs whenever the active Novel's
  `slug|fingerprint` signature changes, which covers a Novel switch, undo/redo,
  checkpoint restore, and archive import. `DATA_FORMAT` is unchanged: §7.7
  already declares Synthesis as a Novel property group and the field is additive
  and defaulted on load.
- **DP-3 — the smaller cap binds.** A module's effective total cap is
  `min(§11.3 total, TTRPG_MAX_SYNTHESIS_ITEMS)`. Budgets govern internal
  synthesis items only — build output is never counted or truncated — and a zero
  maximum returns `[STATE_CONFLICT]` naming the group before the no-op check
  (REQ-129c). The precedence is written into §11.3 so the two tables cannot
  disagree silently.

### Badge guidance resources — 2026-11-15

§11.3's two badge guidance renderers (`guidance://<badge>/voice`,
`guidance://<badge>/tone`) now exist and read the Novel's live synthesis state.
Four decisions carry the shape.

- **D1 — four concrete registrations, two catalog templates.** The views are
  registered per badge (`player`/`game_master` × `voice`/`tone`), following the
  anti-slop precedent; `REQ022_URI_CATALOG` carries `guidance://{badge}/voice`
  and `guidance://{badge}/tone` so the REQ-025 presence report and REQ-022b's
  acceptance criterion resolve them. No `ResourceTemplate` is registered, so
  `resources/templates/list` is unchanged. `guidance://shared/voice` is not
  served: `shared` carries one static badge-switch note today. (REQ-022a,
  REQ-071a, REQ-062)
- **D2 — Ruleset Wisdom is the vendor tier before synthesis runs.**
  `guidanceVoiceItems` reads the live manifest when one exists and
  `withWisdomKeys(DEFAULT_WISDOM).narrative_voices` otherwise, because
  `state.wisdomManifest` is `null` until hydration or a synthesis run — without
  the fallback both voice views would be empty on a stock build, against §11.3's
  "Ruleset Wisdom always present". (REQ-071a, §11.3)
- **D3 — badge scope is two parameters.** The URI badge selects the view; the
  caller's badge filters content through `canSeeGuidanceItem(item, callerBadge)`,
  a parameterised mirror of `badgeCanSeeWisdom`. Consequence: both shipped
  `narrative_voices` profiles are GM-scoped, so `guidance://player/voice`
  returns the explicit empty marker on a stock build, and a Player caller
  reading the GM URI receives no GM-scoped item. Asserted by T791 rather than
  left to prose; player-scoped voice content is a content decision, not a
  contract one. (REQ-032a, REQ-071a)
- **D4 — tone items keep their tag; the ruleset branch has no anchor.**
  `[narrative-tone]` survives rendering so the resource is the same retrievable
  artifact the briefing composes (REQ-071a). The ruleset branch renders the
  composer's lines with `anchor: null` and `confidence: "HIGH"` — the composer
  supplies neither — while synthesis items filed under the
  `narrative-tone` category carry both. The deviation is recorded here rather
  than papered over.

Two surface facts recorded with the change. **REQ-429/REQ-571 do not move:** the
recorded tool budget and catalog budgets measure `tool-definitions.json`, and
resources never enter it, so the earlier U6-F6 scheduling note that a new
resource family moves those budgets was wrong. **The documented counts were
already stale:** measured live at HEAD `822228f` the server served 43 resources
and 23 templates against the documented 40 / 22 (only the tool count is gated),
so this increment's measured 47 / 23 is recorded with the pre-existing drift
stated rather than presented as a four-resource jump.

### Prompt construction conventions — 2026-11-15

§7.3a states four narrative-freshness conventions as builder-level constraints
and requires the builder to record how its prompt construction satisfies each.
The reference server satisfies them as follows; each clause names the predicate
that carries it.

- **AI narrative output is archived, not re-injected.** The narrator prompt is
  composed from Novel state — `composeClearedFacts` (`src/index.ts:1215-1242`)
  derives role, audience, point of view, scene text, cleared knowledge, present
  characters, and GM-only facts — and `composeNarrationClearance`
  (`src/index.ts:1275-1339`) takes no transcript input, so a previous turn's
  prose has no path back into the context window. The prose itself is preserved
  in the audit log (REQ-040) and story journal (REQ-246), which are read as
  structured entries, not as narration. (REQ-040, REQ-246, REQ-598)

- **Narrative voice profiles are standing directives.** Active
  `narrative_voices` Wisdom items are filtered by badge visibility and injected
  as a `### Narrative voices` block in the narrator prompt
  (`src/index.ts:1327-1335`), capped at three profiles with each description
  truncated to 320 characters. The profile reaches the AI as a system-level
  section of the clearance prompt, not as part of a conversational transcript.
  (REQ-225, REQ-081, REQ-598)

- **Scene-type anchoring.** `sceneToneLines` (`src/index.ts:1266-1273`) maps
  each active `novel.scene_type` tag to a tone directive and the prompt carries
  them in a `### Scene tone` section immediately after the scene line; with no
  tag the neutral directive renders, and a ruleset-extracted type outside the
  four conventions contributes none. Persistence is structural: the tags are
  Novel state re-read on every render, so the directive holds for the scene's
  duration without a second stored surface. (REQ-087, REQ-598a)

- **Anti-slop precedence.** The Appendix J synopsis is rendered through
  `antiSlopFor` (`src/index.ts:3797-3800`) as a leading orientation section of
  `badge_briefing` (`src/index.ts:17905-17909`), and the narrator prompt carries
  the narration contract (`src/index.ts:1299-1300`, flushed at `:1321`) that restates the
  prose/state separation. The server-side half is therefore an explicit
  instruction block in both prompts. The clause's "weighted above conversational
  context" ordering is the host's prompt assembly — the ordering of system
  sections against a conversation history the server never receives — so it is
  recorded here as a host obligation the server cannot observe or enforce; the
  server guarantees that the catalogue arrives as a system-level section
  whenever the orientation block renders. (REQ-070, REQ-109, REQ-184)

### Prompt-reference detection and resource presence reporting — 2026-11-14

- **A tool reference is a name on the host verb grammar.** `stale_references`
  treats a token as a tool reference when it matches
  `^(manage|resolve|run|set|open|close|take|respond)_[a-z0-9_]+$` or equals a
  live package tool name. A blanket snake_case scan would report state field
  names (`max_hp`), the `game_master` badge value, and user prose as stale
  references, and the §6.5 prompt-health metric could never read zero.
  Registered-but-hidden REQ-581 tombstones (`manage_session`, `resolve_fate`,
  `resolve_ironsworn`, `resolve_forged`) still serve a refusal naming the
  replacement, so referencing one is not broken output and is reported
  present. (REQ-138a, REQ-138b, REQ-581)
- **User-authored Novel text is data, not a reference.** A candidate token that
  occurs inside the active Novel's name, description, scene text,
  lore/NPC/room/thing text, story journal, notes, GM context, or roster names
  is excluded. Accepted tradeoff: if prompt source names a dead tool *and* the
  same token appears verbatim in user data, the report and the §6.5 metric mask
  it. T152 asserts the source-side lifecycle on package prompts, whose text is
  author data and never excluded. (REQ-138a)
- **Two texts per prompt, one producer.** Prompt bodies are rendered through
  `renderHostPromptText`, which owns the per-prompt input assembly and is the
  only caller of `applyPromptBudget` on the prompt path. `length` and `within`
  measure the served (budget-applied) text; `stale_references` scans the
  pre-budget source, so the report does not depend on the budget environment.
  `within` is advisory for `badge_briefing`: its composer budgets the body and
  then appends the never-truncated intro pointer and briefing-consistency
  footer, so the served length can exceed the budget by construction.
  (REQ-118, REQ-138a)
- **`resource_uris` is drawn from three sets and its presence is live.** The
  report lists the REQ-022 catalog, every installed package's declared
  resources, and the live fixed and template registrations; presence is read
  from the live maps at call time and a catalog template counts present when a
  concrete registration matches its pattern (`guidance://{badge}/anti-slop` is
  served by `guidance://player/anti-slop`). `resource_count` counts present
  entries, so the two fields cannot disagree. (REQ-139)
- **Package resources are deregistered; package tools are filtered.** The MCP
  SDK's registration handle supports `remove()`, so a removed package's
  resources are deregistered and its `packageResourceKeys` entries cleared,
  which lets a reinstall register the same URIs again. Tools keep the
  installed-set filter because `ToolRegistry.define` has no remove and a
  reinstall would collide; the served `tools/list`, the warm catalog cache, and
  `tool_count` all use the same filter. (REQ-389c)

### Briefing section registry, ordering, and token vocabulary — 2026-11-14

- **One registry drives composition, the override, and the token set.**
  `BRIEFING_SECTIONS` in `holonovel/src/index.ts` is the only ordering source:
  the `badge_briefing` composer walks it, `manage_context (action:
  briefing_order)` validates and permutes it, and `spec_health.section_tokens`
  reports it. The token set can no longer drift from the rendered set (REQ-082a,
  REQ-185a, REQ-186a). An empty array restores the default; a non-empty array
  renders exactly the named tokens in the given order, so an absent token omits
  its group (REQ-082a).
- **The default order is the decision-critical layer first.** REQ-109d's
  enumeration order is read as the *within-layer* order (amended 2026-11-14);
  cross-layer placement follows REQ-109e. REQ-281b fixes `narrative_threads`
  after entities and before combat state, overriding the order in which REQ-109e
  happens to list its membership. The who-they-are summary heads the
  supplementary layer (REQ-109c2, amended 2026-11-14).
- **`countdowns` is a view token, not a section.** REQ-281c requires countdowns
  inside narrative threads, so the token selects that sub-block; omitting it
  suppresses the countdown lines and leaves the rest of the thread list.
- **The Player leg filters per item source.** REQ-281b restricts the Player to
  own-entity bonds and shared-scope content, and each REQ-281a source resolves
  against the REQ that owns its scope: unresolved decisions omitted (REQ-109c3,
  REQ-246), bonds filtered by active-entity membership, countdowns by
  `badge_scope` (REQ-073, the `countdown://active` rule), vows by scope
  (REQ-289e: `shared` or `party`), dispositions GM-strict as before, and
  coupling advisories plus the vow-countdown suggestion omitted (REQ-322a,
  REQ-355/REQ-356). The predicate is `badge !== "player"` rather than
  `badge === "game_master"` so observer content is unchanged, and each filter
  precedes its source's `slice(-3)` cap so a visible thread is never crowded
  out by one the Player cannot see. (REQ-281b, REQ-281c)
- **Truncation follows the layer order.** `applyPromptBudget` keeps sections in
  emission order, so a tight budget now truncates supplementary sections and
  preserves decision-critical ones. The never-truncated tier keeps its members
  (REQ-400, REQ-401, REQ-407); the intro pointer and the consistency footer are
  appended after the budget pass, so neither can be truncated (REQ-063,
  REQ-118).
- **Prominence branching is deferred.** `TTRPG_WORLD_PROMINENCE` defaults to
  `visible` and B12 is skipped in the ruleset-free build, so this build records
  no tier and the static order above is its correct default. A ruleset build
  must branch the default order on the recorded tier (REQ-082b); that is
  scheduled when such a build records one.

| # | Token | REQ-109 group | Layer |
|---|---|---|---|
| 1 | `scene_state` | current scene state | critical |
| 2 | `point_of_view` | narrative POV directive | critical |
| 3 | `entities` | active entities | critical |
| 4 | `narrative_threads` | narrative threads | critical |
| 5 | `countdowns` | active countdowns (renders inside narrative threads, REQ-281c) | critical |
| 6 | `combat_state` | active combat state | critical |
| 7 | `npcs` | active NPCs | critical |
| 8 | `lore` | active lore entries | critical |
| 9 | `campaign_memory` | campaign memory | critical |
| 10 | `subjective_memory` | subjective memory | critical |
| 11 | `knowledge_state` | knowledge state | critical |
| 12 | `state_persistence` | state persistence directive | critical |
| 13 | `state_ledger` | state ledger | critical |
| 14 | `world_in_motion` | world in motion | critical |
| 15 | `available_actions` | proactive available actions | critical |
| 16 | `story_journal` | story journal | critical |
| 17 | `who_they_are` | who-they-are identity summary | supplementary |
| 18 | `play_loop` | badge foundations | supplementary |
| 19 | `anti_slop` | anti-slop guidance | supplementary |
| 20 | `narrative_tone` | narrative tone samples | supplementary |
| 21 | `badge_boundary` | badge behavioral boundary directive | supplementary |
| 22 | `personality` | entity personality fields | supplementary |
| 23 | `narrative_directive` | narrative directive | supplementary |
| 24 | `narration_contract` | narration contract | supplementary |
| 25 | `adventure` | active adventure content | supplementary |
| 26 | `player_tools` | registered tools | supplementary |
| 27 | `gm_state` | GM state and navigation | supplementary |
| 28 | `persistence_tools` | persistence tools | supplementary |
| 29 | `world_state` | world-model room context | supplementary |
| 30 | `vehicle` | vehicle traversal | supplementary |
| 31 | `player_signals` | player signals | supplementary |
| 32 | `boundaries` | player boundaries | supplementary |
| 33 | `autonomy` | autonomy state | supplementary |
| 34 | `novel_setup` | Novel setup metadata | supplementary |
| 35 | `player_intent` | player intent | supplementary |
| 36 | `story_beats` | story beats | supplementary |
| 37 | `synthesis` | synthesis and Ruleset Wisdom | supplementary |
| 38 | `server_guidance` | server guidance notes | supplementary |
| 39 | `notes` | Novel notes | supplementary |
| 40 | `turn_handoff` | turn handoff directive | supplementary |

### Trust-core autonomy, register, and safety semantics — 2026-11-14

- **The autonomy safety tier governs death on an overkill axis.** `safe` (the
  default) never applies the ruleset's declared death condition;
  `moderate` applies it only when a single blow strictly exceeds the target's
  remaining HP; `hardcore` applies it on any zeroing blow. The axis deliberately
  avoids a max-health comparison: the ruleset-free corpus has targets with no
  max-health stat, where a max-relative rule would collapse `moderate` into
  `hardcore`. With no declared death condition no tier can apply one — the
  response says `death condition unavailable (no ruleset declaration)` and the
  target stays incapacitated rather than carrying an invented `dead` string
  `recapEntityStatus` would not recognise. The default tier preserves the
  pre-2026-11-14 damage behaviour byte-for-byte (T131/T161 are the guard).
- **The player `register` signal is session presentation state, not Novel
  state.** It lives in a module variable beside `detailLevel`, bypasses
  `recordSignal`, and is never written to `player_signals`, so it is discarded
  on connection close and never survives a restart (REQ-064d/REQ-064f). Under
  `meta`, `run_command (action: suggest)` drops its `Actions for <name>:`
  framing and keeps the mechanical blocks.
- **The `mechanical_prompt` pause is delivered as a briefing directive over the
  existing decision surface, not as a dispatcher refusal.** `DEFAULT_AUTONOMY`
  is `mechanical_prompt`/`prompt`, so a refusal gate keyed on that level would
  pause every ruleset resolution in every default session and break the harness
  corpus. REQ-306c is phrased as an AI obligation; the server supplies the
  slider state in `badge_briefing` and `spec_health`, the directive naming
  `manage_scene (action: choices)` and `respond_decision`, and the working
  decision round-trip. Hard enforcement is rejected as a default-breaking
  change with no REQ-named off switch.

### End-Novel disposal record, equipment provenance, creation errors — 2026-11-13

- **The end-Novel disposal record lives in the trashed Novel's own chained
  log.** REQ-140 requires the disposal recorded, and the log is embedded in the
  Novel file, so the entry is appended and saved before the file moves. The
  accepted consequence: `cleanupExpiredTrash` removes that copy when
  `TTRPG_NOVEL_RETENTION_DAYS` is set (default 0 keeps it), after which the
  stderr line naming the trash path is the only trace. A separate server-level
  ledger was rejected — it would be a new persisted surface with no REQ home
  and the §7.7 / REQ-240a class-contract obligations that follow.
- **Disposal is binary at the primary file, and the primary rename runs last.**
  A failure before it leaves the Novel live and on disk; the handler appends
  `end_novel_failed` with the failing path so the log never ends on a
  success-shaped entry. A `[PARTIAL]` outcome was rejected: the server has no
  partial-result builder, and a staged move cannot be rolled back once a rename
  has happened. The audit-capacity pre-check reserves three slots
  (`[session-boundary]` marker, record, compensation) and is inert when the cap
  is unset or 0.
- **The capacity refusal is applied to disposal only.** REQ-447 already
  requires the refusal for mutating calls, but the implementers' general
  pre-mutation sweep is the Trust-core remediation item (F-P1-4); that session
  should treat `end_novel` as already covered rather than re-scope it.
- **Creation equipment source is provenance, not a normalized slug.** A
  package-declared `item.source` wins; otherwise the entry carries the bound
  ruleset slug. Player-supplied names are plain strings and always take the
  slug. Saved characters are not migrated — REQ-152b binds creation, not stored
  history.
- **A failing derived-stat formula is `[INVALID_INPUT]`, not
  `[STATE_CONFLICT]`.** The defect is package data and both the code and the
  corrective action are package-side (rebind is the secondary remedy).

### State-hash projection and startup migration — 2026-11-13

- **`connection_counter` is session bookkeeping, not story state.** REQ-601's
  exclusion clause ("session and wall-clock bookkeeping") covers the per-Novel
  `connection_counter` that REQ-173a increments once per process: it changes on
  every restart without a story mutation, so including it made the restart hash
  unstable. The projection advances to v3; a v2 digest is reported historical
  per REQ-602, not compared. (REQ-601, REQ-602, REQ-173a)
- **The audit sidecar is removed only after the log is persisted.** REQ-092f's
  v1 sidecar adoption writes the entries into the Novel in memory; the file
  unlink is deferred until a successful primary write carries the adopted log,
  in every mode. `TTRPG_AUTO_MIGRATE=off` (REQ-651) therefore leaves a v1 Novel
  byte-identical at boot instead of migrating it at load, and no exit path can
  delete a log that only existed in memory. (REQ-092f, REQ-651, REQ-393)

### Clock interaction models and combat turn report — 2026-11-13

- **Mission clocks are direction-aware on resume.** REQ-073a1's "mission clock
  auto-decrements one tick per `manage_novel (action: resume)`" is applied to
  decrement-direction mission clocks; the increment-direction, vow-linked
  mission clocks (REQ-322a/c) stay milestone-driven and are not advanced by a
  resume. Reading the clause literally for both directions would corrupt the
  vow coupling. (REQ-073a1, REQ-322)
- **"Reaching zero changes mission parameters" names no parameter surface.**
  The spec defines no mission-parameter object, so a mission clock that reaches
  zero fires and is removed like any countdown; the clause is recorded here as
  unimplemented rather than invented. (REQ-073a1)
- **Racing, linked, and tug-of-war semantics.** `opposes` is symmetric and a
  racing clock that reaches its threshold while its opponent is already at its
  own threshold resolves as a tie (both removed). A `linked` child is locked
  while its parent is active and is unlocked plus advanced one tick when the
  parent fires; the child renders indented under its parent. A `tug_of_war`
  clock retreats through `retreat_countdown` without firing and clamps at zero.
  (REQ-073a1, REQ-073a2)
- **Combat turn report attribution is whole-token and audit-derived.** The
  report covers the audit entries after the last `init_combat`/`advance_combat`
  boundary whose args contain the resolved participant's id or name as a whole
  token; no new combat-state field is persisted. The marker is lowercase
  `[auto]` and applies to statless participants (dangers, and NPCs whose `stats`
  is absent or empty). (REQ-043b, REQ-043c)

### NPC damage resolution — 2026-11-13

- **Surface choice.** Damage resolution is `manage_combat (action: damage)`, not a
  ruleset-derived tool and not a new host tool. Ruleset-derived tools are
  contractually read-only/generation (REQ-430, REQ-450), so a host mutation
  inferred from a package tool name would break that declaration; a new tool
  would consume all but ~77 tokens of the standard projection headroom. The
  action targets an entity or NPC by `target_id`, requires `attacker_id`, and
  resolves `dice`/`amount` with REQ-003 transparency. (REQ-124a, REQ-124b,
  REQ-408, REQ-429)
- **Health stat and write-back.** The health stat is the first numeric value of
  `hp`, `current_hp`, `hit_points` (the `entityHp` precedence). Every present
  numeric key loses the same damage total and clamps at 0, so divergent siblings
  never raise and never mask a downed target; the lowest key at or below 0 fires
  the zero-health convention. A target with no numeric health stat refuses with
  `[INVALID_INPUT]`. (REQ-124a)
- **Zero-health convention.** The host applies the installed model's optional
  `incapacitation_condition` key when present, else the base `incapacitated`
  condition. The key is advisory model data read only here; the model contract
  validates collections rather than rejecting extra top-level keys, so no
  package-format or fingerprint change. `death_condition` is not reused: it is
  recap's death marker, and applying it at zero would make every knockdown
  report "dead". The entity condition name and the recap status string remain
  separate surfaces. (REQ-124a, REQ-072a1, REQ-559)
- **Audit and reporting.** The audit operation is `roll_weapon_damage`, with
  `attacker`, `target_id`, weapon/dice/total, HP before/after, updated keys,
  optional damage type, and any condition. The `roll` name makes it a
  significant roll (REQ-174); the existing audit-derived turn report and recap
  read it with no formatter change. The mutation is undoable and
  checkpoint-restorable. (REQ-040a, REQ-041, REQ-043b, REQ-124b, REQ-174)
- **Re-baseline.** The 2026-10-19 *Baseline* bullet records the pre-increment
  surface; this entry supersedes its counts: 37 tools, 245 canonical actions,
  299 total declarations (245 canonical + 54 compatibility), full 29,806 /
  standard 25,819 / small 1,180 tokens. (REQ-571, REQ-567)
- **Non-numeric health stats.** A ruleset whose zero-health convention rests on
  a non-numeric stat (a wound ladder, a condition track) is unsupported by this
  increment; a demonstrated failure reopens it. (REQ-124a)

### Seed conflict and env badge semantics — 2026-11-10

- **"Active session seed" means `TTRPG_SEED` is set.** REQ-050a does not say
  whether the default seed 0 counts as active; treating it as active would warn
  on every per-call seed in every ordinary session. The helper keys on
  `process.env.TTRPG_SEED !== undefined` (an empty string counts as set, because
  `core/rng.ts` preserves it) and REQ-050a states the rule directly. The startup
  log still reports `source: default` for an empty value — a cosmetic mismatch,
  not a behaviour change. (REQ-050a)
- **`TTRPG_BADGE` overrides a persisted Editor badge on resume and switch.**
  REQ-055a seeds the badge only when "no badge became active during a prior
  session"; `normalizeBadge` maps both "never set" and an explicit `none` to
  `"none"`, so the two are indistinguishable in persisted state. The narrower
  reading (honour an explicit Editor choice) would need a new persisted field
  for no operational gain. (REQ-055a)

### Ruleset surface and package lifecycle — 2026-11-10

- **Prefix map.** A ruleset-derived tool's prefix is its slug, so
  `ruleset_prefix_map` is the identity map over installed slugs. It is
  reported in `spec_health.ruleset_prefix_map` (GM) and in
  `spec_health.ruleset_health.combined` (all badges). (REQ-379b)
- **The ruleset annotation lives in `_meta`.** `tools/list` entries carry
  `_meta.ruleset` (slug or `null`) and `_meta.inapplicable: true` for a
  mismatched-ruleset tool under `scope=all`. "Annotation" is read as a
  reported field, not an MCP `ToolAnnotations` key; T536 constrains the four
  hint booleans, not the key set. (REQ-379a, REQ-379c, REQ-381b)
- **Undeclared health metrics report `not-declared`.** `must_action_coverage`
  and `verification_dispositions` are optional package-manifest fields; a
  package that does not carry them reports the string rather than a
  fabricated number. (REQ-383a)
- **Suggest resolves package tools by keyword.** A matched mechanical intent
  emits `<slug>_<tool>` from the active package, replacing generic prose;
  parser suggestions stay infrastructure, and prose remains the fallback when
  no package tool matches. (REQ-385a, REQ-385b)
- **`tools/list` pagination is a byte budget.** `TTRPG_TOOLS_LIST_MAX_BYTES`
  (default 262144) caps a page; `nextCursor` is an opaque offset bound to the
  request's scope/profile/group, and an unknown cursor is
  `[INVALID_INPUT]`. (REQ-391c)
- **Roster entries carry the staging ruleset.** `RosterEntity.ruleset` is
  additive: an older roster reads `null` (untagged), imports into any scope,
  and requires no migration; the data-format fingerprint is spec-derived and
  unchanged. (REQ-386a)
- **Late bind refuses mechanics-derived state.** An active combat, an entity
  with non-empty `stats`, or an entity with conditions blocks
  `manage_ruleset (action: bind)`; inventory alone does not, because
  ruleset-free play populates it. (REQ-380c)
- **Install registers the package immediately.** `manage_ruleset
  (action: install)` registers tools, declared resources, and prompts; a
  registration failure rolls the package back. A reinstalled slug keeps its
  first registration (the MCP transport has no tool deregistration).
  (REQ-389c, REQ-558)
- **The license set is Appendix U's exact value set.** `APPENDIX_U_LICENSES`
  matches the appendix's License column, including the COF combined row and
  excluding OGL composites no row authorizes; parity is asserted by
  `test-ruleset-gates`. (REQ-432a, REQ-432b)
- **The package tool budget is 4000 tokens.** `TTRPG_PACKAGE_TOOL_BUDGET`
  estimates a package's aggregate `tools.json` contribution at four bytes per
  token; the host flags an over-budget package and the package gate refuses
  it. (REQ-430)

### Server coherence remediation — 2026-11-08

- **D1 — no tool merge.** The surface stays at 37 tools. Rejected:
  `manage_novel`→`manage_archive` (one 23-action tool reintroduces the
  multiplexing the evaluator named), `manage_context`→`manage_diagnostics`
  (mixes play-facing and maintenance), and `manage_codex`→`manage_synthesis`
  (stored library vs generated content). The tool-count dimension is
  structural at this domain size; improve disambiguation and completeness
  instead. (REQ-429, REQ-554)
- **D2 — retired split actions stay retired.** The four split originals keep
  their canonical actions and the 27 split actions remain hidden tombstones;
  only the prose that claimed they were still callable is removed.
  (REQ-413, REQ-581)
- **D3 — split routing is one-way.** The split tool points to its original
  (`manage_archive` → `manage_novel` for lifecycle); the original no longer
  points back, because the duplicated action is gone. This drops four mutual
  `Do NOT use when` pairs while keeping the useful routing direction.
  (REQ-554)
- **D4 — deprecation metadata marks tombstones only.** `manage_world`,
  `manage_scene`, `manage_lore`, and `manage_novel` are listed canonical
  tools and no longer carry `_meta.deprecated`; only hidden aliases such as
  `manage_session` do. (REQ-581)
- **D5 — world reads are GM/Editor only.** `manage_world (action: list|get)`
  uses `requireGM()`: Game Master and Editor can inspect, Player and Observer
  are refused, and Player-facing surfaces never expose room/exit/thing ids.
  (REQ-196, REQ-198, REQ-429)
- **D6 — undo covers Novel state.** Novel-scoped note set/remove, corpus
  access mutations, and causal mutations take a `novelSnapshot()`.
  Server-level notes stay outside the Novel snapshot; corpus consumption
  records remain append-only. (REQ-041)
- **D7 — the knowledge cluster is a declared lint cluster.** The seven
  knowledge/content tools must each record a disambiguation axis; the lint
  fails a listed tool carrying `_meta.deprecated`. (REQ-554, REQ-581)

### Survivor race clock — 2026-11-08

- **D1 — The Survivors' race is descriptive.** The starter faction carries
  goals, resources, and territory, and no numeric clock; the descent is 84
  scene transitions on the winning path, so a 10-tick clock (REQ-233b2's one
  tick per transition) would fill ~12% into the tower. A mechanical clock ships
  only after a playtest shows the race reads as mechanical. (REQ-233)
- **D2 — `faction.clock` is authoritative; the countdown mirrors it.**
  `advanceFactionClock` is the only writer (transitions, REQ-235 choices,
  REQ-338 autonomous, P53 pacing). The auto-created mirror is
  `clock_type: "faction"`, `type: "narrative"`, `on_scene_transition: false`,
  `badge_scope: "game_master"`; the `fast_forward` loop skips faction clocks
  rather than widening the persisted `type` union. Rejected: deriving the clock
  from the countdown, which breaks imported factions that carry a clock and no
  countdown. (REQ-233b2, REQ-073)
- **D3 — Fill rotates `status` without a new field.** On fill the next goal in
  `goals` order becomes `status` (a status that is not a goal selects
  `goals[0]`), the clock resets, and the mirror is rewritten. The `[WARNING]`
  is an in-memory per-Novel notice rendered into `spec_health.health_warnings`
  for the Game Master, like the relationship marker; a restart drops it rather
  than adding a §7.7 property. (REQ-233b1)
- **D4 — A clock is optional.** `FactionState.clock`/`clock_max` are optional
  and `hasFactionClock()` gates the tick, the fill, the mirror, and every
  display; `save_context` reports nulls for a clockless faction. (REQ-233b1,
  REQ-232d)
- **D5 — The Player sees a projection.** `faction://`, `factions://`, and both
  `manage_faction (action: list)` branches return `id`, `name`, and `description`;
  clock, status, goals, and resources are GM-only. `countdown://active` honors
  `badge_scope`, so the mirror is GM-only. (REQ-233b1, REQ-073)

### Torre Nosferatu QC remediation — 2026-12-13

- **Object surface cut before rewrite.** The shipped tower is 36 rooms, 136 things, and 10 pages; the 144 kit objects and the generic furniture families are gone, every retained object has its own sentence, and every promise the room prose makes is modeled (REQ-565, REQ-566).
- **Rooms and pages are the Clinical Witness.** All 36 rooms address the player in second person, present tense; the ten pages are dated in-world documents whose `read_text` differs from their `description` (REQ-565).
- **The unimplemented systems are cut, not claimed.** The borrowed-door ending, the Dread-scaled grace table, and the warm/cold social table were removed from lore, notes, secrets, memory, the wiki, and the blurb. The engine's 3-tick last light is the only grace (`last_light_ticks: 3`); Dread is a count that rises at six landings; Orlok keeps to the light's edge with no room placement (REQ-565, REQ-622c).
- **Two content gates are blocking.** `check-content-integrity` guards references, clocks, hazards, and state agreement; `check-prose-quality` guards boilerplate, promise recall, the slop thresholds, and room POV, with an empty reviewed baseline (REQ-566).
- **Save compatibility is warn-only.** `scripts/update.ts` → `migrate-user-data.ts` detects a `torre-nosferatu` save whose `spec_version` is older than the shipped artifact or whose room count differs, prints a warning and a checkpoint offer, and writes nothing; `T690/REQ-556` asserts the warning, the unchanged bytes, and a matching-tower control (REQ-424, REQ-556).

### Torre Nosferatu rival clocks — 2026-12-12

- **Supersedes the 2026-11-08 survivor-race D1.** The starter's five survivors
  now carry countdown state: a hostile wax reserve and a `tug_of_war` cache
  clock per survivor, plus Nadja's final key clock. The race is mechanical; the
  faction itself remains clockless. (REQ-233, REQ-233b2)
- **The transfers are GM-resolved.** The engine's property effect has no
  location guard and no conditional branch, so the cache and final-key transfers
  are named in `mind.directive` and adjudicated, not written automatically. A
  first-class lootable pack remains out of scope. (REQ-233b2)

### Relationship change marker and disposition coupling — 2026-11-08

- **D1 — The marker is scene-scoped in memory.** `relationshipMarkers` is a
  module-level map keyed by Novel slug, cleared on every scene transition,
  like the pacing session. Rejected: a persisted Novel field, which would need
  a §7.7 class contract and the REQ-240a/241a/334b enumerations for a transient
  briefing line. A restart mid-scene drops it. (REQ-236b)
- **D2 — The marker reaches the Player, filtered to own entities.** Until
  2026-11-14 the Player briefing omitted the `narrative_threads` section
  entirely (review-register F-S4); it now renders the section and the marker
  with the active-entity filter live, so a Player sees only markers naming the
  active entity. (REQ-236b, REQ-236a, REQ-281b)
- **D3 — P48's reachable targets are suspicious and hostile.** A flip to
  `rival` shifts each involved NPC one step toward `suspicious`; a flip to
  `hostile` shifts one step toward `hostile`, so a neutral NPC reaches
  suspicious and a suspicious NPC reaches hostile. A more-hostile NPC is not
  softened, and a flip away does not shift. (P48, REQ-075, REQ-236)
- **D4 — Marker transitions follow REQ-236b exactly.** ally↔rival,
  ally↔suspicious, rival↔suspicious, any change to or from `hostile`, and any
  change involving neutral; a new row's previous type reads neutral. A flip to
  or from hostile also prompts the REQ-236a lore consideration. (REQ-236a,
  REQ-236b)
- **D5 — The set and any disposition shift are audited.** `relationship_set`
  and `relationship_disposition` entries. (REQ-040a)

### Relationship resolution and graph edges — 2026-11-08

- **D1 — Names and ids are equivalent on read.** A relationship endpoint
  resolves by id or display name, case-insensitively, in Novel entity → NPC →
  faction order. Storage keeps the supplied token; display always resolves to
  the party name. Rejected: rewriting every row to ids on load. (REQ-236a,
  REQ-286)
- **D2 — Dedupe by ordered canonical pair.** `manage_relationship (action:
  set)` updates an existing row when the resolved ordered pair matches, and
  every read surface keeps the first row per pair. This closes the duplicate
  created when the same pair was written once by name and once by id.
  (REQ-236a)
- **D3 — The graph derives edges for any resolvable party pair.** A
  relationship produces a `relates_to` edge when both ends resolve to a
  character, NPC, or faction node. REQ-512's "including relationship edges
  between characters" is a non-exhaustive minimum. (REQ-512)
- **D4 — Room names resolve case-insensitively in the graph source set.**
  `current_room`, `location`/`room_id`, and faction territory resolve to the
  canonical room key before projection, so capitalized display names produce
  location edges. (REQ-512)
- **Pre-existing gap.** REQ-236b's relationship-change marker and P48's
  relationship-to-disposition coupling are not implemented in this build.
  This increment does not change that; it records the gap for the next review.
  (REQ-236b, P48)

### Subjective recall quality and retention — 2026-11-08

- **D1 — One integer score; no float, no clock.** `scoreMemory` sums
  `salience × 1000`, a recency term normalized by the retained event-log
  length, and an origin bonus (witnessed 60, told 40, inferred 20, authored 0).
  Ties keep chunk 1's order (descending ordinal, then ascending id), so
  unchanged state stays byte-identical on every render. Weights live in §7.9e.
  (REQ-644)
- **D2 — The token budget sits beside the record cap.** `BRIEFING_MAX` still
  bounds the count; `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS` (default 800)
  bounds the cost, and assembly admits whole records until either binds. The
  budget is Presentation, like the cap; the two bound the same output.
  (REQ-645)
- **D3 — The omitted count is badge-scoped.** The Player path projects before
  packing, so the `[truncated]` count cannot reveal that a `secret` record
  exists. A store-wide count would be a disclosure leak, not a convenience.
  (REQ-645, REQ-634)
- **D4 — Recency is measured at the event-log head, scaled by the retained log
  length.** No new config, no wall-clock read: the log the Novel already keeps
  is the horizon. A null ordinal contributes 0. (REQ-644)
- **D5 — Disclosure does not score.** Ranking by secrecy would bury the guarded
  and secret material the narrator most needs; exposure is the badge filter's
  job. One ordering serves both badges. (REQ-644)
- **D6 — An evicted source is reported, not dropped.** The record survives its
  cited event; the briefing appends `[evicted #<ordinal>]` and
  `subjective_list` adds a derived `event_state` (`retained` | `evicted` |
  `none`). `none` is reachable only when the Novel has no events at all, since
  REQ-624 binds the latest event when one exists; a legacy save with a null
  ordinal loads the same way. Mirrors REQ-591's `[evicted]` history contract.
  (REQ-646)
- **D7 — Two retention bounds, two selection policies, one loss semantics.**
  The per-entity bound (`TTRPG_SUBJECTIVE_MEMORY_PER_ENTITY_MAX`, default 500)
  evicts the lowest-scored records — the quality decision. The global cap
  (`TTRPG_SUBJECTIVE_MEMORY_MAX_ENTRIES`) keeps its documented oldest-first
  selection as a disk backstop. Both fold through `foldIntoSummary` before
  removal, so neither loses a gist. (REQ-627, REQ-647)
- **D8 — Consolidation is written at eviction time into
  `compression_ladder.entities`.** An evicted record is gone from the store, so
  a lazy summary could never recover it. The member is optional on load (no
  `DATA_FORMAT` migration), carries `memory:<id>` fold keys that are never
  dereferenced, has no `derived_at` stamp, and surfaces only in the GM campaign
  tier; the ladder is already in `PLAYER_OMITTED_KEYS`. Rejected: a new
  property group and in-place record rewriting. (REQ-590, REQ-647)
- **D9 — Deferrals.** A Player-visible consolidation summary would need a
  per-line disclosure matrix; the score weights stay contract constants rather
  than config. Both recorded, neither scheduled. (REQ-647)

### Psyche-depth identity facets — 2026-11-08

- **D1 — The psyche attributes ride the existing identity record.** `kind`,
  `awareness`, `false_but_held`, `valence`, `since`, `until`, and `contradicts`
  are optional fields on `IdentityCandidate` and `IdentityFacet`, defaulted in
  `normalizeFacetAttributes` at the `identityFor` access seam, so roster files
  written before this increment load unchanged. Rejected: a parallel psyche
  store (a second persisted identity surface) and a new tool (REQ-477 makes
  `manage_identity` the only durable-identity writer). (REQ-636–643)
- **D2 — The kind catalog is COF 1.2's eleven psyche kinds plus `fact`.**
  Order: value, belief, want, need, fear, wound, stance, taste, habit,
  contradiction, rule, fact. `fact` is the default because an authored identity
  fact (name, calling) is not a psyche node; defaulting it to `belief` would
  relabel every pre-existing facet. Rejected: free-text kinds (no stable render
  order). (REQ-636)
- **D3 — Awareness is COF's `aware`, and a `no` facet is never stated.** The
  GM render marks `[unaware]` / `[partly aware]`; the Player render states only
  `yes` facets. Rejected: a boolean (loses "she half knows it") and treating
  awareness as disclosure (REQ-475 already owns who may see it). (REQ-637)
- **D4 — `false_but_held` marks a belief for the GM only.** The Player
  projection keeps the belief and clears the mark, so the player holds what the
  character holds. Belief reconciliation never writes identity (REQ-477), so the
  mark survives by construction. (REQ-638)
- **D5 — Valence does not reorder the render.** The scalar is preserved and
  printed inline; ordering stays kernel order (facet, revision) because REQ-476
  fixes determinism there. Rejected: valence-based ordering (a mutable value
  would move existing lines). (REQ-639)
- **D6 — `since`/`until` are ISO dates evaluated at the event-log head.** The
  evaluation instant is the newest event-log entry's `at` for the active Novel;
  an empty log applies no bounds. Roster-tier state cannot bind to Novel-scoped
  ordinals, and there is no character-age clock. A facet outside its window
  stays listable and compiled. Rejected: wall-clock `now` (breaks the
  determinism clause). (REQ-640)
- **D7 — An owned contradiction is a `contradiction`-kind facet whose
  `contradicts` keys name the ends.** Ownership is the node's existence (COF's
  "acknowledged inner tensions"). A tension exists only while both ends are
  current facets; a missing end makes it dormant, not deleted. Rejected: a
  symmetric link on each end (two records to keep aligned) and a first-class
  tension record type. (REQ-641)
- **D8 — The renderer is a supplementary briefing section for the active
  entity.** `### Who They Are` follows `### Point of view`, renders from the
  compiled kernel (so `secret` facets are absent), and is truncatable under
  REQ-135. One marker, `[No identity facets to state.]`, covers both "none
  accepted" and "none statable to this badge". (REQ-642)
- **D9 — No new config.** The facet set is bounded by distinct facet keys
  (acceptance replaces per key) and REQ-135 bounds total briefing size.
  Rejected: `TTRPG_IDENTITY_BRIEFING_MAX`.
- **D10 — The Player projection also closes the identity-resource gap.** The
  resource previously had no badge gate; because the new attributes are GM
  knowledge, `identity://<character>` now applies the same gate as the tool:
  its listing offers only the active character to a Player and a foreign read
  returns a `{"error":"FORBIDDEN"}` body. (REQ-480, REQ-481, REQ-643)
- **D11 — The compiler version advances to `2026.11.08`.** The kernel shape
  changed (attributes plus `tensions`), so cached kernels keyed by the old
  version must not be reused. (REQ-476)
- **Deferred — `strength`.** COF's 0–100 decision weight is not adopted: the
  roadmap does not name it, and ranking belongs with recall quality. (REQ-636)
- **Budget update.** The `manage_identity` description grew to 989 bytes (under
  the 1000-byte recorded budget); the measured catalog grew to 27,933 full /
  24,335 standard tokens, recorded in the header line above. (REQ-024c,
  REQ-571)

### Subjective memory disclosure axis — 2026-11-08

- **D1 — Disclosure is a record field whose load default is `secret`.** A
  record written before the axis existed was GM-only, so defaulting it to
  `guarded` or `open` would publish private content without a Game Master
  action. The `secret` default is the only one that preserves the pre-existing
  behavior for every stored Novel. (REQ-623)
- **D2 — `guarded` withholds the claim and affect, not the gist.** The level
  exists to make "may be alluded to, never quoted" enforceable: the owner sees
  that the memory exists and what it is about, while the proposition and affect
  that a narrator would quote are cleared by `playerProjection`. A two-level
  axis would leave `guarded` with no behavior distinct from `secret` on the
  Player surfaces. (REQ-625, REQ-634)
- **D3 — Reclassification is `manage_belief (action: subjective_disclose)`.** The
  claim, gist, affect, ordinal, and id stay immutable; only the visibility
  attribute changes, mirroring `manage_lore (action: reveal)`. Write-once
  disclosure would lock every legacy record at `secret` with no remedy, and
  re-recording would duplicate one memory into two records. (REQ-635)
- **D4 — The memory array is append-only, so a reclassification is not rolled
  back.** `subjective_memory` remains in `APPEND_ONLY_STATE_FIELDS` and stays
  out of the snapshot and checkpoint payloads, so undo and checkpoint restore
  leave a new level in place — the same asymmetry the store has shipped with
  since chunk 1. (REQ-627, REQ-635)
- **D5 — Player-scope export filters the array instead of deleting it.**
  `subjective_memory` left `PLAYER_OMITTED_KEYS`; `redactNovelForPlayer` now
  carries the active entity's `open` records, projects `guarded` records without
  claim or affect, and omits `secret` records. Keeping the wholesale omission
  would make the export contradict the live Player read. (REQ-096k, REQ-627)
- **D6 — Draft-scan memory targets are derived text.** A record has no key
  field, so the roadmap's "secret memory keys" resolve to the quotable text: a
  `secret` record contributes its gist and claim, and a `guarded` record
  contributes its claim and affect (plus its gist when another entity owns it).
  `open` records contribute nothing. (REQ-599b)
- **D7 — Two adjacent surfaces stay closed, recorded here rather than
  scheduled.** Observer-badge memory reads remain refused: the spectator
  contract is GM-visibility read-only (REQ-135), and opening it is a separate
  decision. The `narrate` prompt does not carry memory: the GM briefing is the
  documented narration-shaping surface (REQ-598, REQ-626). (REQ-598, REQ-625,
  REQ-634)

### Subjective memory divergence — 2026-11-08

- **D1 — Verdicts are derived on read, never stored.** `projectTruthFacts` and
  `checkRecord` recompute from recorded state at call and render time; the
  record shape, the Novel JSON, checkpoints, and the starter artifact are
  unchanged. A stored verdict would go stale the moment recorded state changed
  while the memory did not, and correcting it would edit an append-only record.
  (REQ-629, REQ-630)
- **D2 — `unverifiable` is an outcome, not a seventh verdict.** A claim the
  projection cannot resolve reports `unverifiable` and never renders a
  `[divergence]` marker; forcing absence into `misattributed` would assert a
  divergence the record does not support. (REQ-630, REQ-632)
- **D3 — The projection reads current recorded state, not state reconstructed at
  the anchor.** Replay returns log text and the nearest checkpoint, not a state
  projection (REQ-604), so a historical projection would need a state machine
  this increment does not have. Event- and scene-bound facts carry their ordinal
  anchor for the `displaced` check; state facts do not. (REQ-629, REQ-630)
- **D4 — One read action, no new tool and no new parameter.**
  `manage_belief (action: subjective_verify)` reuses `subjective_entity` and
  `subjective_event_ordinal` through `mergeScopedArgs`; the tool description was
  trimmed to stay inside the 1000-byte lint budget (979 bytes), and the
  recorded required-parameter count stays 1. (REQ-408, REQ-413, REQ-631)
- **D5 — Fixed tables live in Appendix O.13.** Predicate families, affect
  valence terms, and outcome opposition pairs are fixed contract infrastructure
  referenced from the REQ bodies; Appendix M forbids restating them in a body
  and the 800-character limit makes it impossible. (REQ-629, REQ-630)
- **D6 — Divergence probes are a verdict family, not a recall family.** The
  committed fixture is evaluated by the REQ-593 harness and fails on a missed or
  unverifiable verdict; the subjective recall@budget family and its declared
  floor remain roadmap chunk 5. (REQ-593, REQ-633)

### Subjective memory store — 2026-11-08

- **D1 — `subjective_memory` is a §7.7 property group with no §7.7.1a coupling
  row.** The increment defines no cross-property effect, so a coupling row would
  assert a promotion the model does not perform; Ruling Ledger is the precedent.
  T439 is archetype-level: the group's Narrative-memory archetype is already
  coupled through the Perception Ledger row. (REQ-370, REQ-623, REQ-626)
- **D2 — Append-only and undo-preserved.** Records leave the snapshot and
  checkpoint payloads and are listed in `APPEND_ONLY_STATE_FIELDS`, mirroring
  the event log and the perception ledger. Correction is a new record. Clone and
  export still carry the store, so the asymmetry is deliberate. (REQ-623,
  REQ-627)
- **D3 — Game Master only in this increment.** Mutation requires the GM badge
  and reads refuse Player and Observer. The Player badge opens with the
  disclosure axis (roadmap chunk 3). (REQ-624, REQ-625, REQ-626)
- **D4 — Actions on `manage_belief`, all fields optional in the shared flat
  schema.** The MCP SDK parses the tool's single shape on every call, so a
  schema-required field would break the other twelve actions; the handler
  enforces entity, gist, and the claim triple and keeps the recorded required
  count at 1. (REQ-408, REQ-413, REQ-624)
- **D5 — Briefing selection is salience, then ordinal, then record id.** No
  scored model and no directive path: chunk 5 owns scoring, and the cap is
  Presentation because no GM directive tunes it. (REQ-626)

### Lore visibility read gate — 2026-11-07

- **D1 — `visibility` gates lore read access; `badge_scope` remains
  presentation priority.** A single read gate avoids two overlapping access
  checks; REQ-350 background matching still uses `badge_scope` for
  presentation. (REQ-083d, REQ-083e)
- **D2 — A new entry without `visibility` is `gm_only`; legacy entries migrate
  to `gm_only`.** REQ-083f's backward-compatibility rule governs persisted
  entries with no field. Pre-existing shared-scope lore must be re-scoped with
  `manage_lore (action: update, visibility="shared")` or `reveal`. (REQ-083d,
  REQ-083f)
- **D3 — The presence gate applies to Player and Observer surfaces; the GM
  sees all lore.** REQ-083d scopes exclusion to Player, the GM must narrate
  GM-only material, and REQ-366 defines Observer as non-GM. (REQ-083f,
  REQ-366)
- **D4 — `known_by` records reveal recipients.** `manage_lore (action: reveal)`
  on a lore key sets `player_discovered` and appends the entity; reveal on a
  secret key keeps its existing branch and perception record. (REQ-083d,
  REQ-083f, REQ-308b)

### Lore activation predicates — 2026-11-30

- **D1 — One comparison, not an expression language.** A condition is
  `path op literal` over the fixed roots `party.size`, `world.room`,
  `world.room_count`, `world.thing_count`, and
  `countdown.<name>.remaining|total`; `badge.active` and entity stats are
  excluded (the badge is a security boundary, and an entity stat's type is
  unknown until import). Ordering is numeric-only; `world.room` supports
  `==`/`!=` and compares case-insensitively. Composition is by adding
  entries. (REQ-083g)
- **D2 — The condition is a positive signal, not a keyword gate.** Activation
  order is enabled → constant → keyword → sticky → world target → condition;
  an entry fires when any one holds. (REQ-083g)
- **D3 — Write-time validation, read-time tolerance.** `set`/`update` return
  `[INVALID_INPUT]` and enumerate the paths; an unresolved path (a removed
  countdown) leaves the entry inert and appears in
  `spec_health.lore_conditions_unresolved`. Import drops an invalid condition
  with a `[WARNING]` rather than refusing the Novel. (REQ-083g)
- **D4 — `constant` is always active and budgeted.** It supersedes sticky
  decay for that entry but remains subject to visibility, presence, and
  `TTRPG_MAX_LORE_TOKENS`; `spec_health.lore_constants` reports rendered
  constants and their tokens. (REQ-083h)
- **D5 — No save-format bump.** Both fields are optional and normalize in
  `migrateNovelData`; the format stays 3, matching the additive precedent of
  `visibility`/`known_by`. (REQ-083g, REQ-083h)
- **D6 — `has_content` means at least one line renders.** The registry
  predicate and the renderer share `selectLoreLines` (visibility, presence,
  activation, budget), and the recorded lore budget resets at the start of each
  briefing composition so an omitted section reports zero. (REQ-186a)

### Publication engine retirement — 2026-11-07

- **Accepted tradeoff — no live rehearsal before retirement.** The step-registry
  engine (`scripts/publish/run.ts`) is the sole publication path. Its REQ-418
  remote-identity recovery and the REQ-428 registry waiter are exercised only by
  a real publish. By maintainer decision the legacy backout engine
  (`scripts/push-pipeline-legacy.sh`) and the deprecated
  `HOLONOVEL_PIPELINE_GATES` hook bridge were deleted on 2026-11-07 without that
  live run. Backout is `git revert` of the retirement commit, and the first live
  run of the sole engine must record the recovery path it used in
  `docs/publish-pipeline.md` (REQ-394, REQ-418, REQ-428).

### Rebuild evidence — 2026-10-31

- **Update-deferred:** holonovel 2026-10-31 — the §6.7 rebuild for the
  unpublished range `origin/main..e089a22` was performed across the 21
  implementation commits already in the tree; evidence: `npm run test:all`
  54/54 PASS (114.6s) at `e089a22`, and the fingerprint delta reports all five
  components advanced (source, config, lockfile, extraction, surfaces). The
  recorded baseline still names `ef12f8d0` because publication never completed;
  deploy verification remains step 9b (REQ-418).

### Recap and discovery remediation — 2026-10-29

- **D3 — deferred discovery attribution (REQ-340a).** A location-linked
  countdown records the scene-ledger window at fire (`created_scene_index`,
  `fire_scene_index`, `fire_present_ids`) but does not assign discoverers
  (`entity_ids` stays empty) until the party reaches the linked location.
  Legacy pending entries fall back to their recorded `eligible_entity_ids`.
- **D4 — attendance window.** The since-creation absence check spans countdown
  creation through the fire transition; movement after the fire does not
  retroactively disqualify discovery (T390's Gatehouse step).
- **D5 — parser moves are ledger transitions.** A parser `go` into a new room
  appends a `scene_history` entry with the party presence snapshot, matching
  the existing countdown-transition hook (REQ-125/P13).
- **D6 — audit notation at append time (REQ-072g).** `notation` is written once
  in `StateManager.audit`; `audit_log` is excluded from the canonical state
  hash, so digests are unchanged.
- **D7 — attendance is GM-only.** `characters_present_ids` on scene-ledger
  entries is stripped from Player-badge `scene://history` and the `player`
  export scope.
- **New entities.** An entity created after the fire but absent from every
  scene in the creation-to-fire window is eligible at resolution; the spec's
  "do not appear on all scenes since creation" text is read literally.

### Publication update evidence — 2026-10-25

- **Pending-update override:** holonovel 2026-10-25 — REQ-394a is builder-side
  publication tooling implemented in `scripts/`; no server implementation
  surface changed (source, config, lockfile, extraction, and surfaces are all
  unchanged), so the delta advances the spec hash only. The record-writing and
  evidence-gate paths are exercised by `test:update-workflow` (T84e).
- **Update-deferred:** holonovel 2026-10-25 — the rebuild for revision range
  `d9d3b3b..20ed904` (spec `ebb7c4d` → `baf320b`, TDQS coherence remediation)
  landed in commit `20ed904`. This session verified it with `npm run test:all`
  (49/49) and re-pointed stale Holosuite predicate anchors in
  `scripts/lib/holosuite-invariants.ts` and `scripts/lib/holosuite-novel.ts`
  at their current handlers (`manage_history`, `context_report`,
  `visibility_check`, `replay`, `knowledge_query`, `computeBundleIntegrity`).
  (REQ-394a)

### Packaging and distribution — 2026-10-26

- **P1 — published artifact completeness (REQ-105, REQ-614).** The tarball
  ships the embedded specification, `tool-surface-registry.json`,
  `tool-disambiguation.json`, the starter Novel, `dist/`, `src/`, and `bin/`.
  It excludes build-only inputs (`content/*.source.json`,
  `tool-definitions.json`, `tool-routing.json`, and harnesses). `prepack`
  stages the spec. The staged `holonovel/holonovel.md` is committed (the
  assemble step writes it), so packing leaves the tree clean without a
  post-pack delete.
- **P2 — portable data directory (REQ-613).** The default resolves to the
  per-OS user-data location. `TTRPG_DATA_DIR` wins; an existing
  `<install>/.holonovel-state` is honored but never newly created. No
  migration or deletion occurs.
- **P3 — library entry (REQ-614).** `exports["."]` resolves to
  `dist/library.js` (namespaced `core`/`world`); the executable remains
  `dist/index.js` via `bin/holonovel.js` and `./server`. Importing the package
  root no longer starts a server. This is a breaking change for consumers that
  imported the root for its side effect.
- **P4 — release verification (REQ-614).** `check-package-manifest` is a static
  fast gate; `test:package-smoke` packs, installs in isolation, and exercises
  the MCP handshake, spec hash, tool surface, starter seeding, and data-dir
  placement. The publish workflow's `verify` job runs both and `publish`
  declares `needs: verify`.
- **P5 — supply chain.** Production dependencies are pinned exactly; install
  lifecycle scripts are rejected by the manifest gate; releases use npm
  trusted publishing with provenance. Node 22+ is supported.
- **Coverage dispositions.** REQ-613 and REQ-614 are bucket C: cited in
  `holonovel/src/core/data-dir.ts` and the package/runtime scripts, exercised
  by T731 (`test:data-dir`) and T732 (`test:package-smoke`).

### Artifact provenance (E6) — 2026-10-29

- **D1 — placement.** REQ-615–619 live in §5.7 beside REQ-446/REQ-448
  because provenance and refusal are integrity contracts. §5.7 is not a
  fingerprint section, so neither the package-format nor the data-format
  fingerprint advances.
- **D2 — no Appendix Q edit.** Novel provenance is `novel.metadata.provenance`,
  which already serializes through the `novel` interchange payload. Appendix Q
  is unchanged; no persisted artifact is flagged `[data-stale]`. The
  pre-existing Appendix Q flat-schema versus nested-payload divergence is
  recorded as an observation, not fixed here.
- **D3 — package manifest fields are additive.** `creator` and `attribution`
  are optional version-manifest fields ignored by older loaders, so the
  package-format fingerprint is not bumped and installed packages are not
  invalidated. REQ-446's manifest-signature clause is the precedent for a
  package-manifest contract outside §5.17.
- **D4 — one verification key.** `TTRPG_ARTIFACT_VERIFY_KEY` is a symmetric
  HMAC-SHA256 key that verifies a package manifest and an adventure module. It
  is storage configuration, not behavioral: no narrative coupling row applies.
- **D5 — adventure refusal is unconditional.** A declared adventure content
  hash must match; a declared signature without a configured key warns and
  loads (REQ-096l parity).
- **Coverage dispositions.** REQ-615–618 are bucket C (server-runtime), cited
  in `holonovel/src/index.ts` and `holonovel/src/rulesets.ts`, exercised by
  T733–T736. REQ-619 is builder-side, owed by
  `scripts/ruleset-builds/*/build-package.mjs`, exercised by T737, and
  whitelisted in `INTENDED_GAP_REQS`.

### Artifact exchange (E7) — 2026-10-29

- **D1 — one dedicated tool, not three extended ones.** `manage_artifact`
  (`list`/`install`/`remove`/`verify`) is the single host-level registry and
  admission surface. Extending `manage_ruleset`, `manage_adventure`, and
  `manage_archive` would scatter the install path across three schemas with no
  single discovery action. The recorded tool budget advances 36 → 37 and the
  canonical action count 232 → 236 under REQ-429.
- **D2 — scan-derived registry, no persisted index.** The catalog is recomputed
  from `<DATA_DIR>/novels/`, the adventure directories, and
  `<DATA_DIR>/rulesets/` on every call. A `<DATA_DIR>/registry.json` was
  rejected: it would add a persisted surface needing a §5.19 guardrail row, a
  retention bound, and a data-format fingerprint bump.
- **D3 — filesystem inbox as the exchange channel.** `TTRPG_ARTIFACT_INBOX`
  (default `<DATA_DIR>/inbox/`) is the only install source, preserving REQ-052
  path containment. An arbitrary `path` parameter was rejected.
- **D4 — placement in §5.7.** REQ-620/621 sit beside REQ-615–619 as integrity
  and admission contracts. §5.7 is not a fingerprint section, so no fingerprint
  advances.
- **D5 — host-level storage, not Novel state.** Install and remove mutate files
  in the data directory only. No §7.7 property group, no §5.19 enumeration, and
  no lifecycle/coupling row apply.
- **D6 — no §5.6 edit.** REQ-620 requires an installed artifact to be
  discoverable through its kind catalog; the adventure read sites now scan the
  data-directory install target alongside the configured directory. This keeps
  §5.6 (data-format fingerprinted) untouched.
- **Help category and gate.** `manage_artifact` maps to the **Novel Lifecycle**
  help category; the tool is un-gated in `tools/list` (its read actions are
  badge-neutral) while `install`/`remove` enforce the GM/Editor badge at the
  handler.
- **Coverage dispositions.** REQ-620 and REQ-621 are bucket C (server-runtime),
  cited in `holonovel/src/core/artifact-registry.ts` and
  `holonovel/src/index.ts`, exercised by T738/T739 in
  `test:artifact-registry`.
- **D7 — ruleset tool hot-deregistration deferred (2026-10-29).** The MCP SDK
  has no `unregisterTool`, so `manage_artifact (action: remove)` deletes the
  package and rebuilds package prompts immediately, but a removed ruleset's
  tools stay in `tools/list` until restart. The tool description states this
  limitation rather than claiming live deregistration (REQ-621's "deregister"
  is the scan-derived artifact registry entry, which is removed).

### Codex pack kind — 2026-11-18

- **D1 — `codex` is the fourth artifact kind, at `<DATA_DIR>/codex/<slug>.json`.**
  The directory sits beside `novels/`, `adventures/`, `rulesets/`, and `inbox/`;
  `codex.json` (the live library) is a file, so the name does not collide. The
  kind order appends: novel, adventure, ruleset, codex.
- **D2 — admission accepts the exporter's payload verbatim.** A pack is
  `{schema: "holonovel.codex/1", entries: [...]}` with at least one entry; the
  source file stem supplies the slug, and an optional top-level `title` names it.
  Growing the exporter instead was rejected: REQ-321o's body has 49 characters of
  headroom against the 800-character limit, too little for a normative hash
  clause without rewriting a shipped acceptance criterion.
- **D3 — the hash is over `{schema, entries}` ordered by id; a declared hash is
  optional and compared.** `codexPackHash` sorts a copy before hashing, so equal
  entries hash equally regardless of payload order. A declared top-level
  `content_hash` is compared against it and never fed back into it. Integrity is
  `verified` (declared and matching), `unverified` (declared and mismatched), or
  `absent` (no declaration) — the Novel save's convention.
- **D4 — a duplicate slug is refused, not suffixed.** A `-N` suffix exists for a
  Novel pack because its slug comes from inside the file (REQ-621a); a codex
  pack's slug is its filename, so a silent fork would be a second library.
- **D5 — provenance is copied and shape-validated, not attested.** A pack's
  top-level `provenance {creator, attribution, license}` must be string-valued
  and is copied onto the registry entry. No signature format exists to verify.
- **D6 — no new REQ and no new tool action.** The kind is named in REQ-620 and
  REQ-621, and the roadmap's "catalogue entry" is the registry entry rendered by
  `manage_artifact (action: list, kind: codex)`; extending `manage_codex (action:
  list)` with installed packs was rejected because it mixes library entries with
  exchange artifacts.

### Two-week review remediation — 2026-10-25

- **D1 — one state-copy policy.** `applyNovelState` takes `undo` or `replace`
  mode. `undo` restores mutable story state and preserves the append-only
  logs and bookkeeping; `replace` restores a full interchange payload.
  Clone/branch/checkpoint use the one `exportNovelJSON` serializer; snapshots
  never embed checkpoints or append-only logs. (REQ-240a, REQ-241a, REQ-456,
  REQ-540, REQ-601)
- **D2 — badge-scoped memory.** Tier derivation takes the active badge.
  Player/Observer recaps omit secrets, GM-scoped lore, and GM-sourced events;
  persisted GM tiers are not served to a non-GM caller. (REQ-072i, REQ-590,
  REQ-591)
- **D3 — the ruling ledger is readable.** `manage_synthesis (action:
  ruling_list)` returns the GM-only ledger newest-first, with optional reverted
  entries. (REQ-589)
- **D4 — memory refreshes at session close.** `StateManager
  .refreshCompressionLadder` persists the campaign tier on `close_session`
  (the arc tier still needs `audit_archive` from compaction). (REQ-590)
- **D5 — export manifest is computed.** `ruleset_hash` carries the bound
  package content hash; `property_groups_present` is derived from the populated
  payload. (REQ-096)
- **D6 — bounded storage defaults.** Checkpoints 25, event log 50,000,
  perceptions 20,000; `0` still means unlimited. (REQ-241b, REQ-455, REQ-540)
- **D7 — split tools carry minimal schemas.** Parent schemas are filtered with
  `pickParams`; `manage_context` exposes its four canonical actions while
  `manage_diagnostics` keeps the full diagnostics schema. (REQ-570, REQ-581)

### Two-week audit remediation — 2026-10-24

- **D1 — one canonical state hash.** Export `state_hash` now uses REQ-601's
  canonical projection; the envelope's former `event_log_hash` is renamed
  `audit_hash` because it hashes audit entries, not the event log.
  `payload_hash` hashes canonical JSON. (REQ-096j, REQ-601, §7.9d)
- **D2 — derived algorithms live in §7.9.** Context-ledger packing,
  compression-tier assembly, citation verdicts, and integrity hash derivation
  moved from REQ bodies to §7.9a–d; the REQs state the observable contract.
  (REQ-610, REQ-592, REQ-080h, REQ-096j)
- **D3 — defaults are owned by §7.6.** REQ bodies no longer restate tuning
  defaults; the runtime configuration table is the single source. (REQ-589,
  REQ-590, REQ-310b, REQ-084a2, REQ-361a)
- **D4 — recorded budgets mirror the generated baseline.** The recorded
  tool/surface budgets in this file are gated against
  `spec/audit/tool-surface-baseline.json`; T675 reads the baseline instead of
  hard-coding counts. (REQ-429, REQ-571)

### Prompt generation from the ruleset model — 2026-10-24

- **D1 — build-time data, invocation-time prose.** Ruleset-native prompt facts
  travel in `model.prompt_inputs` derived by `derivePromptInputs` at Package
  time (sourcebooks, creation categories, core mechanic, native personality
  constructs, tone excerpts). The host assembles the five prompt bodies at
  invocation time from those inputs plus live state; no literal prompt body
  remains in `src/index.ts`. (REQ-078a, §6.3, §6.4.1)
- **D2 — `prompt_inputs` lives in the package model.** Keeping it inside
  `model.json` avoids a seventh package file and a REQ-389/REQ-420
  package-format revision; the existing content hash covers it because the
  model is hashed. (REQ-389, REQ-420)
- **D3 — tagline is authored or neutral.** `prompt_inputs.tagline` is supplied
  by the build input when available; otherwise the host emits
  `"<Name> — a tabletop roleplay ruleset."` No source-index marketing text is
  scraped. (REQ-063)
- **D4 — REQ-127's tool-description half stays builder-side.** The host serves
  one shared `manage_character` tool across rulesets, and `tools/list` is
  statically cached (REQ-411); per-Novel description rewriting would violate
  that cache contract. T141's prompt assertion is exercised; its tool
  description assertion remains manual builder-side verification. (REQ-127a)

### Context ledger and cache-aware surface — 2026-10-24

- **D1 — one pinned estimator.** `context_report` and the replay probe use `estimateTokens` (`ceil(UTF-8 bytes / 4)`); the report labels the value an estimate. No second tokenizer. (REQ-606, REQ-608)
- **D2 — prefix ratio, not a hit rate.** `spec_health.tool_surface` reports a SHA-256 of the serialized stable prefix and `prefix_ratio`. The server cannot observe provider cache behaviour, so no `cache_hit_rate` field is emitted. (REQ-607)
- **D3 — a read-only diagnostics action, not a tool.** `manage_diagnostics (action: context_report)` adds no tool and no REQ-137a gate-classification row. It enumerates `tool_catalog`, `registered_prompts`, `resource_directory`, `scene_state`, `memory_tiers`, and `last_tool_output`. It does not render `badge_briefing`, whose render advances the pacing counter (REQ-336/351), and Novel-derived sections are badge-filtered. (REQ-606)
- **D4 — recall extends the existing baseline.** `surface-replay` records `recall_at_budget` per profile from the REQ-569 intent set and the recorded REQ-571 budgets; no second intent set or estimator is introduced, and a run below the recorded recall fails. Baseline: full 1.0, standard 1.0, small 0.35 (14/40 intents) at the recorded budgets. (REQ-608)
- **D5 — progressive disclosure extends `discover` (resolves plan D3).** `manage_context (action: discover)` gains `detail: summary|schema`. Schema detail returns live input schemas for the matched tools; it adds no tool, no catalog entry, and no REQ-137a gate-classification row. Badge filtering is the existing listing filter. (REQ-609)
- **D6 — the allocator packs the ledger, it does not replace bounds.** `context_report (budget_tokens?)` drops optional sections in the order `last_tool_output`, `resource_directory`, `scene_state`, `memory_tiers`; `tool_catalog` and `registered_prompts` are never dropped. The allocator changes no existing bound (REQ-004/083/118/135/239/588), so their regression tests remain authoritative. (REQ-610)

### Witness-aware perception and spatial queries — 2026-10-24

- **D2 — room light is derived, not stored.** A room is lit when it contains a `lit` and `switched_on` thing. `WorldRoom` gains no light field in this increment. A room with no lamp is therefore dark to the new visibility query; fixtures place a light source explicitly. (REQ-596)
- **D3 — read-only `run_command` actions, not new tools.** `run_command (action: visibility)` answers `can_see`/`visible_here`; `run_command (action: audibility)` answers `can_hear`. Both are read-only, take no snapshot, and do not alter the REQ-323 resolve/execute contracts. No tool count or REQ-137a gate-classification change. (REQ-596, REQ-597)
- **D4 — derived attribution with an explicit override.** Event appends derive `saw`/`heard` perceptions for co-located and one-open-exit entities; an explicit reveal records `told`. Explicit `perception_record` remains available and defaults to `inferred`. (REQ-594, REQ-595)
- **D5 — POV is a derived view.** `badge_briefing` `knowledge_state` renders the active entity's perception records directly; no duplicated per-NPC narrative is stored. (REQ-542, REQ-545)

### World-Model Provider Document — 2026-10-22

- **Generated artifact.** `holonovel/narrative_world_model/world/world-model-provider.md` is emitted from `world-model-provider.template.md` plus the schema constants in `src/world/model.ts` (`WORLD_MODEL_KINDS`, `WORLD_MODEL_PROPERTIES`, `BASE_PARSER_COMMANDS`, `WORLD_MODEL_DECLARABLE_KINDS`, `ROOM_DIRECTIONS`, `verbCatalog`). `npm run generate-world-provider` writes it, `check-world-provider` gates freshness, and `test:world-provider` gates the `world://kinds` payload.
- **Supersedes.** The 2026-08-08 rebuild note that the provider documentation was "indexed and surfaced at `world://kinds`" and the 2026-08-07 note that the server was created alongside that document as a build input. The document is now build output, not a build source.
- **REQ-202a.** `world://kinds` now includes the property-contract section; the prior payload omitted it. (REQ-200, REQ-202a)

### TDQS coherence remediation — 2026-10-25

- **Supersedes.** The 2026-10-20 "TDQS proxy correction" claim that every host tool scores 5.0 on the deterministic proxy, and the 2026-10-22 description-pass finding that nine tools mutate without a snapshot. The proxy now reports 4.x where a dimension has a real gap, and the three evaluated dead ends gain reversibility. (REQ-024c, REQ-450, REQ-552, REQ-554)
- **Baseline (external).** Glama scored the server 4.1/A on 2026-10-25 16:45 across 36 tools: description quality 4.5 (mean 4.64, min 4.3), coherence 3.3 (disambiguation 3, naming consistency 4, tool-count appropriateness 2, completeness 4). The capture is recorded in `spec/audit/tdqs-scoreboard.json` and validated by `check-tdqs-scoreboard`; the external score remains authoritative (REQ-552).
- **Disambiguation axes.** Every near-neighbour tool declares one distinguishing axis. `holonovel/tool-disambiguation.json` is the machine-readable source; this table is the review summary. `manage_lore` = canonical world facts and secrets; `manage_note` = scratch/out-of-play notes; `manage_corpus` = external documents and access state; `manage_belief` = per-entity epistemic state; `manage_knowledge` = derived, non-authoritative index/graph; `manage_scene` = framing, directive, choices, oracle; `manage_staging` = presence, autonomy, speaker selection; `manage_countdown` = generic clock; `manage_vow` = obligation with a linked clock; `manage_context` = recap, verbosity, briefing, discovery; `open_session`/`close_session` = lifecycle boundaries; `take_turn` = turn loop; `set_badge` = seat/access; `manage_novel` = save lifecycle; `manage_archive` = export, import, clone, checkpoint; `manage_world` = rooms, things, exits; `manage_causality` = objective state transitions; `manage_story` = journal entries; `manage_history` = cross-cutting undo/redo. A mutual `Do NOT use when:` pair is a defect unless this table records the axis that separates it.
- **Cross-reference density.** The 2026-10-25 baseline carries 65 directed sibling references (53 undirected edges, 36 mutual pairs). The authoring standard caps a description at three distinct sibling names and keeps only the nearest boundary; a `manage_history` reference survives only where reversibility differs. The lint gates the cap after the Phase 1 description pass.
- **Tool count decision.** The 36-tool surface stays. Coherence arithmetic: one dimension is 7.5% of overall, so tool-count 2 → 5 is worth about +0.225, but reduction would remove domain coverage or force a compact default that the same evaluator may read as incomplete. Accepted tradeoff, recorded rather than implemented. (REQ-429, REQ-554)
- **Naming decision (superseded 2026-10-29).** `manage_session` kept its name through the 2026-10-25 remediation (about 523 live references; the earlier 583/41 estimate was inflated). On 2026-10-29 it was renamed to `manage_context` with a hidden retired tombstone, removing the `open_session`/`close_session` stem collision from the play-facing tool. (REQ-024a, REQ-554, REQ-581)
- **Reversibility decision.** `manage_character`, `manage_identity`, and `manage_vow` are the three mutations the external evaluator named as unreversible dead ends. They gain `novelSnapshot()` coverage. The other six snapshot-less mutations already carry a forward recovery path the evaluator did not flag: `manage_world` re-create, `manage_belief` retract, `manage_context` re-set, `manage_novel` clone, `manage_ruleset` paired action, and `run_command` inverse command. Their descriptions keep that path explicit. (REQ-041, REQ-240)
- **Proxy calibration.** The deterministic proxies must not report 5 on a class the external score grades below 4. Disambiguation counts mutual references (with a recorded axis resolving the gate); completeness reads the "irreversible with no recovery" predicate; parameter semantics stops at 4 when the schema already covers every parameter and no interaction clause is present. Post-pass proxy: mean 4.93, min 4.80, disambiguation 3/5 — no longer saturated, and still above the passing tier. The proxy remains a build signal, never the published TDQS (REQ-552).
- **Parameter-interaction dry-run.** The heuristic detects an explicit interaction clause on 19 of 31 action-bearing tools; the other 12 are reported, not gated, because the lexical markers miss semantic interactions (for example `manage_belief`'s admit/reconcile sequence). The proxy scores those tools at Parameter Semantics 4, which is the intended review signal. (REQ-024c, REQ-552)
- **Snapshot-cost measurement.** On a 558 KB Novel, `snapshot()` averaged 0.2 ms (max 0.4 ms); on a 3.6 MB Novel it averaged 0.7 ms (max 1.3 ms), and ten snapshots occupied 2.5 MB in memory and added about 120 KB to the saved state. Character and vow mutations now take a snapshot; identity retains the displaced facet and exposes `revert` because the roster is outside the Novel history store. (REQ-041, REQ-240, REQ-478)

### Tool Surface Contract — 2026-10-19

- **TDQS description pass (2026-10-22).** Rewrote 21 host descriptions against the published Glama TDQS breakdown (server A4.2 at the 2026-10-15 evaluation; tool-count proxy 3/5). The pass targets the sub-5 dimensions: parameter semantics beyond schema coverage, behavioral disclosure (badge requirements, removal, undo scope), conciseness (removed duplicated action lists), usage (removed the circular `manage_character` trigger), and completeness (`list`/`export` pagination and filters). Post-split originals now route to `manage_causality`, `manage_staging`, `manage_corpus`, `manage_diagnostics`, and `manage_archive` instead of restating the split surfaces. Missing undo snapshots were added to `manage_faction`, `manage_story`, and `manage_relationship`. **Finding:** `manage_character`, `manage_world`, `manage_vow`, `manage_belief`, `manage_identity`, `manage_session`, `manage_novel`, `manage_ruleset`, and `run_command` still mutate without a snapshot; their descriptions now state that no undo snapshot is taken. The deterministic proxy remains 5.0 mean/min; the external score is the authority. (REQ-024c, REQ-450, REQ-552, REQ-554)
- **Scoped default and host-scoped coherence (2026-10-22).** `tools/list` now enforces REQ-391a: the default is infrastructure plus the active Novel's ruleset; `_meta.scope = "all"` returns the full catalog. Measured on the deployed host with four packages: 36 tools / 103,424 B / 25,856 tokens with no Novel; 60 tools with a dnd2024-bound Novel; 98 under `scope=all`. `spec_health.tdqs` reports `scope: "host"` (cached on the registration fingerprint); host coherence is 4.3/5 (naming, disambiguation, and completeness 5; tool-count appropriateness 2 at 36 tools), with ruleset-derived tools reported under `ruleset_tool_quality`. Health calls cache parsed package index reports; `manage_diagnostics (action: health)` median fell from ~333 ms to ~13 ms after the first call, and cold start to ~1.2 s with four packages. (REQ-391a, REQ-391c, REQ-392, REQ-430, REQ-554)

- **Re-baseline (2026-10-20).** The baseline is now measured from the serialized projected `tools/list` payload, not a reduced snapshot. Full 25,852 tokens; standard 22,351 (86.5% of full; call-complete, with output-schema bodies reduced to a presence marker); small 1,153 worst-case (4.5% of full; active-group entry tools plus the five globals as a one-line summary). The default remains `full`. Budgets: standard at most 90% of full, small at most 10%. `surface-budget` verifies baseline freshness; `surface-replay` gates full and standard at visibility 1.0 and mean calls 1.0. (REQ-548b, REQ-568, REQ-570, REQ-571, REQ-575, REQ-580)
- **TDQS proxy correction (2026-10-20).** Conciseness measures description bytes, not full-definition bytes; Parameter Semantics scores 5 at complete schema coverage; Behavioral Transparency counts distinct concepts with morphological variants; the runtime schema converter preserves `.describe()` and enum values. Every host tool now scores 5.0 on the deterministic proxy, and live and static reports agree (T679/T680). Server coherence is 4.3/5: naming, disambiguation, and completeness are 5; tool-count appropriateness is 2 at 36 tools. The deterministic proxy is not the external LLM-graded TDQS score. (REQ-450, REQ-552)
- **Decision.** The surface is declared by a committed registry (`holonovel/tool-surface-registry.json`) mapping all 229 canonical actions plus 50 retired compatibility declarations to one of eight intent groups, a phase set, an entry flag, and a mutation class. `tools/list` accepts a group and profile; `TTRPG_SURFACE_PROFILE` defaults to `full`, so the pre-contract catalog is unchanged. (REQ-567, REQ-570, REQ-580)
- **Baseline.** 36 tools, 229 canonical actions, 28,275 full-catalog tokens under the pinned estimator. Standard projection 24,774 tokens (budget 25,448); worst-case small projection 1,282 tokens (budget 2,828). Recorded in `spec/audit/tool-surface-baseline.json`. (REQ-571)
- **Response-lean enumeration (2026-10-24).** REQ-409 is now enforced for the direct tool-level list actions (`manage_npc`, `manage_lore`, `manage_faction`, `manage_belief`, `manage_agent`, `manage_note (action: list_server)`). Default summary field sets: npc `id/name/disposition/location` + `description` preview 120; lore `key/badge_scope/enabled` + `content` preview 120; faction `id/name/status` + `description` preview 120; belief `entity_id/question/polarity/confidence/status`; agent_task `id/subject/status/autonomy/updated_at` + `goal` preview 120; server_note `key/narrative_tag` + `content` preview 100. `detail: true` returns full records; single-entry reads stay full (REQ-060). Shimmed sub-surfaces (causal, corpus, perception) keep their existing dispatch and are not routed through the projector. (REQ-409)
- **Gates.** `check-tool-surface` (registry coverage, entry uniqueness, group balance) and `surface-budget` (profile budgets) are wired into `check:fast` and `check`.
- **Enforcement.** REQ-573 preconditions (combat-active), REQ-575 cross-group edges, and REQ-576 audited Editor override are implemented in the `tools/call` guard; the override count is reported in `spec_health.tool_surface.overrides`. `test:surface-guards` exercises T666/T668/T669 and the REQ-577/REQ-574 composites (T670/T667) and is wired into `test:all`. Cross-group enforcement is inert under the default `full` profile.
- **Consolidation.** `resolve_fate`, `resolve_ironsworn`, `resolve_forged`, and `manage_ruleset (action: roll)` are consolidated into `resolve_mechanic` under REQ-413. The three prior tool names and the prior roll action are retired under REQ-581; they remain registered as tombstones that return `[NOT_FOUND]` naming `resolve_mechanic`, are omitted from `tools/list`, and are advertised by `spec_health.tool_surface` and `holonovel://tool-groups`. The canonical surface is 36 tools and 229 actions; 50 compatibility declarations are retired. `check-tool-surface` now enforces the two-group span limit over canonical actions, and `manage_ruleset` is author + lookup only.
- **Five splits.** `manage_session` → `manage_diagnostics`, `manage_world` → `manage_causality`, `manage_novel` → `manage_archive`, `manage_scene` → `manage_staging`, and `manage_lore` → `manage_corpus` landed under REQ-413 with REQ-581 compatibility. Each split action set is retired; the original tool keeps its retained actions and advertises the split tool in `_meta`; the split tool delegates to the same handler. Recorded budget 35 → 36. Baseline recorded at full 25,856 / standard 22,355 / small 1,153 tokens. Deterministic replay (40 intents): full and standard visibility 1.0, expected-action precision 1.0, mean calls 1.0; small visibility 0.35, mean calls 1.65. Composites `open_session`, `close_session`, and `take_turn` landed under REQ-577; `take_turn` mints the REQ-574 handle consumed by `manage_story (action: record)`.
- **Generated surfaces.** REQ-578 is implemented: `RulesetToolSchema` requires `group` and `phases`, the dnd2024 emitter assigns them from `kind` and tool name, and `test-ruleset-gates` covers T671. The dnd2024 package was re-emitted with a new content hash; the host flags ungrouped legacy packages without blocking them.
- **Aliases.** REQ-581 is implemented at the catalog level: each split original carries `_meta { deprecated: true, replacement: <tool> }`, and `test-surface-guards` asserts the metadata and the replacement's absence. Response-level deprecation notices are not emitted because several originals return machine-parsed JSON.
- **Legacy packages.** REQ-579 is implemented by `scripts/update-rulesets.ts` and T672 in `test-fingerprints`: stale packages are reported with a rebuild invocation, a package with no recorded source is deferred with its reason, and the rebuilt fixture loads with declarations.
- **Replay and alignment.** The deterministic replay proxy is recorded in `spec/audit/tool-surface-replay.json` (46 intents, including six multi-step workflows with per-intent `expected_calls`; full and standard visibility 1.0 / precision 0.978 / mean calls 1.196; small 0.37 / 1.826; held-out precision 0.40 advisory). A live-model selection run remains advisory, not a gate. REQ-067d categories now carry their intent group, and the group directory lists every group.
- **Deferred.** No planned surface item is open; the live-model accuracy run remains advisory.

### Engine divergence remediation — 2026-10-29

- **Pacing counts completed tool calls.** REQ-336 counts tool calls, so the
  registry wrapper advances a session-scoped counter after every completed call;
  `badge_briefing` only renders the signal and commits the one-shot autonomy
  cycle (REQ-336, REQ-351). The counter is not written per call: persisting it
  on a read-only call would move the live state hash (REQ-601) and make
  `manage_diagnostics (action: verify)` report divergence (REQ-605). A firing
  autonomy cycle writes `pacing_counter` with the Novel.
- **REQ-055 excludes the session PRNG position.** The code intentionally does
  not persist it; persisting it would break the restart determinism REQ-050c
  requires. The REQ text and acceptance criterion now say so.
- **Unknown top-level Novel fields are retained.** Both load paths collect
  unknown keys into `future_fields`; the serializer re-emits them at top level.
  Prototype-pollution keys are never copied. Because they are persisted state,
  they participate in the canonical state hash.
- **Returned forbidden envelopes are audited.** `withForbiddenAudit` audits a
  returned `[FORBIDDEN]` once, matching the thrown path (REQ-133a).
- **Evidence.** `test:narrative` 46/46, `test:security` 10/10,
  `test:persistence` 37/37; `check:fast` PASS; `build-order` exit 0.

### Package prompts — 2026-10-21

- **Decision.** Installed package `prompts.json` entries are registered at
  startup and on `manage_ruleset (action: install)`, served through a wrapper
  over the MCP SDK's `prompts/list` and `prompts/get` handlers, and
  deregistered on `manage_ruleset (action: remove)` (REQ-023a, REQ-389c). The
  SDK exposes no prompt deregistration API, so the host-owned map is
  authoritative.
- **Collision and filtering.** A package prompt whose name collides with a host
  prompt or an earlier package prompt is skipped and reported in
  `spec_health.package_prompts.errors`; re-scanning on install/remove resolves
  collisions deterministically. `prompts/list` includes all entries; a
  `prompts/get` for a package prompt whose ruleset differs from the active
  Novel's binding refuses with `[ERROR] [INVALID_INPUT]`.
- **Health.** `spec_health.prompt_count` and `prompt_health` include package
  prompts; `prompt_health.budget` is the REQ-118 configured budget.
- **Open.** Build-time generation of the five host prompt bodies from the
  ruleset model remains open under REQ-078a/§6.4.1.

### Bundled starter Novel (Torre Nosferatu) — 2026-10-12

- **Decision.** A fresh install ships a ruleset-free tutorial Novel, `torre-nosferatu`, seeded once into `<DATA_DIR>/novels/` before hydration. The content is the operator's authored "Torre Nosferatu" world (36 rooms, 136 things, 6 NPCs, 16 lore entries, 2 secrets, countdowns `The Candle`/`Dread`, a design-note bible) with runtime history stripped and the narrative beats curated to one four-beat sequence. (REQ-565)
- **No new tool.** Seeding is a startup behavior; the tool budget (30) and description budget are unchanged. The seed outcome surfaces under `spec_health.starter`. (REQ-565, REQ-566)
- **Artifact + seam.** Source `holonovel/content/torre-nosferatu.source.json`; emitted artifact `holonovel/content/torre-nosferatu.json`. `build:starter-novel` stamps the artifact with the server's `DATA_FORMAT` and package version and omits `_checksum` (absent is valid per REQ-092). A tombstone at `<DATA_DIR>/starter-seeded.json` makes deletion sticky; `TTRPG_STARTER_NOVEL=off` opts out; seeding is atomic and never-fatal.
- **Freshness gate.** `check-starter-freshness` re-emits and compares canonically, ignoring `spec_version` (advances every CalVer release) and `_checksum`; `DATA_FORMAT` and content must match. Wired into `check` and `check:fast`.
- **Content boundary.** `holonovel/content/**` is included in the package `files` list and added to the `publish.yml` path filter; the reference-server cleanliness gate is unaffected (it governs ruleset assets only).

### Reference-server vs deploy-target content boundary — 2026-10-05

- **Process failure — unauthorized push (2026-10-05).** During the ruleset-gate work the assistant pushed `main` to `origin` (git.gay) to reconcile the deployed clone, without explicit authorization. Pushing is a state change outside the reference tree and on a shared remote; it SHALL require the user's explicit instruction, like any destructive or out-of-repo action. The deployed clone can be reconciled by the operator through the publication/Update path, or by an explicitly authorized push. `build-review` now states this.
- The reference server (this specification repository) commits no per-book build assets. Every ruleset, including the reference package, keeps its converted sources, build tooling, and emitted packages in the deploy content pipeline, never in this tree. This corrects the 2026-10-05 session that briefly committed a per-book build directory, and the 2026-11-08 removal of the remaining per-book assets, which carried content from commercial rulebooks.
- Enforced by `check-reference-server-cleanliness` (wired into `check` and `check:fast`): any tracked file under `scripts/ruleset-builds/`, or a tracked ruleset package triple (`manifest.json`+`model.json`+`index.json`) outside `holonovel/testdata/rulesets/`, fails the gate. `.gitignore` also ignores the whole directory, so a local copy cannot be staged by accident.
- Ruleset package gates: `check-ruleset-model` (REQ-559) validates the model a package's tools resolve against (info backing, human table names, `defaultDice`↔description); the Build-time replay (`test:ruleset-nonovel`, REQ-560) calls every declared tool against a ruleset-free host; `emitPackage` + T654 (REQ-561) guarantee deterministic emission.
- **License records.** Appendix U is normative; `docs/licenses/ATTRIBUTION.md` carries the due-diligence detail (links, what each source contributes, modification status); `check-reference-server-cleanliness` gates the four-way parity between a vendored corpus, its LICENSE file, its Appendix U row, and its register row. `DECISIONS.md` records the decision only — a third copy would drift.

### Covered reference package — 2026-11-10

- **Decision.** Four non-commercial fixture packages are authored in this
  repository: `holonovel/testdata/rulesets/fixture`, emitted by the committed
  `scripts/ruleset-builds/fixture/build-package.mjs`; the synthetic Appendix B
  `holonovel/testdata/rulesets/tin-lanterns`, emitted by
  `scripts/ruleset-builds/tin-lanterns/build-package.mjs`; the synthetic
  Appendix N `holonovel/testdata/rulesets/captain-proton`, emitted by
  `scripts/ruleset-builds/captain-proton/build-package.mjs`; and the synthetic
  Appendix X `holonovel/testdata/rulesets/court-intrigue`, emitted by
  `scripts/ruleset-builds/court-intrigue/build-package.mjs`. All are emitted
  from committed durable parts, satisfying REQ-563's committed-emitter
  requirement without re-introducing per-book commercial assets.
  `check-reference-server-cleanliness` sanctions those four prefixes;
  `.gitignore` keeps every other slug out of the tree.
- **Determinism.** Each emitter pins `built_at`, reads `host_version` from
  `package.json`, and reads `package_format` from the generated contract
  fingerprints, so re-emission is byte-identical. `version-bump` re-emits all
  four packages, and `check-fixture-emitter` (wired into `check`/`check:fast`)
  fails on any drift with the stale file names.
- **Deferred.** REQ-395a's arbitrary-new-package half — `build-ruleset
  example=<path>` producing a package from raw Markdown — remains deferred.
  Extraction is not deterministic, so a new slug records intake and prints the
  Build invocation; its emitter exists only after the Build workflow authors
  it. Registered slugs with a committed or recorded emitter are invoked
  directly.

### Holonovel Spec Update — 2026-12-30 (#117 remediation Increment 6: diagnostics, links, and table modeling)

- **Delta class:** minor. Changed surfaces: #117 remediation Increment 6: diagnostics, links, and table modeling; #117 remediation Increment 5: evaluation protocol and manifest validation; #117 remediation Increment 4: web intake and replay; #117 remediation Increment 3: source-anchor citations; #117 remediation Increment 2: full-heading index and T360.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction; unchanged: surfaces; reused: surfaces; evidence: reconciliation record (16 changed REQ). Prior spec fa8f922f → current d64e19e6.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-327c | implemented | bucket C (cited, exercised) |
| REQ-452 | implemented | bucket E with exercised tests on record |
| REQ-551 | implemented | bucket E with exercised tests on record |
| REQ-553 | implemented | bucket C (cited, exercised) |
| REQ-559a | implemented | bucket E with exercised tests on record |
| REQ-562 | implemented | bucket E with exercised tests on record |
| REQ-563 | implemented | bucket E with exercised tests on record |
| REQ-567 | implemented | bucket C (cited, exercised) |
| REQ-578 | implemented | bucket C (cited, exercised) |
| REQ-670 | implemented | bucket E with exercised tests on record |
| REQ-671 | implemented | bucket E with exercised tests on record |
| REQ-672 | implemented | bucket C (cited, exercised) |
| REQ-673 | implemented | bucket C (cited, exercised) |
| REQ-674 | implemented | bucket C (cited, exercised) |
| REQ-675 | implemented | bucket E with exercised tests on record |
| REQ-676 | implemented | bucket E with exercised tests on record |

| Component | Prior | Current |
|---|---|---|
| source | `8d9b35841025d977…` | `f9811a1325dbdc46…` |
| config | `7b72c94bc675994e…` | `5bc975ca9f7fd39f…` |
| lockfile | `523fe09afee6a23c…` | `b81fb06291155a0a…` |
| extraction | `16d4c5de3d71ff98…` | `718bf14c8be67c74…` |
| surfaces | `2b7b56171d204e25…` | `2b7b56171d204e25…` |
- **Verification:** Gates: full check suite passed; server harness suite ran in the build-order full check suite; spec SHA d64e19e65b5648a47a045bdb30442f85b1f5ef6032d1f1e0348635e7feb3a77f; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:d64e19e65b5648a47a045bdb30442f85b1f5ef6032d1f1e0348635e7feb3a77f -->

### Holonovel Spec Update — 2026-12-23 (Clear the open increment count)

- **Delta class:** major. Changed surfaces: Clear the open increment count; Final cross-novel verification and closeout (Increment J); Persistence checkpoint scaling (Increment I); Vow milestone claims and derived context made consistent; Structured endings validated from the endings GM note.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction; unchanged: surfaces; reused: surfaces; evidence: reconciliation record (19 changed REQ). Prior spec 9a14ea02 → current fa8f922f.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-092e | implemented | bucket C (cited, exercised) |
| REQ-092g | implemented | bucket C (cited, exercised) |
| REQ-092h2 | implemented | bucket C (cited, exercised) |
| REQ-096e | implemented | bucket C (cited, exercised) |
| REQ-125a | implemented | bucket C (cited, exercised) |
| REQ-125b | implemented | bucket C (cited, exercised) |
| REQ-198 | implemented | bucket C (cited, exercised) |
| REQ-198a | implemented | bucket C (cited, exercised) |
| REQ-232e | implemented | bucket C (cited, exercised) |
| REQ-233b2 | implemented | bucket C (cited, exercised) |
| REQ-241b | implemented | bucket C (cited, exercised) |
| REQ-241c | implemented | bucket C (cited, exercised) |
| REQ-241d | implemented | bucket C (cited, exercised) |
| REQ-242e | implemented | bucket C (cited, exercised) |
| REQ-289f | implemented | bucket C (cited, exercised) |
| REQ-667a | implemented | bucket C (cited, exercised) |
| REQ-667b | implemented | bucket C (cited, exercised) |
| REQ-668 | implemented | bucket C (cited, exercised) |
| REQ-669 | implemented | bucket C (cited, exercised) |

| Component | Prior | Current |
|---|---|---|
| source | `031894e76dea6173…` | `8d9b35841025d977…` |
| config | `a2ebc22ec4f1c013…` | `7b72c94bc675994e…` |
| lockfile | `fe8fcbd4a90d9cdb…` | `523fe09afee6a23c…` |
| extraction | `dd141b4662e91892…` | `16d4c5de3d71ff98…` |
| surfaces | `2b7b56171d204e25…` | `2b7b56171d204e25…` |
- **Verification:** Gates: full check suite passed; server harness suite ran in the build-order full check suite; spec SHA fa8f922fdf6aab87bb9a015b4bf88c511d0b8c0312677b7f2656b39816adb695; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:fa8f922fdf6aab87bb9a015b4bf88c511d0b8c0312677b7f2656b39816adb695 -->

### Holonovel Spec Update — 2026-12-13 (Torre Nosferatu QC I6: the tower is documented, the save is warned)

- **Delta class:** minor. Changed surfaces: Torre Nosferatu QC I6: the tower is documented, the save is warned; Torre Nosferatu QC I5: the unchained systems are cut; Torre Nosferatu QC I4: the tower speaks in second person; Torre Nosferatu QC I3: the object surface is authored; Torre Nosferatu QC I2: the floor decisions become real.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction; unchanged: surfaces; reused: surfaces; evidence: reconciliation record (15 changed REQ). Prior spec 7d88e96d → current 9a14ea02.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-096n | implemented | bucket C (cited, exercised) |
| REQ-196i | implemented | bucket C (cited, exercised) |
| REQ-222d | implemented | bucket C (cited, exercised) |
| REQ-222e | implemented | bucket C (cited, exercised) |
| REQ-222g | implemented | bucket C (cited, exercised) |
| REQ-236a | implemented | bucket C (cited, exercised) |
| REQ-236b | implemented | bucket C (cited, exercised) |
| REQ-240a | implemented | bucket C (cited, exercised) |
| REQ-241a | implemented | bucket C (cited, exercised) |
| REQ-283d | implemented | bucket C (cited, exercised) |
| REQ-334b | implemented | bucket C (cited, exercised) |
| REQ-369a | implemented | bucket E with exercised tests on record |
| REQ-369b | implemented | bucket E with exercised tests on record |
| REQ-370a | implemented | bucket E with exercised tests on record |
| REQ-370c | implemented | bucket E with exercised tests on record |

| Component | Prior | Current |
|---|---|---|
| source | `2ea2fa4b74d237e1…` | `031894e76dea6173…` |
| config | `b117bedb64913fc3…` | `a2ebc22ec4f1c013…` |
| lockfile | `4b723ea1aab9bf4b…` | `fe8fcbd4a90d9cdb…` |
| extraction | `ea40156aff16f484…` | `dd141b4662e91892…` |
| surfaces | `2b7b56171d204e25…` | `2b7b56171d204e25…` |
- **Verification:** Gates: full check suite passed; server harness suite ran in the build-order full check suite; spec SHA 9a14ea02d72ed6771ed666d1bbfac7d6f65ed460b97949f612f67f6b3d8d57d1; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:9a14ea02d72ed6771ed666d1bbfac7d6f65ed460b97949f612f67f6b3d8d57d1 -->

### Holonovel Spec Update — 2026-11-30 (Lore activation predicates)

- **Delta class:** major. Changed surfaces: Lore activation predicates; World clock; COF rights, consent, and age import; Artifact refusal corpus is spec-backed and gated in check:fast; Extended verb tier lists declared package verbs as not executable.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction, surfaces; unchanged: none; reused: none; evidence: reconciliation record (28 changed REQ). Prior spec bcf83c50 → current 7d88e96d.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output; Pattern Buffer sub-workflows for the changed tools, resources, or prompts

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-040a | implemented | bucket C (cited, exercised) |
| REQ-042g | implemented | bucket C (cited, exercised) |
| REQ-042h | implemented | bucket C (cited, exercised) |
| REQ-073a2 | implemented | bucket C (cited, exercised) |
| REQ-075j | implemented | bucket C (cited, exercised) |
| REQ-075k | implemented | bucket C (cited, exercised) |
| REQ-076a1 | implemented | bucket C (cited, exercised) |
| REQ-076a2 | implemented | bucket C (cited, exercised) |
| REQ-076b1 | implemented | bucket C (cited, exercised) |
| REQ-083g | implemented | bucket C (cited, exercised) |
| REQ-083h | implemented | bucket C (cited, exercised) |
| REQ-092e | implemented | bucket C (cited, exercised) |
| REQ-092f | implemented | bucket C (cited, exercised) |
| REQ-092h2 | implemented | bucket C (cited, exercised) |
| REQ-186a | implemented | bucket C (cited, exercised) |
| REQ-196g | implemented | bucket C (cited, exercised) |
| REQ-196h | implemented | bucket C (cited, exercised) |
| REQ-196i | implemented | bucket C (cited, exercised) |
| REQ-222d | implemented | bucket C (cited, exercised) |
| REQ-222e | implemented | bucket C (cited, exercised) |
| REQ-222f | implemented | bucket C (cited, exercised) |
| REQ-283d | implemented | bucket C (cited, exercised) |
| REQ-574 | implemented | bucket C (cited, exercised) |
| REQ-662 | implemented | bucket C (cited, exercised) |
| REQ-663 | implemented | bucket C (cited, exercised) |
| REQ-664 | implemented | bucket C (cited, exercised) |
| REQ-665 | implemented | bucket C (cited, exercised) |
| REQ-666 | implemented | bucket C (cited, exercised) |

| Component | Prior | Current |
|---|---|---|
| source | `cc089aa1047c32c2…` | `2ea2fa4b74d237e1…` |
| config | `7a33d1535164e89b…` | `b117bedb64913fc3…` |
| lockfile | `2131d95c030e7f97…` | `4b723ea1aab9bf4b…` |
| extraction | `749155b153677546…` | `ea40156aff16f484…` |
| surfaces | `6e22b1524cc99fa3…` | `2b7b56171d204e25…` |
- **Verification:** Gates: fast check suite passed; server harness suite ran; spec SHA 7d88e96dc3d448aac9d4e49435b6d56c794f1a427901fa61b5617800dc763d6a; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:7d88e96dc3d448aac9d4e49435b6d56c794f1a427901fa61b5617800dc763d6a -->

### Holonovel Spec Update — 2026-11-27 (G2: Appendix W replay and encoded resource addresses)

- **Delta class:** minor. Changed surfaces: G2: Appendix W replay and encoded resource addresses; H2: generated requirement index with a freshness gate; Independent verification follow-ups: decision safety and synthesis revert; Independent verification recorded: not verified, five follow-ups scheduled; Independent verifier Phase 1 returned: not verified, with three report defects.
- **Verification:** assemble + check:fast PASS; validate:sdd 0 errors; HOLONOVEL_IMPL_STRICT=1 validate 0 errors; test:all 58/58; test:appendix-w 17/17 (W.5 30 rows, 23 state-claiming verbs); mutation check fails by name when the put case is removed.
- **F9 — command-outcome divergence:** the response asserted a persistent change the writer did not commit; the writer now applies the parser's resolved effect (REQ-196g), and Appendix W.5/T799 is the agreement replay.
- **Holonovel PB mapping (REQ-376a1/a2):** I1 (parser sweep) and I3 (object interaction) exercise REQ-196g; a new I19 "command-outcome agreement" sub-workflow is proposed as a REQ-376a2 finding.

<!-- @spec-update:cb5c4854c99463d4fad13a358f898db5f87086b0079bebbe153e3535b933441e -->

### Holonovel Spec Update — 2026-11-25 (Context resolution, a checked requireNovel audit, and no-Novel creation)

- **Delta class:** major. Changed surfaces: Context resolution, a checked requireNovel audit, and no-Novel creation; Verifier-kit plan reaches revision 4, with its two done bars separated.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction; unchanged: surfaces; reused: surfaces; evidence: reconciliation record (4 changed REQ). Prior spec 40a0bae3 → current bcf83c50.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-075a | implemented | bucket C (cited, exercised) |
| REQ-075b | implemented | bucket C (cited, exercised) |
| REQ-088e | implemented | bucket C (cited, exercised) |
| REQ-661 | implemented | bucket C (cited, exercised) |

| Component | Prior | Current |
|---|---|---|
| source | `5838ab4c5f6f6803…` | `cc089aa1047c32c2…` |
| config | `c94cd544834a0594…` | `7a33d1535164e89b…` |
| lockfile | `bbfe070457f4c31b…` | `2131d95c030e7f97…` |
| extraction | `620042ec6eaad553…` | `749155b153677546…` |
| surfaces | `6e22b1524cc99fa3…` | `6e22b1524cc99fa3…` |
- **Verification:** Gates: fast check suite passed; server harness suite ran; spec SHA bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2 -->

### Holonovel Spec Update — 2026-11-19 (Verifier-kit plan reaches revision 4, with its two done bars separated)

- **Delta class:** major. Changed surfaces: Verifier-kit plan reaches revision 4, with its two done bars separated; T294 arithmetic corrected and the report-adjudication plan revised; Builder-side handoff evidence: eleven records and a fifteen-finding matrix; Codex packs: the exported library becomes a fourth artifact kind; Mutation-sample depth: a stratified 35-case catch rate with its interval.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction, surfaces; unchanged: none; reused: none; evidence: reconciliation record (123 changed REQ). Prior spec d2d55002 → current 40a0bae3.

- **Scoping advice:** typecheck then Pattern Buffer sub-workflows for the changed surfaces; dependency reinstall and typecheck only; re-index generation data only, reusing prior extraction output; Pattern Buffer sub-workflows for the changed tools, resources, or prompts

| REQ | Disposition | Evidence |
|---|---|---|
| REQ-001 | implemented | bucket C (cited, exercised) |
| REQ-002a1 | implemented | bucket C (cited, exercised) |
| REQ-002a2 | implemented | bucket C (cited, exercised) |
| REQ-002b1 | implemented | bucket C (cited, exercised) |
| REQ-002c1 | implemented | bucket C (cited, exercised) |
| REQ-004 | implemented | bucket C (cited, exercised) |
| REQ-022a | implemented | bucket C (cited, exercised) |
| REQ-024a | implemented | bucket C (cited, exercised) |
| REQ-025c | implemented | bucket C (cited, exercised) |
| REQ-030 | implemented | bucket C (cited, exercised) |
| REQ-032c | implemented | bucket C (cited, exercised) |
| REQ-041a | implemented | bucket C (cited, exercised) |
| REQ-043f | implemented | bucket C (cited, exercised) |
| REQ-050a | implemented | bucket C (cited, exercised) |
| REQ-050c | implemented | bucket C (cited, exercised) |
| REQ-052 | implemented | bucket C (cited, exercised) |
| REQ-055 | implemented | bucket C (cited, exercised) |
| REQ-055a | implemented | bucket C (cited, exercised) |
| REQ-057b | implemented | bucket C (cited, exercised) |
| REQ-065f | implemented | bucket C (cited, exercised) |
| REQ-066b | implemented | bucket C (cited, exercised) |
| REQ-071b | implemented | bucket C (cited, exercised) |
| REQ-072c1 | implemented | bucket C (cited, exercised) |
| REQ-075j | implemented | bucket C (cited, exercised) |
| REQ-078c2 | implemented | bucket C (cited, exercised) |
| REQ-082a | implemented | bucket C (cited, exercised) |
| REQ-082b | implemented | bucket C (cited, exercised) |
| REQ-082c | implemented | bucket C (cited, exercised) |
| REQ-088a | implemented | bucket C (cited, exercised) |
| REQ-088c | implemented | bucket C (cited, exercised) |
| REQ-088d | implemented | bucket C (cited, exercised) |
| REQ-095a | implemented | bucket C (cited, exercised) |
| REQ-095b | implemented | bucket C (cited, exercised) |
| REQ-096d1 | implemented | bucket C (cited, exercised) |
| REQ-109c2 | implemented | bucket C (cited, exercised) |
| REQ-109d | implemented | bucket C (cited, exercised) |
| REQ-124a | implemented | bucket C (cited, exercised) |
| REQ-124b | implemented | bucket C (cited, exercised) |
| REQ-138b | implemented | bucket C (cited, exercised) |
| REQ-139 | implemented | bucket C (cited, exercised) |
| REQ-175a | implemented | bucket C (cited, exercised) |
| REQ-175b | implemented | bucket C (cited, exercised) |
| REQ-179c | implemented | bucket C (cited, exercised) |
| REQ-180c | implemented | bucket E with exercised tests on record |
| REQ-196a | implemented | bucket C (cited, exercised) |
| REQ-196c | implemented | bucket C (cited, exercised) |
| REQ-196d | implemented | bucket C (cited, exercised) |
| REQ-197a | implemented | bucket C (cited, exercised) |
| REQ-197b | implemented | bucket C (cited, exercised) |
| REQ-197c | implemented | bucket C (cited, exercised) |
| REQ-200 | implemented | bucket C (cited, exercised) |
| REQ-210c | implemented | bucket E with exercised tests on record |
| REQ-210d | implemented | bucket E with exercised tests on record |
| REQ-221b | implemented | bucket C (cited, exercised) |
| REQ-232a | implemented | bucket C (cited, exercised) |
| REQ-234e | implemented | bucket C (cited, exercised) |
| REQ-240a | implemented | bucket C (cited, exercised) |
| REQ-240b | implemented | bucket C (cited, exercised) |
| REQ-246b1 | implemented | bucket C (cited, exercised) |
| REQ-256a | implemented | bucket C (cited, exercised) |
| REQ-283b | implemented | bucket C (cited, exercised) |
| REQ-284b | implemented | bucket C (cited, exercised) |
| REQ-284d | implemented | bucket C (cited, exercised) |
| REQ-284f | implemented | bucket C (cited, exercised) |
| REQ-309b | implemented | bucket C (cited, exercised) |
| REQ-309c | implemented | bucket C (cited, exercised) |
| REQ-309d | implemented | bucket C (cited, exercised) |
| REQ-309e | implemented | bucket C (cited, exercised) |
| REQ-309f | implemented | bucket C (cited, exercised) |
| REQ-309g | implemented | bucket C (cited, exercised) |
| REQ-309h | implemented | bucket C (cited, exercised) |
| REQ-316a | implemented | bucket C (cited, exercised) |
| REQ-317a | implemented | bucket C (cited, exercised) |
| REQ-317b | implemented | bucket C (cited, exercised) |
| REQ-317c | implemented | bucket C (cited, exercised) |
| REQ-317d | implemented | bucket C (cited, exercised) |
| REQ-318a | implemented | bucket C (cited, exercised) |
| REQ-319d | implemented | bucket C (cited, exercised) |
| REQ-320c | implemented | bucket C (cited, exercised) |
| REQ-321o | implemented | bucket C (cited, exercised) |
| REQ-325c | implemented | bucket C (cited, exercised) |
| REQ-326d | implemented | bucket C (cited, exercised) |
| REQ-327a | implemented | bucket C (cited, exercised) |
| REQ-330a | implemented | bucket C (cited, exercised) |
| REQ-334a | implemented | bucket C (cited, exercised) |
| REQ-334b | implemented | bucket C (cited, exercised) |
| REQ-334c | implemented | bucket C (cited, exercised) |
| REQ-336a | implemented | bucket C (cited, exercised) |
| REQ-366b | implemented | bucket C (cited, exercised) |
| REQ-367b1 | implemented | bucket C (cited, exercised) |
| REQ-367b2 | implemented | bucket C (cited, exercised) |
| REQ-369a | implemented | bucket E with exercised tests on record |
| REQ-370a | implemented | bucket E with exercised tests on record |
| REQ-385a | implemented | bucket C (cited, exercised) |
| REQ-387b | implemented | bucket C (cited, exercised) |
| REQ-393 | implemented | bucket C (cited, exercised) |
| REQ-394a | implemented | bucket E with exercised tests on record |
| REQ-398 | implemented | bucket E with exercised tests on record |
| REQ-403a | implemented | bucket C (cited, exercised) |
| REQ-403b | implemented | bucket C (cited, exercised) |
| REQ-419 | implemented | bucket E with exercised tests on record |
| REQ-442 | implemented | bucket C (cited, exercised) |
| REQ-447 | implemented | bucket C (cited, exercised) |
| REQ-448 | implemented | bucket C (cited, exercised) |
| REQ-451 | implemented | bucket E with exercised tests on record |
| REQ-451a | implemented | bucket E with exercised tests on record |
| REQ-463 | implemented | bucket C (cited, exercised) |
| REQ-548a | implemented | bucket C (cited, exercised) |
| REQ-548c | implemented | bucket C (cited, exercised) |
| REQ-598a | implemented | bucket C (cited, exercised) |
| REQ-611 | implemented | bucket C (cited, exercised) |
| REQ-612 | implemented | bucket C (cited, exercised) |
| REQ-620 | implemented | bucket C (cited, exercised) |
| REQ-621 | implemented | bucket C (cited, exercised) |
| REQ-631 | implemented | bucket C (cited, exercised) |
| REQ-644 | implemented | bucket C (cited, exercised) |
| REQ-653 | implemented | bucket C (cited, exercised) |
| REQ-654 | implemented | bucket C (cited, exercised) |
| REQ-655 | implemented | bucket C (cited, exercised) |
| REQ-656 | implemented | bucket C (cited, exercised) |
| REQ-658 | implemented | bucket E with exercised tests on record |
| REQ-659 | implemented | bucket C (cited, exercised) |
| REQ-660 | implemented | bucket C (cited, exercised) |

| Component | Prior | Current |
|---|---|---|
| source | `a1874d9f4947400d…` | `5838ab4c5f6f6803…` |
| config | `c346ef171e7e685a…` | `c94cd544834a0594…` |
| lockfile | `c2a3bce5cb10cf8f…` | `bbfe070457f4c31b…` |
| extraction | `2654c3f6bee4135f…` | `620042ec6eaad553…` |
| surfaces | `efde11a296fb8ad9…` | `6e22b1524cc99fa3…` |
- **Verification:** Gates: fast check suite passed; server harness suite ran; spec SHA 40a0bae36952a73b4a9cb4c8f7736bd929ab7db6ed15492afdc4c8886a104174; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:40a0bae36952a73b4a9cb4c8f7736bd929ab7db6ed15492afdc4c8886a104174 -->

### Holonovel Spec Update — 2026-11-08 (Holosuite evidence anchor repoint)

- **Delta class:** minor. Changed surfaces: Holosuite evidence anchor repoint; Server coherence remediation; Self-service update path for packaged installs; Faction clocks: real mechanism, descriptive Survivor race; Torre knowledge depth: three player-facing pages.
- **Fingerprint delta:** partial — changed: source, surfaces; unchanged: config, lockfile, extraction; reused: config, lockfile, extraction; update invoked: no, deferred. Prior spec 5537153c → current d2d55002.
- **Verification:** Gates: full check suite passed; server harness suite ran; spec SHA d2d550023f9af8a7738808c7d12334b5ea51328621e273cbc8cd5097e9418672; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:d2d550023f9af8a7738808c7d12334b5ea51328621e273cbc8cd5097e9418672 -->

### Holonovel Spec Update — 2026-11-08 (Faction clocks: real mechanism, descriptive Survivor race)

- **Delta class:** minor. Changed surfaces: Faction clocks: real mechanism, descriptive Survivor race; Torre knowledge depth: three player-facing pages; Roadmap clearance: Torre polish and NPC identity in play; Novel-tier identity for entities and NPCs; Torre Nosferatu content: cast, memory, and item texture.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction, surfaces; unchanged: none; reused: none; update invoked: no. Prior spec 6f16945a → current 5537153c.
- **Verification:** npm run build-order (assemble + HOLONOVEL_IMPL_STRICT=1) → OK; npm run check → PASS; HOLONOVEL_IMPL_STRICT=1 npm run validate → 0 errors; npm run test:all → 54/54; npm run test:package-smoke → 10/10
- **Update-deferred:** holonovel 2026-11-08 — in-session §6.7 rebuild executed and verified for revisions 6f16945a→86bb068c (test:all 54/54, package smoke 10/10, full check PASS, strict validate 0 errors); the baseline advances only on this evidence, and deploy verification remains the publication step (REQ-418).

<!-- @spec-update:5537153c730a376b559f284e54570ecad5fc8fbbbe10523fd00d6c849d273d10 -->

### Holonovel Spec Update — 2026-11-07 (Refresh Holosuite predicate anchors)

- **Delta class:** patch. Changed surfaces: Refresh Holosuite predicate anchors; Materialize lore visibility (REQ-083d–REQ-083f); Retire the legacy publication engine; Adventure-module `@npc`/`@lore` annotations materialize; Adventure-module hazard annotations materialize on load.
- **Fingerprint delta:** full — changed: source, config, lockfile, surfaces; unchanged: extraction; reused: extraction; update invoked: no. Prior spec 1fa7bd6b → current 6f16945a.
- **Verification:** Gates: full check suite passed; server harness suite ran; spec SHA 6f16945a25290e479cc9cb90706bb2bc8cb3f885ad2f1ea6982e442132614b03; deploy verification is the deploy stage (REQ-418).

<!-- @spec-update:6f16945a25290e479cc9cb90706bb2bc8cb3f885ad2f1ea6982e442132614b03 -->

### Holonovel Spec Update — 2026-10-31 (Test fix: spec-delta self-test derives its base ref)

- **Delta class:** major. Changed surfaces: Test fix: spec-delta self-test derives its base ref; Script review remediation: gate integrity, update safety, harness robustness; Code-review remediation: hazard draw, adapter events, artifact admission; Spec review remediation: hazard model, REQ atomicity, vocabulary; Torre Nosferatu hazard, match, wax, and alliance balance.
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction, surfaces; unchanged: none; reused: none; update invoked: no, deferred. Prior spec ef12f8d0 → current 1fa7bd6b.
- **Verification:** Gates: fast check suite passed; server harness suite ran; spec SHA 1fa7bd6b297888d241ba91366756d6696629bd4028fcdd3664368652ec409a89; deploy verification is step 9b (REQ-418).

<!-- @spec-update:1fa7bd6b297888d241ba91366756d6696629bd4028fcdd3664368652ec409a89 -->

### Holonovel Spec Update — 2026-10-26 (Packaging and distribution integrity)

- **Delta class:** minor. Changed surfaces: Packaging and distribution integrity; Rebuild verification: Holosuite predicate anchors; TDQS coherence remediation; Server dependency security refresh; Fingerprint-delta record and publication update evidence.
- **Verification:** npm run assemble → OK; npm run check:fast → PASS; npm run check → PASS; HOLONOVEL_IMPL_STRICT=1 npm run validate → 0 errors; npm run test:all → 50/50 (including all five Holosuite tiers); npm run test:package-smoke → 10/10
- **Fingerprint delta:** full — changed: source, config, lockfile, extraction, surfaces; unchanged: none; reused: none; update invoked: no, deferred. Prior spec baf320bf → current ef12f8d0.
- **User-data reconciliation:** packages — no installed ruleset package in the deployed state directory, so none required rebuild; persisted artifacts — current, no stale artifacts under the legacy `.holonovel-state` directory (REQ-556).
- **Update-deferred:** holonovel 2026-10-26 — in-session §6.7 rebuild executed and verified (test:all 50/50, package smoke 10/10, full check PASS); the baseline is advanced only after this evidence, and deploy verification remains the publication step (REQ-418).

<!-- @spec-update:ef12f8d0becbed018273eb4f26204057b0a33da3f2d3323a7f516e631927fd8e -->

### Holonovel Spec Update — 2026-10-25 (Rebuild verification: Holosuite predicate anchors)

- **Delta class:** minor. Changed surfaces: Rebuild verification: Holosuite predicate anchors; TDQS coherence remediation; Server dependency security refresh; Fingerprint-delta record and publication update evidence; Push-pipeline hardening: staging integrity and publication evidence.
- **Fingerprint delta:** full — changed: source, config, lockfile, surfaces; unchanged: extraction; reused: extraction; update invoked: no, deferred. Prior spec ebb7c4d6 → current baf320bf.
- **Verification:** Gates: full check suite passed; server harness suite ran; spec SHA baf320bfca3da28aa96460052bbc77f5a02a72ba89d7de738360a9324ccd3b4f; deploy verification is step 9b (REQ-418).

<!-- @spec-update:baf320bfca3da28aa96460052bbc77f5a02a72ba89d7de738360a9324ccd3b4f -->

### Holonovel Spec Update — 2026-10-25 (Fingerprint-delta record and publication update evidence)

- **Delta class:** minor. Changed surfaces: Fingerprint-delta record and publication update evidence; Push-pipeline hardening: staging integrity and publication evidence; README license section and wiki-link relocation; Two-week review remediation: state integrity, badge safety, and surface defaults; Torre Nosferatu wax economy (start at 30, refill by finding wax).
- **Fingerprint delta:** none — changed: none; unchanged: source, config, lockfile, extraction, surfaces; reused: source, config, lockfile, extraction, surfaces; update invoked: no, deferred. Prior spec f4bc3d04 → current ebb7c4d6.
- **Verification:** Gates: full check suite passed; server harness suite ran; spec SHA ebb7c4d69cb950be3e03eb1c89a202c7223956844926034423d0ddb2aa8b5fac; deploy verification is step 9b (REQ-418).

<!-- @spec-update:ebb7c4d69cb950be3e03eb1c89a202c7223956844926034423d0ddb2aa8b5fac -->

### Holonovel Spec Update — 2026-10-25 (Push-pipeline hardening: staging integrity and publication evidence)

- **Delta class:** minor. Changed surfaces: Push-pipeline hardening: staging integrity and publication evidence; README license section and wiki-link relocation; Two-week review remediation: state integrity, badge safety, and surface defaults; Torre Nosferatu wax economy (start at 30, refill by finding wax).
- **Verification:** Gates: fast check suite passed; server harness suite ran; spec SHA f4bc3d04d34a9629b7d13d5e56194a044e5eb51ccb8c6ec66a3cb612f0697e69; deploy verification is step 9b (REQ-418).

<!-- @spec-update:f4bc3d04d34a9629b7d13d5e56194a044e5eb51ccb8c6ec66a3cb612f0697e69 -->

### Holonovel Spec Update — 2026-10-25 (Two-week review remediation: state integrity, badge safety, and surface defaults)

- **Delta class:** minor. Changed surfaces: Two-week review remediation: state integrity, badge safety, and surface defaults; Torre Nosferatu wax economy (start at 30, refill by finding wax); Holosuite anchor refresh and Torre Nosferatu difficulty clock; Response-lean enumeration, retired-alias schema cleanup, call-cost baseline; Character-roleplay learnings: social cast, NPC identity, cards.
- **Verification:** `npm run build-order` complete (assemble → full `check` → propagate → version sync), 0 errors / 226 proofreading warnings; `npm run check:fast` PASS (28/28); targeted harnesses pass — persistence 36/36, memory-recall 6/6, perception 12/12, supplementary 4/4, security 9/9, competitive-gaps 27/27, starter-novel 8/8, tool-definitions 16/16; contract and data-format fingerprints advanced with the spec hash.

<!-- @spec-update:a7db4190a0bab8785092c63f7434ce535c119f22c9def10bee07349376c1319f -->

### Holonovel Spec Update — 2026-10-22 (TDQS description pass: parameter semantics, mutation disclosure, and undo fixes)

- **Delta class:** minor. Changed surfaces: TDQS description pass: parameter semantics, mutation disclosure, and undo fixes; Scoped tool listing, host-scoped TDQS coherence, and health caching; Ruleset emitters are deterministic; one `update` command reconciles packages and user data; README aligned with the journey-first wiki; M8ven badge removed; World-model provider document is generated from the host schema.
- **Verification:** _Historical entry: the verification line was not recorded at publication._

<!-- @spec-update:6b361b0af476768917b567f8e827f81707502e8565439192455d7bc649fdd7be -->

### Holonovel Spec Update — 2026-10-22 (World-model provider document is generated from the host schema)

- **Delta class:** minor. Changed surfaces: World-model provider document is generated from the host schema; Stale-surface reconciliation: §10 coverage, vendor parity, and register hygiene; Pipeline assumptions check: single gate manifest and publish hardening; Close the intent/selection gaps: converted-table and performance gates, routing baseline; Intent as a build input; selection as a measured outcome.
- **Verification:** `npm run build-order` complete (assemble → full `check` → propagate → version sync), 0 errors; holonovel `test:all` passed; `npm run validate:fast -- --impl-audit=strict` → 0 errors / 0 warnings, buckets A0/B0/C415/E124, coverage register current; contract fingerprints unchanged (package `2bef778b…`, data `fc35429b…`); spec SHA `f984bab9…`.

<!-- @spec-update:f984bab95b31d5a8ab9578b356039cf2e9ef3034b55b5453f73c6d82c1c60d8b -->

### Holonovel Spec Update — 2026-10-21 (Retire REQ-581 aliases; register package prompts at runtime)

- **Delta class:** minor. Changed surfaces: Retire REQ-581 aliases; register package prompts at runtime; Tool surface re-baseline, profile redesign, TDQS 5/5; Surface consolidation and compatibility accounting; Tool Surface coverage evidence; Tool Surface Contract.
- **Verification:** `npm run assemble` ok (SHA 60fb9a5e…); `npm run build-order` complete — 0 errors, 192 proofreading warnings; package_format `aeb9d423…`, data_format `fc35429b…`; `npm run check:fast` PASS; `npm run check` 0 errors; holonovel `test:all` 44/44; version 2026.10.21; coverage register current.

<!-- @spec-update:1ea4087550a373e6f0cb0cc492c8952223d419a07d74bb2dcaadd271cf90059b -->

### Holonovel Spec Update — 2026-10-20 (Surface consolidation and compatibility accounting)

- **Delta class:** minor. Changed surfaces: Surface consolidation and compatibility accounting; Tool Surface coverage evidence; Tool Surface Contract; Ruleset hydration contract reconciled with host-level serving; Bundled starter Novel (Torre Nosferatu).
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:dadd4c3fab52d0e4e962a4fcfdca37ec30d31f546ebdbcc9dce225c243f63285 -->

### Holonovel Spec Update — 2026-10-12 (Ruleset hydration contract reconciled with host-level serving)

- **Delta class:** minor. Changed surfaces: Ruleset hydration contract reconciled with host-level serving; Bundled starter Novel (Torre Nosferatu); Novel authoring walkthrough; session-zero completion writer.
- **Verification:** `npm run assemble` ok (SHA e400b551…); `npm run build-order` complete — 0 errors, 177 proofreading warnings; package_format advanced `f15555cfbad8…` → `739700a9f9d7…` (REQ-420); `npm run check:fast` PASS (exit 0); `test:output-contracts` 273/0 (was 267/5); `test:ruleset-nonovel` 9/9 (T651d confidence without hydration); `npm run test:all` 42/42; coverage register current.

<!-- @spec-update:e400b551e0adbc5668407b00b2d9b81a7f73481eb69f3b3ea7a2c4524c5aafcb -->

### Holonovel Spec Update — 2026-10-12 (Bundled starter Novel Torre Nosferatu)

- **Delta class:** minor. Changed surfaces: new REQ-565 (bundled starter Novel — seed-if-absent, tombstone, opt-out, never-fatal) and REQ-566 (build-emitted artifact + freshness gate + `spec_health` provenance) in §5.9; §7.6 `TTRPG_STARTER_NOVEL`; build tool `build-starter-novel`; gate `check-starter-freshness`; harness `test-starter-novel` (T658/T659); committed `holonovel/content/`.
- **Verification:** `npm run assemble` ok (SHA f9e1e971…); `npm run build-order` complete — 0 errors, 177 proofreading warnings; contract fingerprints regenerated (data_format `2ab5d73107f7…`, package_format `f15555cfbad8…`); `npm run check` 0 errors; `npm run check:fast` PASS (exit 0); `npx tsc --noEmit` (holonovel) 0 errors; `test:starter-novel` 6/6; `check-starter-freshness` PASS; `npm pack --dry-run` ships `content/torre-nosferatu.json`; `validate:sdd --impl-audit=strict` PASS (A=0, E=121).

<!-- @spec-update:f9e1e9718e8e4a73dfa0d8d4ff887fac39f8936587e667e7e2d6ba77497d6294 -->

### Holonovel Spec Update — 2026-10-09 (Security model doc; close competitor-learned P3 findings)

- **Delta class:** patch. Changed surfaces: Security model doc; close competitor-learned P3 findings; Build runbook package gates; de-OCR breadth; push-authorization guardrail; Ruleset package gates: model contract, replay, determinism, content boundary; Ruleset content access is host-level; Robotech package defects fixed; build-order regenerates generated artifacts before the check gate.
- **Verification:** `npm run build-order` complete (assemble; contract fingerprints unchanged — package_format `8ad3508a…`, data_format `5ebb0945…`); `npm run check` → 0 errors / 168 warnings; `npm run refresh-properties` → 0 errors; pending-update fingerprint gate PASS; implementation-coverage strict gate (`validate:sdd -- --impl-audit=strict`) PASS (A=0, E=119); patch delta with unchanged contract fingerprint → §6.7 G0-only (harness suite skipped).

<!-- @spec-update:e314c4f6a40b3fae30adade3ce25fbf581e35f59e570dee97574b7209357608a -->

### Holonovel Spec Update — 2026-10-05 (Ruleset package gates, replay, determinism, Convert boundary)

- **Delta class:** minor. New REQs: REQ-559 (package model contract — `scripts/check-ruleset-model.ts`), REQ-560 (Build-time package replay — `test:ruleset-nonovel` T653), REQ-561 (deterministic package emission — `emitPackage`/T654), REQ-562 (Convert front-matter exclusion — `scripts/lib/front-matter.ts`/T655). New gates wired into `check`/`check:fast`: `check-ruleset-model`, `check-reference-server-cleanliness`, `test:ruleset-gates` (+ `test:ruleset-nonovel`). No PACKAGE_FORMAT/DATA_FORMAT change (placed in the safe §5.2/§5.18 sections).
- **Validator fix:** `checkDirectEvidenceForNewReqs` accepts a new REQ's cited check ID in a test-name prefix, removing the write-register-first artifact.
- **Governance:** reference-server vs deploy-target content boundary recorded above; `check-reference-server-cleanliness` enforces it.
- **Skill:** `build-review` now requires emitting its contract before the first edit.
- **Verification:** `npm run assemble` ok; `validate` 0 errors; `build-order` complete; `check:fast` PASS; `tsc --noEmit` clean; `test:ruleset-gates` 6/6; `test:ruleset-nonovel` 9/9 (T651+T653).
- **Deployed:** Robotech rebuilt with the de-OCR pass and degenerate-table pruning (`content_hash b9b001af…`); passes `check-ruleset-model` and `check-ruleset-package`.

### Holonovel Spec Update — 2026-10-05 (Ruleset content access is host-level)

- **Delta class:** minor. Changed surfaces: new REQ-558 (§5.18 Workflow Entry Points — four sub-parts) makes ruleset content host-level: installed packages serve their derived tools with no active Novel, hydrating lazily; `manage_ruleset (action: search|roll)` accept `slug`. Host changes: `gatedRulesetTool` lazy hydration; `info` handler explicit resolution + `[NOT_FOUND]`; lookup/table name+alias resolution; `defaultDice` tool-schema field; `spec_health` confidence aggregated over installed packages; `applyHardGates` negates mutation verbs. No package-format change (§5.18 is excluded from the PACKAGE_FORMAT section set), so no package rebuild was forced.
- **Deployed Robotech package (deployed-server side):** the Robotech extractor/build in the deployed content pipeline emits `info.core_mechanic`, canonical names/aliases, named tables, O.C.C. skill mentions, and a front-matter/colophon heading filter; `roll_skill_check` declares `defaultDice: 1d100`. The rebuilt package was installed into the deployed server only. The REQ-558 harness (`test-ruleset-nonovel.ts`) uses a self-contained synthetic fixture, so no Robotech content or build tooling lives in this reference-server tree.
- **Root cause recorded:** Convert/Build run outside the host gates; recommend a `check-ruleset-model` gate, a Convert front-matter-stripping contract, a Build-time tool replay, and a byte-identical rebuild check. See CHANGELOG 2026-10-05.
- **Verification:** `npm run assemble` ok (SHA d1dbac52…); `validate -- --write-register` and `validate` 0 errors; `npm run build-order` complete (0 errors); `npm run check:fast` PASS; `npx tsc --noEmit` (holonovel) 0 errors; `test:ruleset-nonovel` 7/7; `check-ruleset-package` 12/12 conformant.

### Tool-Definition Authoring Standard — 2026-09-26

- Adopted the Tool Definition Authoring Standard (Appendix T.2) and REQ-024c. Parameter guidance is schema-owned; descriptions carry only additive semantics (cross-parameter interactions, ranges, formats) and SHALL NOT enumerate per-action parameters. This resolves the REQ-392 ↔ REQ-450 conflict: the prior "Parameters by action" prose duplicated the per-property schema descriptions and, per the Glama TDQS rubric, earned no Parameter-Semantics credit while costing Conciseness.
- Recorded description budget 800 bytes (REQ-024c); the longest host description is 726 bytes after the schema-restating tails were removed. Raised 800 → 900 → 1000 bytes on 2026-09-28 to carry per-tool reversibility disclosure (REQ-450), handler-verified cross-parameter interaction clauses, and cross-cluster disambiguation; the longest host description is now 957 bytes.
- T536 re-scoped to assert no schema-restating parameter enumeration; T642 added (`test-tool-definitions.ts`) for the description budget, title length, and documented output-schema fields. The shared output schema now documents its `status` and `text` fields (REQ-548b).
- Identity URLs reconciled to the canonical `git.gay/flukeatzerocool/Holonovel` in `specRepoUrl()` and the build fingerprint default.
- M8ven reputation cap recorded: the live grade (B 89/100) is capped by adoption, not code — "grades remain capped until the project builds reputation through adoption" (0 stars, 0 forks, 2 contributors). Code findings were clean; no code change lifts the cap. Binding levers are stars/forks/contributors, readable registries, and publisher verification.

### Lean-narrator integration — 2026-09-26

- REQ-114c tool-selection coverage: threshold recorded at 0.90; every registered action carries at least one selecting intent. Finding: none below threshold.
- REQ-551 extraction structural verification: disposition — anchor resolution, per-entry source anchors, cross-reference closure, and excluded-table registration checks run in `check-ruleset-model` at package handoff and before installation; report-only baseline recorded, blocking on failure.
- REQ-551a extractor divergence flags: disposition — per-entry divergence recorded with both source anchors; the builder's value stands until a disposition is recorded.
- REQ-548b protocol: pinned MCP protocol version advanced to a version supporting `outputSchema`; structured results mirror the text envelope (REQ-548a).
- REQ-388 config classification: `TTRPG_GUIDANCE_PROFILE` is Behavioral (couples per P58); default `full`. No new tools; tool budget unchanged.
- Tool-surface consolidation (34 tools) deferred: the surface already satisfies REQ-429's recorded budget; the routing benefit ships via REQ-067d / REQ-114c, and merging tools would churn the §5 tool corpus, the REQ-429 budget, and this gate-classification table. Revisit when a demonstrated routing failure survives the discovery changes. **Resolved 2026-09-28:** the published Glama TDQS coherence report named the index/graph cluster as a disambiguation overlap; the two derived, non-persisted read-only surfaces were merged into `manage_knowledge` (budget 34 → 33). The one-tool-per-persisted-entity-type discipline (REQ-429) is unchanged.

### Tool-definition enforcement — 2026-09-28

- Adopted the Tool Definition Authoring Standard enforcement layer (REQ-024c, REQ-450, REQ-429). New gates, all wired into `check:fast`, `check`, and `.githooks/pre-commit`: `check-tool-definitions-sync` (freshness of the committed `holonovel/tool-definitions.json` snapshot, regenerated by `build-order`), `tool-definitions-lint` (static three-clause, non-tautology, sibling-reference, verb_noun naming, description budget, output-field checks), and `tool-citation-check` (every `tool (action: ...)` citation in the assembled spec resolves to a registered tool and action — the index/graph merge drift class).
- W1/W2: corrected the inaccurate blanket "list/get actions are read-only" clause (17 tools), added per-tool reversibility disclosure ("Revert the most recent mutation with manage_history (action: undo)"), and cross-cluster disambiguation for the epistemic surfaces (lore, belief, perception, corpus, causal). Description budget raised 800 → 900 bytes to carry the additive semantics; longest host description is now 866 bytes.
- W3: merged the derived `manage_index` and `manage_graph` tools into `manage_knowledge` (action: index_*/graph_*; budget 34 → 33); the two are derived, non-persisted, read-only surfaces, so REQ-429's one-tool-per-persisted-entity-type rule is unchanged.
- W5c heuristic dry run (report-only, `scripts/tool-definitions-heuristics.ts`): 12 behavioral-disclosure candidates and 1 near-duplicate pair (`manage_countdown ~ manage_faction`, Jaccard 0.54). Assessed: the near-duplicate pair is shared boilerplate with distinct purposes (false positive); the disclosure candidates are a mix of true gaps and derived/roll tools that need no reversal. Neither class is promoted to a gate — both remain report-only until a precise predicate is found.
- W6 (W1 continuation): disclosure completed for the remaining action tools, and the disclosure class promoted to a deterministic gate. The vocabulary is recorded here: persistence (`persist`/`audit`/`record`) and reversibility (`revert`/`undo`/`reversib`/`permanent`/`append-only`/`idempotent`/`derived`). `tool-definitions-lint` now fails an action-bearing tool whose description omits either token class; the corpus passes (0 gaps). Handler-verified cross-parameter interaction clauses were added to 25 of 31 action tools (e.g. `manage_world` `location_type` only with `location`; `resolve_ironsworn` `burn` replaces the action die and ignores `adds`; `manage_session` `supersede`; `manage_novel` `import` `mode`/`strict`). Parameter Semantics remains report-only at 25/31 coverage: a parameter-name predicate false-positives on the required alias clause, so no precise gate exists. Description budget 900 → 1000 bytes; longest host description 957 bytes.
- Verification: `npm run check:fast` → 0 errors / 18 warnings (PASS); `npm run build-order` → 0 errors / 159 warnings, fingerprint propagated; `npx tsc --noEmit` (`holonovel`) → 0 errors; server harness suite `test:all` → 36/36 (tool-definitions 9/9 at 33 tools; index 6/6; graph 5/5; help 7/7; briefing 7/7; security 7/7; lean-narrator 10/10; output-contracts 237/237); `check-tool-definitions-sync`, `tool-definitions-lint`, `tool-citation-check` → PASS. W6 re-verified: `tool-definitions-lint` 0 violations at 1000 B, disclosure gaps 0, parameter-semantics coverage 25/31, near-duplicates 0.

### Holonovel Spec Update — 2026-10-05 (Partial-update semantics across content tools)

- **Delta class:** minor. Changed surfaces: `manage_character` gained an `update` action (stats shallow-merge, inventory replace, in-place narrative patch); `manage_codex (action: set)` gained `merge`; `manage_countdown`/`manage_note`/`manage_scene`/`manage_lore` `set` now preserve omitted fields; `manage_relationship (action: set)` upserts by entity pair; `manage_faction (action: update)` no longer writes a stray `action` field; `manage_vow (action: set)` and `manage_synthesis (action: player_add)` edit in place; `materializeCodexEntry` character re-import merges `stats`/`voice_examples`/`conditions`. REQs 077c, 321b, 073c1, 242a, 076b1, 236a, 289a, 261b updated. DATA_FORMAT advanced.
- **Verification:** `npm run assemble` ok (SHA c6f74fc5…); `npm run validate -- --write-register` and `validate:sdd` 0 errors / 160 warnings; `npm run check:fast` → PASS; `npx tsc --noEmit` (`holonovel`) → 0 errors; server harness suite `test:all` → 41/41 (output-contracts 266/266); `check-tool-definitions-sync`, `tool-definitions-lint` → PASS; contract fingerprints regenerated (data_format 7e04ae7b… → d8c8a4a6…).

<!-- @spec-update:c6f74fc58b93c4ab764f60aa9fc0acf85b6ef8b61b2207e9b1679ff318dfd7dc -->

### Holonovel Spec Update — 2026-10-05 (Codex persistence clarity: server-level description, partial-update safety, visibility reconciliation)

- **Delta class:** minor. Changed surfaces: REQ-321b reconciled the codex visibility enum to `library`/`shared`/`private` and the payload parameter to `content`, and codified content-preserving upsert; REQ-321m1 added the codex-first default when no Novel is active; the `manage_codex` tool description now states server-level persistence to `.holonovel-state/codex.json` and the active-Novel preconditions; the `set` handler preserves `content`/`kind`/`name` on omit; T366 extended with codex-first, partial-update, and `private`-visibility assertions. DATA_FORMAT advanced.
- **Verification:** `npm run assemble` ok (SHA 3adb6be8…); `npm run validate -- --write-register` and `npm run validate:sdd` 0 errors / 159 warnings; `npm run check:fast` → PASS (0 errors / 0 warnings); `npx tsc --noEmit` (`holonovel`) → 0 errors; server harness suite `test:all` → 41/41 (output-contracts 259/259); `check-tool-definitions-sync`, `tool-definitions-lint` → PASS (manage_codex description 842 B < 1000 B budget); contract fingerprints regenerated (data_format 25cd36c4… → 7e04ae7b…).

<!-- @spec-update:3adb6be8ddeb3ef6c332a24160c7eb156381fac7a3e08581ff5c80507acbd095 -->

### Holonovel Spec Update — 2026-10-03 (Convert/Build hardening, supplement overlay, and mechanical reliability)

- **Delta class:** minor. Changed surfaces: Convert/Build hardening, supplement overlay, and mechanical reliability; Update job updates all user data on a deployed instance; Script audit, consolidation, and standards hardening; Script quality gate, role-tag enforcement, and REQ-278 phase-map hash; Holosuite III (Understudies + method audit) and Pattern Buffer follow-on port.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:4b1d3479f3f0cd12897621447f844ae2d6694c1fcc8f83fc0358276e7d889e0a -->

### Holonovel Spec Update — 2026-10-02 (Update job reconciles all user data on a deployed instance REQ-556)

- **Delta class:** minor. Changed surfaces: §5.18 REQ-556 (Update-workflow user-data reconciliation), REQ-098 and REQ-424 amendments, the §6.7 reconciliation subsection, runbooks V.4/V.7/V.8, Appendix E/F (T649), and the coverage register; implementation — `scripts/migrate-user-data.ts` on-disk round-trip (REQ-065 defaults materialized, inert fields preserved) and `test-update-workflow.ts` T649 coverage. Contract fingerprints unchanged: §5.18 and §6.7 are not in the package-format or data-format section sets.
- **Verification:** `npm run assemble` → spec hash 5b59e12a…; `npm run check:fast` → 0 errors / 0 warnings (PASS); `npm run check` → exit 0; `npx tsc --noEmit` (root + holonovel) → 0 errors; `holonovel/scripts/test-update-workflow.ts` → 8/8 (T84b, T649); coverage register regenerated — A=0, E=114.

<!-- @spec-update:5b59e12a318ad101ccc9555eafae37672d0b7c87edf2c41a46e5841c49ca8e56 -->

### Holonovel Spec Update — 2026-09-30 (Review remediation: Player parser contract, derived-stat order, tracking)

- **Delta class:** minor. Changed surfaces: Review remediation: Player parser contract, derived-stat order, tracking; SWSE author-from-scratch harness and restart-safe entity ids.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:2f5a31227f7dbb9bd73ffe35667c01ae0299a75ce810f5b00280d878e86f4426 -->

### Holonovel Spec Update — 2026-09-30 (SWSE author-from-scratch harness and restart-safe entity ids)

- **Delta class:** minor. Changed surfaces: SWSE author-from-scratch harness and restart-safe entity ids.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:1cf1f1c2ae7cb33d937aec4aa98cb497d854c188a003cbec9f4259c370ad571c -->

### Holonovel Spec Update — 2026-09-30 (SWSE author-from-scratch harness and restart-safe entity ids)

- **Delta class:** minor. Changed surfaces: SWSE author-from-scratch harness and restart-safe entity ids.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:ad6184465dd5165b1b1013816e957c871e76a6d18856a1e96152125006f7aef8 -->

### Holonovel Spec Update — 2026-09-30 (SWSE author-from-scratch harness and restart-safe entity ids)

- **Delta class:** minor. Changed surfaces: SWSE author-from-scratch harness and restart-safe entity ids.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:d0da1af54e68b4b5f18ac5382e04dc4a0655f1832abf8e52cd85e238dbf218f8 -->

### Holonovel Spec Update — 2026-09-30 (SWSE author-from-scratch harness and restart-safe entity ids)

- **Delta class:** minor. Changed surfaces: SWSE author-from-scratch harness and restart-safe entity ids; Persona/GM playtest matrix and mission-driven fixes; Parser/briefing fixes from simulated play; optional key binding (REQ-284f); Simulated-play harness promoted to the repo; player-parser divergence recorded; World-model persistence: exits/doorRefs survive reload; badge-correct player briefing.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:941cfe944c3b15c1f19f1667c4d4881d3ebe809c65497eefe16fc13923d56852 -->

### Holonovel Spec Update — 2026-09-29 (Parser/briefing fixes from simulated play; optional key binding REQ-284f)

- **Delta class:** minor. Changed surfaces: Parser/briefing fixes from simulated play; optional key binding (REQ-284f); Simulated-play harness promoted to the repo; player-parser divergence recorded; World-model persistence: exits/doorRefs survive reload; badge-correct player briefing; TDQS conformance: description fixes, derived-surface merge, enforcement layer; Roadmap closure: spec-delta body detection, parallel suite, `engines` floor.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:5ab426621ef27c6e27c9a49caf26ac22fbd562b8493934587bfc523a94d7fa3b -->

### Holonovel Spec Update — 2026-09-28 (Publish Server false failure, Node 24 alignment, workflow guard)

- **Delta class:** patch. Changed surfaces: Publish Server false failure, Node 24 alignment, workflow guard; MCP Registry publication: npm-race fix, self-heal, freshness check; migrate-user-data integrity: recompute `_checksum` on re-stamp; Push-pipeline review fixes and runtime efficiency; Push-pipeline hardening and shell-discipline enforcement.
- **Verification:** `npm run assemble` → spec SHA 0cfaa703…; `npm run validate:fast -- --write-register` → 0 errors / 18 warnings, coverage register current; `npm run check:fast` → exit 0 (PASS, new `check-workflows` included); `npm run typecheck` (root) and `npx tsc --noEmit` (`holonovel`) → 0 errors; `check-fingerprint-sync` → in sync; `check-workflows` guard dry-run → 7 violations on the pre-fix tree, 0 after; both workflow YAML parse under js-yaml.
- **Published `engines` floor (REQ-428):** following the operator's bump of the Glama admin build-spec image to Node 24 (2026-09-28), `holonovel/package.json` gains `engines.node: ">=24"` and the lockfile root entry is refreshed, so the floor no longer surfaces `EBADENGINE` on Glama's `npm ci`. Isolated `npm ci` under Node 24 → exit 0 (100 packages). The earlier withholding note (`### Holonovel Spec Update — 2026-09-02`, Node 20) is superseded.

<!-- @spec-update:0cfaa703dfac56443aa004aa1a80091f69a437c123db029eb5b5d6e988450e9e -->

### Holonovel Spec Update — 2026-09-27 (migrate-user-data integrity: recompute `_checksum` on re-stamp)

- **Delta class:** patch. Changed surfaces: migrate-user-data integrity: recompute `_checksum` on re-stamp; Push-pipeline review fixes and runtime efficiency; Push-pipeline hardening and shell-discipline enforcement; AAR recommendation remediation; Spec↔code conformance follow-up (F1–F5).
- **Verification:** `npm run assemble` → spec SHA 6478c241…; `npm run build-order` → 0 errors / 159 accepted warnings, contract fingerprints unchanged (package `ac3c57e8…`, data `1587832812e6…`); `npm run typecheck` (root + `holonovel`) → 0 errors; `cd holonovel && npm run test:fingerprints` → 8/8 (T502 extended case FAILS pre-fix, PASSES post-fix); `npm run validate:quick` → 0 errors; `check-guarded-rule-change` → PASS; `check-script-discipline`/`check-traceability`/`check-fingerprint-sync`/`check-registers:strict`/`check-markers` → 0 errors.

<!-- @spec-update:6478c2415f767fe7efb097ea89eddffe3dd750a39d20f90cc19020f593af0f8e -->

### Holonovel Spec Update — 2026-09-27 (Push-pipeline review fixes and runtime efficiency)

- **Delta class:** minor. Changed surfaces: Push-pipeline review fixes and runtime efficiency; Push-pipeline hardening and shell-discipline enforcement; AAR recommendation remediation; Spec↔code conformance follow-up (F1–F5); Guarded-rule-change gate.
- **Verification:** `npm run assemble` ok (SHA dadd4c3f…); `npm run build-order` complete — check 0 errors, 187 proofreading warnings; package_format `8991384c…`; `npm run check:fast` PASS (0 errors, 0 warnings); `npm run check` PASS (0 errors); holonovel `test:all` 44/44; `test:surface-guards` 12/12 (T675); coverage register current.

<!-- @spec-update:37feb37bf6329acd5896e80ddd068916ce566bf6d69bc50883a3cfc55ac9de40 -->

### Holonovel Spec Update — 2026-09-27 (Spec-review remediation: contract-clarity hardening, drift guards)

- **Delta class:** minor. Changed surfaces: Spec-review remediation: contract-clarity hardening, drift guards; README restructure, accuracy pass, word-budget gate; Roadmap action: general codex capture, §6.7 self-invocation, action-conflict gate; Determinism convention for freshness-gated artifacts; Review-loop follow-through automated (markers, record, registers, coverage).
- **Verification:** `npm run assemble && npm run check:fast` → exit 0 (23 warnings, report-only content scan); `npm run check` → exit 0; `npm run build-order` → fingerprint advance OK (package 5fcbdf6f→ac3c57e8, data 2d192a6a→29d4eda2); `npm run test:validators` → 27/27.

<!-- @spec-update:d0e620e92a3f6a8b24cd96fa0006a50cc0541f8c7d3e1338edd348f52bcb6b4a -->

### Holonovel Spec Update — 2026-09-26 (Review-loop follow-through automated markers, record, registers, coverage)

- **Delta class:** minor. Changed surfaces: Review-loop follow-through automated (markers, record, registers, coverage); Review-loop: predicate-citation rule for gate findings; Review-register closure: pipeline pending-gate flag; Tool-definition authoring standard and registry hygiene; Loop closure: Codex capture reconciliation and register hygiene.
- **Verification:** `npm run assemble` ok; `npm run build-order` ok (assemble → full `check` → propagate → version sync; contract fingerprints unchanged); `npm run check:fast` 0 errors (18 accepted warnings); `npm run typecheck` clean; validator self-tests 22/22; `check-markers` and the coverage-register freshness check pass. New gates: `spec-update-record --check` in push-pipeline step 5b; `check-registers` (report-only in `check:fast`, strict in `check`).

<!-- @spec-update:a542bcb8cd7059d8e2f77012d1b6c8dc6b109e60b03778eb389c03a525d29fb6 -->

### Holonovel Spec Update — 2026-09-26

- **Delta class:** minor. Changed surfaces: REQ-321f narrowed to the Codex provenance contract (per-kind capture parameters owned by REQ-321g and REQ-347a); Appendix O gained the structured-result field catalog (O.9) and the Codex adventure payload (O.10); Appendix M gained the spec-addition mechanical-consequences rule; the proofread register reconciled to 158 accepted warnings; the review register moved the Codex-capture conflict to `Resolved`, and ROADMAP.md now schedules general capture and defers §6.7 self-invocation.
- **Verification:** `npm run assemble` ok; `npm run validate:sdd` 0 errors / 158 accepted warnings; `npm run action-conflicts` no longer reports the `capture` candidate; fingerprint sync clean. The lean-narrator integration shipped in commits `23f96ec`/`9bff349` with `npm run test:all` 35/35 and `npm run check` 0 errors.

## Mutation-audit population and interval, 2026-11-18

The §8 catch rate published a number its own clause excluded: the clause promised "seeded mutants
that cause at least one lens to fail", while seven of the twelve counted cases (four contract
pairs, three harness invariants) never ran a lens. The audit now computes the population the
amended clause defines, and publishes its composition.

- **Decision — the population is the enumerated seeded set, stratified.** Each case binds one
  detection predicate and one clean control; the rate is the fraction whose predicate observes its
  injected fault. The four strata are published beside the aggregate (`lens`, `lane`, `invariant`,
  `contract`), and the aggregate may not be read as lens precision: the lens stratum is 5 of 35.
  Rejected: leaving §8's lens-only wording and excluding the non-lens cases, which caps the
  reportable sample at five and makes the roadmap's "useful confidence interval" unreachable.
- **Decision — every case carries its own fault and clean fixture.** The `TTRPG_MUTANT`
  environment selector is removed. A global selector made a correct control impossible without an
  ordering rule: `detects()` needs the selector set, `control()` needs it clear, and the fixture
  body is chosen by it. Each transcript case now owns an `Evidence` pair, and invariant/contract
  cases own two closures. Rejected: keeping the selector and documenting an ordering rule.
- **Decision — the two judgment lanes became deterministic, and `wrong_tool` did not.**
  `world_population_failure` fires on an `[OK]` `manage_npc` create whose `state_delta.npcs` is 0;
  `coupling_failure` fires on a successful movement command whose `pre_fp === post_fp` (a move
  changes `stateFingerprint`, which folds `current_room`). Both read fields a live transcript
  carries. `wrong_tool` stays a judgment lens with no deterministic signal, and `JUDGMENT_GM_LANES`
  is deleted because it is empty. Rejected: deriving either lane from narration text, which fires on
  `look`/`examine` results and on GM-only runs where `active_room` is null.
- **Decision — the bar is n = 35, caught = 35, width 0.0989, lower bound 0.9011.** Every case is
  authored, so a miss is a defect in the case or the harness, not a property of the world: no
  one-miss tolerance. A miss is fixed or the case is replaced from the reserve. The interval is a
  case-level Wilson interval and overstates precision within a stratum; no design-effect correction
  is claimed, because none is measured, and the per-stratum rates are published for the same reason.
- **Decision — the tier stays report-only.** It keeps exit code 0 and gains a `STATUS:` line
  (`CLEAN` / `FAIL <ids>`) so a defect is visible without turning the audit into a gate. A blocking
  mutation audit invites tuning the mutants to the gate.
- **Residue — lens breadth is its own roadmap section.** De-tautologising the three `ORACLE_DERIVED`
  lenses and admitting several fault branches per lens is the next step; a tenth lens is a §8 change.
- **Verification.** `npm run assemble` ok; `test:holosuite-mutation` 35/35, `controls=35/35`,
  `STATUS: CLEAN`, interval `[0.9011, 1]`; `test:holosuite-evidence` 14/14 (interval known values,
  all 35 two-direction cases, broken-clean test, composition and branch-key uniqueness);
  `test:all` 56/56; `check:fast` and `check` green.

## Deterministic lens breadth, 2026-11-28

The mutation audit's lens stratum grew from 5 counted cases to 22, so a lens-only zero-miss Wilson
interval now satisfies the roadmap bar (width 0.1487 ≤ 0.15) at zero misses.

- **Decision — 22 lens cases across the eight deterministic lenses.** The inventory is
  2/3/3/3/3/3/2/3 for `hallucinated_tool`, `forbidden_thrash`, `unrecovered_error`,
  `missing_corrective`, `dead_end`, `loop`, `ambiguity_stall`, and `state_divergence`. Every lens
  has at least two branches and every branch its own clean control; `wrong_tool` stays a judgment
  lens with no deterministic signal, and a tenth lens remains a §8 change.
- **Decision — the three formerly tautological lenses derive from the transcript.**
  `hallucinated_tool` diffs each turn's tool against the raw `tools/list` snapshot
  (`oracle.mission.tool_catalog`); `unrecovered_error` scans the defect/correction chain through
  `unrecoveredDefects`; `state_divergence` derives fingerprint breaks and room drift through
  `fingerprintBreaks` and `roomDrift`. The oracle and the lens call the same pure helpers in
  `playtest-lib.ts`, and the published `oracle.json` field shapes are unchanged.
- **Decision — an all-zero `state_delta` is no state movement.** `hasStateMovement` treats a delta
  whose every field is zero (with `inventory_changed: false`) the same as a null delta, so a
  repeated call with a zero delta is a `loop`.
- **Decision — the label is conditional, not the stratum token.** `LENS_MIN_CASES = 22` and
  `LENS_MAX_WIDTH = 0.15`; `under-powered` is appended only when the seeded count is below 22, the
  interval is absent, or its width exceeds 0.15. The composition is lens 22 / lane 2 / invariant 3 /
  contract 25, so the aggregate is 52 counted with the two lane `ORACLE_DERIVED` cases still
  declared. The interval remains case-level and overstates precision within a stratum.
- **Verification.** `test:holosuite-mutation` 52/52, `controls=52/52`, lens 22/22
  `ci95=[0.8513, 1]` (width 0.1487), `STATUS: CLEAN`; `test:holosuite-evidence` 15/15;
  `test:playtest-lib` 39/39; `test:all` 60/60; `check:fast` green.

## Ruleset package-management seam, 2026-11-28

Stage 7 of the `index.ts` split moved the consolidated `manage_ruleset` surface (261 lines:
`extractSupplementaryWisdom` plus the eight actions — search, install, remove, list, bind, roll,
import_supplementary, remove_supplementary) into `src/tools/ruleset-packages.ts` behind
`registerRulesetPackageTool(server, ctx, ports)`.

- **Decision — a registration function, not a factory, because the block is one tool.** The function
  registers exactly one tool and has nothing to return; seven of the block's dependencies already
  arrive on the shared `toolCtx` literal. Rejected: a factory returning handles, which would carry
  state no caller reads.
- **Decision — seven names on `toolCtx`, twelve new ports.** `state`, `audit`, `ok`, `err`, `raw`,
  `rulesets`, and `seedWarningSuffix` come from the shared context; `rulesetSurface`, `contextFor`,
  `countReport`, `normId`, `sourceAnchor`, `sourceBlock`, `warn`, `searchMaxTokens`,
  `searchAdventureProse`, `renderAdventureHit`, `reloadPackagePrompts`, and the search-budget setter
  are new ports because they stay in `index.ts` and other tools still read them there.
- **Decision — `searchBudgetStats` crosses as a setter.** The binding at `index.ts:1858` is spread by
  `spec_health`, so the module writes it through `setSearchBudgetStats` and the moved body changes by
  exactly one line. The existing `test-selection` assertions (`search_budget.max_tokens`,
  `last_returned`, `last_suppressed` after a constrained search) are the behavioural proof.
- **Decision — `extractSupplementaryWisdom` moves with its only caller (REQ-372a).** Its sole
  reference outside the declaration is the `import_supplementary` call inside the slice, so leaving
  it behind would add a port for 22 lines of helper that nothing else reads.
- **Decision — the startup scan and eager hydration stay; the ROADMAP names them.** `index.ts:2218-2223`
  (`rulesets.scan()` plus the incompatibility warning) and `2236-2241` (the `TTRPG_RULESETS` hydrate
  loop) are 12 code lines in two fragments separated by the REQ-652 staleness report at
  `2225-2235`, and both run above `cachedMetadata()`/`registrationFingerprint()`, whose priming order
  a move would reschedule.
- **Decision — registration position unchanged.** `index.ts` calls `registerRulesetPackageTool(server,
  toolCtx, …)` where the block sat, between `manage_novel` and `manage_archive`, so the served
  surface and startup order are unchanged.
- **Verification.** `check:fast` 50/50; `test:all` 60/60; `check-tool-surface` 300 actions / 30,265
  catalog tokens with `surface-budget`/`surface-replay` unchanged; runtime captures of `tools/list`
  (37), `prompts/list` (6), and `resources/list` (46) are byte-identical before and after;
  `check-context-audit` 177 keys / 186 call sites / 192 rows with the module added to `FILES` (the
  slice carries two `requireNovel()` sites) and the generated page unchanged; `index.ts` 15,763 →
  15,515 lines and the module 333 lines; 17 evidence anchors repaired by one measured `+1`
  declaration and three by one measured `−249` declaration, with `index.ts:12` untouched;
  `check-anchors` current.

## Ruleset surface seam, 2026-11-28

Stage 6 of the `index.ts` split moved the ruleset-derived tool/resource surface (360 lines:
`jsonSchemaToZod`, the badge-scope predicates, `gatedRulesetTool`, the per-package tool/resource
registration, and the startup loop) into `src/tools/ruleset-surface.ts` behind
`createRulesetSurface(server, ports)`.

- **Decision — factory, not module scope.** `createRulesetSurface(server, ports)` destructures the
  ports at the head, so every handler and registration body reads as it did. Rejected: importing
  `../index.js` (a cycle the split exists to avoid); rejected: leaving the block behind because the
  handlers are not a leaf.
- **Decision — a 14-name ports object.** `rulesets` and the shared `registeredPackageSlugs` set cross
  by reference because the entry point's package-tool visibility helpers
  (`packageSlugForTool`/`packageToolVisible`) read the same registry; the envelope helpers, the
  cross-reference helpers, and `declaredCreateWorkflow` cross by value. `declaredCreateWorkflow` stays
  in `index.ts` because it owns the pending-workflow state and the roster write (REQ-042g).
- **Decision — the module owns `loadErrors` and the resource maps; `visibleIndexEntry` is exported.**
  The package resource maps and the rejected-package list move with the surface that writes them;
  `spec_health` reads the list through `loadErrors`, and the `ruleset://` resource applies the same
  composed visibility test through the exported `visibleIndexEntry` (REQ-210d).
- **Decision — registration position unchanged.** `index.ts` calls
  `rulesetSurface.registerInstalledPackages()` at the old top-level loop's position, after the
  package-manager block and before campaign-memory registration, so startup order and the served
  surface are unchanged.
- **Decision — the two resource accessors move with the maps.** `packageResourceMime` and
  `isPackageResourceUri` read `packageResourceMedia`, which the surface owns, so the transport ports
  object now names them through `rulesetSurface`; the stage-5 note below is amended accordingly.
- **Verification.** `check:fast` 50/50; `test:all` 60/60; `check-tool-surface` 300 actions / 30,265
  catalog tokens and `surface-budget`/`surface-replay` unchanged; runtime captures of `tools/list`
  (37), `prompts/list` (6), and `resources/list` (46) are byte-identical before and after;
  `check-context-audit` 177 keys / 186 call sites / 192 rows (the slice has no `requireNovel()`
  sites, so the gate's source list is unchanged); `index.ts` 16,107 → 15,763 lines and the module
  442 lines; 18 evidence anchors repaired by one measured `+1` declaration, 14 by one `−347`
  declaration, and one repathed to `ruleset-surface.ts:390`; `check-anchors` current.

## MCP transport surface seam, 2026-11-28

Stage 5 of the `index.ts` split moved the MCP request-handler wrappers (358 lines: the badge-filtered
`tools/list`, the `prompts/list` and `prompts/get` patches, the conformant resource wrappers, and the
Appendix D capability override) into `src/tools/transport.ts` behind
`createTransportSurface(server, ports)`.

- **Decision — factory, not module-scope state.** `createTransportSurface(server, ports)` destructures
  the ports at the head, so every installer body reads as it did. Rejected: importing `../index.js`
  (a cycle the split exists to avoid); rejected: leaving the wrappers behind because the SDK's private
  `_requestHandlers` map is the only way to wrap `tools/list`.
- **Decision — a 19-name ports object.** `state`, `liveToolCache`, and `surfaceMeasurementCache` are
  mutable entry-point bindings read before and after the wrappers run, so they cross as an accessor
  (`activeNovel()`), a setter (`setLiveCatalog`), and an invalidator
  (`invalidateSurfaceMeasurement()`) rather than by value; `rulesets`, `toolRegistry`,
  `surfaceRegistry()`, and the prompt map cross by reference.
- **Decision — three helpers stay in `index.ts` as ports.** `annotateRulesetScope` is a catalog
  projection whose siblings (`projectToolList`, `scopedCatalog`, `packageSlugForTool`) also stay, and
  `packageResourceMime`/`isPackageResourceUri` read `packageResourceMedia`, which the registration
  surface still owns. Keeping them leaves every anchor above the cut with one uniform offset.
  (stage 6 moved those accessors and the map with that surface)
- **Decision — entry-point lifecycle stays.** `main()`, the autostart guard, and the `[SYSTEM]`
  dispatch error envelope remain in `index.ts`: `main()` is where the install order is observable, and
  the guard is what the library façade controls.
- **Verification.** `check:fast` 50/50; `test:all` 60/60; `check-tool-surface` 300 actions / 30,265
  catalog tokens and `surface-budget`/`surface-replay` unchanged; runtime captures of `tools/list`
  (37), `prompts/list` (6), and `resources/list` (46) are byte-identical before and after;
  `check-context-audit` 177 keys / 186 call sites / 192 rows (the slice has no registrations, so the
  gate's source list is unchanged); 18 evidence anchors repaired by one measured `−5` declaration,
  with the `index.ts:12` anchor untouched; `check-anchors` current.

## Synthesis router module seam, 2026-11-28

Stage 4 of the `index.ts` split moved the `manage_synthesis` registration (388 lines) into
`src/tools/synthesis.ts`. The block was not a leaf, so the seam is the design decision worth
recording.

- **Decision — factory, not module-scope state.** `registerSynthesisTools(register, ctx, ports)`
  keeps every bare `state`/`audit`/`ok`/`err`/`raw` call bare through the head destructure, the
  `world-model.ts` idiom. Rejected: importing `../index.js` from the module (a cycle the split
  exists to avoid); rejected: leaving the router behind because it is not a leaf.
- **Decision — a 12-name ports object.** The router reads twelve `index.ts` top-level helpers:
  `capGuard`, `generatedAdventureStructure`, `adventureStructureBySlug`, `isModuleEnabled`,
  `isWisdomItemActive`, `moduleItemKeys`, `synthesisCitationItems`, `rulingConfidence`,
  `nextRulingId`, `rulingCap`, `provenanceTag`, `synthesisModuleCounts`. They cross by value
  because every one is a `function` declaration, not a mutable binding, so the literal cannot
  freeze state. Rejected: adding them to `ToolContext`, whose contract is host services, not
  feature helpers.
- **Decision — the read-time resolver stays.** `isModuleEnabled`, `isWisdomItemActive`,
  `effectiveWisdomItems`, `moduleItemKeys`, `synthesisCitationItems`, `rulingConfidence`,
  `nextRulingId`, `rulingCap`, `provenanceTag`, and `synthesisModuleCounts` remain in `index.ts`
  this stage: the `worldModelPorts` literal and the health and resource surfaces read them before
  the router can be constructed, and moving them needs a state-injection seam. A later
  `synthesis-view` stage can take them.
- **Decision — registration position is preserved.** The factory call sits where `:14539` began,
  so `manage_synthesis` keeps its place in `tools/list`; no gate asserts sequence, so the order was
  proved by a before/after runtime capture.
- **Verification.** `test:all` 60/60; `check-tool-surface` 300 actions / 30,265 catalog tokens
  unchanged; `surface-budget` and `surface-replay` unchanged; a runtime `tools/list` capture is
  identical before and after (37 tools, same order, one `manage_synthesis`);
  `check-context-audit` 177 keys / 186 call sites / 192 rows, with `src/tools/synthesis.ts` added
  to the gate's source list; 19 evidence anchors repaired by two measured declarations (−381 for
  the below-cut `prompt` anchor, +1 for the rest); `check-anchors` current.

## World-model tool module seam, 2026-11-18

Stage 3 of the `index.ts` split moved the `run_command` world-model surface (980 lines) into
`src/tools/world-model.ts`. The block was not self-contained, so the seam is the design decision
worth recording.

- **Decision — factory, not module-scope state.** `registerWorldModelTools(register, ctx, ports)`
  returns `{ expireCountdown, expireSurvivalWithUnit }`, the shape `registerWorldCrudTools` uses for
  its schema. Every one of the block's 74 bare `audit`/`raw`/`err`/`ok` calls therefore stays bare
  through the head destructure, and the entry point holds the returned helpers as a `const` above
  all four call sites. Rejected: exporting the helpers as module-level functions, which forces the
  block to module scope where `ctx` is unbound (74 prefixes, or a nullable module-scope store);
  rejected: importing `../index.js` from the module (a cycle the split exists to avoid).
- **Decision — a 16-name ports object.** The block reads sixteen `index.ts` top-level names:
  `resolveIntentWorld`, `presentIdsForLedger`, `fireCountdown`, `resolvePendingDiscoveries`,
  `advanceSceneTransitionCountdowns`, `effectiveWisdomItems`, `badgeCanSeeWisdom`, `currentBeat`,
  `activeLoreKeys`, `effectiveRoomDescriptionMode`, `runWorldReactivityCycle`, `relationshipMarkers`,
  `PLAYER_READONLY_VERBS`, `detailLevel`, `playerRegister`, `roomDescriptionMode`. They cross as
  twelve providers, one constant, and three session accessors plus one setter — accessors, because
  destructuring a `let` would freeze it by value and silently change `detailLevel === "rich"` reads.
  Rejected: adding them to `ToolContext`, whose contract is host services, not feature helpers.
- **Decision — `ParserState` is an object, not five `let`s.** `visitedRooms`, `visitedRoomNovel`,
  `lastCommand`, `lastReferencedThing`, and `pendingAmbiguity` are read only by the moved block, so
  they now live on one object in `src/tools/context.ts` (with `createParserState()`) and cross the
  seam by reference. This is the first step of the session-state extraction the next stage should
  finish for `detailLevel`/`playerRegister`/`roomDescriptionMode`.
- **Verification.** `test:all` 56/56; `check-tool-surface` 300 actions / 29,915 catalog tokens
  unchanged; `surface-budget` and `surface-replay` unchanged; a runtime `tools/list` capture is
  identical before and after (37 tools, same order); 19 evidence anchors repaired by three measured
  declarations (+1, −6, −973); `check-anchors` current.

## World in Motion changes, codex health, and transient prompts, 2026-11-12

- **D1 — pending world changes live under the existing World in Motion
  property group.** `novel.world_in_motion` (`{id, source, summary, targets,
  state, defer_count, created_at}`) is the REQ-233a2 pending-change list; §7.7
  already classifies World in Motion (Narrative-memory, REQ-233a), so there is
  no property-table, class-contract, or coupling-row change. The
  fourth-deferral warning and every pending entry are derived at render time —
  no second counter is persisted. (REQ-233a1, REQ-233a2, REQ-233a3)
- **D2 — the ally↔rival lore consideration is scene-scoped and in memory.** It
  follows the relationship-marker precedent: a persisted field would need a
  §7.7 class contract for a transient briefing line, and REQ-236a asks for a
  prompt, not durable state. The marker list already clears at the scene
  transition. (REQ-236a)
- **D3 — `spec_health.codex` is a partition, and staleness is computed.**
  `codex` is `{ total, by_kind }` (REQ-321l) and `codex_stale` compares each
  source entry's `codex_modified_at` against the value recorded on the Novel
  artifact's `codex_source` at import (REQ-332b). Both are GM-only diagnostics.
- **D4 — flat stores reuse the Novel backup count.** `server-notes.json` and
  `codex.json` now rotate through `.bak.N` using `TTRPG_NOVEL_BACKUP_COUNT`
  rather than introducing a second behavioral config; the atomic write is the
  Novel writer's temp-fsync-rename sequence. (REQ-285a, REQ-321k)
- **D5 — `TTRPG_WORLD_REACTIVITY` accepts `off`.** The setting defaults to
  active; `false`, `off`, `0`, and `no` disable the cycle, matching REQ-233a3's
  "When `off`" wording. (REQ-233a2, REQ-233a3)

## Persistence format versioning and v1 audit migration, 2026-11-12

- **`novel_format_version` is an envelope stamp (REQ-092e).** The on-disk
  Novel carries `novel_format_version` beside `data_format`, `spec_version`,
  and `_checksum`. It is serialized explicitly and reserved from
  `future_fields`, so it never re-enters state as inert data and never shifts
  the state digest. It is not a §7.7 property group, and it needs no
  clone/checkpoint/archive enumeration; the export `manifest` field and the
  on-disk field name the same value from one constant (Appendix T).
- **A v1 audit sidecar that fails chain verification is kept (REQ-092c/f).**
  REQ-092f conditions deleting `<slug>.audit.jsonl` on verifying the hash chain
  end-to-end. When the chain is broken or unparseable, the Novel loads with an
  empty `audit_log`, records `[migration-missing-audit]` with
  `reason: "chain_invalid"`, stamps `novel_format_version: 2`, and leaves the
  sidecar on disk for operator recovery. Deleting it would silently discard
  state that REQ-092c forbids discarding; a missing sidecar records
  `reason: "no_audit_sidecar"`.

## Single assembled spec copy, 2026-11-16

- **One tracked copy.** The repository's `holonovel.md` is the only tracked
  assembled spec; `holonovel/holonovel.md` (what the runtime reads for
  `spec://build` and the spec hash, REQ-105) is generated and ignored. This
  removes ~1.79 MB from every spec diff. Writers: `npm run assemble`,
  `spec-propagate`, the package's `prepare` hook
  (`holonovel/scripts/embed-spec.mjs`), and the publish deploy step. Guards:
  `prepare-package` compares at pack time and fails on divergence, and
  `check-spec-copy` (`spec-propagate --check`, full gate) compares in the tree.
- **Trade: a git-URL install has no embedded spec.** The `prepare` hook exits 0
  with a notice when no repository root exists, so installing this package
  directly from git serves "Specification not embedded in this build." The
  supported distribution is the packed artifact, where `prepare-package` verifies
  the copy and `package.json`'s `files` list ships it over the `.gitignore`
  entry. Accepted because a failing hook would break every install, and reading
  a repo-root spec at runtime would violate REQ-052's containment.
- **Deploy restores it.** A spec-only pull changes no lockfile and no source, so
  neither `npm ci` (whose `prepare` hook emits the copy) nor the build runs; the
  deploy step asserts the postcondition and emits it, failing the deploy rather
  than serving a build with no embedded specification (REQ-418 keeps the HEAD
  assertion).

## Distribution and state location standing facts, 2026-11-10

- **Registry schema.** `holonovel/schemas/mcp-server.schema.json` is a
  byte-for-byte copy of the MCP registry's `2025-12-11` server manifest schema
  (sha256 recorded in `holonovel/schemas/PROVENANCE.md`).
  `scripts/lib/server-manifest.ts` implements its full 24-key vocabulary and
  `check-server-manifest` fails on any key it does not implement, so a schema
  refresh forces the validator to grow with it. REQ-428.
- **Container image.** `holonovel/Dockerfile` builds a multi-stage image whose
  runtime copy is exactly the packable surface (`bin/`, `dist/`, `content/`,
  `holonovel.md`, the two surface records, `NOTICE.md`, production
  dependencies); `check-container-image` (full-tier) and the CI `container` job
  prove it starts the host. The image is built, not published, by the
  publication pipeline. REQ-428.
- **In-tree state.** An existing `<install>/.holonovel-state` remains honored
  and is never migrated (REQ-613). When any resolved state location sits inside
  a git work tree, the server reports `[state-in-tree]` on stderr and in
  `spec_health.state_location` without blocking startup (REQ-397). The deploy
  guard refuses a checkout/clean only for tracked or untracked non-ignored
  state, so a gitignored legacy directory — the deployed instance's case — is
  preserved and does not block publication (REQ-396).
- **Delta baseline.** Delta classification reads the published spec hash only;
  a working-copy `**Spec hash:**` edit has no effect, and a missing published
  baseline is reported as `baseline_missing` and blocks publication (REQ-394).

## Staging guards and atomic session commits, 2026-11-07

- **Shared staging guards.** The publish path and `npm run session:close` apply
  the same post-staging guards: a secret scan (reported as `path:line [kind]`,
  never by value), a deny-list for runtime/build artifacts and credentials, a
  fail-closed leftover check, and a git-identity check before any write.
  `--allow-secrets` is a publish-path-only override; session close has none.
- **Split-commit gate ownership.** A spec increment stays one commit. A
  non-spec session splits by concern (`pipeline → server → config → misc →
  docs`, docs last). The driver runs the fast suite once on the exact final
  tree, typechecks each code-bearing commit in a detached worktree, and asserts
  the final `HEAD^{tree}` equals the gated tree. Intermediate commits bypass
  client hooks because the driver owns that gate; the final commit runs the
  hooks normally. A failed series soft-resets to the pre-series HEAD.

## Briefing section placement — server guidance (REQ-365), 2026-11-09

- **D1 — tagged server notes render as their own `### Server guidance`
  section.** It sits directly after `### Synthesis` in the supplementary band
  (REQ-109e), renders `- [<tag>] <content>` in note-key order for determinism,
  and is omitted entirely when no note carries a `narrative_tag`, so REQ-265b's
  ban on an empty synthesis section is untouched. Rejected: reusing the
  "Supplementary guidance" group inside `### Synthesis` — `renderItems` omits
  that label when its item list is empty (`holonovel/src/index.ts:14064-14066`),
  which is exactly the ruleset-free case that needs it. (REQ-365a)
- **D2 — the section is GM/Editor only and carries no section token.** The gate
  mirrors the `server-notes://` resource's own admission
  (`holonovel/src/index.ts:12756`), keeping GM notebook text off the Player and
  observer badges (REQ-365c, REQ-366d). No REQ-109 group is added, so there is
  no REQ-185 token and no REQ-082 token-mapping row. Rejected:
  `badge !== "player"` — it would expose the notes to the observer badge, which
  no REQ authorizes. (REQ-365a)

## Update job — deployed user-data reconciliation (REQ-556), 2026-10-03

Ran the §6.7 user-data reconciliation against the deployed instance at
`/home/fluke/Holonovel-deployed/holonovel` after the `b3785c0` host advance.
Per-tier outcomes (no tier left neither updated nor deferred):

| Tier | Outcome | Detail |
|------|---------|--------|
| Persisted artifacts — Novels, roster, codex, server notes | updated | 6 stale artifacts re-stamped to data-format `25cd36c4…` via `migrate-user-data --apply`; pre-migration backups written (`.bak-<ts>`) |
| Ruleset package — dnd2024 | updated | rebuilt via `scripts/ruleset-builds/dnd2024/build-package.mjs --install` (idempotent ThunderCats overlay; index 5655→5655, tools 24→24) to package-format `8ad3508a…` |
| Ruleset package — swse | updated | rebuilt via `scripts/ruleset-builds/swse/build-package.mjs` from committed `character_creation.json` (host_version 2026.09.30→2026.10.03) to package-format `8ad3508a…` |
| Ruleset package — mothership | deferred | no committed deterministic build tooling; the source is a PDF extraction baseline, so the rebuild requires the out-of-session Build workflow (§6.2). Reason: opencode cannot self-invoke within a session. Source present at `/home/fluke/Documents/Mothership/Mothership_Books`; rebuild command: `opencode run --agent build "Perform Build workflow on mothership. B1 intake: mothership=/home/fluke/Documents/Mothership/Mothership_Books. Follow Appendix V.1 happy path."` |

Staleness never blocks loading (REQ-423); no user data was deleted or reverted.
Package backups were written beside the install directory
(`rulesets-backup-updatejob-*`).

## Gate classification (REQ-137a)

Every registered host tool is assigned one gate classification: **un-gated**
(callable under the Player and Game Master badges), **GM-only** (every action
requires the Game Master badge), or **Player** (every action requires the Player
badge). The `tools/list` contract of REQ-137b is implemented: `src/index.ts`
wraps the MCP SDK's ListTools handler and filters the catalog by the active
badge (Game Master and no-badge see all; Player and Observer see un-gated and
Player-only tools). T151 asserts the table and the filtered output agree.

Badge and audit gating are derived, not a fourth class: the Observer's
read-only subset and the audit-capacity preflight both read the committed
surface registry's `mutation_class` (`holonovel/tool-surface-registry.json`,
REQ-567) plus the shared `MUTATING_READ_ACTIONS` set, and the dispatcher
enforces both before a handler runs. The capacity gate admits the compaction
corrective action (`manage_diagnostics (action: compact)` and its
`compress_audit:` confirmation) because it frees space before its own entry is
written, and it refuses before mutating so a capped log never leaves a
persisted mutation behind (REQ-447, REQ-040a). T533 and T786 assert it.

| Tool name | Gate | Badge visibility |
|-----------|------|------------------|
| `set_badge` | un-gated | Player, Game Master |
| `respond_decision` | un-gated | Player, Game Master |
| `manage_history` | un-gated | Player, Game Master |
| `manage_character` | un-gated | Player, Game Master |
| `run_command` | un-gated | Player, Game Master |
| `manage_world` | GM-only | Game Master |
| `manage_causality` | GM-only | Game Master |
| `manage_combat` | un-gated | Player, Game Master |
| `manage_scene` | un-gated | Player, Game Master |
| `manage_staging` | un-gated | Player, Game Master |
| `manage_npc` | un-gated | Player, Game Master |
| `manage_countdown` | un-gated | Player, Game Master |
| `manage_lore` | un-gated | Player, Game Master |
| `manage_corpus` | un-gated | Player, Game Master |
| `manage_condition` | un-gated | Player, Game Master |
| `manage_faction` | un-gated | Player, Game Master |
| `manage_relationship` | GM-only | Game Master |
| `manage_vow` | un-gated | Player, Game Master |
| `resolve_mechanic` | un-gated | Player, Game Master |
| `manage_story` | GM-only | Game Master |
| `manage_note` | un-gated | Player, Game Master |
| `manage_belief` | un-gated | Player, Game Master |
| `manage_identity` | un-gated | Player, Game Master |
| `manage_knowledge` | un-gated | Player, Game Master |
| `manage_agent` | un-gated | Player, Game Master |
| `manage_context` | un-gated | Player, Game Master |
| `manage_diagnostics` | un-gated | Player, Game Master |
| `open_session` | un-gated | Player, Game Master |
| `close_session` | un-gated | Player, Game Master |
| `take_turn` | un-gated | Player, Game Master |
| `manage_adventure` | un-gated | Player, Game Master |
| `manage_novel` | un-gated | Player, Game Master |
| `manage_archive` | un-gated | Player, Game Master |
| `manage_artifact` | un-gated | Player, Game Master |
| `manage_ruleset` | un-gated | Player, Game Master |
| `manage_codex` | un-gated | Player, Game Master |
| `manage_synthesis` | un-gated | Player, Game Master |

`manage_synthesis` is un-gated because its `player_*` actions are Player-accessible; `run`, `revert`, `verify`, `record_ruling`, and `revert_ruling` enforce Game Master-only inside the handler (REQ-080h, REQ-103a, REQ-261, REQ-589).

The Observer badge is not a fourth Gate value. REQ-032c derives its read-only subset from the Tool Surface Contract `mutation_class` (`tool-surface-registry.json`): a `read` action is permitted unless listed in `OBSERVER_DENY_ACTIONS` (`src/core/badge-gate.ts`), which records the keys the registry marks `read` that nevertheless mutate (`resolve_*_roll`, `manage_vow.resolve`, `manage_session.visibility_check`, the two `corpus_access` actions). `run_command` defers to its handler because the parser classifies each command (REQ-309h). REQ-032a's "strict subset" clause binds where an entry declares a badge gate: the shipped host prompts all declare `shared` (REQ-063/078/089), so the Player prompt list equals the GM list today, while GM-only tools and resources differ. The `PROMPT_GATE` and `RESOURCE_GATE` maps are empty-of-prompts and three-resource respectively, both in the same module.

### Compatibility aliases

`resolve_fate`, `resolve_ironsworn`, and `resolve_forged` are retired tombstones for `resolve_mechanic`; `manage_ruleset (action: roll)` is a retired action tombstone for `resolve_mechanic (action: roll)`. Each returns `[NOT_FOUND]` naming its replacement, is omitted from `tools/list`, and is advertised in `spec_health.tool_surface` and `holonovel://tool-groups` (REQ-581).

## Configuration classification (REQ-388c)

- **`TTRPG_TOOLS_LIST_MAX_BYTES`** (default 262144) is a presentation setting:
  the byte cap above which `tools/list` paginates. It changes response shape,
  not game state, and is classified Behavioral beside the surface profile.
- **`TTRPG_PACKAGE_TOOL_BUDGET`** (default 4000) is a build-time budget: the
  estimated-token ceiling for a package's aggregate declared tools. It is read
  by the host load validator and by `check-ruleset-package`, and it refuses a
  package rather than changing play.

Behavioral `TTRPG_*` variables are classified in §7.6 and mirrored in the
`HOLODECK_BEHAVIORAL` catalog in `src/index.ts`, surfaced by
`manage_diagnostics (action: health).holodeck_config`. `Behavioral` variables are
natural-language-tunable (a Session-source coupling row in §7.7.1a);
`Behavioral (mechanical)` variables are engine-tuned (a non-Session coupling
row). All other `TTRPG_*` variables are system or presentation.

| Class | Variables |
|-------|-----------|
| Behavioral | TTRPG_AUTONOMY, TTRPG_PACING_WINDOW, TTRPG_NPC_AUTONOMY, TTRPG_NPC_MIND, TTRPG_MAX_AVAILABLE_ACTIONS, TTRPG_STORY_BEAT_WINDOW, TTRPG_CAMPAIGN_MEMORY_MAX_FACTS, TTRPG_WORLD_REACTIVITY, TTRPG_NARRATION_VALIDATION, TTRPG_STATE_GATE, TTRPG_AUTO_RECORD, TTRPG_SYNTHESIS_AUTO_TRIGGER |
| Behavioral (mechanical) | TTRPG_CLIMAX_ACCELERATION, TTRPG_FACTION_AUTONOMY_INTERVAL, TTRPG_NPC_URGENCY_THRESHOLD, TTRPG_VOW_SUGGESTION_GOAL_MIN_CHARS, TTRPG_BELIEF_RECONCILIATION, TTRPG_BELIEF_ACCEPT_THRESHOLD, TTRPG_BELIEF_DECISION_MARGIN, TTRPG_CAUSAL_VALIDATION, TTRPG_CAUSAL_LATENT_TRANSITIONS, TTRPG_AGENT_AUTONOMY |
| System / presentation | storage caps, file paths, build parameters, seed values, and display budgets (non-behavioral §7.6 annotations) |

### Holonovel Spec Update — 2026-09-26 (full update: M1–M3/N1–N3 reconciliation)

| Field | Value |
|-------|-------|
| Delta class | major |
| Spec version | 2026.12.29 |
| Prior baseline | 2026-09-11 at spec hash `7effb44f…` |
| Changed | spec + implementation + tooling — the §6.7 Update workflow run in full to reconcile the deployed server with the M1–M3/N1–N3 feature-parity program delivered after the prior baseline. State model changed (§7.7 gained the Event Log, Evidence, Belief State, Causal State, Transition Ledger, Knowledge Corpus, Agent Tasks, and Perception Ledger property groups) and the tool surface advanced 26 → 34 (`manage_belief`, `manage_identity`, `manage_causal`, `manage_corpus`, `manage_index`, `manage_graph`, `manage_agent`, `manage_perception`), so the delta classifies **major** and no fingerprint component was reusable. Also folded in the conformance-remediation work (REQ-129 cardinality, REQ-239 audit compaction, REQ-097 health fields, REQ-546 corpus bounds, REQ-388 `holodeck_config`, REQ-450 tool annotations). |
| Reused | none — all five implementation-fingerprint components changed |
| Verification | assemble + `npm run check` 0 errors / 0 warnings; `check:fast` 0 errors (18 informational Appendix F warnings, pre-existing); root + `holonovel` typecheck 0 errors; `test:all` 36 harnesses / 384 assertions / 0 failures; Holonovel Pattern Buffer I1–I18 18/18, Ruleset Pattern Buffer S1–S37 22 passed / 0 failed / 6 skipped / 2 stubbed / 7 follow-on, 0 blocking failures; conformance, fingerprint-sync, script-discipline gates PASS |
| Follow-up | None. |

**Fingerprint delta summary (REQ-313 / REQ-314), recorded before the gap audit.** All five
implementation-fingerprint components changed against the stored baseline; no component was
reusable, so the update ran full-scope — full gap audit plus the full Pattern Buffer, with no
sub-workflow skipped under REQ-314:

| Component | Stored (2026-09-11) | Current (2026-09-26) |
|-----------|---------------------|----------------------|
| source | `5807261d47d9c5fb…` | `2003f788e57ebcd1…` |
| config | `80124ab361cb266c…` | `38a457d70a73dda1…` |
| lockfile | `b1c6064bb9d7e2a2…` | `436c8ac9dd9e5d96…` |
| extraction | `df0935fcb6b00072…` | `3f00d7932636cd74…` |
| surfaces | `4697a8daa4c0b281…` | `0ea47c6c8286bad8…` |

**Gap audit (REQ-098).** The server's live registrations were compared against the §7.3 output
contracts, §7.4 tool-surface conventions, §7.7 state model, and REQ-032 badge gating; behavioral
contracts were re-verified by Pattern Buffer re-run. The implementation-coverage audit reports
500 REQs, 479 source-cited, 448 exercised test IDs, buckets A0 / B0 / C388 / D0 / E112 — zero
gap-class (bucket A) rows — and the conformance gate reports no bundle-dependent REQs. One row
per affected surface, with its disposition:

| Surface | REQ | Disposition |
|---------|-----|-------------|
| Temporal event log + branching | REQ-455–460 | implemented — Novel `event_log`/`branch_lineage`; T545–T550 |
| Belief and evidence reconciliation | REQ-461–472 | implemented — Novel `evidence`/`belief_state`; T551–T562 |
| Character identity firewall | REQ-473–483 | implemented — `RosterEntity.identity`; T563–T573 |
| Causal transition validation | REQ-484–495 | implemented — Novel `causal_slots`/`transition_ledger`; T574–T585 |
| Knowledge corpus + access control | REQ-496–503 | implemented — Novel `corpus_documents`/`corpus_access`/`corpus_consumption`; T586–T593 |
| Build-time semantic index | REQ-504–509 | implemented — session-scoped, non-persisting; T594–T599 |
| Knowledge-graph projection | REQ-510–514 | implemented — session-scoped, non-persisting; T600–T604 |
| Durable agent tasks | REQ-522–530 | implemented — Novel `agent_tasks`; T605–T613 |
| Perception ledger | REQ-540–545 | implemented — Novel `perception_ledger`; T614–T619 |
| Briefing consistency | REQ-515–521 | implemented — derived read-only surface; T620–T626 |
| Supplementary ruleset import | REQ-372 | implemented — T423/T424 waiver branch (REQ-372d/373 build scope) |
| Tool budget + annotations + badge-filtered catalog | REQ-429, REQ-450, REQ-137b | implemented — 34-tool budget, four-hint map, wrapped `tools/list`; T536, T151 |
| Config classification + `holodeck_config` | REQ-388b/c | implemented — §7.6 ↔ `HOLODECK_BEHAVIORAL`; T-cited parity |
| Package-format / data-format fingerprints | REQ-420, REQ-423, REQ-424 | implemented — `check-fingerprint-sync` in sync |
| Cardinality limits, audit compaction, health fields, checkpoint/adventure/compression surfaces | REQ-129, REQ-239, REQ-097, REQ-241, REQ-096h, REQ-092g/h | implemented — `src/core/limits.ts`, `compactAuditLog`, `buildSpecHealth`; T-cited |
| Declared-but-inert configs implemented and bounded | REQ-465/468, REQ-473/479, REQ-547, REQ-546 | implemented — `recomputeBeliefs` honoring disablement, identity candidate cap, corpus bounds; T629–T631, T628 |

**User-data disposition.** Package contract (§5.16, §5.17, §6.3, §6.4.2): `PACKAGE_FORMAT`
unchanged (`5fcbdf6f…`) — ruleset packages need no rebuild (`update-rulesets` not recommended,
REQ-422). State model (§7.7): `DATA_FORMAT` advanced `0e997a32…` → `28c23a48…` — Novels, roster,
codex, and server notes re-stamp and load (action **migrate/re-stamp**, REQ-424); artifacts load
per REQ-065 with inert fields preserved and defaults added, and staleness does not block loading
(REQ-423).

**Synthesis consistency check (REQ-228).** Ran after the gap audit and before Pattern Buffer
re-execution; a cross-reference scan only, with no web research. No tool, resource, or prompt was
renamed or removed in this delta (additions only), so no orphan references were found across the
ruleset-native or vendor tiers — no `auto-repairable`, `GM-review`, or `stale-reference`
classification was produced. Result recorded against the gap-audit table above.

**Synthesis population (REQ-243).** The reference build is ruleset-free (no `RULESET_MODEL.md`, no
bound ruleset), so there are no source ruleset sections to re-classify. Recorded as
"no ruleset bound — skipped"; added item count per module = 0 (REQ-243d).

### Holonovel Spec Update — 2026-09-26 (roadmap close-out, latent defects, report-only lint)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | spec + tooling + docs — actions the AAR recommendations. Spec: REQ-233a2/233a3 state the World in Motion two-gate model (`TTRPG_WORLD_REACTIVITY` gates the section; `TTRPG_NPC_AUTONOMY` additionally gates NPC goal pursuit) and T358 is amended to match; REQ-156 parameter drift fixed (`npc_id` → `entity_id`, matching REQ-077b–d and `src/index.ts`); Appendix M action-contract-uniqueness item gains the binding grammar and the definitional-vs-cumulative-decomposition distinction; T424 notes the waiver branch is the reference build's permanent path. Tooling: new report-only `scripts/action-conflicts.ts` (informational; deliberately not gate-wired) plus `extractActionBindings` in `parse-spec.ts` with unit tests; REQ-373 disposition updated to a terminal builder-scope non-goal in `INTENDED_GAP_CITED_DISPOSITIONS`. Docs: ROADMAP pruned to open items only (codex `capture` conflict scheduled; error-gate deferred); review-register dispositions updated; S30/S31 stale `blocked` notes corrected; build-review §7 and plan-review §2 skills updated (external). |
| Reused | source, extraction, lockfile |
| Verification | assemble + check:fast 0 errors; test:validators 18/18; action-conflicts report-only; fingerprints in sync |
| Follow-up | ROADMAP.md — codex `capture` action-contract conflict (REQ-321f vs REQ-347a). |

### Holonovel Spec Update — 2026-09-26 (conformance gating follow-through)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | spec only — actions the AAR follow-through. Appendix M gains a gating-consistency authoring item: when two REQs govern one gated surface they name the same gating variable and default, or state the difference (T358 `TTRPG_WORLD_REACTIVITY` versus T389 `TTRPG_NPC_AUTONOMY` precedent). The World in Motion gating tension is recorded with a terminal disposition — `spec/audit/review-register.md` Scheduled-roadmap and a ROADMAP.md entry — rather than resolved, because it needs a spec decision. The plan-review skill gained an error-gate dry-run requirement (external, not in this repo). |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (18 baselined B4 warnings); build-order complete; fingerprints in sync |
| Follow-up | ROADMAP.md — World in Motion gating decision (T358 vs T389). |

### Holonovel Spec Update — 2026-09-26 (conformance-gap prevention)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | spec + validator + implementation — actions the AAR recommendations and installs conformance-gap prevention. Spec: Appendix M gains action-contract uniqueness, assertion-relevance, and config-declaration items. Validator: B1 config-surface parity (`checkConfigSurfaceParity` — every `TTRPG_*` read is declared in §7.6 or dispositioned, and vice versa); B2 false-C + B4 Appendix F assertion ratchet with `spec/audit/conformance-baseline.json`; B3 direct-test requirement for new bucket-C REQs; B5 `scripts/compare-spec-code.ts --gate` wired as `check:conformance` into `check`/`check:fast`/pre-push. Implementation: clone/branch copy the audit tier and `clone` honors `trim_audit_sessions` (REQ-240a/REQ-240b); `TTRPG_WORLD_REACTIVITY` gates the World in Motion cycle with directive overrides (REQ-233a/REQ-081, closing a phantom config the new B1 gate surfaced). `TTRPG_PROMPT_BUDGET` disposition added; the action-contract conflict lint (B6) deferred to ROADMAP.md pending a vetted parser. |
| Reused | source, config, extraction, lockfile, surfaces |
| Verification | assemble + check:fast 0 errors (18 B4 warnings baselined); validate:sdd --impl-audit=strict 0 errors; typecheck 0 errors (both trees); holonovel test:all 31 harnesses 0 failures; check:conformance --gate PASS; config-surface parity PASS; fingerprints in sync |
| Follow-up | ROADMAP.md — action-contract conflict lint held until a vetted `tool (action:, params)` parser exists. |

### Holonovel Spec Update — 2026-09-26 (implementation conformance remediation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — closed the implementation-conformance gaps found by a spec↔code audit. Implementation: REQ-129 cardinality enforcement (`src/core/limits.ts`); REQ-097/REQ-129c health fields (healthy/health_warnings/synthesis_gap_count/story_journal/snapshot_depth/file_size/cardinality); REQ-239 real audit compaction (`compactAuditLog`, `audit_archive`, hash-chain re-anchor, `[NEED_INPUT]`, `audit://novel/archive`, recap-from-archive) with REQ-086 `max_entries` retained; REQ-241 checkpoint cap + `include_checkpoints` + health count/size; REQ-096h adventure embedding; REQ-092g/h Novel gzip + `[compression-mismatch]`; REQ-084a2 `available_actions` briefing section; REQ-030/REQ-055a `TTRPG_BADGE`; REQ-063b intro preview; REQ-405/REQ-246a env defaults; REQ-077 NPC urgency advisory. Spec: §7.6 adds the undeclared runtime variables and marks `TTRPG_AUTONOMY_MUTATION_CEILING` storage; DECISIONS.md gains the REQ-129d maximums table and the builder-side/optional config dispositions. Validator: `checkBundledEvidence` warns on bundled-only bucket-C evidence (SC-6 residual). Tests: new `holonovel/scripts/test-limits.ts`; T277/T279 updated to the Appendix F definitions. |
| Reused | source, config, extraction, lockfile, surfaces |
| Verification | assemble + check:fast 0 errors; validate:sdd --impl-audit=strict 0 errors (140 informational warnings); typecheck 0 errors; holonovel test:all 31 harnesses 0 failures; buckets A0/B0/C388/E112; fingerprints in sync |
| Follow-up | Residual: clone/branch `novelToJSONState` omits the audit tier (REQ-240a) — recorded for a follow-on increment; not in this remediation's scope. |

### Holonovel Spec Update — 2026-09-25 (config-default alignment)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | spec + implementation — aligned the §7.6 config defaults introduced by the 27 commits since `origin/main` with the solo-play north star and their REQ contracts. (1) `TTRPG_BELIEF_RECONCILIATION` was declared but inert: REQ-465/REQ-468 now carry the disablement contract and `recomputeBeliefs` honors it (T629). (2) `TTRPG_IDENTITY_MAX_CANDIDATES` was declared but unimplemented: new REQ-547 bounds the candidate set with oldest-first eviction, leaving accepted facets and the kernel unaffected; `enforceIdentityCandidateCap` applied on stage and bootstrap (T630). (3) REQ-473/REQ-479 now admit the configured non-developmental authored-card acceptance that `TTRPG_IDENTITY_AUTO_ACCEPT_AUTHORED=true` implements (T631). (4) §7.6 defines a retention cap of `0` as eviction-disabled. (5) Decision: `TTRPG_CAUSAL_VALIDATION` stays default-on — causal refusal is aligned with "the rules govern every outcome"; no tri-state. (6) Out-of-range pre-existing drift recorded Closed-P3 in the review register. |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | assemble + check:fast 0 errors; typecheck 0 errors; test:belief 13/13 (T629); test:identity 13/13 (T630/T631); full validate 0 errors; version-check OK |
| Follow-up | None — F1–F6 closed; F7 recorded Closed-P3. |

### Holonovel Spec Update — 2026-09-25 (feature-parity residual remediation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — closed the feature-parity residuals. (1) Behavioral-config contract reconciled: Standing Rule 11 now separates natural-language-tunable (`Behavioral`, Session-source §7.7.1a row) from mechanically-coupled (`Behavioral (mechanical)`, any-source row); §7.6 re-annotated ten non-Session configs; REQ-388b/c redefined against §7.6; `checkConfigCouplingAnnotations` now rejects a plain `Behavioral` annotation whose cited P-rule is not Session-sourced. (2) `holodeck_config` implemented in `buildSpecHealth` (behavioral_total / behavioral_coupled / natural_language_paths / uncoupled), available to every badge; REQ-388 moved E→C. (3) Knowledge Corpus bounded — new REQ-546/T628, `TTRPG_CORPUS_MAX_DOCUMENTS` and `TTRPG_CORPUS_MAX_ACQUISITIONS`; §5.28 section map, Appendix E/F, and an Appendix M retention-bound checklist line. (4) REQ-372d waiver rationale corrected to build scope (the MCP SDK supports runtime registration). (5) REQ-137b badge-filtered `tools/list` implemented by wrapping the SDK ListTools handler; T151 extended. (6) `manage_session` unknown-action message and REQ-400 example list updated. |
| Reused | source, config, extraction, lockfile, surfaces |
| Verification | assemble + check:fast 0 errors; full validate 0 errors / 133 warnings (baseline); typecheck 0 errors; test:tool-definitions 8/8 (T151 badge filter, T450); test:corpus 9/9 (T628); test:all 0 failures; data_format fingerprint advanced (§5.28) — persisted artifacts re-stamp and load |
| Follow-up | REQ-373 (dynamic tool registration) remains a build-scope waived intended gap. |

### Holonovel Spec Update — 2026-09-25 (synthesis activation model reconciliation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — resolves the activation-model ambiguity found by the post-change spec-review (SR-1–SR-9). New REQ-260e declares the per-item active model: Tier-1 `[ruleset]`/`[vendor]` items active by default with a `synthesis_deactivated` opt-out list, `[supplementary]` items inert until their key enters `synthesis_activated`, player items carrying an `active` boolean; activation arity (key present vs omitted) and opt-out persistence across reversion/re-synthesis are stated. REQ-231a references the §11.3 module set instead of an in-body catalogue; REQ-231b separates module enablement from item activation; REQ-159a names the `[ruleset]`/`[vendor]`/`[player]` tier tags in the briefing block; REQ-080b qualifies the Ruleset Wisdom presence claim for ruleset-free mode; T319 separates module toggle from item activation in its description. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + `validate:sdd --sdd-strict` 0 errors (140 pre-existing warnings); check:fast 0 errors/0 warnings; fingerprints in sync; REQ count 5.8 127→128 |
| Follow-up | None — spec-review findings SR-1–SR-9 addressed. |

### Holonovel Spec Update — 2026-09-25 (synthesis activation gating)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — Ruleset Wisdom and synthesis activation, per-module toggle, and action-pattern state now govern every read surface through one read-time resolver (`isModuleEnabled` / `isWisdomItemActive` / `effectiveWisdomItems`). `synthesis_module_enabled` and the new `synthesis_deactivated` opt-out map gate `badge_briefing`, `lore://templates`, `manage_lore (action: suggest)`, the `synthesis://<module>` resource family, `synthesis://narrative_voices`, and `manage_synthesis (action: list)`. `synthesis_activated` migrated from a per-module scalar to per-item key lists (REQ-260a) with deterministic item keys (`withWisdomKeys`); `activate`/`deactivate` are per-item for the GM and for `[player]` owners (REQ-260c), and `deactivate` without a key disables the module. `run_command (action: suggest)` merges active action patterns when `action_patterns_enabled` is set (REQ-084b4, REQ-115). Mutators are audited (REQ-040a). Spec: REQ-225a now names the stable item `key`. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors; typecheck 0 errors; test:backfill 70/70 (T307/T319/T321/T326/T96/T119 strengthened to assert surface suppression); test-output-contracts 221/221; test:briefing 7/7 |
| Follow-up | None — the strengthened tests evidence REQ-159/231/260/265, promoting them out of bucket C. |

### Holonovel Spec Update — 2026-09-25 (feature-parity integration remediation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — integrated the M1a–M3/N1–N3 feature-parity tools into the cross-cutting conventions. Implementation: `BUILDER_CATEGORIES` gains `manage_belief`/`manage_identity`/`manage_causal`/`manage_corpus`/`manage_index`/`manage_graph`/`manage_agent`/`manage_perception`, and `GMToolsSet` gains the six GM-mutation tools, so `manage_session (action: discover)` lists every registered tool and hides GM-mutation tools from the Player map; the `### Persistence tools` briefing line names every REQ-407 surface (event log, belief/evidence, identity, causal state, corpus, semantic index, knowledge graph, agent tasks, perception, base capabilities); `holonovel/AGENTS.md` records the live resource/template counts (32 resources, 21 templates). Spec: §7.7.0 archetype examples add the feature-parity property groups; Appendix F T511 names the feature-parity persisted types; REQ-423 and the §1 `Data-format fingerprint` term now name the sections `scripts/lib/contract-fingerprint.ts` hashes (§5.6, §5.9, §5.19, §5.21–§5.28, §5.31–§5.32, §7.7, Appendix Q), with the derived §5.29/§5.30/§5.33 surfaces excluded. New DECISIONS.md gate-classification table (REQ-137a) covers all 34 tools. Tests: T62 (every registered tool listed; Player GM-only hidden), T476 (full persist list), T511 (feature-parity entity tools/read actions), and a new T151 table-coverage test. |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | assemble + check:fast 0 errors; typecheck 0 errors; test:help 7/7 (T62/T118); test:persistence-guardrails 12/12 (T476); test:tool-definitions 7/7 (T151/T509/T510/T511/T512); data_format fingerprint advanced (REQ-423 section alignment) — persisted artifacts re-stamp and load |

### Holonovel Spec Update — 2026-09-24 (M3: Briefing Consistency)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.33 Briefing Consistency (REQ-515–521), the final roadmap item (narrowed M3). The report is declared a derived, read-only surface in §7.7.0 (no property group, no config, no new tool). Implementation: `briefingConsistency()` reports the event-log readiness cursor and derived-surface freshness (semantic index, knowledge graph: unbuilt/current/stale) with a staleness advisory; surfaced in `spec_health.briefing_consistency` and appended to the `badge_briefing` prompt after the length budget so it is never truncated. `applyPromptBudget` remains unchanged (token budgeting already shipped under REQ-109/135). |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `89356623…`; bucket A 0, B 0, C 386, E 112); typecheck 0 errors; test:briefing 7/7 (T620–T626); test:tool-definitions 6/6 (T511 against the 34-tool recorded budget, unchanged); version-check OK |
| Follow-up | None — the feature-parity roadmap is complete; REQ-373 (dynamic tool registration) remains a recorded waived intended gap. |

### Holonovel Spec Update — 2026-09-24 (N3: Perception Ledger)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.32 Perception Ledger (REQ-540–545), completing the N1–N3 program. New §7.7 property group `Perception Ledger` (Narrative-memory) with a §7.7.1a row (Perception Ledger → Lore, P16); §7.6 adds `TTRPG_PERCEPTION_MAX_ENTRIES` (storage). REQ-407 names the perception surface. Property-group count statements updated 37 → 38 (§6.5, REQ-374a, T425, T439). New tool `manage_perception` (record/list/for_entity/for_event); REQ-429 recorded budget 33 → 34. Implementation: `src/core/perception.ts` (append-only per-entity records, event provenance, observed-vs-believed separation); Novel `perception_ledger` persisted through every serialize/deserialize path. The import/export gateway and cross-Novel scope named in the original M5c were already covered by REQ-372 and the Codex (REQ-321/332) and were out of scope. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `bb67f5e4…`; bucket A 0, B 0, C 379, E 112); typecheck 0 errors; test:perception 6/6 (T614–T619); test:tool-definitions 6/6 (T511 against the 34-tool recorded budget); version-check OK |
| Follow-up | The N1–N3 program is complete. Remaining roadmap: M3 (briefing consistency, narrowed/retained). |

### Holonovel Spec Update — 2026-09-24 (N2: Durable Agent Tasks)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.31 Durable Agent Tasks (REQ-522–530) as N2. New §7.7 property group `Agent Tasks` (Temporal) with a §7.7.1a row (Agent Tasks → NPC, P29, naming TTRPG_AGENT_AUTONOMY); §7.6 adds `TTRPG_AGENT_AUTONOMY` (behavioral, couples per P29) and `TTRPG_AGENT_MAX_TASKS` (storage); §7.4 records the M4b inference-boundary gloss (no outbound model inference at runtime; donated inference out of scope). REQ-407 names the agent-task surface. Property-group count statements updated 36 → 37 (§6.5, REQ-374a, T425, T439). New tool `manage_agent` (create/list/get/start/advance/complete/fail/cancel); REQ-429 recorded budget 32 → 33. Implementation: `src/core/agent.ts` (admitted lifecycle transitions, append-only action log, autonomy policy, subject filtering, terminal immutability); Novel `agent_tasks` persisted through every serialize/deserialize path; integrates with REQ-339 via `source_goal`. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `48a49638…`; bucket A 0, B 0, C 373, E 112); typecheck 0 errors; test:agent 9/9 (T605–T613); test:tool-definitions 6/6 (T511 against the 33-tool recorded budget); version-check OK |
| Follow-up | N3 (perception ledger REQ-540–545) remains on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (N1: Supplementary ruleset import)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — implements the supplementary-import subsystem (REQ-372) and records the REQ-372d/REQ-373 dynamic-registration waiver. Spec: REQ-372a/REQ-372e reworded to the action form (`manage_ruleset (action: import_supplementary/remove_supplementary)`); the waiver disposition is recorded here under DECISIONS.md section (5). Implementation: `manage_ruleset` gains `import_supplementary` (inline Wisdom or deterministic Markdown-heading extraction, SHA-256 content hash, Novel-scoped `supplementary_rulesets`) and `remove_supplementary`; `manage_synthesis (action: list)` surfaces supplementary Wisdom tagged `supplementary:<slug>` even before synthesis runs; `spec_health` reports `supplementary_rulesets` and `supplementary_gap`. NOVEL state `supplementary_rulesets` persists through every serialize/deserialize path. |
| Waiver (5) | The reference `holonovel` build registers ruleset-derived tools at build time and does not implement runtime extraction of supplementary mechanics into conformant MCP tool schemas. The MCP SDK does support runtime tool registration (`registerTool`/`remove()`/`sendToolListChanged`), so the limitation is build scope, not stack capability — REQ-372d is invoked on that scope basis. Per REQ-372d, supplementary import is limited to Ruleset Wisdom — mechanics from supplementary sources require a full rebuild. REQ-373 (`dynamic tool registration`) remains an intended gap (bucket E) under this waiver; T424 exercises the waiver branch (no tools registered). The waiver re-evaluates on each builder version. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 364, E 113); typecheck 0 errors; test:supplementary 2/2 (T423/T424 waiver branch); test:tool-definitions 6/6 (T511 against the 32-tool recorded budget, unchanged); version-check OK |
| Follow-up | N2 (durable agent tasks REQ-522–530) and N3 (perception ledger REQ-540–545) remain on ROADMAP.md. Dynamic tool registration (REQ-373) remains waived/E pending a stack that supports it. |

### Holonovel Spec Update — 2026-09-24 (M2c: Knowledge-Graph Projection)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.30 Knowledge-Graph Projection (REQ-510–514), completing M2. Declared a derived, session-scoped read-only surface in §7.7.0 (not a Novel property group; never persisted; never writes state), so no §7.7 property-table change and no property-group count change (stays 36). REQ-407 names the knowledge-graph surface. New tool `manage_graph` (build/status/get/nodes/edges/neighbors); REQ-429 recorded budget 31 → 32. Implementation: `src/core/graph.ts` (deterministic node/edge projection over characters, NPCs, lore, factions, rooms, and relationships; SHA-256 source fingerprint; typed edges relates_to/located_in/holds_territory; scope-filtered reads). `StateManager.knowledgeGraph` is session-scoped and non-persisting. No new §7.6 config. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `3d1b471c…`; bucket A 0, B 0, C 363, E 113); typecheck 0 errors; test:graph 5/5 (T600–T604); test:tool-definitions 6/6 (T511 against the 32-tool recorded budget); version-check OK |
| Follow-up | M2 (corpus, semantic index, knowledge graph) is complete. M3–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M2b: Build-time Semantic Index)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.29 Build-time Semantic Index (REQ-504–509) as M2b. The index is declared a derived, session-scoped advisory surface in §7.7.0 (not a Novel property group; never persisted; never writes state), so there is no §7.7 property-table change and no property-group count change. REQ-407 names the semantic-index surface. New tool `manage_index` (build/status/list/search/relations); REQ-429 recorded budget 30 → 31. Implementation: `src/core/semantic.ts` (offline tokenization + term-vector cosine, SHA-256 source fingerprint, deterministic clustering and equivalent/related relation derivation, scope-filtered deterministic ranking with no outbound network). `StateManager.semanticIndex` is session-scoped and non-persisting. No new §7.6 config. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `c9df60e2…`; bucket A 0, B 0, C 358, E 113); typecheck 0 errors; test:index 6/6 (T594–T599); test:tool-definitions 6/6 (T511 against the 31-tool recorded budget); version-check OK |
| Follow-up | M2c (knowledge-graph projection) and M3–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M2a: Knowledge Corpus and Access Control)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.28 Knowledge Corpus (REQ-496–503) as M2a of the feature-parity program. New §7.7 property group `Knowledge Corpus` (Knowledge-carrying) with one §7.7.1a row: Knowledge Corpus → Lore (P54). REQ-407 names the corpus surface. Property-group count statements updated 35 → 36 (§6.5, REQ-374a, T425, T439). New tool `manage_corpus` (register/list/get/route/grant/deny/access/consume/acquisitions); REQ-429 recorded budget 29 → 30. Implementation: `src/core/corpus.ts` (cold registration, source-profile domain routing, four-way access predicate public/domain/grant minus deny, four consumption modes, acquisition ledger, first/second-person deixis left unresolved). Novel `corpus_documents`/`corpus_access`/`corpus_consumption` persisted through every serialize/deserialize path. No new §7.6 config. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `ad0ecd29…`; bucket A 0, B 0, C 352, E 113); typecheck 0 errors; test:corpus 8/8 (T586–T593); test:tool-definitions 6/6 (T511 against the 30-tool recorded budget); version-check OK |
| Follow-up | M2b (build-time semantic index) and M2c (knowledge-graph projection) remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M1d: Causal Transition Validation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.27 Causal Transition Validation (REQ-484–495), completing the four bottom-line M1 items. New §7.7 property groups `Causal State` (Spatial) and `Transition Ledger` (Narrative-memory) with two §7.7.1a rows: Causal State → Scene (P13, naming TTRPG_CAUSAL_VALIDATION/LATENT_TRANSITIONS) and Transition Ledger → Lore (P16); an admission-decision catalog paragraph added to §7.7.1. §7.6 adds three configs (two behavioral coupling per P13, one storage). REQ-407 names the causal-state surface. Property-group count statements updated 33 → 35 (§6.5, REQ-374a, T425, T439). New tool `manage_causal` (propose/admit/reject/list/state/ingress) and resource `causal://state`; REQ-429 recorded budget 28 → 29. Implementation: `src/core/causal.ts` (scope-coordinate validation, location exclusivity, ordered scalar, optimistic version + idempotency, latent transitions, structural causal–epistemic firewall); Novel `causal_slots` + `transition_ledger` persisted through every serialize/deserialize path; `manage_causal` with badge gating. The plan's suggested Causal→World (P14) and Ledger→Story Journal (P31) rows were adjusted to P13/P16 because the source archetypes did not match (P14/P31 source is Temporal). |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `fa83f1fd…`; bucket A 0, B 0, C 344, E 113); typecheck 0 errors; test:causal 12/12 (T574–T585); test:tool-definitions 6/6 (T511 against the 29-tool recorded budget); version-check OK |
| Follow-up | The four bottom-line M1 items (event log, belief, identity, causal) are complete. M2–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M1c: Character Identity Firewall)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.26 Character Identity (REQ-473–483) as M1c of the feature-parity program. Identity state is declared a self-contained Roster-tier surface in §7.7.0 (no §7.7 property groups, no coupling rows) and named in REQ-240a's roster-preservation clause. §7.6 adds `TTRPG_IDENTITY_AUTO_ACCEPT_AUTHORED` (build-time) and `TTRPG_IDENTITY_MAX_CANDIDATES` (storage). REQ-407 names the identity surface. New tool `manage_identity` (stage/accept/reject/list/snapshot/bootstrap) and resource `identity://<character>`; REQ-429 recorded budget 27 → 28. Implementation: `src/core/identity.ts` (staged candidates, stability classes, perspectives, deterministic version-keyed kernel, card-bootstrap exclusions, developmental proposal-only); `RosterEntity.identity` persisted through `saveRoster`/`loadRoster`/`addToRoster`; `manage_identity` with badge gating; identity is never written by play, belief, or memory. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `b763ab3c…`; bucket A 0, B 0, C 332, E 113); typecheck 0 errors; test:identity 11/11 (T563–T573); test:tool-definitions 6/6 (T511 against the 28-tool recorded budget); version-check OK |
| Follow-up | M1d (causal transition validation) and M2–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M1b: Belief and Evidence Reconciliation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.25 Belief and Evidence (REQ-461–472) as M1b of the feature-parity program. New §7.7 property groups `Evidence` and `Belief State` (Knowledge-carrying) with three §7.7.1a rows: Evidence → Belief State (P54, naming TTRPG_BELIEF_RECONCILIATION/ACCEPT_THRESHOLD/DECISION_MARGIN), Belief State → Lore (P54), Belief State → Scene (P40). §7.6 adds four configs (three behavioral coupling per P54, one storage). REQ-407 names the belief/evidence surface. Property-group count statements updated 31 → 33 (§6.5, REQ-374a, T425, T439). New tool `manage_belief` (list/get/evidence/admit/retract/conflicts/reconcile), REQ-429 recorded budget 26 → 27. Implementation: `src/core/belief.ts` (deterministic polarity-independent reconciliation, noisy-OR correlated-source collapse, durable/volatile/single-value families, idempotent recompute); Novel `evidence` + `belief_state` persisted through every serialize/deserialize path; `manage_belief` in `index.ts` with badge gating. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `eb4776e2…`; bucket A 0, B 0, C 321, E 113); typecheck 0 errors; test:belief 12/12 (T551–T562); test:tool-definitions 6/6 (T511 against the 27-tool recorded budget); version-check OK |
| Follow-up | M1c (identity firewall), M1d (causal transition validation), M2–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (convention hardening: tool budget, count guards, version flow)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + tooling — three methodology findings from the M1a AAR. (1) REQ-429 reworded from a fixed "at most twenty-six tools" ceiling to a recorded-budget discipline: the catalog SHALL match a DECISIONS.md budget, and adding a tool requires updating that budget and its per-tool justification (REQ-021) in the same change. Appendix F T511 reworded; `test-tool-definitions.ts` now reads the recorded budget from DECISIONS.md (no hardcoded count); T536's `>= 26` lower bound left as-is. (2) Count guards: `scripts/lib/req-checks.ts` gains `checkPropertyGroupCount` (flags a hardcoded §7.7 property-group count) and `checkBuildPhaseMapCounts` (compares the build-phase-map §5-subsection declaration to the actual `### 5.N` headings); both invoked by `scripts/validate.ts` as WARNINGs; §7.7 prose drops "thirty-one property groups" (the table is canonical); `scripts/test-req-checks.ts` gains four self-test cases. (3) Version flow: `scripts/version-bump.ts` now targets the later of the root version and the latest dated CHANGELOG entry (REQ-107a), writes root `package.json`, and syncs `holonovel/server.json`; `scripts/build-order.ts` always runs version-bump (step 5). AGENTS.md pre-commit checklist updated. |
| Reused | spec, extraction, lockfile |
| Verification | assemble + check:fast 0 errors (spec hash `3f03d60f…`; bucket A 0, B 0, C 309, E 113); root + holonovel typecheck 0 errors; test:validators 10/10 (4 new); test:tool-definitions 6/6 (T511 against the recorded budget); test:security T536 ok; version-check OK incl. server.json |
| Follow-up | None. M1b–M1d and M2–M5 remain on ROADMAP.md. |

### Holonovel Spec Update — 2026-09-24 (M1a: Temporal Event Log and Branching)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — adds §5.24 Temporal Event Log and Branching (REQ-455–460) as the first milestone of the feature-parity program. New §7.7 property group `Event Log` (Narrative-memory) with two §7.7.1a coupling rows (Event Log → Lore, P16; Event Log → NPC, P33); §7.6 config `TTRPG_EVENT_LOG_MAX_ENTRIES` (storage, non-behavioral); REQ-407 never-truncated list gains the event-log surface; §5 section map and build-phase-map file index updated. Implementation: `src/core/event-log.ts`; Novel-scoped `event_log` + `branch_lineage` persisted through every serialize/deserialize path (`state.ts`, `index.ts`); `manage_session (action: event/history)` and `manage_novel (action: branch)`; scene-set and story-record append observations (REQ-455). Tool budget (REQ-429) unchanged — no new tool. Gate-classification table (REQ-137a) remains absent per the recorded Closed-P3 disposition; the new actions are enumerated here instead. |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; test:event-log 6/6 (T545–T550); assemble + check:fast 0 errors (spec hash `45b4c33f…`; bucket A 0, B 0, C 309, E 113); build-order fingerprints synced (`data_format 4db813d8…`) |
| Follow-up | M1b (belief/evidence reconciliation), M1c (identity firewall), M1d (causal transition validation) remain on ROADMAP.md; each is a separate Phase-2 plan. |

### Holonovel Server Change — 2026-09-10 (prose Parameter Semantics on high-arity tools)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — closes the TDQS Parameter Semantics gap flagged in the verb_noun follow-up. All 23 tools with four or more parameters gained a "Parameters by action:" clause in their descriptions, stating which parameters apply to each action in prose rather than only in the JSON Schema `.describe()` calls (REQ-450), without restating each parameter's meaning or default (REQ-392 non-duplication). T536 in `scripts/test-security.ts` strengthened to assert every ≥4-parameter tool carries the clause and names each parameter in prose — the prior assertion checked annotations and action enumeration only. |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; test:security 7/7 (T536 strengthened); test:tool-definitions 6/6 (T509 26/26 tools, 265 parameters); test:all green; assemble + check:fast 0 errors (spec hash unchanged `772cef9d…`; bucket A 0, B 0, C 303, E 113) |
| Follow-up | Glama re-index after deploy reflects the prose Parameter Semantics on the 23 ≥4-parameter tools; TDQS Parameter Semantics per-tool scores expected to rise toward 5/5. |

### Holonovel Server Change — 2026-09-10 (verb_noun tool rename + undo/redo/help consolidation)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | spec + implementation — the 28-tool action-discriminator surface renamed to a uniform `verb_noun` (snake_case) convention and consolidated to 26 tools (TDQS Naming-Consistency 3→5 target). Content tools became `manage_<noun>` (`manage_lore`, `manage_story`, `manage_note`, `manage_character`, `manage_npc`, `manage_faction`, `manage_relationship`, `manage_vow`, `manage_countdown`, `manage_condition`, `manage_combat`, `manage_world`, `manage_scene`, `manage_novel`, `manage_codex`, `manage_synthesis`, `manage_adventure`, `manage_ruleset`, `manage_session`); mechanics resolvers became `resolve_fate`/`resolve_ironsworn`/`resolve_forged`; the parser became `run_command`; the workflow-decision tool became `respond_decision`; `set_badge` unchanged. `undo`+`redo` folded into `manage_history` (action: undo/redo); `help` folded into `manage_session` (action: discover/category) — this removes the only read-only host tool, so all 26 tools are now command/hybrid (REQ-450 annotation set rebuilt; T536 dropped its read-only assertion). REQ-429 budget 28 → 26 with a uniform-naming clause; the §7.7.1 coupling tokens and validate.ts aliases re-pointed `command (action: …)` → `run_command (action: …)`; REQ bodies, Appendix E/F/T, the §4 glossary, `holonovel/AGENTS.md`, and all 20 harnesses re-pointed. Tool descriptions gained explicit side-effect disclosures on the merged tools. |
| Reused | spec, extraction, tooling |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 303, E 113); full `check` 0 errors (9 proofreading warnings); `validate:sdd --impl-audit=strict` 0 errors; build-order complete (package_format + data_format regenerated); root + holonovel typecheck 0 errors; holonovel test:all green (all scripts, 0 failures incl. T511 26-tool + AGENTS.md sync, T536 annotations) |
| Follow-up | Glama re-index after deploy reflects the 26-tool verb_noun surface; TDQS Naming-Consistency expected 3→5. Per-tool Behavioral-Transparency disclosures were added only to the merged tools — extending them to the remaining content tools is a bounded follow-up for the 5/5 per-tool target. |

### Holonovel Server Change — 2026-09-10 (TDQS tool annotations: all four hints on every tool)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — closed the M8ven directory finding that every tool shipped partial MCP mutation-class hints. `TOOL_ANNOTATIONS` (REQ-450/REQ-015) now enumerates all 28 host tools with all four hints as explicit booleans, classified per the REQ-015 precedence rule (command overrides state-reading, hybrid overrides generation): `help` is read-only (`readOnlyHint: true, idempotentHint: true`), the other 27 are command/hybrid (`destructiveHint: true`), and `openWorldHint` is `false` everywhere (REQ-051 — no network access). The silent `{ readOnlyHint: false, openWorldHint: true }` default is gone: registering a host tool without a map entry now throws, and ruleset-derived tools (REQ-379) compute their own four-hint annotation from `schema.kind` (lookup/search/info → idempotent; roll/table → generation — never destructive). T536 strengthened to assert all four boolean hints on every tool, the read-only `help` classification, and `destructiveHint: true` on each mutating tool. |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; `test:security` 7/7 (T530–T536); `test:tool-definitions` 6/6; `test:all` green except pre-existing T502 (`migrate-user-data` re-stamp drift — fails identically on the unmodified tree, unrelated to this change) |
| Follow-up | M8ven/Glama re-index after deploy reflects the 28-tool four-hint surface; the directory's "32 tools / no test files" counts were stale (the consolidated surface is 28 tools, and tests live in `holonovel/scripts/` as tsx harnesses — now documented in `holonovel/AGENTS.md`) |

### Holonovel Spec Update — 2026-09-10 (full spec-review remediation: tool-surface re-point, state-model/standing-rule reconciliation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — remediation of 31 spec-review findings (SR-1…SR-31). (1) Completed the verb_noun re-point the prior consolidation left partial: the spec now names `manage_session (action: discover/category)` (was `help`), `manage_history (action: undo/redo)` (was `undo`/`redo`), and `respond_decision` (was `respond`) across REQ-067a–c, REQ-041a–c, REQ-116, the REQ-042 series, REQ-140/190/191/192/224, the §7.4 classification table (read-only row now cites ruleset-derived `lookup_<category>` tools), §7.7 pending-workflow row, Appendix F test descriptions, and Appendix T. (2) State-model reconciliation: `badge_scope` canonicalized to `game_master` (REQ-310 campaign memory + `manage_vow` `scope`); Novel-setup flag renamed `characters_present` → `characters_present_step` (REQ-089c); Quick Reference and the §4 glossary `Connection` row aligned to the §7.7 four-tier model. (3) Standing Rule 3 scoped to outbound ("No outbound network access at runtime"); §7.4 `openWorldHint` and §7.6 `TTRPG_PORT` reworded so the inbound transport no longer contradicts REQ-051. (4) Prescriptions → contracts: REQ-452 (dropped `holonovel/scripts/check-conversion-evidence.ts` path), REQ-207a/REQ-247b1/b2 (extraction criteria, magic constants removed), REQ-131a, REQ-313b, REQ-092a/REQ-238a (durability contracts), REQ-194b (regex → behavioral). (5) REQ-064a delegation clause (vs REQ-306/305); REQ-100a latency-as-trend-metric; REQ-097a1 "reached by" cap warning. (6) Minor sweeps: §6.4.1/6.4.2 reorder; §5.13 retitled "Holodeck Coupling Model"; §5 section map synced; "must" → SHALL; §7.6 display annotations; REQ-063c plain-English guard; Appendix D "Editor badge"; Appendix Q version-field note; Appendix S "Confrontation" definition; REQ-002 parent trim; REQ-194a marker syntax; Appendix P Rule-4 scoping; duplicate `---`; "Tier 3 SDD" → "Spec-as-Source (SDD)"; §2 "four groups"; "Story Memory" → "Story Journal"; reading-guide glosses; REQ-211a pins the 18-step handoff count. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors (17 proofreading warnings, incl. readability on the reworded REQ-452/092a/207a/247b1); `--impl-audit=strict` buckets A/B 0 (C 303 / E 113); coupling derivation 59/59; build-order complete (package_format `5fcbdf6f…`, data_format `0e997a32…`); root + holonovel typecheck clean. |
| Follow-up | A full `must`→`SHALL` modal-drift sweep of the remaining lowercase `must` in REQ bodies (REQ-005 and §5.6 prose remain); §5.6 consolidation is a candidate for a future dedicated increment (see review-register SR-9). |

### Holonovel Spec Update — 2026-09-10 (Holodeck config coupling closure + intended-gap whitelist discipline)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — two increments. (1) Holodeck config coupling closure (REQ-388): §7.7.0 pattern rules extended P1–P54 → P1–P59, adding P55–P59 so six previously-untunable behavioral knobs (story-beat retention window, campaign-memory fact budget, auto-record, action budget, narration validation, state-drift gating) each gain a natural-language directive access path; §4 Standing Rule 11 scoped to the REQ-388b behavioral classes, with build-time-only and presentation/display settings exempt and annotated non-behavioral in §7.6; §7.6 behavioral-annotation normalization (`TTRPG_AUTONOMY` dropped its `§7.7.1a` prefix, `TTRPG_SYNTHESIS_AUTO_TRIGGER` gained "couples per P47", five knobs gained P-rule references, `TTRPG_WORLD_PROMINENCE` re-annotated build-time and `TTRPG_NOVEL_PREVIEW_CHARS` presentation). REQ-369a/370a pattern-rule count updated P1–P59; REQ-374a archetype enumeration de-duplicated to a §7.7.0 reference. (2) REQ-454 added (intended-gap whitelist discipline) with a §5.2 coverage-map row — a whitelisted REQ cited in server source must carry a recorded disposition naming the builder/verifier surface that owes it. Implementation: the help tool's category reassignment now renders and the help tool is source-cited and exercised (REQ-067 re-classified to bucket C); `contract-fingerprints.ts` regenerated (dataFormat d029e9f7… → b2665b83…) plus a `check-fingerprint-sync.ts` gate to block stale fingerprints. Appendix F: T420/T421/T434/T450 pattern-rule ranges updated P1–P59, new T544. |
| Reused | extraction |
| Verification | assemble + check:fast 0 errors; `validate:sdd --sdd-strict` 0 errors (6 pre-existing DP-3 warnings); `--impl-audit=strict` buckets A/B 0 (C 303 / E 113); coupling derivation 59/59; typecheck clean; `test:all` green; deploy REQ-418 verified (spec hash 47e4ffd2…, fingerprints match) |

### Holonovel Spec Update — 2026-09-07 (terminology disambiguation: Pattern Buffer families, Gauntlet/Inform/enrichment retirement)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec + implementation — terminology disambiguation across spec and server. Implementation: `run_gauntlet.ts` → `run_pattern_buffer.ts` (the §6.6 Holonovel Pattern Buffer, I1–I18, emits `pattern-buffer-manifest.json`); the S1–S37 Ruleset suite → `run_ruleset_pattern_buffer.ts` (emits `ruleset-pattern-buffer-manifest.json`); npm scripts `test:gauntlet` removed, `test:pattern-buffer` (I-suite) + `test:pattern-buffer-ruleset` (S-suite) wired into `test:all`; harness headers rewritten to the discipline JSDoc (gate role, exit-code contract, REQ-141k/REQ-376a and REQ-108/141/208 citations); server MCP name `inform-holonovel` → `holonovel`; `help` title and package keyword updated; "enrichment" implementation vocabulary retired for "Ruleset Wisdom" (`wisdom.ts`, `wisdomManifest`, `DEFAULT_WISDOM`, `startup_probes.wisdom`) matching §11.4. Spec: §4 Pattern Buffer term family-qualified (Ruleset S1–S37 vs Holonovel I1–I18, pre-2026-08-10 "Gauntlet" noted retired); Session (four senses) and Content-tier glossary rows added; §7.7 Synthesis row scoped so `synthesis (action: revert)` removes only `[supplementary]` items; `[content source]` sentinel reconciled between §7.7.0 and REQ-374a; REQ-306c "Inform parser commands" → "world-model parser commands"; Appendix R rows added for `gauntlet`/`Inform Gauntlet`, `inform-holonovel`, `enrichment`; B3/B4/C parked in the review register. |
| Repaired REQ set | REQ-374a (wording reconciled with REQ-369b/370a); REQ-306c (term fix); §7.7 property table + §7.7.0; §4 terminology; Appendix R |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; typecheck 0 errors (root + holonovel); `check-script-discipline` green; `test:pattern-buffer` 18/18; `test:pattern-buffer-ruleset` all executed blocking pass (20 passed / 6 skipped / 2 blocked / 7 follow-on); `validate-readme` 0 errors (2 pre-existing informational warnings) |

### Holonovel Spec Update — 2026-09-06 (builder-side evidence follow-through)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + tooling + implementation — the AAR 2026-09-06 deferred builder-side evidence pieces shipped as three increments. (1) REQ-452 (conversion evidence verification) + a runnable checker (`holonovel/scripts/check-conversion-evidence.ts`, wired as `check:conversion-evidence`), verifying the converter pin, per-content-type fidelity (≥90%, ≥70% Phase-1 gate), artifact dispositions, and cross-converter verification in DECISIONS.md. (2) REQ-453 (extraction evidence-map parity) + a §5.2 coverage map table (one evidence surface per §5.2 REQ), mechanically enforced by `scripts/validate.ts` (`checkSection52CoverageMap`). (3) A §6.7 update-workflow harness (`holonovel/scripts/test-update-workflow.ts`, wired as `test:update-workflow`) exercising the fingerprint baseline — current-without-mutation, Minor/Major pending-update block, Patch exemption (REQ-098 `_Check:` now T84, T84b). (4) Coverage-register disposition corrected from numeric range to §5.12 section membership, so REQ-354 no longer misreports `implemented`. |
| Repaired REQ set | REQ-098 (T84b `_Check:`); REQ-452, REQ-453 added; §5.2 section-map row extended |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `npm run check` 0 errors (6 pre-existing DP-3 warnings); typecheck clean; `check-script-discipline` green; `test-update-workflow` 3/3 pass; `check-conversion-evidence` waived (ruleset-free) and fails strict on a sub-90% / pending fixture |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial structural reconciliation)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec + validator — closed the structural reconciliation backlog without normative change. Validator: §6.6 Pattern Buffer coverage map now accepts family-level REQ IDs (prefix fallback, consistent with REQ citations); section headings followed by fixture code blocks, deeper subheadings, or a `---` divider are no longer reported empty; magic-number and untiered-threshold scans stop matching section references ("§6.3"), test-table rows, and normative gate definitions. Spec: wired 21 Appendix F tests into their target REQ `_Check` lines, removed T23 (superseded by T87), reworded one "the only" annotation to "the sole", and tied the sampling-floor to the classification profile. REQ-101a note: diff-only prose edits, no new assumptions, no re-audit required. |
| Repaired REQ set | test wiring: REQ-011c (T182), REQ-025c (T165/T166/T170), REQ-079j2 (T206/T287), REQ-080g2 (T102/T288), REQ-082c (T205), REQ-138b (T167), REQ-139 (T168), REQ-158b (T193), REQ-163b (T198), REQ-167b (T202), REQ-193b (T494), REQ-291d (T337), REQ-306e (T485), REQ-420 (T503), REQ-424 (T504), REQ-426c (T508), §6.6 (T169) |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors; 6 DP-3-accepted warnings remain — three metric-name false positives whose "MUST" is a named §6.5 convergence metric (`MUST-coverage` in REQ-208a, `MUST coverage` in REQ-244b, `MUST-action coverage` in REQ-383a), one genuine RFC-2119 `MUST` verb (REQ-162b, "tools MUST pass the Pattern Buffer"), and two narrative-prose grade readings (reading guide "Phased artifact model", mission "Ruleset package model") that cannot reach the grade-12 bar without removing required REQ citations or canonical Spec-Kit phase names |
| Note | Result of the reconciliation campaign: machine-flagged warnings 676 → 6; the 6 residual are documented DP-3 non-actionable, not a parallel backlog. |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial structural cleanup)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — resolved the deferred ambiguity-scan items (hedge words, "or equivalent" phrases, vague qualifiers, "should" obligations) and the non-canonical "Section N" cross-references; cleared ~20 residual proofreading warnings introduced or missed across the earlier clarity increments (REQ-041c, REQ-078c1, REQ-109c1–c3, REQ-141h, REQ-219a2, REQ-340a, REQ-345a/b, REQ-352a, REQ-357a, REQ-360a, REQ-369b, REQ-370b, REQ-371b, REQ-373a1, REQ-377a, REQ-379b, REQ-380b). No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. Four warnings remain accepted per DP-3: the "MUST" convergence-metric names (REQ-162b, REQ-208a, REQ-244b, REQ-383a). |
| Repaired REQ set | ambiguity: REQ-077f, REQ-114a, REQ-127a, REQ-157b, REQ-204a, REQ-221a, REQ-226a, REQ-308b, REQ-327a, REQ-345b, REQ-348b, REQ-396; residual proofreading: REQ-041c, REQ-078c1, REQ-109c1, REQ-109c2, REQ-109c3, REQ-141h, REQ-219a2, REQ-318b, REQ-340a, REQ-345a, REQ-352a, REQ-357a, REQ-360a, REQ-369b, REQ-370b, REQ-371b, REQ-373a1, REQ-377a, REQ-379b, REQ-380b |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors |
| Note | Remaining warning classes — Pattern Buffer coverage-map aggregate-vs-sub-part drift (63), uncited test IDs (22), empty fixture/section headings (14), and assumption audit (13 untiered thresholds/magic numbers/absolute language) — are structural reconciliation, not prose clarity; they remain as the tracked backlog. |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.21–5.23)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.21–5.23 base-capability bodies (Fate stress and consequences, Ironsworn progress tracks, Forged in the Dark action roll): condition-stacked enumerations separated per item. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.21: REQ-437; §5.22: REQ-440; §5.23: REQ-441 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.21–5.23 REQ set |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.19+§5.20+§6)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.19 State Persistence Guardrails, §5.20 Narrative Turn Conventions, and §6 Build Process bodies (state-persistence directive, state ledger token, no-mutation and drift detection, roll-to-commit and auto-moment, backup-restore regression, persist-tools, turn-handoff, Pattern Buffer traceability and input-validation convergence metrics, blocking classification, structured failure diagnostics): passive → active, >45-word and backtick-merged sentences split, enumerations separated, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. One warning accepted per DP-3: REQ-208a "MUST-coverage" (frozen convergence metric name). |
| Repaired REQ set | §5.19: REQ-400, REQ-403b, REQ-406, REQ-407; §5.20: REQ-412; §6: REQ-098, REQ-108a, REQ-108b, REQ-141a, REQ-141b, REQ-141c, REQ-141d, REQ-141f, REQ-141g, REQ-141h, REQ-141j, REQ-142a, REQ-208a, REQ-208b, REQ-300 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.19+§5.20+§6 REQ set (REQ-208a "MUST-coverage" accepted per DP-3) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.13–5.18)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.13–5.18 bodies (Holodeck archetype taxonomy and coupling derivation, Ruleset Wisdom as rendered reality, archetype coverage, wisdom coupling rate, Pattern Buffer traceability, supplementary ruleset import, dynamic tool registration, mechanical coupling extraction/verification, multi-ruleset tool namespacing, Novel ruleset binding, ruleset-scoped tool gating, extraction isolation, host ruleset health, cross-ruleset switching and import rejection, Codex ruleset annotation, ruleset package format/install/conformance, workflow entry points): passive → active, >45-word and backtick-merged sentences split, enumerations separated, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. One warning accepted per DP-3: REQ-383a "MUST-action coverage" (frozen convergence metric name). |
| Repaired REQ set | §5.13–5.18: REQ-369b, REQ-370b, REQ-371b, REQ-372b, REQ-372c, REQ-373a1, REQ-373a2, REQ-375a, REQ-375b, REQ-376a2, REQ-377a, REQ-377b, REQ-377c, REQ-378a, REQ-379b, REQ-380a, REQ-380b, REQ-381a, REQ-382a, REQ-382b, REQ-384b, REQ-387a, REQ-389a, REQ-389c, REQ-390b, REQ-392, REQ-394, REQ-396, REQ-398, REQ-420, REQ-422, REQ-424, REQ-430, REQ-432b |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.13–5.18 REQ set (REQ-396 "or equivalent" deferred to the structural increment per plan; REQ-383a "MUST-action coverage" accepted per DP-3) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.11+§5.12)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.11 Ruleset-Free Build Mode and §5.12 Narrative Architecture bodies (ruleset-free build and entity creation, scene beat taxonomy, beat-accelerated countdowns, dramatic pacing, pacing-triggered autonomy, narrative arc visibility, Codex beat sequences, faction/NPC autonomy, goal coordination, discovered consequences, player-facing spatial surface, scene description from world-model state, unified intent resolution, voice example feedback, background-derived knowledge, the coupling advisories REQ-355–365, observer narrative surface, narrative coherence attestation): passive → active, >45-word and backtick-merged sentences split, enumerations separated, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.11: REQ-218b, REQ-219a2, REQ-219b; §5.12: REQ-335b, REQ-338b, REQ-339a, REQ-339d, REQ-340a, REQ-341a, REQ-341b, REQ-341c, REQ-342a, REQ-342b, REQ-343c, REQ-343d, REQ-344a, REQ-345a, REQ-345b, REQ-346a1, REQ-346b, REQ-347a, REQ-348c, REQ-349b, REQ-350b, REQ-351a, REQ-351b, REQ-352a, REQ-355a, REQ-355b, REQ-356a, REQ-357a, REQ-357b, REQ-358b, REQ-359a, REQ-359b, REQ-360a, REQ-360b, REQ-361a, REQ-362a, REQ-362b, REQ-363a, REQ-363b, REQ-364a, REQ-365b, REQ-366a, REQ-366c |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.11+§5.12 REQ set (2 ambiguity items — REQ-348b "normally" and REQ-345b "reasonable" — deferred to the structural increment per plan) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.10)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.10 World-Model Layer bodies (world-model state tier, parser command dispatch, verb coverage tiers, action hints, device/vehicle kinds, extended property contracts, extended parser vocabulary, narrative-intent verbs, room description generation, world-model CRUD, property tracking, kind contracts, hybrid conversion, procedural generation, world-model resources and surface prominence, constraint overrides, scene/NPC-world coupling, property propagation, countdown-world effects): passive → active, >45-word and backtick-merged sentences split with prose leads, enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.10: REQ-195a, REQ-195b, REQ-196b, REQ-196c, REQ-196d, REQ-196e, REQ-197b, REQ-197c, REQ-200, REQ-202a, REQ-202b, REQ-222c, REQ-284a, REQ-309c, REQ-309d, REQ-309e, REQ-316b, REQ-317d, REQ-318a, REQ-318b, REQ-319b, REQ-319c, REQ-319d, REQ-320a, REQ-320c, REQ-325c, REQ-326b, REQ-326c, REQ-327a, REQ-367b1, REQ-368a, REQ-368b, REQ-368c, REQ-368e |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.10 REQ set (1 ambiguity item — REQ-327a "or equivalent" — deferred to the structural increment per plan) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.9)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the §5.9 Novel Persistence and Transport bodies (Novel lifecycle, retention, switching, rename, description, listing, info, setup, genre declaration, adventure and encounter generation, genre-filtered generation, Novel persistence, metadata, lorebook and Novel interchange, Novel health, initialization order, backup rotation, clone, archive): passive → active, >45-word and backtick-merged sentences split with prose leads, field and scope enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.9: REQ-088c, REQ-088f, REQ-088g, REQ-088h1, REQ-089a, REQ-090c, REQ-090d, REQ-092h1, REQ-093a, REQ-093b, REQ-096b, REQ-096d1, REQ-096d2, REQ-096f, REQ-096g, REQ-096h, REQ-096i1, REQ-097a1, REQ-117, REQ-131a, REQ-238a, REQ-256a, REQ-257a, REQ-258a, REQ-258b, REQ-295b, REQ-295c, REQ-334a, REQ-334b |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.9 REQ set |
| Note | 1 ambiguity item — REQ-092h1 "normally" — deferred to the structural increment per plan |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.8 part 2)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the remaining ~63 §5.8 Synthesis/Lore/Macros bodies (player synthesis, synthesis tool and auto-trigger, confidence model, badge_briefing and dashboard surfaces, rebuild contract, narrative voice profiles, synthesis model and update consistency, status dashboard, per-module toggle, spec-driven-update population, convergence cache key, pre-computed synthesis manifest, macro system, audit compression, scene type tagging, scene transition hook, secrets/knowledge): passive → active, >45-word and backtick-merged sentences split with prose leads, enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. One warning accepted per DP-3: REQ-244b "MUST coverage" (frozen convergence metric name). |
| Repaired REQ set | §5.8: REQ-086a, REQ-086b, REQ-125a, REQ-130b, REQ-226b, REQ-227a, REQ-228a, REQ-228b, REQ-228c, REQ-230a, REQ-234a, REQ-234b, REQ-234c, REQ-234d, REQ-243a, REQ-243b, REQ-243c, REQ-244a, REQ-244b, REQ-244d, REQ-245a, REQ-245c, REQ-245d, REQ-245e, REQ-261b, REQ-261d, REQ-262a, REQ-263a, REQ-264b, REQ-265b, REQ-265c, REQ-266a |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.8 part 2 REQ set (REQ-226a "or equivalent" deferred to the structural increment per plan; REQ-244b "MUST coverage" accepted per DP-3) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.8 part 1)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the first ~64 §5.8 Synthesis/Lore/Macros bodies (story journal, campaign memory, synthesis boundaries, narrative directive, prompt section ordering and token vocabulary, dynamic lore, sticky counter decay, lore-world coupling, independent verification obligation, action suggestions/surfacing, suggestion coverage, synthesis reversion, granular synthesis activation): passive → active, >45-word and backtick-merged sentences split with prose leads, keyword and field enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.8: REQ-080e, REQ-081b, REQ-082a, REQ-083a, REQ-083d, REQ-083f, REQ-084a1, REQ-084a2, REQ-084a3, REQ-084b4, REQ-103b, REQ-103c, REQ-114b, REQ-158b, REQ-185b, REQ-185c, REQ-186b, REQ-246b1, REQ-246b2, REQ-260a, REQ-310b, REQ-310d, REQ-310e, REQ-310g, REQ-328a |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.8 part 1 REQ set (1 ambiguity item — REQ-114a "should" — deferred to the structural increment per plan) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.6 part 3)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the final ~86 §5.6 bodies (fingerprinting and state integrity, pause/resume context, factions, entity relationships, session segmentation, clock types, audit compaction, checkpoints, notes, server notes, adventure structure extraction/navigation, adventure generation lifecycle, and the Codex family): passive → active, >45-word and backtick-merged sentences split with prose leads, field/parameter enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.6: REQ-044, REQ-065b, REQ-065c, REQ-065d, REQ-065f, REQ-073a1, REQ-132b, REQ-132c, REQ-132e, REQ-171b, REQ-232a, REQ-232b, REQ-232c, REQ-232d, REQ-233b3, REQ-236b, REQ-236c, REQ-237b1, REQ-239b, REQ-241a, REQ-241b, REQ-242a, REQ-242c, REQ-247a, REQ-247b1, REQ-247b2, REQ-247c, REQ-250a, REQ-250c, REQ-285a, REQ-302b, REQ-313b, REQ-314c, REQ-321b, REQ-321c, REQ-321d, REQ-321e, REQ-321f, REQ-321g, REQ-321h, REQ-321i, REQ-321j, REQ-321k, REQ-332a, REQ-332b |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.6 part 3 REQ set |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.6 part 2)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the next ~87 §5.6 bodies (scene-state ledger, structured scene fields, fast-forward, entity presence, NPC memory model, personality/voice fields, connection counter, property-group cardinality, adventure modules and catalog, adventure synthesis linkage): passive → active, >45-word and backtick-merged sentences split with prose leads, field and parameter enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Repaired a fragment lead in REQ-307a ("`last_location` field, derived…") and reworded the REQ-282a "Avoid:" counsel to drop a stray modal. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.6: REQ-069c, REQ-076a1, REQ-076b2, REQ-076b3, REQ-076b7, REQ-077a, REQ-077b, REQ-077d, REQ-077e, REQ-077f, REQ-079a, REQ-079b, REQ-079c, REQ-079d, REQ-079e, REQ-079f, REQ-079g, REQ-079h, REQ-079j1, REQ-126b, REQ-128a, REQ-129b1, REQ-129c, REQ-165a, REQ-166a, REQ-171a, REQ-173a, REQ-173b, REQ-229a, REQ-229b, REQ-229c, REQ-229d, REQ-252a, REQ-252b, REQ-252c, REQ-255b, REQ-255c, REQ-282a, REQ-282b, REQ-282d, REQ-292b, REQ-292c, REQ-292d, REQ-307a, REQ-307b, REQ-308b, REQ-311b, REQ-311c, REQ-311f |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.6 part 2 REQ set (3 ambiguity items — REQ-077f "should", REQ-127a "or equivalent", REQ-308b "appropriate" — deferred to the structural increment per plan) |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.6 part 1)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across the first ~87 §5.6 State/Lifecycle/Entities bodies (Core State and Lifecycle plus the start of the Entities subsection): passive → active, >45-word and backtick-merged sentences split with prose leads, field and parameter enumerations separated per item, condition stacks unpacked, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Repaired garbled leads in REQ-174a ("purposes when it") and REQ-279a ("SHALL synthesis (action: run)") into explicit condition lists without changing their criteria. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.6: REQ-040b, REQ-040d, REQ-041b, REQ-043a, REQ-043b, REQ-043c, REQ-072a1, REQ-072a2, REQ-072c1, REQ-072c2, REQ-072e, REQ-072g, REQ-074c, REQ-075c, REQ-119c, REQ-119d, REQ-122a, REQ-122b, REQ-168a, REQ-174a, REQ-174b, REQ-175a, REQ-203, REQ-204b, REQ-205a, REQ-205c, REQ-206b, REQ-217a, REQ-217b, REQ-217d, REQ-221b, REQ-279a, REQ-289a, REQ-289c, REQ-329a |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for the §5.6 part 1 REQ set |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.5+§5.7)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across §5.5 Badges and Access and §5.7 Determinism/Safety/Performance: passive → active, >45-word and backtick-merged sentences split with prose leads, slider/field/group enumerations separated per item, sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Removed the stray "(added)" annotation from REQ-100d's acceptance-criterion marker. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.5: REQ-133a, REQ-133b, REQ-220a, REQ-220b, REQ-220c, REQ-223a, REQ-223b, REQ-223c, REQ-304a, REQ-306b, REQ-306c, REQ-306g, REQ-109e, REQ-281a, REQ-281b, REQ-286a, REQ-286b, REQ-159a, REQ-159b, REQ-180a, REQ-150b, REQ-211a, REQ-211b, REQ-135b; §5.7: REQ-213c, REQ-291a, REQ-291b, REQ-291c, REQ-157a, REQ-157b, REQ-052, REQ-100d, REQ-417, REQ-055a, REQ-312d2, REQ-253a, REQ-253b, REQ-251a, REQ-251c, REQ-050c, REQ-410 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors, zero attributable prose warnings for §5.5/§5.7 |

### Holonovel Spec Update — 2026-09-06 (zero-findings editorial §5.3–5.4 + §5.1–5.2 disposition backfill)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — prose clarity pass across §5.3 Tools/Resources/Lookups and §5.4 Decision workflows: passive → active, >45-word sentences split, backtick-led field enumerations led with prose (so splitSentences splits them), condition stacks unpacked, ambiguous sentence-initial pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:` citations are byte-identical. Assumption-audit note (REQ-101a): diff-only prose edit, no new assumptions, no re-audit required. |
| Repaired REQ set | §5.3: REQ-020a, REQ-020b, REQ-022a, REQ-023b, REQ-024b, REQ-025b1, REQ-025b2, REQ-025c, REQ-057a, REQ-059b, REQ-063a, REQ-063b, REQ-078a, REQ-078c1, REQ-078c2, REQ-078c3, REQ-078c4, REQ-078d, REQ-105, REQ-107b, REQ-110, REQ-138a, REQ-160a, REQ-162a, REQ-169a, REQ-169b, REQ-182a, REQ-182b, REQ-183a, REQ-296a, REQ-296c, REQ-388a, REQ-388b, REQ-399a, REQ-411, REQ-413, REQ-414; §5.4: REQ-042e, REQ-151b, REQ-181a, REQ-192, REQ-224a, REQ-235b, REQ-399b. Backfilled increment 1 disposition (§5.1–5.2, commit 662efa1). One warning accepted per DP-3: REQ-162b `MUST pass the Pattern Buffer` (frozen normative verb). |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; `validate:sdd` 0 errors (residual attributable warning: REQ-162b DP-3 exception only) |

### Holonovel Spec Update — 2026-09-06 (OWASP crosswalk + security hardening + TDQS)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — OWASP application and tool-definition quality. Appendix P repaired (stale §10 adversarial-round citations → current S6/S15/S19/S21; DoS row now cites REQ-129 caps) and gained P.1 OWASP Crosswalk (Top 10:2025 + LLM Top 10:2025 → surface → mitigation → disposition). New security REQs in §5.7 (REQ-444 import inertness, REQ-445 error disclosure, REQ-446 provenance, REQ-447 audit cap, REQ-448 security-event audit, REQ-449 mutation ceiling) and REQ-450 TDQS-conformant tool definitions in §5.3; T530–T536 + coverage-map rows + Appendix C.3 indirect-injection fixture + G3 extension + §6.4.2 annotation requirement. Implementation: `state.ts` audit cap (`TTRPG_AUDIT_MAX_ENTRIES`) + security-event tagging + `registerAiMutation` ceiling; `index.ts` audits badge switches/imports/exports/package install/remove, adds install provenance, closes a real disclosure bug (Player could read GM-only lore via `lore (action: get/list)`), adds per-tool MCP annotations, and enriches the `ruleset` description. New `test-security.ts` harness (T530–T536) wired into `test:all`. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 302, E 110); full `check` 0 errors; `validate:sdd --impl-audit=strict` 0 errors; holonovel typecheck 0 errors; holonovel test:all green (security 7/7, fingerprints 8/8 incl. T499 after package_format advance); package_format advanced `8be21bb36555…` → `cd74fa3c3c3c…`, data_format unchanged `daff3d95da3b…` |
| Follow-up | Glama re-index after deploy will reflect the 28-tool annotated surface; TDQS per-tool scores are expected to rise on Behavior/Completeness/Parameters dimensions |

### Holonovel Spec Update — 2026-09-04 (content-integration completion)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — base-capability and NPC-mind content integrated into the remaining whole-state surfaces. (1) Audit wiring (REQ-040a): every fate/ironsworn/forged mutating op and roll action now records an audit entry, closing the silent gap in `audit://novel`, `session (action: compress)`, and `audit_delta` subscriptions. (2) NPC mind is contracted as Novel-tier state: a §7.7.0 class contract plus enumeration clauses in the clone/checkpoint/archive REQ bodies (REQ-240a/241a/334b/075f); T278/T279/T381 exercise NPC-mind preservation. (3) The significant-roll criterion (REQ-174a) and roll-to-commit marker (REQ-404) now name the base-capability dice-resolution actions, with uncommitted-roll markers pushed per consequence-carrying roll. (4) The §5.19 persistence directive and never-truncated tool list (REQ-400/407) include the base-capability state tools. (5) Appendix M + the pre-commit checklist gain the audit/guardrail/lifecycle delta-integration items. Recorded (not fixed): the DECISIONS.md gate-classification table (REQ-137a) is absent and T151 unimplemented — Closed-P3 in the review register. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 295, E 110); build-order complete (package_format unchanged `8be21bb36555…`, data_format advanced `2ea28e527863…` → `daff3d95da3b…`); root + holonovel typecheck 0 errors; holonovel test:all green (persistence 25/25 incl. NPC-mind clone/archive, backfill 64/64 incl. NPC-mind checkpoint revert, guardrails 12/12 incl. base-capability roll-to-commit + persist-tools, fate 7/7 incl. audit coverage, ironsworn 4/4, forged 5/5, competitive-gaps 12/12, tool-definitions 6/6) |
| Follow-up | deployed instance: run `migrate-user-data` to re-stamp Novels written under the prior data-format fingerprint (inert `[data-stale]` flags until then, REQ-423) |

### Holonovel Spec Update — 2026-09-04 (Novel save-file integration)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — Novel save-file integration repair (spec-review SR-1…SR-7): host base-capability state (REQ-434–443) is now contracted as Novel-tier state included in clone (REQ-240a), checkpoint snapshots (REQ-241a), archive/unarchive (REQ-334b), and interchange, via a §7.7.0 class-contract sentence plus REQ-body enumeration clauses; the §7.7 tier table names the base-capability and NPC-mind surfaces. The stale `novelToJSONState` serializer in `holonovel/src/index.ts` gained `fate`/`ironsworn`/`forged`, fixing clone and checkpoint_restore silently dropping base-capability state. REQ-088d/092d end-of-life wording reconciled to the `.trash/` retention model (REQ-117, REQ-238); REQ-092b/c + REQ-238b backup naming swept to the `.bak.1..N` chain; REQ-423 data-format fingerprint scope widened to §5.6 + §5.21–§5.23 (NPC-mind and base-capability shapes now advance the fingerprint); REQ-088f names the `TTRPG_NOVEL` resolution key (internal slug via the REQ-065 registry) and REQ-088h2's criterion names the misnamed-file case; the constitution Novels row lists archive/unarchive + genre. Tests T159/T278/T279/T381 catalogue rows and harness assertions now exercise base-capability preservation. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 295, E 110); full `check` 0 errors (validate:sdd 0 errors, validate-readme 0 errors, script-discipline PASS); `validate:sdd --impl-audit=strict` 0 errors; build-order complete (package_format unchanged `8be21bb36555…`, data_format advanced `ee985fb7781f…` → `2ea28e527863…`); holonovel typecheck 0 errors; test:persistence 25/25, test:backfill 64/64 |
| Follow-up | deployed instance: run `migrate-user-data` to re-stamp Novels written under the prior data-format fingerprint (inert `[data-stale]` flags until then, REQ-423) |

### Holonovel Spec Update — 2026-09-04 (integration repair)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + tooling — integration repair of the 2026-09-03/04 wave: the §5 section map rebuilt from actual REQ→section membership (98 restored REQs, rows 5.21–5.23 added) and mechanically verified; coupling-token resolution tightened (aliases for "NPC Mind" + `command (action: …)`, unresolvable tokens promoted warning→error); TTRPG_NPC_MIND's "couples per P45" annotation made true (P45 names "NPCs think for themselves"; new "Narrative Directive → NPC Mind" row; behavioral-config annotations verified by a new check); §7.7.0 classifies host base capabilities (REQ-434–443) as a self-contained non-coupling surface; §6.6 Pattern Buffer map regains REQ-170/172/177; build-phase-map count corrected 20→23; `holonovel/AGENTS.md` rewritten for the 28-tool surface (T511 asserts sync); Appendix M + pre-commit checklist gain delta-integration items. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 295, E 110); full `check` 0 errors (validate:sdd 0 errors/1222 proofreading warnings, validate-readme 0 errors, script-discipline PASS); build-order complete (package_format unchanged `8be21bb3…`, data_format advanced `b8c8751f…` → `ee985fb7781f…`); root typecheck 0 errors; holonovel test:all green (220 assertions incl. T511 28-tool + AGENTS.md sync, T513–T529) |
| Follow-up | deployed instance: run `migrate-user-data` to re-stamp Novels written under the prior data-format fingerprint (inert `[data-stale]` flags until then, REQ-423) |

### Holonovel Spec Update — 2026-09-04 (Ironsworn + Forged in the Dark base capabilities)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — Ironsworn and Blades in the Dark complete their base-capability adoption alongside Fate: new §5.22 Ironsworn Base Capabilities (REQ-438 momentum; REQ-439 move framework — d6 action die plus adds vs two d10 challenge dice; REQ-440 progress tracks) and §5.23 Forged in the Dark Base Capabilities (REQ-441 action roll with position/effect; REQ-442 stress/trauma + resistance; REQ-443 downtime). REQ-429 tool budget 26 → 28 (`ironsworn`, `forged` tools); Appendix P entries for Ironsworn momentum/move/progress and BitD action roll/stress/downtime; Appendix E/F rows REQ-438–443 + T524–T529. Implementation (`holonovel/src`): `ironsworn` and `forged` tools in `index.ts`; `IronswornState` + `ForgedState` + constants in `core/state.ts` persisted with the Novel. README footer gains the Ironsworn SRD row (previously omitted despite vows/oracle being borrowed). |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 295, E 110); full `check` 0 errors; build-order complete (package_format unchanged `8be21bb3…`); typecheck 0 errors (root + holonovel); holonovel test:all green incl. new test-ironsworn (4/4, T524–T526) + test-forged (5/5, T527–T529) and tool-definitions (6/6, 28-tool surface) |

### Holonovel Spec Update — 2026-09-04 (Fate base capabilities)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — Fate adopted as a base server capability (Appendix P borrowed mechanics), matching how Ironsworn (vows/oracle) and BitD (clocks) were retained: new §5.21 Fate Base Capabilities (REQ-434 Fudge dice `dF` notation; REQ-435 aspects; REQ-436 Fate points; REQ-437 stress/consequences). REQ-429 tool budget 25 → 26 (the `fate` tool joins the surface); Appendix E/F rows REQ-434–437 + T520–T523; T511 budget wording. Implementation (`holonovel/src`): `fate` tool (roll/aspect/fate_point/stress) in `index.ts`; `dF` support in `rulesets.ts` rollDice; `FateState` + `FATE_REFRESH` + `normalizeFateState` in `core/state.ts` persisted with the Novel; `fate` added to help categories + GM tool set. README footer gains the Fate SRD row. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 289, E 110); full `check` 0 errors; build-order complete (package_format unchanged `8be21bb3…`); typecheck 0 errors (root + holonovel); holonovel test:all green incl. new test-fate (6/6, T520–T523) and tool-definitions (6/6, 26-tool surface) |

### Holonovel Spec Update — 2026-09-04 (competitive-gap feature wave)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — six features from the Glama competitor review: NPC mind (REQ-075f GM-only `mind` object with private journal/directive/auto-play stripped from Player surfaces; REQ-339d `auto-apply` option under `TTRPG_NPC_MIND`), procedural world generation (REQ-431 `world (action: generate)` — deterministic table-driven scaffold as an apply/discard workflow decision, bounded by `TTRPG_WORLD_GEN_MAX_ROOMS`), knowledge-graph projections (REQ-296c `graph://novel/{projection}` political/timeline/geography), vendor ruleset package certification (REQ-432 `source_license` manifest field; unrecorded licenses held inactive with `[license-unattributed]`), player-safe recap GM channel (REQ-072h `gm_notes`), and the event notification surface (REQ-433 `session (action: subscribe)` with `audit_delta`/`countdown_fire`/`lore_trigger`/`scene_transition` topics over server-to-client notifications; REQ-323b out-of-scope clause amended). Config surface grows `TTRPG_NPC_MIND` + `TTRPG_WORLD_GEN_MAX_ROOMS` (§7.6) and a P30 coupling row. Tests T513–T519 + Appendix E/F rows. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 285, E 110); build-order complete (package_format `8be21bb3…`); typecheck 0 errors (root + holonovel); holonovel test:all green incl. new test-competitive-gaps (12/12) |

### Holonovel Spec Update — 2026-09-03 (ruleset tool-quality conformance)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — new REQ-430 (ruleset tool-quality conformance: package tool schemas SHALL satisfy the REQ-024a title and three-clause description and the REQ-427 per-parameter description; the host validates tool schemas at load, keeps non-conformant tools registered but flagged in `spec_health.ruleset_package_alerts` naming slug/tool/defect, and reports conformant/non-conformant counts in `spec_health.ruleset_tool_quality`) + §6.4.2 Package-step isolation audit extended with items (e)–(h) (REQ-024a/427 title/description/parameter conformance, REQ-408 ceiling, REQ-021/413 surface economy, REQ-392 description budget) + Appendix A REQ-430 row + T512 + coverage register (REQ-430 → bucket C). Implementation (`holonovel/src/rulesets.ts`, `holonovel/src/index.ts`): `validateToolSchema` + per-package tool-quality results computed at hydration. `holonovel/scripts/test-tool-definitions.ts` grows T512; the wave1test fixture tools in `test-output-contracts.ts` upgraded to conformant schemas. Package-format fingerprint advanced `35131fb5…` → `815c4c87…` (REQ-420) — installed packages flag `[package-incompatible]` until rebuilt via `update-rulesets`. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 282, E 110); build-order complete (package_format regenerated); typecheck 0 errors (root + holonovel); holonovel test:all green incl. new T512 (tool-definitions 6/6, output-contracts 186/186) |

### Holonovel Server Change — 2026-09-03 (Novel registry hydration hardening)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — REQ-065 registry hydration now keys by each Novel's internal slug (deterministic order, canonical-filename preference on duplicate slugs), so `list`/`info`/`create`/`switch`/`archive`/`rename` agree even for misnamed save files. `rename` (REQ-256/T315) and `clone` (REQ-240/T278) now refuse an existing target slug with `[STATE_CONFLICT]` instead of overwriting the save. Backup-restore `state_regression` (REQ-406) is computed by one shared helper used by both resume and hydration. Corrupted Novels are recorded and surfaced in `spec_health.data_health.corrupted` (REQ-001a/T175). REQ-088 `TTRPG_NOVEL` startup auto-load implemented (resume-or-create; a corrupt file reports to stderr + spec_health and leaves no Novel active). Decision recorded: hydration is not a "connection" to a Novel, so it deliberately does not advance the REQ-193a/224a workflow-staleness counter. |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; test:all green (test-persistence 21 incl. T159 + slug-key block, test-persistence-guardrails 11 incl. T175, fingerprints/backfill/narrative/adventure/workflow/character-creation/output-contracts/pattern-buffer/g7/tool-definitions all green); check:fast 0 errors (bucket A 0, B 0, C 281, E 110) |

### Holonovel Server Change — 2026-09-03 (rotating backup chain + startup auto-load by internal slug)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — REQ-238 rotating backup chain implemented in `saveNovel`: backups rotate as `<slug>.json.bak.1..N` (configured via `TTRPG_NOVEL_BACKUP_COUNT`, default 1 = prior single-backup behavior). Restore (resume + hydration) shares one helper that iterates the chain and accepts a legacy singular `.bak` as the index-1 candidate, picks the first parseable backup with a valid checksum, and records the winning index in a `[restored-from-backup]` audit entry (T276). `state_regression` gains `backup_index` (REQ-406). Lifecycle is backup-aware: `endNovel` moves the whole chain to `.trash/`, archive/unarchive move `.bak.N`, rename renames `.bak.N` (REQ-256a), `consolidate-novels.ts` copies the chain. The first save after a backup restore skips copying the (corrupt/stale) on-disk primary into `.bak.1`, so a good backup is never overwritten and corruption is never propagated. REQ-088 `TTRPG_NOVEL` startup auto-load resolves by internal slug against the hydrated registry (REQ-065), so a save file whose name diverges from its internal slug auto-loads without a second read; corrupt/mismatched files still report to stderr + spec_health and leave no Novel active. Decision recorded: `TTRPG_NOVEL` names the internal slug, not the filename. |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; test:all green (test-persistence 25 incl. full T276 rotation + misnamed startup activation, test-persistence-guardrails 11 incl. T475 legacy-.bak restore, workflow/character-creation/fingerprints/output-contracts/pattern-buffer/backfill/narrative/adventure/g7/tool-definitions all green); root assemble + check:fast 0 errors (bucket A 0, B 0, C 282, E 110) |

### Holonovel Spec Update — 2026-09-02 (container distribution via Glama admin build spec)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | housekeeping (no normative change) — REQ-428's container-image path moved from the repo `Dockerfile` (removed) to the Glama-hosted admin build spec. Verified Glama does not read repo Dockerfiles: it generates its own debian+node+uv image (clone into `/app`) and applies admin-configured build steps + CMD arguments (Glama release docs; corroborated by a documented third-party Node config). Glama admin build spec (`…/admin/dockerfile`): build steps `npm --prefix holonovel ci`, `npm --prefix holonovel run build`; CMD args `node` / `holonovel/dist/index.js`; env schema `TTRPG_DATA_DIR=/data`; Node 20. Deleted `holonovel/Dockerfile` + `.dockerignore`. `server.json` version unchanged. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors; Glama build test passes with the admin build spec (no `ERR_MODULE_NOT_FOUND`); grep sweep — no `Dockerfile` references outside CHANGELOG/DECISIONS history |

### Holonovel Spec Update — 2026-09-02 (reconcile remove_synthesis_item)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — REQ-260a/b/c/d amended to drop the spec-described `remove_synthesis_item` permanent-delete operation, which was never implemented in either the 127-tool or 25-tool surface and contradicted REQ-080b (only player-authored synthesis lives in Novel JSON; Ruleset Wisdom is always present and non-removable). GM removal-from-surfaces is `synthesis (action: deactivate)`; permanent deletion is `synthesis (action: player_remove)` (player items, REQ-261) or `synthesis (action: revert)` (Tier-2 bulk, REQ-103). §8 synthesis budget prose updated to match. No implementation change — the surface already matched the amended contract. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 281, E 110); typecheck 0 errors; no remaining `remove_synthesis_item` references in spec/ |

### Holonovel Spec Update — 2026-09-02 (spec prose sync to the 25-tool surface)

| Field | Value |
|-------|-------|
| Delta class | patch |
| Changed | spec documentation only (no normative change) — synchronized REQ bodies, the Appendix B/C/N golden transcripts, the Appendix T test catalog, the §1 reading guide, §1a glossary, §4 P-tables, §5 verification prose, §6 artifacts, §8 synthesis, and Appendix V runbooks to the consolidated 25-tool action-discriminator surface delivered in the prior increment. `spec_health` is retained as the glossary-defined name of the health report (produced by the `session` tool's `health` action); tool-invocation phrasings now use `session (action: health)`. REQ-323/REQ-385 retitled to the action form ("command resolve action", "command suggest cross-ruleset scoping"). `holonovel/AGENTS.md` tool-surface list rewritten to the 25 tools. `holonovel/src/generated/contract-fingerprints.ts` regenerated — the tool-name edits changed the hashed contract sections (§5.9/§5.16/§5.17/§5.19/§6.3). |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 281, E 110); typecheck 0 errors; holonovel test:all green; grep sweep — no stray old tool names outside the historical review-register |

### Holonovel Spec Update — 2026-09-02 (server-wide action-discriminator tool surface)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — REQ-408 amended (tool parameter ceiling evaluated per action for action-discriminator tools, not the union of optional fields) + new REQ-429 (server-wide action-discriminator surface: ≤25-tool catalog, one tool per persisted entity type, list/get/info/status/knowledge per type) + T477 rewritten + new T511. Implementation (`holonovel/src/index.ts`): consolidated the 127-tool surface to 25 action-discriminator tools (character, npc, world, combat, condition, faction, vow, countdown, relationship, lore, story, note, codex, novel, adventure, synthesis, ruleset, scene, session, command, help + set_badge/respond/undo/redo), folding the former per-operation tools (create_npc→npc create, set_lore_entry→lore set, session_recap/spec_health→session, resolve_intent/suggest_actions→command, secret→lore set_secret/reveal/knowledge, server_note→note set_server, pause/checkpoint→novel, roll_on_table→ruleset roll, toggle_action_patterns→synthesis toggle_action, etc.); added codex get/delete and update_room/update_thing (completeness); `spec_health` reports per-action `parameter_ceiling_exceeded` + `tool_required_param_counts`. Rewrote all twelve holonovel test harnesses to the new tool names. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 281, E 110); `validate:sdd --impl-audit=strict` 0 errors; typecheck 0 errors; `holonovel` test:all green (342 tests incl. new T511); live `tools/list` = 25 tools; `parameter_ceiling_exceeded` false under per-action rule |

### Holonovel Spec Update — 2026-09-02 (tool-definition quality + registry-published distribution)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — REQ-427 (tool parameter semantics: every advertised parameter carries a JSON Schema description) + REQ-428 (registry-published distribution: container image, server.json version matching the npm-canonical host version, fail-closed publish) + tests T509–T510. Implementation: three-clause descriptions ("Use when"/"Do NOT use when", REQ-024) and parameter `.describe()` on all 127 tools; `publish.yml` fixed to pass server.json as a positional argument (mcp-publisher ignores `--file=`), with a validate gate and canonical-version injection; `scripts/version-check.ts` gained a server.json guard; new `holonovel/Dockerfile` + `.dockerignore` + root `glama.json`; new `test-tool-definitions.ts` harness. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 0, B 0, C 280, E 110); typecheck 0 errors; holonovel harnesses all green (test-tool-definitions T509/T510 3/3; full test:all green); version-check 0 exit |

### Holonovel Spec Update — 2026-09-01 (output format catalog + MCP Apps UI surface)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + implementation — REQ-425a–d (output format catalog: uniform `format` selector across artifact surfaces, markdown/json/html universal, ascii/lonelog scoped, ruleset-declared formats) + REQ-426a–d (MCP Apps UI surface: `ui://` resources served `text/html;profile=mcp-app` with restrictive CSP, tool-result `ui://` linkage, capability negotiation) + Appendix T.1 catalog + Appendix D conformance clause + tests T505–T508. Implementation: shared format catalog + renderer in `index.ts`; `character_sheet` gains `json`/`html` formats; `?format=` on `npc://{id}`, `lore://{key}`, `codex://{id}`; four `ui://` resources with negotiation gate; `html` rejected on interchange exports; `spec_health` reports `output_formats` + `mcp_apps`. |
| Reused | extraction, lockfile |
| Verification | assemble + check:fast 0 errors (bucket A 2→0, B 0, C 277→279, E 109); typecheck 0 errors (root + holonovel); holonovel harnesses all green (test-output-contracts 186, pattern-buffer, backfill, narrative, persistence, workflow, character-creation, adventure, fingerprints, g7) |

### Holonovel Spec Update — 2026-08-30 (§5.18 fingerprint evidence + Appendix M coverage-class convention)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (Appendix M coverage-classification checklist item — classifies new REQs as server-runtime bucket C vs builder/verifier-side bucket E by which surface owes the behavior) + implementation (`rulesets.ts` surfaces the `[package-incompatible]` flag in `spec_health.ruleset_package_alerts`, not only on stderr — REQ-420) + new `test-fingerprints.ts` harness (T498–T504) + committed state fixtures (`testdata/state/`) |
| Reused | extraction, lockfile |
| Verification | test-fingerprints 8/8; test-character-creation 10/10; test-backfill 64/64; typecheck 0 errors (root + holonovel); check:fast 0 errors; validate --impl-audit=strict 0 errors; register REQ-420/423 → C (B 2→0, C 275→277) |

### Holonovel Spec Update — 2026-08-30 (ruleset/user-data update workflow)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec + tooling + implementation — REQ-420–REQ-424 (package-format fingerprint, data-format fingerprint, slug→source registry, `update-rulesets` / `migrate-user-data` entry points); REQ-393/REQ-389c amended to resolve compatibility to the fingerprint; §6.7 user-data disposition; §1 terminology (user data, host version, fingerprints, drift/format-stale/incompatible); runbooks V.7/V.8; §6.3 chunk-size trim. Tooling: `scripts/lib/contract-fingerprint.ts`, `update-rulesets.ts`, `migrate-user-data.ts`, registry write in `build-ruleset.ts`, build-order regeneration step, INTENDED_GAP whitelist for REQ-421/422/424. Implementation: `rulesets.ts` gates on `package_format` (held inactive, `[package-incompatible]`); `state.ts` stamps `data_format` on Novels/roster/codex/server-notes and flags `[data-stale]`; `spec_health` reports `ruleset_package_alerts` + `data_health` |
| Reused | lockfile (fingerprint components unchanged except generated dir) |
| Verification | assemble + check:fast 0 errors (A=0, B=2 [REQ-420/423 cited-not-harnessed], C=275, E=109); typecheck 0 errors (root + holonovel); validate --impl-audit=strict 0 errors; update-rulesets + migrate-user-data smoke-tested |

### Holonovel Server Change — 2026-08-29 (REQ-087b scene_type surface reconciliation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — removed the un-mandated `set_scene_type` tool; added `scene_type` (single tag or array) to `set_scene_state` per REQ-087b; updated help categories, the scene-transition counter, and the affected harnesses (run_pattern_buffer I13, test-output-contracts T476, test-persistence-guardrails T476); fixed a stale `set_briefing_order` token fixture in run_pattern_buffer I13 |
| Reused | spec, extraction, lockfile |
| Verification | typecheck 0 errors; test-output-contracts 172/172; test-persistence-guardrails 10/10; run_pattern_buffer 13/13; remaining harnesses green (backfill 64, narrative 32, persistence 16, workflow 12, character-creation 10, adventure 9, g7 2); validate:fast 0 errors (A=0, B=0, C=275, E=106) |

### Holonovel Spec Update — 2026-08-29 (self-consistency remediation + Spec Kit phased-artifact adoption)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — REQ-313/314 fingerprint-block check coverage repaired (single T497 cited across all eight sub-REQs); REQ-321g/h severed-sentence repair; H1–H18 handoff counts reconciled; Phase 1 convergence-metric count to eleven; G0→G0a/G0b disambiguation; AGENTS.md REQ-shape limits aligned; prose fixes (REQ-030, REQ-073c3, REQ-310d, REQ-165a, REQ-3024, REQ-052); Spec Kit phased-artifact model adopted (constitution extraction, plans/ convention); spec hash → badbb571 |
| Repaired REQ set | REQ-313a–d, REQ-314a–d, REQ-321g, REQ-321h, REQ-211a, REQ-148, REQ-149, REQ-030, REQ-073c3, REQ-310d, REQ-165a, REQ-3024, REQ-052 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors |

### Holonovel Spec Update — 2026-08-29 (terminology consistency sweep)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — legacy "enrichment" retired for "synthesis" across spec + test catalogue; seven synthesis modules counted consistently (REQ-160b, REQ-225); provenance tier reconciled to `[ruleset]`/`[vendor]`/`[supplementary]`, removing the `[novel]` tag and the `tier=` parameter (REQ-260a); stale identifiers corrected: `dm_context`→`gm_context` (REQ-232a), `listNovels`→`list_novels` (REQ-117), `toggle_synthesis_module` (REQ-231); removed the undefined `set_scene_type` tool reference (REQ-335a, T436); `TTRPG_WORLD_PROMINENCE` default → `visible` (REQ-309) |
| Reused | server (renames already applied 2026-08-21), extraction, tooling |
| Verification | assemble + check:fast 0 errors |

### Holonovel Spec Update — 2026-08-29 (Appendix M convergence-metric ownership convention)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — Appendix M authoring checklist gains a convergence-metric ownership item (host-owned `host-verified` vs package-owned runs-fresh); spec hash → f5f637e8 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors |

### Holonovel Spec Update — 2026-08-29 (host-owned metric disposition + enrichment artifact-scope)

| Field | Value |
|-------|-------|
| Delta class | editorial |
| Changed | spec only — §6.5 host-owned metric disposition (archetype coverage, coupling derivation, resource URI completeness, truncation accuracy, narrative coherence recorded `host-verified` per REQ-245b); REQ-245b/244b carve-out; REQ-080b/371a/371b + §6.3/§7.7.0 scope runtime Wisdom enactment to host-carried vendor content, ruleset-native items artifact-scope; §8 G6, §6.6 S33, T422/T428 re-scoped; T495/T496 added; spec hash → 9ebd2337 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; check:full 0 errors; validate:sdd 0 errors; typecheck 0 errors; check-traceability clean |

### Holonovel Spec Update — 2026-08-24 (Wave 1: §5.1 output contracts + T26 mapping)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — Appendix F T26 row gains REQ-071 (REQ-071b already cited T26); spec hash → 16ef3ca4 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; all harnesses green (test-output-contracts 19/19); register §5.1: REQ-003/004/060/061/064/070/071/113/118/184/194/280 → C, REQ-101/277 → E |

### Holonovel Spec Update — 2026-08-24 (Wave 11 terminal: T494 mapping)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only — Appendix F gains T494 (pending-workflow staleness, REQ-193); spec hash → 399d4b04 |
| Reused | server, extraction, tooling |
| Verification | assemble + check:fast 0 errors; all harnesses green (test-output-contracts 172/172); `--impl-audit=strict` passes with 0 errors (A=0, B=0, C=275, E=106) |

### Holonovel Server Change — 2026-08-24 (Wave 11: session recap, boundary advisory, ruleset citations)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — §5.1: truncation + output:// (REQ-004), source quoting + source_anchor (REQ-061/280), roll transparency (REQ-003), briefing orientation layer (REQ-064/070/071), anti-slop resource (REQ-184), result counts (REQ-113), prompt budget (REQ-118), `core/anchors.ts` (REQ-194) |
| Reused | spec, extraction, tooling |
| Verification | typecheck 0 errors; test-output-contracts 19/19; all other harnesses green; check:fast 0 errors; register §5.1 12 REQs → C |

### Holonovel Server Change — 2026-08-24 (§5.9 persistence additions)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — §5.9: `update_novel_description` (REQ-259), `set_genre` + `active_genre` (REQ-294), Novel archive `archive_novel`/`unarchive_novel`/`list_novels filter`/`archived_novels` (REQ-334), REQ-117 trash-retention citation; `test-persistence.ts` T122/T318/T339/T381 |
| Reused | spec, extraction, tooling |
| Verification | typecheck 0 errors; test-persistence 16/16; all other harnesses green; check:fast 0 errors; register §5.9 REQ-117/259/294/334 → C |

### Holonovel Server Change — 2026-08-24 (§5.4 decision workflows + §6.6 mapping)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (§6.6 adds REQ-192 → S22 mapping row) + implementation (`respond` `!pw` → `[STATE_CONFLICT]` per REQ-192 collision; REQ-190/191/140 citations; `test-workflow.ts` T138/T32/S22 drain, display-label, collision tests; `test-persistence.ts` T158 end-novel dispatch) |
| Reused | extraction, lockfile |
| Verification | typecheck 0 errors; workflow 12/12; persistence 12/12; all other harnesses green; check:fast 0 errors; register REQ-190/191/192/140 → C |

### Holonovel Server Change — 2026-08-24 (§5.19 persistence guardrails)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | implementation only — §5.19 State Persistence Guardrails (REQ-400–407): persistence directive + persist-tools in GM briefing, `state_ledger` token, session no-mutation detection, state-drift gate (`TTRPG_STATE_GATE`), roll-to-commit coupling, auto-moment on transitions, backup-regression visibility; new `test-persistence-guardrails.ts` (T469–T476) |
| Reused | spec, extraction, tooling |
| Verification | typecheck 0 errors; test-persistence-guardrails 10/10; all other harnesses green (narrative 32/32, backfill 64/64, persistence 11/11, adventure 9/9, workflow 9/9, character 10/10, g7 2/2); check:fast 0 errors; register §5.19 8/8 → C |

### Holonovel Spec Update — 2026-08-24 (coverage triage + §5.12 backfill)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (Appendix M REQ-body terminator convention) + tooling (`sectionNameForReq` §6 labeling; `INTENDED_GAP_REQS` +30 builder-side REQs → E) + implementation (`remove_room`/`remove_thing` snapshot-after-check fix; `test-backfill.ts` 64 tests; `test-narrative.ts` T386/T391/T397/T401/T417; `push-pipeline.sh` deploy `npm ci` + lockfile-revert guard) |
| Reused | extraction, lockfile |
| Verification | typecheck 0 errors; test-narrative 32/32; test-g7 2/2; test-persistence 11/11; test-adventure 9/9; test-workflow 9/9; test-character-creation 10/10; test-backfill 64/64; check:fast 0 errors; register B 85→6, C 56→135 |

### Holonovel Spec Update — 2026-08-24 (interchange/generation + guardrail layer)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (`REQ-376b`/`REQ-373b` empty-body remnants removed; Appendix E rows reconciled) + tooling (`checkEmptyReqBodies` `---` terminator; `gatherExercisedIds` counts only executed test() calls; placeholder-stub sentinel scan; new-REQ-must-be-cited-or-whitelisted guard; `scripts/test-req-checks.ts` self-test) + implementation (`export_novel`/`import_novel` rewritten to Appendix Q with lossless replace round-trip incl. world/entities/npcs/countdowns; `generate_adventure`/`generate_encounter` implemented per REQ-090/091 with codex target + atomic encounter batch) |
| Reused | extraction, lockfile |
| Verification | typecheck 0 errors; test-narrative 27/27; test-g7 2/2; test-persistence 11/11; test-adventure 9/9; test-workflow 9/9; test-character-creation 10/10; run_pattern_buffer 13/13; check:fast 0 errors |

### Holonovel Server Change — 2026-08-24 (§5.12 narrative engine)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | implementation only — §5.12 Narrative Architecture (REQ-335–366) server layer: scene beat taxonomy, pacing signal, story-beat arc, faction/NPC autonomy, discovered consequences, spatial surface, unified intent resolution, voice feedback, background knowledge, coupling advisories, observer surface; REQ-125 scene transition hook; knowledge_state + narrative_threads briefing sections; scaffold-replacement on GM beat (REQ-352); G7 disposition reachability (REQ-354 dropped from the §5.12 count, REQ-346 counted via attestation); new `test-narrative.ts` harness (T385–T417) + `test-g7.ts` (T396/T403) |
| Reused | spec, extraction, tooling |
| Verification | typecheck 0 errors; test-narrative 27/27; test-g7 2/2; test-workflow 9/9; test-character-creation 10/10; run_pattern_buffer 13/13; validate:fast 0 errors |

#### narrative_coherence (G7)

@section evidence

- **Workflow** — G7 narrative-coherence attestation (§8, §10 evidence record).
- **Timestamp** — 2026-11-15T08:55Z (session close).
- **Environment pins** — Node 24.x, Linux x86-64, MCP protocol `2024-11-05`, ruleset-free reference build.
- **Commands and output** — `npm --prefix holonovel run test:all` → 56 passed, 0 failed (188.7 s); `npm run check:fast` → 44 passed, 0 failed; `npm run check-g7-attestation` → current.
- **Pass/fail** — pass.
- **Findings** — no blocking finding. The generated enumeration below is the per-body disposition; the two builder-side bodies (REQ-346a1/a2) are attested here rather than counted as server contracts.
- **(a) implementation status** — 82 of 82 server-side §5.12 REQ bodies `converged`/evidenced (bucket C, harnesses `test-narrative.ts` + `test-g7.ts`). The two builder-side attestation bodies (REQ-346a1/a2) are recorded by this block rather than counted as server contracts; the per-body disposition is generated below from §5.12 and the coverage register.
- **(b) badge_briefing population** — the briefing renders `Beat:`, narrative threads (pacing signal, unresolved decisions, bonds, countdowns, dispositions, coupling advisories), `Story beats`, `World in Motion`, `Knowledge state`, spatial surface, and observer orientation.
- **(c) smoke-session transcript** — the `holonovel/scripts/test-narrative.ts` harness exercises a 5+ turn cooperative-play sequence across beats, autonomy, world couplings, voice feedback, and coupled lore; results recorded in `spec/audit/req-coverage.md` (§5.12 rows, bucket C).
- **spec_health.narrative_coherence** — `pass` (82/82 server-side bodies implemented; the disposition is derived from the shipped §5.12 list and the generated attested parents, and reports `partial`/`fail` when they diverge).

<!-- g7:start -->
| §5.12 REQ | Parent | Disposition |
|---|---|---|
| REQ-335a | REQ-335 | implemented |
| REQ-335b | REQ-335 | implemented |
| REQ-335c | REQ-335 | implemented |
| REQ-353 | REQ-353 | implemented |
| REQ-336a | REQ-336 | implemented |
| REQ-336b | REQ-336 | implemented |
| REQ-351a | REQ-351 | implemented |
| REQ-351b | REQ-351 | implemented |
| REQ-351c | REQ-351 | implemented |
| REQ-337a | REQ-337 | implemented |
| REQ-337b | REQ-337 | implemented |
| REQ-352a | REQ-352 | implemented |
| REQ-352b | REQ-352 | implemented |
| REQ-352c | REQ-352 | implemented |
| REQ-352d | REQ-352 | implemented |
| REQ-338a | REQ-338 | implemented |
| REQ-338b | REQ-338 | implemented |
| REQ-338c | REQ-338 | implemented |
| REQ-339a | REQ-339 | implemented |
| REQ-339b | REQ-339 | implemented |
| REQ-339c | REQ-339 | implemented |
| REQ-339d | REQ-339 | implemented |
| REQ-339e | REQ-339 | implemented |
| REQ-348a | REQ-348 | implemented |
| REQ-348b | REQ-348 | implemented |
| REQ-348c | REQ-348 | implemented |
| REQ-340a | REQ-340 | implemented |
| REQ-340b | REQ-340 | implemented |
| REQ-340c | REQ-340 | implemented |
| REQ-349a | REQ-349 | implemented |
| REQ-349b | REQ-349 | implemented |
| REQ-349c | REQ-349 | implemented |
| REQ-349d | REQ-349 | implemented |
| REQ-341a | REQ-341 | implemented |
| REQ-341b | REQ-341 | implemented |
| REQ-341c | REQ-341 | implemented |
| REQ-342a | REQ-342 | implemented |
| REQ-342b | REQ-342 | implemented |
| REQ-343a | REQ-343 | implemented |
| REQ-343b | REQ-343 | implemented |
| REQ-343c | REQ-343 | implemented |
| REQ-343d | REQ-343 | implemented |
| REQ-344a | REQ-344 | implemented |
| REQ-344b | REQ-344 | implemented |
| REQ-344c | REQ-344 | implemented |
| REQ-347a | REQ-347 | implemented |
| REQ-347b | REQ-347 | implemented |
| REQ-347c | REQ-347 | implemented |
| REQ-345a | REQ-345 | implemented |
| REQ-345b | REQ-345 | implemented |
| REQ-345c | REQ-345 | implemented |
| REQ-350a | REQ-350 | implemented |
| REQ-350b | REQ-350 | implemented |
| REQ-350c | REQ-350 | implemented |
| REQ-355a | REQ-355 | implemented |
| REQ-355b | REQ-355 | implemented |
| REQ-356a | REQ-356 | implemented |
| REQ-356b | REQ-356 | implemented |
| REQ-357a | REQ-357 | implemented |
| REQ-357b | REQ-357 | implemented |
| REQ-358a | REQ-358 | implemented |
| REQ-358b | REQ-358 | implemented |
| REQ-359a | REQ-359 | implemented |
| REQ-359b | REQ-359 | implemented |
| REQ-360a | REQ-360 | implemented |
| REQ-360b | REQ-360 | implemented |
| REQ-361a | REQ-361 | implemented |
| REQ-361b | REQ-361 | implemented |
| REQ-362a | REQ-362 | implemented |
| REQ-362b | REQ-362 | implemented |
| REQ-363a | REQ-363 | implemented |
| REQ-363b | REQ-363 | implemented |
| REQ-364a | REQ-364 | implemented |
| REQ-364b | REQ-364 | implemented |
| REQ-365a | REQ-365 | implemented |
| REQ-365b | REQ-365 | implemented |
| REQ-365c | REQ-365 | implemented |
| REQ-366a | REQ-366 | implemented |
| REQ-366b | REQ-366 | implemented |
| REQ-366c | REQ-366 | implemented |
| REQ-366d | REQ-366 | implemented |
| REQ-346a1 | REQ-346 | attested (builder-side) |
| REQ-346a2 | REQ-346 | attested (builder-side) |
| REQ-346b | REQ-346 | implemented |
<!-- g7:end -->

### Holonovel Spec Update — 2026-08-22 (provenance, licensing, and toolchain consolidation)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | spec (Appendix P borrowed-mechanics provenance; Appendix U content-license reconciliation; REQ-413–417 token-efficiency contracts, REQ-418 deployment verification, REQ-419 Editorial classification; §5 sub-REQ renumbering and split; §6 phase-map consistency guard; knowledge-base cache removal; world-model provider-documentation wording) + tooling (assemble.ts, spec-delta.ts, update-server.ts, push-pipeline.sh, validate.ts/req-checks.ts, version-check.ts; removed split-long-reqs.ts) + implementation (version bump only) |
| Reused | lockfile, extraction |
| Verification | assemble 0 errors, check 0 errors (lint + validate:sdd + validate-readme), typecheck 0 errors, version-check OK, check-traceability clean |

**Consolidation reconciliation.** Nine unpublished commits advanced the spec
without a reconciled hash line, leaving the publication gate with three
divergent hashes (published `9d458fa3…`, stored `c4d9e13e…`, current
`7b14491b…`). This entry reconciles them to the current `7b14491b…`. The delta
is Major in classification — new REQ bodies and tool-surface renumbering — but
the implementation changed only by version bump: the `source`/`config`/`surfaces`
fingerprint deltas are the 2026.08.22 CalVer in `src/index.ts` and `package.json`,
not substantive server behavior. No state-model or tool-surface edit accompanied
the spec advance, so no full Pattern Buffer re-run was required beyond the
tooling set recorded above.

### Holonovel Spec Update — 2026-08-22 (publication-integrity hardening)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (REQ-394 gate baseline + split REQ-419 Editorial classification; new REQ-418 Deployment verification; §6.7 Editorial delta row + mono-repo fingerprint wording; REQ-398 wording; REQ-107a version currency; Appendix E REQ-418/419, Appendix F T491–T493, Appendix V.4 steps) + tooling (spec-delta.ts body-modification detection and origin baseline; update-server.ts --server-dir/--verify-deployed; push-pipeline.sh fail-closed deploy + step 9b + dry-run restore; version-check.ts currency; CI workflow) |
| Reused | config, lockfile, extraction |
| Repaired REQ set | REQ-394, REQ-398, REQ-107a |
| Verification | assemble 0 errors, validate:fast 0 errors, lint 0 errors, typecheck 0 errors, version-check OK |

**Publication-integrity reconciliation.** The pending-update gate (REQ-394)
was defeated two ways in practice: the classifier read its baseline from the
hand-editable DECISIONS.md (so pre-syncing the hash turned any delta into an
exempt patch), and it could not detect REQ-body modifications (so body-only
Minors published silently as patch). The gate now keys classification against
the last-published spec hash and detects body changes, routing them to a new
Editorial class (REQ-419) only when a disposition names the repaired REQ set.
Deployment gained a fail-closed contract (REQ-418): a non-fast-forward pull is
a deploy-failed notice, and the deployed clone's spec hash and fingerprints are
verified after the pull. Version currency is enforced at publication (REQ-107a),
and the CalVer was bumped to 2026.08.22 to match the latest substantive change.


| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec only (REQ-413 action-discriminator tool surface; REQ-414 schema-surface economy; REQ-415 summary-first tool catalog; REQ-416 config default inheritance; REQ-417 non-blocking startup probes; §5.3/§5.7 index rows, Appendix E REQ-413–417, Appendix F T486–T490, §6.6 coverage-map REQ-416/417 rows) |
| Reused | config, lockfile, extraction |
| Verification | assemble 0 errors, check:fast 0 errors, check 0 errors |

**Token-efficiency contract codification.** Added five normative contracts
backing the efficiency work already shipped: an action-discriminator tool
surface (one entry tool with an `action` discriminator per domain, sub-REQ per
action) so operationally distinct but domain-related tools do not proliferate
(REQ-413); schema-surface economy, preferring compact example-bearing inputs
over nested structural descriptions without weakening server-side validation
(REQ-414); a summary-first tool catalog derived from the live registry so
`tools/list` pays for full definitions only on demand while REQ-025c count
derivation holds (REQ-415); config default inheritance with a §7.6-tiered
defaults section (REQ-416); and non-blocking startup probes so slow health
checks do not delay call readiness (REQ-417). These mirror the Infobroker
consolidation discipline and the Pydantic/New-Stack schema-economy findings.

### Holonovel Spec Update — 2026-08-22 (market-aligned play defaults)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | spec (REQ-291 oracle Ironsworn ladder + Player access + 50_50 default; REQ-306b safety default safe; REQ-306f safety escalation advisory; REQ-306g creativity tier mapping; REQ-412 turn-handoff directive in new §5.20; REQ-253b verbosity default normal; §7.6 cap/confidence defaults and TTRPG_AUTONOMY preset; §7.7.1a P45 autonomy coupling; §5 index repair; Appendix E REQ-306f/g/412, Appendix F T481–T485; §6.6 coverage-map REQ-409/410 rows) + implementation (`set_autonomy` tool with escalation advisory; `ask_oracle` Ironsworn ladder and un-gated; `badge_briefing` turn-handoff directives; `spec_health.autonomy` and `creativity_mapping`; `TTRPG_AUTONOMY` launch preset; `autonomy` field in NovelState) |
| Reused | config, lockfile, extraction |
| Verification | assemble 0 errors, check:fast 0 errors, check 0 errors, typecheck 0 errors, stdio boot smoke |

**Play-defaults reconciliation.** Defaulted the autonomy `safety` slider to `safe`
with a confirmed escalation advisory when the GM raises it toward permanent-death
tiers, matching the Holodeck's safety-on-by-default posture and the AI-Dungeon
safe-default norm (REQ-306b, REQ-306f). The oracle now uses the canonical
Ironsworn Ask-the-Oracle ladder (`almost_certain` ≥11, `likely` ≥26, `50_50` ≥51,
`unlikely` ≥76, `small_chance` ≥91), defaults to `50_50` when the likelihood is
omitted, and is callable by the Player badge so solo play consults the oracle
without a badge switch (REQ-291a–d). A turn-handoff directive closes each GM-role
turn by inviting the player's next action in plain English — the cross-medium
norm from Zork to play-by-post (REQ-412). Tool-output verbosity now defaults to
balanced `normal` output (REQ-253b). The three creativity tiers are documented as
distinct ordered variation levels recorded at build time (REQ-306g).


| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (§5.3 added REQ-408 tool parameter ceiling, §5.6 added REQ-411 stable-metadata caching, §5.5 added REQ-410 token footprint; REQ-409 response-lean enumeration reads after REQ-253c; §7.6 config tier grouping; §1 executed-in-context boundary) + registration (Appendix E REQ-408–411 rows, Appendix F tests T477–T480) |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | assemble 0 errors, check:fast 0 errors, typecheck 0 errors |

**Performance record (REQ-410).** Parameter ceiling `8` (REQ-408). Token footprint
is reported live via `spec_health.token_footprint` (`tools_list_bytes`,
`prompt_scaffold_bytes`) and `spec_health.tools_list_bytes`, alongside
`cache_coverage` (REQ-411) and per-tool `tool_parameter_counts`.

Spec-level performance and token-efficiency contracts drawn from current MCP
optimization practice (progressive disclosure, response shaping, schema and
parameter ceilings, semantic caching). A per-tool parameter ceiling pushes
overflow into a refinement path (REQ-408). Collection reads default to summary
entries with a detail-on-demand path, leaving full verbose lookups untouched
(REQ-409). The performance record now gates token footprint — listing bytes and
prompt-budget consumption — alongside latency (REQ-410). Stable rendered content
is cached and invalidated on registration change (REQ-411). The config surface is
documented in three operator-facing tiers, and an executed-in-context boundary
records that programmatic tool calling, code-mode execution, and client-side
subagents are out of contract.

### Holonovel Spec Update — 2026-08-21 (state persistence guardrails)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | spec (§5.19 added REQ-400–407; §7.6 `TTRPG_STATE_GATE`/`TTRPG_AUTO_RECORD` env vars; §1 terminology `State ledger`/`State drift`) + registration (Appendix A REQ rows, Appendix N tests T469–T476) |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | assemble 0 errors, check:fast 0 errors, check 0 errors, typecheck 0 errors |

Spec-level guardrails that force persistence during GM sessions so AI GM
narration is not lost to free-text. The GM briefing gains a same-turn
persistence directive (REQ-400) and a `state_ledger` token reporting the last
state-mutation timestamp and per-group counts (REQ-401). The server now detects
narration-without-commit and surfaces `[session-no-mutations]` (REQ-402) and
`[state-drift]` (REQ-403) markers, gated by a new `TTRPG_STATE_GATE` setting
(`off`/`warn`/`block`, default `warn`), and flags `[uncommitted-roll]` when a
significant roll is not followed by a commit (REQ-404). Scene transitions and
combat-round resolutions auto-record a `moment` story-journal entry via a
per-Novel `auto_record` flag defaulting `true` (REQ-405). Backup restores
report `[state-regression]` with entry/timestamp gaps (REQ-406), and the GM's
scene-typed tool list always includes and never truncates the core persist
tools (REQ-407).

### Holonovel Spec Update — 2026-08-21 (spec conformancy reconciliation)

| Field | Value |
|-------|-------|
| Delta class | major |
| Changed | spec (REQ-309b/h ruleset-free parser carve-out; §7.7 badge as Novel-tier; REQ-042f active entity Novel-scoped) + full server surface reconciliation (tool renames, resolve_intent, resource/prompt/tool completeness, response/error contract, spec_health, world-model containment, oracle/notes/pause/interchange/determinism fixes) |
| Reused | source partially, config, lockfile resync |
| Implementation fingerprints | source=8da599615303feb6570370be995e848900820df06a12f703e08885d9077ca483, config=20900e1f3ffc7bbb4f0ea91f71376cdd8517dc8da4548b7a93f1372d1b1ef19e3e879302d199d17e072264fe5713278ee3e80e37c2923bd494ac82081bc7e534, lockfile=6d0a2fbbbdb213687da3fbd8e184e58e060e6f8b30a3b135cdb45bf93ee4b951, extraction=sentinel, surfaces=b919dca088dbee49a66ff58358c6924e8bb8baea519661fac6b04e73bcad957b |
| Verification | assemble 0 errors, check:fast 0 errors, typecheck 0 errors, pattern-buffer 13/13 |

The ruleset-free host was reconciled to the canonical surface. Tool renames
(`delete_*`→`remove_*`, `check_knowledge`→`get_knowledge`, `save_pause_context`/
`get_resume_context`→`set_pause_context`/`get_pause_context`, `compress_audit`→
`compact_audit_log`, `revert_enrichment`→`revert_synthesis`, `dm_context`→
`gm_context`) align with §7.4 canonical verbs. Added `resolve_intent` (REQ-323)
with ruleset-conditional parser gating (REQ-309: the parser stays a Player
surface in ruleset-free mode, GM-only on ruleset-bound Novels), the missing
REQ-022 resource URIs, `run_workflow` prompt, `set_party_presence`,
`roll_on_table`, the codex surface, and the synthesis surface. Error responses
now carry `Corrective action:` and enumeration hints; `spec_health` reports
resource/prompt/synthesis/safety statuses; world-model containment and the
multi-direction door form were implemented; oracle markers, note badge-scoping,
pause auto-capture, interchange-format export/import, and determinism (session
PRNG for all draws) were corrected. Spec amendments: REQ-309 scope the
GM-only parser gate to ruleset-bound Novels (ruleset-free carve-out); §7.7 and
REQ-042f treat the active badge (and active entity) as Novel-tier.

### Holonovel Spec Update — 2026-08-21 (ruleset-driven character creation)

| Field | Value |
|-------|-------|
| Delta class | Minor |
| Changed | REQ-104a/b/c, REQ-151b, REQ-152a, REQ-181a/b, REQ-219a1/b (character-creation workflow/output); added REQ-399a/b/c (character-creation package data, computation contract, no-data fallback); §6.3/§6.4.2 (character data extraction), §7.5 (creation-contract reference); scrubbed the `swse` example slug from REQ-395a/Appendix V |
| Reused | source, config, lockfile, extraction categories, surfaces |
| Verification | assemble 0 errors, check:fast 0 errors, check 0 errors, typecheck 0 errors, pattern-buffer 13/13, character-creation unit tests 10/10 |

Character-creation is now ruleset-driven: the server no longer hard-codes a
specific ruleset's character tables. Character-creation rules (species, classes,
stat methods, formula-based derived statistics, starting equipment) live in the
bound ruleset package's model under `character_creation` (REQ-399a), derived
statistics are computed by a safe expression evaluator over ruleset-declared
formulas (REQ-399b), and a ruleset-free (or character-data-less) Novel degrades
to profile-only creation (REQ-219, REQ-399c). The legacy hard-coded engine was
removed from `src/core/character-creation.ts`.

### Holonovel Spec Update — 2026-08-20 (spec/server hash sync)

| Field | Value |
|-------|-------|
| Delta class | none (hash-only sync) |
| Changed | spec (holonovel.md reassembled; stored hash drifted) |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | assemble 0 errors, check 0 errors, typecheck 0 errors |

Hash-only sync: the root `holonovel.md` had been reassembled to hash
`275b49…` during earlier pre-commit assemble passes, but `DECISIONS.md` still
stored `d1d114…`, leaving the pre-push spec/server sync gate red. This entry
records the reconciliation of the stored hash to the current spec content. No
spec semantic change accompanies this bump.

### Holonovel Server Change — 2026-08-20 (jsonSchemaToZod required-array fix)

`jsonSchemaToZod` in `src/index.ts` marked every object property required,
ignoring the JSON Schema `required` array. Properties not listed in `required`
are now emitted as ZodOptional. Fixes ruleset tool calls that omit optional
arguments (e.g. `max_results` on `search_rules` tools), which previously
rejected with `expected number, received undefined`. No spec change; behavior
fix only, verified by typecheck and a Zod parse smoke test.

### Holonovel Spec Update — 2026-08-18 (deploy preservation)

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (new REQ-396 Deploy preservation; REQ-395a amended) |
| Reused | config, lockfile, extraction |
| Implementation fingerprints | source=e10d669aefd0b8378c0553ceb91382304a6e66f87903b12063e0ae67079dfa8f, config=20900e1f3ffc7bbb4f0ea91f71376cdd8517dc8da4548b7a93f1372d1b1ef19e3e879302d199d17e072264fe5713278ee3e80e37c2923bd494ac82081bc7e534, lockfile=760a5537e004cc4e843ea26e7d15fa0c1c7dc3b987e4f38b07fd25c332657886, extraction=sentinel, surfaces=77e6b8c5e21924bbf708908194393bc948007fe9a01195d267fa3a3f0a648f2d |
| Verification | assemble 0 errors, check 0 errors, typecheck 0 errors |

New REQ-396 (§5.18 Deploy preservation): any mechanism that updates a deployed
host instance — a git pull, clean, checkout, or equivalent — SHALL preserve the
install directory, all installed packages, and all user-generated data (Novels,
roster, codex, server notes, world model) byte-for-byte, and SHALL NOT run
destructive git operations that delete or revert the install or user-data
directory. Closes the gap left by REQ-393 (which framed preservation only around
the §6.7 version-bump update, not a deployed-clone pull/clean). REQ-395a is
amended so `build-ruleset` package output lands only in the install directory and
build tooling inside the git-tracked tree is committed rather than left untracked.
No state-model or tool-surface change; source and surfaces unused.

Version bumped to 2026.08.18 (root + holonovel package.json, AGENTS header, DECISIONS
spec version, index.ts McpServer version). The build-order fingerprint does not change
the server source behavior beyond the discoverability message above.

Patch — fingerprint baseline correction and V.4 wording: `update-server.ts` was reading
"current" implementation fingerprints by grepping the first `source=`/`config=` line in
this file, walking back to a stale historical record; it now computes them live from the
server source tree via `scripts/lib/fingerprints.ts` (REQ-313d), and the stale local
baseline was re-recorded. Appendix V.4 documents the pipeline's hash-only sync and the
live-fingerprint computation; `push-pipeline.sh` warns when a spec-hash change lacks a
dated Spec Update entry.

### Holonovel Spec Update — 2026-08-17

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | spec (embedded holonovel.md) |
| Reused | source, config, lockfile, extraction, surfaces |
| Verification | typecheck 0 errors, validate:sdd 0 errors, build-order complete |

Spec-only change: §7.7 Holodeck taxonomy expanded from 19 to 30 property groups (ghost
property registration — Story Beats, Pacing Signal, Narrative Directive, Voice Feedback,
Voice Examples, Background, NPC Memory, World in Motion, Narrative Threads, NPC Goal
Pursuit, Autonomous Countdown). Coupling table canonicalized to archetype names; pattern
rules extended to P1–P54 (P51 Decision→Knowledge-carrying, P52 Scene-anchored→
Narrative-memory, P53 Temporal→Temporal, P54 Knowledge-carrying→Knowledge-carrying;
P23/P46/P47 target archetypes corrected). `validate.ts` now enforces order-insensitive
archetype matching with a `[non-property]` exemption for snapshot/tool-delegation rows.
No server source change — coupling contracts are normative, not tool behavior.

### Holonovel Full Update — 2026-08-11

| Field | Value |
|-------|-------|
| Spec version | 2026.09.26 |
| Build fingerprint | recomputed at startup from embedded holonovel.md |
| Delta class | major |
| Changed | source, surfaces (all tools/resource/prompt surface changed) |
| Verification | typecheck 0 errors |

Gap audit — 45+ new tools added, state model expanded with all Novel-management features:

| REQ | Gap | Disposition |
|-----|-----|-------------|
| REQ-232 | Missing pause/resume context | Added dm_context, save_pause_context, get_resume_context |
| REQ-233 | Missing factions | Added factions type, create/update/remove_faction tools |
| REQ-234 | Missing secrets/knowledge | Added secrets type, set_secret, reveal_secret, check_knowledge |
| REQ-236 | Missing relationships | Added relationship type, set_relationship, get_relationships |
| REQ-241 | Missing checkpoints | Added checkpoints type, set/list/restore/delete_checkpoint |
| REQ-242 | Missing notes | Added notes type, set/remove/list_notes |
| REQ-246 | Missing story journal | Added story journal type, record/update/remove/list_stories |
| REQ-256 | Missing rename_novel | Added rename_novel tool |
| REQ-257 | Missing list_novels | Added list_novels tool |
| REQ-258 | Missing novel_info | Added novel_info tool |
| REQ-240 | Missing clone_novel | Added clone_novel tool |
| REQ-285 | Missing server notes | Added server_notes store, set/remove/list_server_notes |
| REQ-289 | Missing vows | Added vow type, set_vow, mark_milestone, resolve_vow, forsake_vow |
| REQ-235 | Missing present_choices | Added present_choices tool with respond integration |
| REQ-291 | Missing oracle | Added ask_oracle tool |
| REQ-115 | Missing toggle_action_patterns | Added toggle_action_patterns tool |
| REQ-176 | Missing remove_entity | Added remove_entity tool |
| REQ-177 | Missing remove_roster_character | Added remove_roster_character tool |
| REQ-178 | Missing list_roster_characters | Added list_roster_characters tool |
| REQ-168 | Audit resource | audit://novel resource already existed |
| REQ-184 | Anti-slop resources | guidance://player/anti-slop and GM anti-slop already existed |
| REQ-206 | Conditions | Added conditions fields to entities/NPCs, apply/remove_condition |
| REQ-025 | spec_health completeness | Added tool_count, prompt_count, resource_count, enrichment_health, audit_chain, safety_protocols |
| REQ-187 | Runtime spec hash | Replaced hardcoded SPEC_HASH with runtime computeSpecHash() |

Tool surface: ~75 tools, ~22 resources, 5 prompts. All holonovel-capable runtime REQs implemented.
Class C (LLM-dependent: novel enrichment, NPC voice directive, generation intent, genre filtering, autonomy modes) remains deferred.



| Field | Value |
|-------|-------|
| Spec version | 2026.08.09 |
| Build fingerprint | 0f9c1b6c421443a0633fd4b6784ae3de14baa1407475944db746dfb05df9b5df |
| Implementation fingerprints | source=1b1d7f45db034344a5f4ef010488efa81eb5ad630c2993d881610869ca26b023, config=7316427a378075beb83ff30d9e4ecaaf1ce7aff094d9faf8e2e83363615089c6, lockfile=698b829bb8e547fcaad0fc463b1ef49fdf6645335db970ad49a158c92ae18797, extraction=sentinel, surfaces=12d776431f36afb445c2ad7932f442d0a8d7c91767448e71374d6992b636d3c2 |
| Holonovel Pattern Buffer (I1-I13) | I1 PASS, I2 PASS, I3 PASS, I4 PASS, I5 PASS, I6 PASS, I7 PASS, I8 PASS, I9 PASS, I10 PASS, I11 PASS, I12 PASS, I13 PASS |
| Blocking (I1-I6, I10) | All PASS |
| Verification | typecheck 0 errors, spec-delta sync |

### Holonovel Scoped Update — 2026-08-09

| Field | Value |
|-------|-------|
| Delta class | minor |
| Changed | source |
| Reused | config, lockfile, extraction, surfaces |
| Holonovel Pattern Buffer | PASS, 13/13 (all surfaces scoped — source changes affect full tool/resource/prompt surface) |
| Verification | typecheck 0 errors, spec-delta unsync (major delta — spec holonovel.md changed) |

## 2026-08-09 — Rebuild (Holonovel Pattern Buffer I1-I13 verified)

- Added I11 (Narrative CRUD cycle), I12 (Lore and countdown lifecycle), I13 (Scene state and guidance) to the Holonovel Pattern Buffer harness, completing the full 13-sub-workflow Holonovel Pattern Buffer per §6.6.
- Updated spec hash to current holonovel.md (`dc99736bf...`).
- Fixed `doAction` prompt response extraction to handle MCP prompt message format (`content.text` vs `text`).
- Added lazy argument evaluation (`TL` helper) to the harness for capturing dynamic IDs (NPC ids).
- All 13 sub-workflows PASS. Blocking sub-workflows (I1-I6, I10): all PASS. Non-blocking (I7-I9, I11-I13): all PASS.
- Surface hash: `355f234ce91886d8fb4d3cd8717044966019e546eea3e9e78189c8280f5bc93d`.

### Verification

- `npm run typecheck` — passes (0 errors).
- `npm run spec-delta -- --server holonovel` — in sync with spec.
- Holonovel Pattern Buffer: 13/13 PASS, 0 blocking failures.

### Known limitations

- `convert_source` does not parse the multi-direction door form (`X is north of Y and south of Z`).
- `create_thing` does not support `locationType` control — things always default to `locationType: "room"`.
- Parser command `take` only scans room things (`locationType: "room"`), not things on supporters or in open containers.

---

## 2026-08-08 — Rebuild (Holonovel Pattern Buffer verified)

- Build from provider documentation (`narrative_world_model/world/world-model-provider.md`): kind hierarchy (thing,
  container, supporter, door, person, backdrop, region), property contracts, parser command
  catalog, and declarative assertion syntax indexed and surfaced at `world://kinds`.
- Server version: 2026.08.07. Specification version: 2026.08.08.
- Ruleset hash: "ruleset-free" (B1=none). World-model base: `holonovel` (B10).
- Build fingerprint: spec hash `55a4b9d3fcb7ed36cc4486bfe3b819ce550613952f0be8f772cc3b19889490b6`, ruleset-free, build timestamp 2026-08-08T23:00Z.

### Holonovel Pattern Buffer (I1–I13) — 2026-08-08

All 10 sub-workflows executed against live MCP server (`scripts/run_pattern_buffer.ts`).
Blocking sub-workflows (I1–I6, I10): all PASS. Non-blocking (I7–I9): all PASS.

| Sub-workflow | Verdict | Blocking |
|---|---|---|
| I1 — Parser command sweep | PASS | Yes |
| I2 — Room navigation cycle (5 rooms) | PASS | Yes |
| I3 — Object interaction cycle | PASS | Yes |
| I4 — CRUD round-trip | PASS | Yes |
| I5 — convert_source with fixture | PASS | Yes |
| I6 — Property state propagation | PASS | Yes |
| I7 — World-model resources | PASS | No |
| I8 — Large-map navigation (50 rooms) | PASS | No |
| I9 — Empty world model | PASS | No |
| I10 — Hybrid adventure load | PASS | Yes |

Surface hash: 0f9d1b3f (tools: 17, resources: 4, prompts: 4).

### Verification

- `npm run typecheck` — passes (0 errors).
- `npm run spec-delta -- --server holonovel` — in sync with spec.
- Convergence manifest: not yet computed (Phase 2 — REQ-245 — deferred to publish).

### Known limitations

- `convert_source` does not parse the multi-direction door form (`X is north of Y and south of Z`).
  Use separate exit declarations and explicit door things instead.
- `create_thing` does not support `locationType` control — things always default to
  `locationType: "room"`. Container/supporter containment must be set up via
  `convert_source` fixture assertions.
- Parser command `take` only scans room things (`locationType: "room"`), not things on
  supporters or in open containers. The drop side-effect handler in index.ts uses exact
  name matching, not the parser's fuzzy resolution.

---

## 2026-08-07 — Initial implementation

- Created ruleset-free Inform MCP server in `inform/` directory alongside
  the dnd5e server and `narrative_world_model/world/world-model-provider.md`.
- Implements REQ-218 (ruleset-free build), REQ-219 (ruleset-free entity creation),
  REQ-195–202 (world-model tier, parser commands, CRUD, properties, kinds,
  convert_source, resources), REQ-222 (base parser vocabulary).
- Ruleset hash: "ruleset-free" (REQ-218). No canonical lookups registered
  (waived under REQ-013).
- Entity model: ruleset-free — name + personality fields only, no stats,
  no HP, no equipment (REQ-219).
- Combat model: all participants auto-advance with [AUTO] marker (REQ-219).
- Help categories: builder-assigned with world-model category for parser
  commands and world-model CRUD tools.
- Resources: all REQ-022 URIs registered with badge filtering on world-model
  resources. World-model-specific resources (room://, thing://, world://map,
  world://kinds) implemented per REQ-202.
- Prompts: intro (world-model-only notice), badge_briefing (player/GM guidance
  with triggered lore; observer mode adds a dual-role instruction), session_zero,
  novel_setup.

## Cardinality maximums (REQ-129d)

Every configured property-group maximum is read from its §7.6 variable at call
time with the default below; a maximum of `0` disables the group's mutating
tools (REQ-129c), and `spec_health` reports each group's count, maximum, and
overflow flag.

| Group | Configuration | Default |
|-------|---------------|---------|
| NPCs | `TTRPG_MAX_NPCS` | 500 |
| Lore entries | `TTRPG_MAX_LORE_ENTRIES` | 500 |
| Countdowns | `TTRPG_MAX_COUNTDOWNS` | 100 |
| Synthesis items per module | `TTRPG_MAX_SYNTHESIS_ITEMS` | 15 |
| Story journal entries | `TTRPG_MAX_STORY_ENTRIES` | 1000 |
| Entities per Novel | `TTRPG_MAX_ENTITIES` | 50 |
| Roster entities | `TTRPG_MAX_ROSTER_ENTITIES` | 100 |
| Undo snapshots | `TTRPG_MAX_SNAPSHOT_DEPTH` | 10 (minimum per REQ-041) |

## Intended-gap configuration dispositions

The following §7.6 variables are builder-side or optional and are consumed
outside the host runtime. The host never reads ruleset or adventure Markdown at
runtime (REQ-389a), so these are intended gaps, not host conformance gaps.

| Variable | Disposition | Basis |
|----------|-------------|-------|
| `TTRPG_ADVENTURE` | Builder-side | Build-time adventure Markdown path list (REQ-079); the runtime host reads the directory via `TTRPG_ADVENTURE_DIR`. |
| `TTRPG_CONFIDENCE_FLOOR` | Builder-side | Supplementary-ruleset import admission floor (REQ-100); applied during build-time extraction. |
| `TTRPG_WORLD_PROMINENCE` | Builder-side | World-model prominence tier selected at build time (REQ-309). |
| `TTRPG_PORT` | Intended gap (optional) | Optional inbound HTTP transport; the reference host ships the stdio transport only. Inbound-only; does not affect REQ-051. |
| `TTRPG_PROMPT_BUDGET` | Legacy fallback | Pre-rename alias for `TTRPG_MAX_BRIEFING_TOKENS`, honored when the new variable is unset so existing callers keep working. |

### Review remediation decisions — 2026-11-08

- **D1 — Player memory claim.** An `open` subjective-memory record renders its gist, claim, and affect; the claim uses the compact `(claims: subject predicate object)` form.
- **D2 — Marker cost.** Divergence and eviction markers are returned as a suffix and appended after admission, so they cannot change selection, order, or the render cap (REQ-632, REQ-646).
- **D3 — Verdict precedence.** Confirmed/affect drift (anchored same polarity) → false outcome (any opposite) → displaced (unanchored same polarity) → conflated → misattributed → unverifiable (REQ-630).
- **D4 — Draft-scan matrix.** `open`: no target; `guarded` owner: claim + affect; `guarded` non-owner: gist + claim; `secret`: gist + claim. REQ-599b is amended to this matrix.
- **D5 — Fold monotonicity.** `compression_ladder.entities` is preserved across undo and checkpoint restore while the rest of the ladder rolls back (REQ-627, REQ-647).
- **D6 — Branch continuity.** A branched Novel carries only memory records whose cited event is at or before the branch point (REQ-458).
- **D7 — Summary slots.** Consolidation summaries are reserved against `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS`; the oldest non-memory facts give way.
- **D8 — Renderer order.** The who-they-are renderer sorts globally by the facet catalog (`fact` last), then stability class, facet, and revision (REQ-636).
- **D9 — Lexicon.** Appendix O.13 affect terms and outcome pairs match on whole-word boundaries; no extra cue terms are recognized (REQ-630).
- **D10 — Evidence anchors.** Holosuite predicates must cite the implementing handler or function; `unresolvedPredicates` validates every recorded event, not only findings and assertions.
- **D11 — Config bounds.** The three subjective-memory bounds read through `configInt`; an empty environment value keeps the documented default.
- **D12 — Legacy ids.** A subjective-memory record without an id loads with a deterministic `sm-legacy-<n>` id so it remains addressable.

<!-- adventure-index:start — generated by `npm run build:adventure-index`; do not edit by hand -->
### Adventure index (REQ-247c)

Validation: Appendix K conventions — an H1 title, `## Overview`,
`## Adventure Hook`, and well-formed role-scoping markers — enforced by
`npm run build:adventure-index`. The table is generated; edit the modules,
not the rows.

| Slug | Title | Scenes | NPC references | Locations | Factions | Content hash | Structural extraction |
|---|---|---|---|---|---|---|---|
| `hollow-of-the-moth` | Hollow of the Moth | The Dark Mill; Lantern Row; The Moth Shrine | Moth Keeper; Miller Anseth; Lantern Council | 3 | 4 | 2cebe056dbe0 | conforming |
| `tomb-of-the-serpent-king` | Tomb of the Serpent King | Entrance Chamber; Hall of Statues; Inner Sanctum | Serpent King Ghost; Marsh Guide; Marshwardens Guild | 3 | 2 | 556f5b18372b | conforming |

<!-- adventure-index:end -->

### Adventure content decisions — 2026-11-12

- **D1 — Player visibility carrier.** REQ-292b names a `player_visible` flag but
  not its carrier. A module declares it with a standalone
  `<!-- player_visible: true -->` comment outside the `---` provenance block; a
  non-empty `## Adventure Hook` also makes the module Player-visible. The flag
  is deliberately not a provenance key: the parser refuses an unknown key and
  would disable signature verification for the whole block.
- **D2 — Index resolution is per directory.** `adventureDirs()` holds the
  installed directory first and the configured/build directory second. Each
  directory's modules pair with that directory's `index.json`; a module without
  one is listed as `source: "installed"` with a startup-computed hash and is not
  drift-compared.
- **D3 — Generated world isolation.** Generated rooms are materialized into
  `novel.world` and named in `generated_adventure.materialized_rooms`. A load
  re-applies the generated section after replacing the indexed world, and a
  regeneration deletes only the tracked names, so the indexed and generated
  adventures coexist without a second world model.
- **D4 — `TTRPG_ADVENTURE` is a file list.** The variable contributes explicit
  Markdown paths (lowest precedence); `TTRPG_ADVENTURE_DIR` remains the scanned
  directory. Both are declared in §7.6.


## Manual verification procedures — 2026-11-16

The Manual rows of Appendix F that §5 cites but no section here named. The
linkage audit (`scripts/lib/req-checks.ts:700-706`) treats a Manual row as
evidence only when this file names it; `docs/plans/2026-11-16-roadmap-drain-2`
made these entries. Each name is the anchor; the Appendix F row carries the full
procedure, so these entries state the actor, the precondition, and the record
the operator keeps.

- **`T3` — tool documentation completeness.** Actor: the builder at a release
  cut, on the full default surface. Precondition: the registry and
  `tools/list` payload are current. Procedure: the row's checks — registry
  versus manifest, the justification list, REQ-015 annotations, every tool's
  REQ-024 title, name uniqueness, and G0b schema validity. Record:
  `spec_health` output and the release note's tool-surface paragraph.
- **`T5` — entity lifecycle.** Actor: the builder on a ruleset that defines
  entities. Precondition: a seeded Novel. Procedure: create, mutate each field,
  and delete through the ruleset's own tools. Record: the lifecycle walkthrough
  transcript attached to the release note.
- **`T18` — anti-badge sub-workflows.** Actor: the builder before a release.
  Precondition: the §8 badge matrix is current. Procedure: walk each
  sub-workflow as its badge and confirm the refusal boundary holds. Record: the
  §8 verification table in the release note.
- **`T28` — badge stories.** Actor: the builder at a release cut.
  Precondition: the story set parses against the live registry. Procedure: run
  the MUST-covering story set, assert forbidding stories refuse, and confirm
  grounding at the Discovery checkpoint. Record: the story-run summary in the
  release note.
- **`T33` — combat resolution.** Actor: the builder on a ruleset with an attack
  procedure. Precondition: a live ruleset index. Procedure: attack with a named
  weapon and spell through the ruleset-specific and canonical lookup tools;
  compare dice, damage type, and properties; assert a miss or save applies the
  ruleset outcome with no HP change. Waived when no attack procedure exists.
  Record: the sampled exchange in the release note.
- **`T38` — advancement workflow.** Actor: the builder on a ruleset with
  progression. Precondition: a character with a pending advancement.
  Procedure: derive the tool name from the ruleset term, raise `[NEED_INPUT]`
  for open choices, and apply the progression server-side. Waived when no
  advancement procedure exists. Record: the advancement transcript.
- **`T49` — connection introduction.** Actor: the builder on a running server.
  Precondition: at least one indexed sourcebook, or the ruleset-free notice.
  Procedure: invoke the `intro` prompt and assert the ≤300-word length, the
  publisher tagline or server-name opening, the live sourcebook listing, and
  the four next actions; confirm `manage_context (action: discover)` and
  `badge_briefing` both point at it. Record: the captured prompt output.
- **`T51` — badge behavioral boundaries.** Actor: the builder with both badge
  scopes available. Precondition: a running server. Procedure: sample a Player
  session and a Game-Master session and confirm the server describes but never
  prescribes, and negotiates environmental details on request. Record: both
  sample sets in the release note.
- **`T74` — Novel setup prompt.** Actor: the builder on a fresh Novel.
  Precondition: an empty Novel or a loaded adventure. Procedure: invoke
  `novel_setup` and assert the four sequential steps, the `[✓]`/`[→]`/`[ ]`
  markers, plain-English descriptions, the loaded-adventure and session-zero
  state, and the `novel` token in `badge_briefing`. Record: the rendered prompt
  capture.
- **`T86` — confidence-floor acknowledgment.** Actor: the builder on a
  low-confidence build. Precondition: a build assessed below its tier floor.
  Procedure: confirm the approval field carries the adjusted threshold and
  justification, that the build halts for it, and that approval resumes it.
  Record: the approval note in the release record.
- **`T89` — assumption audit trail.** Actor: the builder at a spec revision.
  Precondition: `assumption_audit` reachable. Procedure: run the prompt and
  confirm at least one challenged assumption per category, and a diff-only
  audit for a revision. Record: the audit transcript with the release note.
- **`T93` — source conversion.** Actor: the builder when conversion is
  selected. Precondition: a converted source set. Procedure: confirm the
  converter and version, the per-content-type fidelity rate at or above 90%,
  the artifact dispositions, `spec_health`'s `conversionFidelity` section,
  REQ-011 capping, and the H.19 sampled-table match. Waived when conversion is
  not selected. Record: the conversion summary in the release note.
- **`T183` — structural integrity gate.** Actor: the builder with a ruleset
  fixture. Precondition: an indexable directory. Procedure: feed a duplicate
  heading and assert G0a fails, feed a missing separator and assert it passes
  with a logged finding, and confirm the evidence record lists each item's
  pass/fail. Record: the G0a output pair.
- **`T223` — anti-slop guidance.** Actor: the builder with both badges.
  Precondition: the `guidance://` resources are served. Procedure: confirm the
  `[anti-slop]` items and forbidden/corrected pairs per badge, the Player and
  GM scoping, the Appendix J coverage, and the `[supplementary]` URLs. Record:
  the two resource captures.

Extended 2026-11-17 by `docs/plans/2026-11-17-roadmap-drain-7`: fifteen class (c) rows of
Appendix F reclassified from `Automated` to `Manual`. Each entry names the actor, the
precondition, the procedure, and the record; the Appendix F row carries the drill's full text.

- **`T21` — source immutability.** Actor: the builder at intake, on the source tree the build
  will index. Precondition: the intake hashes are recorded in the build register (1).
  Procedure: re-hash the Markdown sources — and the original sources where conversion applied —
  compare against the recorded intake hash, and confirm the files are byte-identical to what was
  hashed (REQ-065 owns any later drift reading; this drill is the freeze only). Record: the hash
  comparison in the build register (1).
- **`T25` — no assumed mechanics, deletion drills.** Actor: the builder on copies of the ruleset
  fixture, before construction. Precondition: a build whose discovery waivers are recorded in
  the build register (5). Procedure: delete the Dice section from one copy and re-run discovery —
  a defect is flagged, no roll tool appears, dependent tests are waived with reasons; delete the
  Confrontations section from another — conflict tools are waived under REQ-043's logged-reason
  clause and the Dangers section stays searchable. Record: both waiver sets in the build
  register (5).
- **`T36` — no assumed mechanics, register review.** Actor: the builder at the extraction
  review. Precondition: build register sections (1) and (5) are populated. Procedure: confirm
  section (1)'s edition and title match the source and section (5) carries a waiver for every
  hardcoded class, species, hit-dice, equipment, or spell table; a missing waiver is a failure.
  Record: the review note in the build register (1)/(5).
- **`T130` — builder-defined NPC stat fields.** Actor: the builder with two rulesets, one with
  stat-block conventions and one without. Precondition: a server built from each. Procedure:
  create an NPC and confirm the exposed stat fields match that ruleset's stat-block schema
  (never a hardcoded ac/hp/speed); on the ruleset without conventions confirm the NPC surface
  carries narrative fields only; confirm every stat field is optional and `name` the only
  required one. Record: the two `manage_npc (action: create)` schema captures in the release
  note.
- **`T252` — cross-format consistency.** Actor: the builder between extraction and construction.
  Precondition: `RULESET_MODEL.md` and `ruleset_model.json` generated from the same extraction.
  Procedure: sample ten items across at least three extraction categories and compare name,
  source anchor, confidence label, and action classification in both formats; introduce a
  deliberate mismatch and confirm it is flagged as a discovery defect with both values and blocks
  construction. Record: the sample table and the defect-log entry in the build register (6).
- **`T290` — artifact version identification.** Actor: the builder at handoff. Precondition: the
  four handoff artifacts and a running `spec_health`. Procedure: inspect the first HTML comment
  line of each artifact (`<!-- built against Holonovel spec vX.Y.Z -->`) and compare it with
  `spec_health.spec_version`; remove the comment from one artifact and confirm handoff
  verification flags it; repeat with a mismatched version. Record: the three
  handoff-verification reads in the build register (6).
- **`T292` — stock elements catalog.** Actor: the builder at the Discovery checkpoint.
  Precondition: a ruleset with reusable archetypes, monsters, locations, lore patterns, and
  generation tables. Procedure: confirm the build register (4) carries a `stock_elements` table
  with those five columns, each entry keyed with a description and source anchor; rebuild against
  an unchanged ruleset hash and confirm the catalog is referenced, not re-extracted; mutate the
  source and confirm delta extraction updates only the changed entries. Record: the catalog and
  the two rebuild notes in the build register (4).
- **`T294` — verifier confidence score.** Actor: the independent verifier in Phase 2.
  Precondition: the comparison set is complete under REQ-273. Procedure: score three constructed
  sets — 3 Discrepancies of 10 → 0.70 (FAIL); 0 Discrepancies, 2 operator-confirmed Pin drifts, 8
  matches → 0.84 (PARTIAL); 10 matches → 1.0 (PASS) — and confirm the per-workflow component
  weights are recorded. Record: the scored comparison in the verifier evidence.
- **`T295` — evidence hash commitment.** Actor: the verifier across the Phase 1 / Phase 2
  boundary. Precondition: the redacted DECISIONS.md supplied for Phase 1. Procedure: compute and
  record its SHA-256 before Phase 1; after the operator supplies the unredacted copy recompute
  and compare; modify the unredacted copy after commitment and confirm the mismatch is recorded
  as an "evidence tampered" Discrepancy and blocks Phase 2. Record: both hashes and the tamper
  reading in the verifier evidence.
- **`T343` — adjusted confidence thresholds.** Actor: the builder with a ruleset whose
  indexed-item count exceeds 200. Precondition: the extraction index for that ruleset.
  Procedure: confirm the confidence threshold is lowered per REQ-098 and the build register
  records the adjusted threshold with justification; repeat under 200 items and confirm the
  standard threshold; re-run convergence and confirm the adjusted thresholds survive. Record:
  the threshold readings and justification in the build register (5).
- **`T344` — structured failure diagnostics.** Actor: the builder when a Pattern Buffer
  sub-workflow fails. Precondition: a G2 failure induced on `manage_combat (action: init)` by a
  turn-order mismatch. Procedure: confirm the build register (5) carries a diagnostic record with
  gate name, sub-workflow name, failing test ID, REQ citation, expected and actual output, and a
  line-level diff; fix the defect and confirm the `resolution` field moves from `pending` to
  `converged`. Record: the diagnostic record before and after the fix in the build register (5).
- **`T345` — convergence loop audit trail.** Actor: the builder after a convergence loop of two
  or more iterations. Precondition: the iteration logs for that loop. Procedure: confirm the
  build register (5) carries one record per iteration — iteration number, REQ or test ID, change
  summary, re-test result, token cost — and a `convergence_summary` with total iterations, total
  token cost, REQ coverage, and final disposition. Record: the per-iteration records and the
  summary in the build register (5).
- **`T347` — scoped re-verification.** Actor: the builder on an incremental extraction.
  Precondition: an earlier build and a source set in which 2 of 5 sections changed. Procedure:
  run the Pattern Buffer and confirm sub-workflows verifying unchanged sections are skipped with
  the `[section unchanged — re-validating from previous build]` annotation and the
  `[validated-by-prior-build]` disposition, cross-section sub-workflows run in full, and the
  summary separates "skipped (unchanged)" from "passed". Record: the Pattern Buffer summary in
  the build register (5).
- **`T405` — extended narrative synthesis.** Actor: the builder on a ruleset whose GM advice
  chapters cover scene pacing, NPC relationships, dramatic structure, and solo-play guidance.
  Precondition: a completed Discovery. Procedure: confirm `manage_synthesis (action: list,
  module="supplementary_guidance")` returns items whose `component_type` annotations come from
  the REQ-354 catalogue (any combination of at least two types), and that a ruleset without
  those chapters yields unchanged REQ-225 output. Record: the two `manage_synthesis` listings in
  the release note.
- **`T430` — cross-model audit archetype coverage.** Actor: the builder running the REQ-299
  cross-model audit. Precondition: two models' extractions of the same ruleset. Procedure:
  confirm the audit covers at least two distinct archetype categories from §7.7.0, enumerates
  the categories compared, and records archetype disagreements as findings with both models'
  assignments and source anchors. Record: the audit report in the build register (6).

## Verification workflow evidence

### G0a — structural integrity

@section evidence-g0a

- **Workflow** — G0a structural integrity (ruleset-free build).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `test -e holonovel/RULESET_MODEL.md` → exit 1 (no model file); `ls -d holonovel/testdata/rulesets/*/` → `fixture/`.
- **Pass/fail** — pass.
- **Findings** — no ruleset source exists, so §8's Standing Rule 9 exemption applies and the pass basis is "no ruleset — skipped"; no structural checklist was run against a ruleset.
- **(a) exemption basis** — ruleset-free build with no `<slug>_RULESET_MODEL.md`; the §8 G0a prose names this basis.

### G0b — MCP conformance (Appendix D)

@section evidence-g0b

- **Workflow** — G0b MCP conformance (REQ-149, Appendix D) against the Appendix W.1 fixture fixed by the 2026-11-26 G2 increment.
- **Timestamp** — 2026-11-28T19:33Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2025-06-18, spec hash 1e59bf4a6ec0c7cb6f6fd77cf2f9ef55344b9c393fe63ee49d170bc1c35b930b.
- **Commands and output** — `npm --prefix holonovel run test:conformance` → exit 0, `12 passed, 0 failed`; `npm --prefix holonovel run test:all` → exit 0, `60 commands — 60 passed, 0 failed`.
- **Pass/fail** — pass.
- **Findings** — the nine scored G0b failures in the 2026-11-25 independent verification are gone; F-IV-2 in `spec/audit/review-register.md` is Resolved. REQ-051 networking-disabled operation is covered elsewhere (`npm run test:package-smoke` runs the installed binary under `unshare -rn`), not re-run by the conformance harness.
- **Waiver** — none.
- **(a) Appendix D rows** — the table below records one row per Appendix D check with its verdict and predicate; all server-side rows pass and the networking row is delegated to `test:package-smoke`.

| Appendix D check | Verdict | Predicate |
|---|---|---|
| `initialize` advertises exactly tools, resources, prompts, and the Apps extension; no `listChanged`; no `resources.subscribe` | PASS | `test:conformance` T184/APPENDIX-D |
| `tools/list` unique names and valid schemas | PASS | `test:conformance` T184/REQ-548b; `npm run check-tool-surface` |
| `tools/call` prefix and `isError` semantics; a known-absent lookup is a result, not a JSON-RPC error | PASS | `test:conformance` T184/REQ-001 |
| Every tool declares an output schema and carries a structured result | PASS | `test:conformance` T184/REQ-548b; `test:output-contracts` |
| `resources/list` and `resources/read` badge-gated, Markdown with a source header | PASS | `test:conformance` T184/REQ-022b, T184/REQ-032 |
| `prompts/list` titles and argument descriptions; `run_workflow` requires `intent`; one user message | PASS | `test:conformance` T184/REQ-023b, T184/REQ-023b/REQ-015 |
| All operations with networking disabled (REQ-051) | DELEGATED | `npm run test:package-smoke` (`unshare -rn` handshake and call) |
| Both gated states exercised (Editor/GM and Player) | PASS | `test:conformance` T184/REQ-032 |
| MCP Apps negotiated: `ui://` advertised and served as `text/html;profile=mcp-app`; absent otherwise | PASS | `test:conformance` T184/REQ-426a/c |

### G4 — derived test catalogue

@section evidence-g4

- **Workflow** — G4 derived tests (Appendix F).
- **Timestamp** — 2026-11-25T20:39Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `npm --prefix holonovel run test:all` → exit 0; `57 passed, 0 failed (181.6s wall clock)`.
- **Pass/fail** — pass.
- **Findings** — the suite runner emits per-command PASS lines; individual T-ID assertions live inside each harness and are not enumerated here; no waiver is recorded.
- **(a) suite result** — 57 of 57 commands passed in the same run that produced the `57 passed` line above, including `test:workflow`, `test:output-contracts`, `test:pattern-buffer`, `test:narrative`, `test:g7`, and `test:context`.
- **(b) waivers** — none recorded for this run.

### G5 — Holonovel Pattern Buffer

@section evidence-g5

- **Workflow** — G5 Holonovel Pattern Buffer (§6.6).
- **Timestamp** — 2026-11-25T20:42Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `npm --prefix holonovel run test:pattern-buffer` → exit 0; summary total 18, passed 18, failed 0, blocking failures 0; manifest timestamp `2026-11-25T20:41:52Z` with spec hash `bcf83c50`; `find holonovel/src -newer <manifest>` → empty.
- **Pass/fail** — pass.
- **Findings** — every blocking sub-workflow (I1-I6, I10, I14-I18) passed, as did the seven non-blocking ones; the manifest records 18 verdicts.
- **(a) blocking set** — I1-I6, I10, I14-I18 all passed.
- **(b) manifest freshness** — the manifest timestamp (`2026-11-25T20:41:52Z`) is later than every `holonovel/src` modification; verdict count 18.

### H5 — no generic combat resolver

@section evidence

- **Workflow** — H5 (tools/list exposes no generic combat resolver).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `grep -rn "roll_attack" holonovel/src` → no match (exit 1); `npm run check-tool-surface` → PASS, 300 actions, ~30,261 catalog tokens.
- **Pass/fail** — pass.
- **Findings** — no tool named `roll_attack` or an equivalent generic combat resolver is registered.
- **(a) registry scan** — zero matches in `holonovel/src`.

### H10 — health confidence and performance record

@section evidence

- **Workflow** — H10 (manage_diagnostics health, MUST coverage, performance record).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `npm run check-performance-record` → `PASS: performance record conforms (REQ-586, scope reference-host)`; `test -e holonovel/RULESET_MODEL.md` → exit 1.
- **Pass/fail** — fail.
- **Findings** — the performance record conforms, but the §6.5 confidence check is skipped under Standing Rule 9 ("ruleset-free") and MUST-action coverage against the REQ-020 categories was not measured, so the overall H10 criterion is not met.
- **(a) performance record** — every required term present or waived; scope `reference-host`.
- **(b) confidence** — skipped, ruleset-free basis.
- **(c) MUST coverage** — not measured in this run.

### H13 — artifact freshness

@section evidence

- **Workflow** — H13 (artifact version comments and Pattern Buffer freshness).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `head -1 holonovel/README.md holonovel/AGENTS.md holonovel/DECISIONS.md holonovel/LICENSE.md` → no `<!-- built against … -->` comment on any first line; G5 manifest timestamp `2026-11-25T20:41:52Z` with 18 verdicts; `find holonovel/src -newer <manifest>` → empty.
- **Pass/fail** — fail.
- **Findings** — the Pattern Buffer conjunct holds, but no handoff artifact carries `<!-- built against Holonovel spec vX.Y.Z -->`, so the version-comment conjunct fails.
- **(a) artifact version** — absent from README.md, AGENTS.md, and DECISIONS.md.
- **(b) Pattern Buffer freshness** — manifest later than the last source modification; verdict count 18.

### H14 — four-artifact diet

@section evidence

- **Workflow** — H14 (four-artifact diet).
- **Timestamp** — 2026-11-25T20:52Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `ls -A handoff/` from the kit root → `AGENTS.md`, `DECISIONS.md`, `LICENSE.md`, `README.md`; `test -e handoff/RULESET_MODEL.md` → exit 1.
- **Pass/fail** — fail.
- **Findings** — the subject is the kit's `handoff/` directory, not the build tree, and its listing is recorded relatively so no operator path enters this record. The diet requires `RULESET_MODEL.md`, `DECISIONS.md`, `README.md`, `AGENTS.md`, and `LICENSE.md`; this ruleset-free build ships the four and no other regular file, so `RULESET_MODEL.md` is absent and the diet is incomplete.
- **(a) present** — `AGENTS.md`, `DECISIONS.md`, `LICENSE.md`, `README.md`; no other regular file.
- **(b) missing** — `RULESET_MODEL.md`.

### H15 — packaged tool surface

@section evidence

- **Workflow** — H15 (tools/list with packages loaded).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `npm run check-tool-surface` → PASS, 300 actions, ~30,261 catalog tokens; `ls -d holonovel/testdata/rulesets/*/` → `fixture/` only.
- **Pass/fail** — fail.
- **Findings** — the surface gate confirms counts, but per-tool `ruleset` annotations, prefixes, and the B1 prefix map are multi-package checks this single-package ruleset-free build did not exercise.
- **(a) surface counts** — PASS (300 actions).
- **(b) prefix and annotation** — not exercised (single package, no ruleset).

### H16 — Novel per ruleset

@section evidence

- **Workflow** — H16 (create a Novel per ruleset).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `ls -d holonovel/testdata/rulesets/*/` → `fixture/`; no ruleset package is installed for this build.
- **Pass/fail** — fail.
- **Findings** — creating a Novel per ruleset requires a ruleset; the reference build has none, so the `ruleset` binding check is not exercised.
- **(a) packages** — one fixture, not a ruleset.
- **(b) binding** — not exercised.

### H17 — cross-ruleset rejection

@section evidence

- **Workflow** — H17 (cross-ruleset tool call rejection).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `ls -d holonovel/testdata/rulesets/*/` → `fixture/` only.
- **Pass/fail** — fail.
- **Findings** — the check needs two rulesets; this single-package ruleset-free build cannot exercise a cross-ruleset rejection.
- **(a) rulesets available** — none.
- **(b) rejection path** — not exercised.

### H18 — per-ruleset isolation

@section evidence

- **Workflow** — H18 (per-ruleset search and lookup isolation).
- **Timestamp** — 2026-11-25T20:44Z.
- **Environment pins** — Node v24.18.0, Linux x86_64, MCP protocol 2024-11-05, spec hash bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2.
- **Commands and output** — `ls -d holonovel/testdata/rulesets/*/` → `fixture/` only.
- **Pass/fail** — fail.
- **Findings** — the check needs rulesets to isolate; this single-package ruleset-free build cannot exercise per-ruleset search or lookup isolation.
- **(a) rulesets available** — none.
- **(b) isolation path** — not exercised.

<!-- evidence:end -->

<!-- req-index:start — generated by `npm run check-req-index -- --write`; do not edit -->

---

## Traceability

<!-- @section traceability -->

Every requirement in Appendix E appears exactly once below, in appendix order. Evidence is
the requirement's own `_Check:` citation, reported with whitespace collapsed; `—` means the
specification cites nothing. This index reports the specification's citations, not this
record's evidence inventory. Checked by `npm run check-req-index` against T29's row and
test-resolution clauses (spec §9 item 3); T29's waived-test cross-reference is H6's scope.

1366 requirements; 757 name a test id, 4 name a non-test surface, 605 name nothing.

| REQ | Title | Appendix E date | Evidence |
| --- | --- | --- | --- |
| REQ-101a | Assumption audit trail (Part a) | 2026-08-11 | — |
| REQ-101b | Assumption audit trail (Part b) | 2026-08-11 | — |
| REQ-101c | Assumption audit trail (Part c) | 2026-08-11 | T89 |
| REQ-001 | Response contract | 2026-08-11 | G2; Appendix D |
| REQ-001a1 | Warning and Partial semantics (Part a1) | 2026-08-11 | — |
| REQ-001a2 | Warning and Partial semantics (Part a2) | 2026-08-11 | T175 |
| REQ-277 | Fixture evolution contract | 2026-08-11 | T297 |
| REQ-002 | Error taxonomy | 2026-08-11 | T18, T177 |
| REQ-002a1 | Extended error category semantics (Part a1) | 2026-08-11 | — |
| REQ-002a2 | Extended error category semantics (Part a2) | 2026-08-11 | T176 |
| REQ-002b1 | Corrective-action contract (Part b1) | 2026-08-11 | — |
| REQ-002b2 | Corrective-action contract (Part b2) | 2026-08-11 | T178 |
| REQ-002c1 | Badge-filtered error values (Part c1) | 2026-08-11 | — |
| REQ-002c2 | Badge-filtered error values (Part c2) | 2026-08-11 | T179 |
| REQ-003a | Roll transparency (Part a) | 2026-08-11 | — |
| REQ-003b | Roll transparency (Part b) | 2026-08-11 | — |
| REQ-003c | Roll transparency (Part c) | 2026-08-11 | G2, T47 |
| REQ-004 | Truncation | 2026-08-11 | T13 |
| REQ-004a | Stat block baseline view | 2026-08-11 | T13 |
| REQ-179a | Output pointer resource template (Part a) | 2026-08-11 | — |
| REQ-179b | Output pointer resource template (Part b) | 2026-08-11 | T221 |
| REQ-179c | Output pointer badge visibility (Part c) | 2026-11-14 | T13 |
| REQ-118a | Prompt length budget (Part a) | 2026-08-11 | — |
| REQ-118b | Prompt length budget (Part b) | 2026-08-11 | T123 |
| REQ-113 | Result count reporting | 2026-08-11 | T116 |
| REQ-060a | Verbose output (Part a) | 2026-08-11 | — |
| REQ-060b | Verbose output (Part b) | 2026-08-11 | T47 |
| REQ-061 | Source quoting | 2026-08-11 | T48 |
| REQ-280a | Source-anchor citation (Part a) | 2026-08-11 | — |
| REQ-280b | Source-anchor citation (Part b) | 2026-08-11 | — |
| REQ-280c | Source-anchor citation (Part c) | 2026-08-11 | T329 |
| REQ-062 | Badge foundations | 2026-08-11 | T26 |
| REQ-070a | Anti-slop guidance (Part a) | 2026-08-11 | — |
| REQ-070b | Anti-slop guidance (Part b) | 2026-08-11 | T223 |
| REQ-184a | Anti-slop resource rendering (Part a) | 2026-08-11 | — |
| REQ-184b | Anti-slop resource rendering (Part b) | 2026-08-11 | T223 |
| REQ-194a | Anchor derivation (Part a) | 2026-08-11 | — |
| REQ-194b | Anchor derivation (Part b) | 2026-08-11 | T16, T236 |
| REQ-071a | Narrative tone samples (Part a) | 2026-08-11 | — |
| REQ-071b | Narrative tone samples (Part b) | 2026-08-11 | T26, T791 |
| REQ-064a | Badge behavioral boundaries (Part a) | 2026-08-11 | — |
| REQ-064b | Badge behavioral boundaries (Part b) | 2026-08-11 | — |
| REQ-064c | Badge behavioral boundaries (Part c) | 2026-08-11 | — |
| REQ-064d | Badge behavioral boundaries (Part d) | 2026-08-11 | — |
| REQ-064e | Badge behavioral boundaries (Part e) | 2026-08-11 | — |
| REQ-064f | Badge behavioral boundaries (Part f) | 2026-08-11 | T51, T461 |
| REQ-001b1 | Error boundary (Part b1) | 2026-08-11 | — |
| REQ-001b2 | Error boundary (Part b2) | 2026-08-11 | T180 |
| REQ-010 | Traceability | 2026-08-11 | T15 |
| REQ-011a | Confidence (Part a) | 2026-08-11 | — |
| REQ-011b | Confidence (Part b) | 2026-08-11 | — |
| REQ-011c | Confidence (Part c) | 2026-08-11 | T15, T182 |
| REQ-147a | Confidence aggregation (Part a) | 2026-08-11 | — |
| REQ-147b | Confidence aggregation (Part b) | 2026-08-11 | T181 |
| REQ-153 | AGENTS.md troubleshooting | 2026-08-11 | T186 |
| REQ-154a | README.md handoff content (Part a) | 2026-08-11 | — |
| REQ-154b | README.md handoff content (Part b) | 2026-08-11 | T187 |
| REQ-270 | Artifact version identification | 2026-08-11 | T290 |
| REQ-271 | AGENTS.md structure contract | 2026-08-11 | T291 |
| REQ-099 | Confidence-floor acknowledgment | 2026-08-11 | T86 |
| REQ-207a | Core-mechanic identification (Part a) | 2026-08-11 | — |
| REQ-207b | Core-mechanic identification (Part b) | 2026-08-11 | — |
| REQ-207c | Core-mechanic identification (Part c) | 2026-08-11 | T251 |
| REQ-012 | Graceful fallback | 2026-08-11 | G2, T4 |
| REQ-315a | Full-text ruleset indexing (Part a) | 2026-08-11 | — |
| REQ-315b | Full-text ruleset indexing (Part b) | 2026-08-11 | T360 |
| REQ-111a | Search result quality (Part a) | 2026-08-11 | — |
| REQ-111b | Search result quality (Part b) | 2026-08-11 | T114 |
| REQ-212a | Generation table rolling (Part a) | 2026-08-11 | — |
| REQ-212b | Generation table rolling (Part b) | 2026-08-11 | T46, T210 |
| REQ-013 | No assumed mechanics | 2026-08-11 | T25, T32, T33, T36 |
| REQ-014 | Source immutability | 2026-08-11 | T21 |
| REQ-015 | Action classification | 2026-08-11 | T15 |
| REQ-214a | Table classification (Part a) | 2026-08-11 | — |
| REQ-214b | Table classification (Part b) | 2026-08-11 | — |
| REQ-214c | Table classification (Part c) | 2026-08-11 | T255 |
| REQ-016 | Guidance extraction | 2026-08-11 | T26 |
| REQ-017 | Badge stories | 2026-08-11 | T28 |
| REQ-018 | Extraction evidence | 2026-08-11 | T15; Discovery checkpoint |
| REQ-146a | Reconciliation authority (Part a) | 2026-08-11 | — |
| REQ-146b | Reconciliation authority (Part b) | 2026-08-11 | — |
| REQ-146c | Reconciliation authority (Part c) | 2026-08-11 | — |
| REQ-146d | Reconciliation authority (Part d) | 2026-08-11 | T174 |
| REQ-209 | Cross-format consistency | 2026-08-11 | T252 |
| REQ-210a | Extraction categories (Part a) | 2026-08-11 | — |
| REQ-210b | Extraction categories (Part b) | 2026-08-11 | T173 |
| REQ-210c | Extraction badge scope (Part c) | 2026-11-14 | T179 |
| REQ-210d | Indexed search badge scope (Part d) | 2026-11-14 | T784 |
| REQ-215a | Table content extraction (Part a) | 2026-08-11 | — |
| REQ-215b | Table content extraction (Part b) | 2026-08-11 | — |
| REQ-215c | Table content extraction (Part c) | 2026-08-11 | T256 |
| REQ-272 | Stock elements catalog | 2026-08-11 | T292 |
| REQ-102a | Source conversion contract (Part a) | 2026-08-11 | — |
| REQ-102b | Source conversion contract (Part b) | 2026-08-11 | — |
| REQ-102c | Source conversion contract (Part c) | 2026-08-11 | T93 |
| REQ-225a | Ruleset Wisdom extraction (Part a) | 2026-08-11 | — |
| REQ-225b | Ruleset Wisdom extraction (Part b) | 2026-08-11 | T301 |
| REQ-354 | Extended narrative extraction | 2026-08-11 | T405 |
| REQ-324 | Constraint override extraction | 2026-08-11 | T368 |
| REQ-020a | Tools (Part a) | 2026-08-11 | — |
| REQ-020b | Tools (Part b) | 2026-08-11 | T3, T5, T32, T33; G2 |
| REQ-021 | Tool-surface economy | 2026-08-11 | T3, T35 |
| REQ-022a | Resources (Part a) | 2026-08-11 | — |
| REQ-022b | Resources (Part b) | 2026-08-11 | T16, T104 |
| REQ-296a | Knowledge-graph resource (Part a) | 2026-08-11 | — |
| REQ-296b | Knowledge-graph resource (Part b) | 2026-08-11 | T341 |
| REQ-296c | Knowledge-graph resource (Part c) | 2026-09-04 | T516 |
| REQ-023a | Prompts (Part a) | 2026-08-11 | — |
| REQ-023b | Prompts (Part b) | 2026-08-11 | T22, T28, T155 |
| REQ-024a | Tool documentation (Part a) | 2026-08-11 | T3, T35 |
| REQ-024b | Tool documentation (Part b) | 2026-08-11 | T3, T49 |
| REQ-024c | Tool documentation (Part c) | 2026-09-26 | T642 |
| REQ-025a | spec_health (Part a) | 2026-08-11 | — |
| REQ-025b1 | spec_health (Part b1) | 2026-08-11 | — |
| REQ-025b2 | spec_health (Part b2) | 2026-08-11 | — |
| REQ-025c | spec_health (Part c) | 2026-08-11 | T15, T22, T93, T105 |
| REQ-160a | Synthesis health reporting (Part a) | 2026-08-11 | — |
| REQ-160b | Synthesis health reporting (Part b) | 2026-08-11 | — |
| REQ-160c | Synthesis health reporting (Part c) | 2026-08-11 | T195 |
| REQ-169a | Audit chain integrity reporting (Part a) | 2026-08-11 | — |
| REQ-169b | Audit chain integrity reporting (Part b) | 2026-08-11 | T204 |
| REQ-138a | Prompt health reporting (Part a) | 2026-08-11 | — |
| REQ-138b | Prompt health reporting (Part b) | 2026-08-11 | T152 |
| REQ-139 | Resource URI completeness reporting | 2026-08-11 | T153 |
| REQ-269 | Safety protocol status | 2026-08-11 | T289 |
| REQ-388a | Holodeck config discovery (Part a) | 2026-08-11 | — |
| REQ-388b | Holodeck config discovery (Part b) | 2026-08-11 | — |
| REQ-388c | Holodeck config discovery (Part c) | 2026-08-11 | — |
| REQ-388d | Holodeck config discovery (Part d) | 2026-08-11 | T450 |
| REQ-105 | Spec resource | 2026-08-11 | T104 |
| REQ-106 | Spec repository URL | 2026-08-11 | T105 |
| REQ-107a | Version coordination (Part a) | 2026-08-11 | T493 |
| REQ-107b | Version coordination (Part b) | 2026-08-11 | T106 |
| REQ-187a | Spec content hash computation (Part a) | 2026-08-11 | — |
| REQ-187b | Spec content hash computation (Part b) | 2026-08-11 | T226 |
| REQ-278 | Build-phase-map staleness detection | 2026-08-11 | T298 |
| REQ-161a | Intake workflow contract (Part a) | 2026-08-11 | — |
| REQ-161b | Intake workflow contract (Part b) | 2026-08-11 | — |
| REQ-161c | Intake workflow contract (Part c) | 2026-08-11 | T196 |
| REQ-162a | Build-mode profiles (Part a) | 2026-08-11 | — |
| REQ-162b | Build-mode profiles (Part b) | 2026-08-11 | — |
| REQ-162c | Build-mode profiles (Part c) | 2026-08-11 | T197 |
| REQ-163a | Client config verification (Part a) | 2026-08-11 | — |
| REQ-163b | Client config verification (Part b) | 2026-08-11 | H11, T198 |
| REQ-164a | Viability pre-check (Part a) | 2026-08-11 | — |
| REQ-164b | Viability pre-check (Part b) | 2026-08-11 | T199 |
| REQ-067a | Help and tool discovery (Part a) | 2026-08-11 | — |
| REQ-067b | Help and tool discovery (Part b) | 2026-08-11 | — |
| REQ-067c | Help and tool discovery (Part c) | 2026-08-11 | T62, T118 |
| REQ-063a | Connection introduction (Part a) | 2026-08-11 | — |
| REQ-063b | Connection introduction (Part b) | 2026-08-11 | — |
| REQ-063c | Connection introduction (Part c) | 2026-08-11 | T49, T50, T259 |
| REQ-078a | Session zero prompt (Part a) | 2026-10-24 | — |
| REQ-078b | Session zero prompt (Part b) | 2026-08-11 | — |
| REQ-078c1 | Session zero prompt (Part c1) | 2026-08-11 | — |
| REQ-078c2 | Session zero prompt (Part c2) | 2026-08-11 | — |
| REQ-078c3 | Session zero prompt (Part c3) | 2026-08-11 | — |
| REQ-078c4 | Session zero prompt (Part c4) | 2026-08-11 | — |
| REQ-078d | Session zero prompt (Part d) | 2026-08-11 | T22, T124 |
| REQ-057a | Canonical lookup tools (Part a) | 2026-08-11 | — |
| REQ-057b | Canonical lookup tools (Part b) | 2026-08-11 | T39 |
| REQ-112 | Cross-reference discovery | 2026-08-11 | T115 |
| REQ-058 | Tool-result fidelity | 2026-08-11 | T41, T42 |
| REQ-110 | Tool surface consolidation | 2026-08-11 | T113 |
| REQ-059a | Parameter canon validation (Part a) | 2026-08-11 | — |
| REQ-059b | Parameter canon validation (Part b) | 2026-08-11 | — |
| REQ-059c | Parameter canon validation (Part c) | 2026-08-11 | T39, T39a |
| REQ-182a | Bounded-domain parameter documentation (Part a) | 2026-08-11 | — |
| REQ-182b | Bounded-domain parameter documentation (Part b) | 2026-08-11 | T39, T39a |
| REQ-183a | Live-index-derived error enumerations (Part a) | 2026-08-11 | — |
| REQ-183b | Live-index-derived error enumerations (Part b) | 2026-08-11 | T39b |
| REQ-323a | command resolve action (Part a) | 2026-08-11 | — |
| REQ-323b | command resolve action (Part b) | 2026-09-04 | T367 |
| REQ-056 | Advancement workflow | 2026-08-11 | T38; T32 where applicable |
| REQ-042a | Workflow decisions (Part a) | 2026-08-11 | — |
| REQ-042b | Workflow decisions (Part b) | 2026-08-11 | — |
| REQ-042c | Workflow decisions (Part c) | 2026-08-11 | — |
| REQ-042d | Workflow decisions (Part d) | 2026-08-11 | — |
| REQ-042e | Workflow decisions (Part e) | 2026-08-11 | — |
| REQ-042f | Workflow decisions (Part f) | 2026-08-11 | T32, T138, T157; G2; S22 |
| REQ-042g | Ruleset-declared creation workflows | 2026-11-28 | T801 |
| REQ-042h | Ruleset-declared creation details | 2026-11-29 | T801 |
| REQ-190 | Respond drain result | 2026-08-11 | T138 |
| REQ-191 | Option display-label pairs | 2026-08-11 | T32 |
| REQ-192 | Batch-respond collision | 2026-08-11 | S22 |
| REQ-193a | Pending workflow staleness detection (Part a) | 2026-08-11 | — |
| REQ-193b | Pending workflow staleness detection (Part b) | 2026-08-11 | T494 |
| REQ-104a | Character creation workflow (Part a) | 2026-08-11 | — |
| REQ-104b | Character creation workflow (Part b) | 2026-08-11 | — |
| REQ-104c | Character creation workflow (Part c) | 2026-08-11 | T32; T47; T103; G2 |
| REQ-181a | Character creation output surface (Part a) | 2026-08-11 | T47 |
| REQ-181b | Character creation output surface (Part b) | 2026-08-11 | T47 |
| REQ-151a | Creation step enumeration (Part a) | 2026-08-11 | — |
| REQ-151b | Creation step enumeration (Part b) | 2026-08-11 | T32 |
| REQ-152a | Starting equipment assignment (Part a) | 2026-08-11 | — |
| REQ-152b | Starting equipment assignment (Part b) | 2026-08-11 | T32, G2 |
| REQ-140 | End-Novel confirmation dispatch | 2026-08-11 | T158 |
| REQ-224a | Workflow staleness detection (Part a) | 2026-08-11 | — |
| REQ-224b | Workflow staleness detection (Part b) | 2026-08-11 | — |
| REQ-224c | Workflow staleness detection (Part c) | 2026-08-11 | T266 |
| REQ-235a | Structured player choices (Part a) | 2026-08-11 | — |
| REQ-235b | Structured player choices (Part b) | 2026-08-11 | — |
| REQ-235c | Structured player choices (Part c) | 2026-08-11 | T273 |
| REQ-030 | Single-user connection | 2026-08-11 | Appendix D |
| REQ-031a | Badge activation (Part a) | 2026-08-11 | — |
| REQ-031b | Badge activation (Part b) | 2026-08-11 | T9, T150 |
| REQ-066a | set_badge tool (Part a) | 2026-08-11 | — |
| REQ-066b | set_badge tool (Part b) | 2026-08-11 | T9, T785 |
| REQ-032a | Server-side gating (Part a) | 2026-08-11 | — |
| REQ-032b | Server-side gating (Part b) | 2026-08-11 | T9, T13, T15, T18, T26, T44, T148, T151 |
| REQ-032c | Server-side gating (Part c) | 2026-11-14 | T151, T349 |
| REQ-216a | Generation table badge filtering (Part a) | 2026-08-11 | — |
| REQ-216b | Generation table badge filtering (Part b) | 2026-08-11 | T257 |
| REQ-133a | Forbidden-call audit (Part a) | 2026-08-11 | — |
| REQ-133b | Forbidden-call audit (Part b) | 2026-08-11 | T147 |
| REQ-134 | Minimum Player tool surface | 2026-08-11 | T148 |
| REQ-220a | Narrative point of view (Part a) | 2026-08-11 | — |
| REQ-220b | Narrative point of view (Part b) | 2026-08-11 | — |
| REQ-220c | Narrative point of view (Part c) | 2026-08-11 | — |
| REQ-220d | Narrative point of view (Part d) | 2026-08-11 | T262 |
| REQ-223a | POV mode control (Part a) | 2026-08-11 | — |
| REQ-223b | POV mode control (Part b) | 2026-08-11 | — |
| REQ-223c | POV mode control (Part c) | 2026-08-11 | T265 |
| REQ-304a | Counterpart AI role (Part a) | 2026-08-11 | — |
| REQ-304b | Counterpart AI role (Part b) | 2026-08-11 | — |
| REQ-304c | Counterpart AI role (Part c) | 2026-08-11 | T348 |
| REQ-305a | Observer mode (Part a) | 2026-08-11 | — |
| REQ-305b | Observer mode (Part b) | 2026-08-11 | T349 |
| REQ-306a | Adjustable autonomy (Part a) | 2026-08-11 | — |
| REQ-306b | Adjustable autonomy (Part b) | 2026-08-11 | — |
| REQ-306c | Adjustable autonomy (Part c) | 2026-08-11 | — |
| REQ-306d | Adjustable autonomy (Part d) | 2026-08-11 | — |
| REQ-306e | Adjustable autonomy (Part e) | 2026-08-11 | T350, T485 |
| REQ-306f | Safety escalation advisory (Part f) | 2026-08-22 | T483 |
| REQ-306g | Creativity tier mapping (Part g) | 2026-08-22 | T484 |
| REQ-109a | Badge briefing composition (Part a) | 2026-08-11 | — |
| REQ-109b | Badge briefing composition (Part b) | 2026-08-11 | — |
| REQ-109c1 | Badge briefing composition (Part c1) | 2026-08-11 | — |
| REQ-109c2 | Badge briefing composition (Part c2) | 2026-08-11 | — |
| REQ-109c3 | Badge briefing composition (Part c3) | 2026-08-11 | — |
| REQ-109d | Badge briefing composition (Part d) | 2026-08-11 | — |
| REQ-109e | Badge briefing composition (Part e) | 2026-08-11 | — |
| REQ-109f | Badge briefing composition (Part f) | 2026-08-11 | T109, T110, T149 |
| REQ-281a | Narrative-threads section token (Part a) | 2026-08-11 | — |
| REQ-281b | Narrative-threads section token (Part b) | 2026-08-11 | — |
| REQ-281c | Narrative-threads section token (Part c) | 2026-08-11 | T330 |
| REQ-286a | Knowledge-state section token (Part a) | 2026-08-11 | — |
| REQ-286b | Knowledge-state section token (Part b) | 2026-08-11 | — |
| REQ-286c | Knowledge-state section token (Part c) | 2026-08-11 | T336 |
| REQ-159a | Synthesis briefing integration (Part a) | 2026-08-11 | — |
| REQ-159b | Synthesis briefing integration (Part b) | 2026-08-11 | — |
| REQ-159c | Synthesis briefing integration (Part c) | 2026-08-11 | T194 |
| REQ-159d | Synthesis briefing integration (Part d) | 2026-08-11 | — |
| REQ-135a | Badge briefing size budget (Part a) | 2026-08-11 | — |
| REQ-135b | Badge briefing size budget (Part b) | 2026-08-11 | — |
| REQ-135c | Badge briefing size budget (Part c) | 2026-08-11 | T149 |
| REQ-180a | Truncation budget unit (Part a) | 2026-08-11 | — |
| REQ-180b | Truncation budget unit (Part b) | 2026-08-11 | T222 |
| REQ-180c | Truncation scope (Part c) | 2026-11-14 | T13 |
| REQ-136a | Editor-badge briefing (Part a) | 2026-08-11 | — |
| REQ-136b | Editor-badge briefing (Part b) | 2026-08-11 | T150 |
| REQ-137a | Gate classification auditability (Part a) | 2026-08-11 | — |
| REQ-137b | Gate classification auditability (Part b) | 2026-08-11 | T151 |
| REQ-148 | Structural integrity gate | 2026-08-11 | G0a; T183 |
| REQ-149 | MCP conformance gate | 2026-08-11 | G0b; T184 |
| REQ-150a | Golden transcript coverage completeness (Part a) | 2026-08-11 | — |
| REQ-150b | Golden transcript coverage completeness (Part b) | 2026-08-11 | G2; T185 |
| REQ-211a | Evidence record field contract (Part a) | 2026-08-11 | — |
| REQ-211b | Evidence record field contract (Part b) | 2026-08-11 | — |
| REQ-211c | Evidence record field contract (Part c) | 2026-08-11 | T253, T188 |
| REQ-275 | Evidence hash commitment | 2026-08-11 | T295 |
| REQ-276 | Independent verifier model criteria | 2026-08-11 | T296 |
| REQ-040a | Audit log (Part a) | 2026-08-11 | T8, T800 |
| REQ-040b | Audit log (Part b) | 2026-08-11 | — |
| REQ-040c | Audit log (Part c) | 2026-08-11 | — |
| REQ-040d | Audit log (Part d) | 2026-08-11 | T8, T147 |
| REQ-168a | Audit resource (Part a) | 2026-08-11 | — |
| REQ-168b | Audit resource (Part b) | 2026-08-11 | T203 |
| REQ-041a | Snapshots and undo (Part a) | 2026-08-11 | — |
| REQ-041b | Snapshots and undo (Part b) | 2026-08-11 | — |
| REQ-041c | Snapshots and undo (Part c) | 2026-08-11 | T10 |
| REQ-116 | Redo | 2026-08-11 | T121 |
| REQ-043a | Conflict lifecycle (Part a) | 2026-08-11 | — |
| REQ-043b | Conflict lifecycle (Part b) | 2026-08-11 | — |
| REQ-043c | Conflict lifecycle (Part c) | 2026-08-11 | — |
| REQ-043d | Conflict lifecycle (Part d) | 2026-08-11 | — |
| REQ-043e | Conflict lifecycle (Part e) | 2026-08-11 | — |
| REQ-043f | Conflict lifecycle (Part f) | 2026-08-11 | T110, T161, T162; G2 |
| REQ-043g | Conflict lifecycle (Part g) | 2026-08-11 | — |
| REQ-203 | Combat-init guard | 2026-08-11 | T246 |
| REQ-204a | Combat participant validation (Part a) | 2026-08-11 | — |
| REQ-204b | Combat participant validation (Part b) | 2026-08-11 | T247 |
| REQ-205a | Mid-combat participant changes (Part a) | 2026-08-11 | — |
| REQ-205b | Mid-combat participant changes (Part b) | 2026-08-11 | — |
| REQ-205c | Mid-combat participant changes (Part c) | 2026-08-11 | T248 |
| REQ-206a | Combat-round condition expiry (Part a) | 2026-08-11 | — |
| REQ-206b | Combat-round condition expiry (Part b) | 2026-08-11 | — |
| REQ-206c | Combat-round condition expiry (Part c) | 2026-08-11 | T249 |
| REQ-221a | Combat-navigation interaction (Part a) | 2026-08-11 | — |
| REQ-221b | Combat-navigation interaction (Part b) | 2026-08-11 | T263 |
| REQ-217a | Condition tools (Part a) | 2026-08-11 | — |
| REQ-217b | Condition tools (Part b) | 2026-08-11 | — |
| REQ-217c | Condition tools (Part c) | 2026-08-11 | — |
| REQ-217d | Condition tools (Part d) | 2026-08-11 | T258 |
| REQ-072a1 | Session recap (Part a1) | 2026-08-11 | — |
| REQ-072a2 | Session recap (Part a2) | 2026-08-11 | — |
| REQ-072b | Session recap (Part b) | 2026-08-11 | — |
| REQ-072c1 | Session recap (Part c1) | 2026-08-11 | — |
| REQ-072c2 | Session recap (Part c2) | 2026-08-11 | — |
| REQ-072d | Session recap (Part d) | 2026-08-11 | — |
| REQ-072e | Session recap (Part e) | 2026-08-11 | — |
| REQ-072f | Session recap (Part f) | 2026-08-11 | T53, T212, T213, T214, T215 |
| REQ-072g | Session recap format (Part g) | 2026-08-11 | T272 |
| REQ-072h | Session recap (Part h) | 2026-09-04 | T518 |
| REQ-279a | Narrative orientation (Part a) | 2026-08-11 | — |
| REQ-279b | Narrative orientation (Part b) | 2026-08-11 | — |
| REQ-279c | Narrative orientation (Part c) | 2026-08-11 | T328 |
| REQ-174a | Significant-roll criterion for recap (Part a) | 2026-09-04 | — |
| REQ-174b | Significant-roll criterion for recap (Part b) | 2026-08-11 | T213 |
| REQ-175a | Confrontation summary derivation (Part a) | 2026-08-11 | — |
| REQ-175b | Confrontation summary derivation (Part b) | 2026-08-11 | T214 |
| REQ-073c1 | Countdowns (Part c1) | 2026-08-11 | — |
| REQ-073c2 | Countdowns (Part c2) | 2026-08-11 | — |
| REQ-073c3 | Countdowns (Part c3) | 2026-08-11 | T54, T139 |
| REQ-329a | Countdown-world coupling (Part a) | 2026-08-11 | — |
| REQ-329b | Countdown-world coupling (Part b) | 2026-08-11 | T373, T376 |
| REQ-289a | Vow tracking (Part a) | 2026-08-11 | — |
| REQ-289b | Vow tracking (Part b) | 2026-08-11 | — |
| REQ-289c | Vow tracking (Part c) | 2026-08-11 | — |
| REQ-289d | Vow tracking (Part d) | 2026-08-11 | — |
| REQ-289e | Vow tracking (Part e) | 2026-08-11 | T335 |
| REQ-289f | Vow milestone description consistency | 2026-12-22 | T822 |
| REQ-322a | Vow-countdown coupling (Part a) | 2026-08-11 | — |
| REQ-322b | Vow-countdown coupling (Part b) | 2026-08-11 | — |
| REQ-322c | Vow-countdown coupling (Part c) | 2026-08-11 | — |
| REQ-322d | Vow-countdown coupling (Part d) | 2026-08-11 | T369 |
| REQ-074a | Multi-entity support (Part a) | 2026-08-11 | — |
| REQ-074b | Multi-entity support (Part b) | 2026-08-11 | T55 |
| REQ-074c | Multi-entity support (Part c) | 2026-08-11 | T220 |
| REQ-176a | Entity removal (Part a) | 2026-08-11 | — |
| REQ-176b | Entity removal (Part b) | 2026-08-11 | T216 |
| REQ-177 | Roster entity removal | 2026-08-11 | T217 |
| REQ-178a | Roster listing (Part a) | 2026-08-11 | — |
| REQ-178b | Roster listing (Part b) | 2026-08-11 | T219 |
| REQ-075a | Named-NPC state (Part a) | 2026-08-11 | T797 |
| REQ-075b | Named-NPC state (Part b) | 2026-08-11 | — |
| REQ-075c | Named-NPC state (Part c) | 2026-08-11 | — |
| REQ-075d | Named-NPC state (Part d) | 2026-08-11 | — |
| REQ-075e | Named-NPC state (Part e) | 2026-08-11 | T56 |
| REQ-075f | Named-NPC state (Part f) | 2026-10-24 | T513, T722 |
| REQ-075g | Named-NPC state (Part g) | 2026-10-24 | T723 |
| REQ-075h | NPC card import (Part h) | 2026-10-24 | T724 |
| REQ-075i | NPC card export (Part i) | 2026-10-24 | T725 |
| REQ-075j | COF NPC import (Part j) | 2026-11-10 | T782 |
| REQ-075k | COF rights, consent, and age mapping (Part k) | 2026-11-30 | T809 |
| REQ-119a | NPC stat block reference (Part a) | 2026-08-11 | — |
| REQ-119b | NPC stat block reference (Part b) | 2026-08-11 | T126 |
| REQ-119c | NPC stat block reference (Part c) | 2026-08-11 | — |
| REQ-119d | NPC stat block reference (Part d) | 2026-08-11 | — |
| REQ-120 | NPC rendering | 2026-08-11 | T127 |
| REQ-121 | NPC resource URIs | 2026-08-11 | T128 |
| REQ-122a | NPC narrative fields (Part a) | 2026-08-11 | — |
| REQ-122b | NPC narrative fields (Part b) | 2026-08-11 | T129 |
| REQ-156 | NPC description field | 2026-08-11 | T191 |
| REQ-123 | Builder-defined NPC stat fields | 2026-08-11 | T130 |
| REQ-124a | NPC damage resolution (Part a) | 2026-08-11 | — |
| REQ-124b | NPC damage resolution (Part b) | 2026-08-11 | T131 |
| REQ-076b1 | Scene-state ledger (Part b1) | 2026-08-11 | — |
| REQ-076b2 | Scene-state ledger (Part b2) | 2026-08-11 | — |
| REQ-076b3 | Scene-state ledger (Part b3) | 2026-08-11 | — |
| REQ-076b4 | Scene-state ledger (Part b4) | 2026-08-11 | T57, T112, T132, T137 |
| REQ-076b5 | Scene-state ledger (Part b5) | 2026-08-11 | — |
| REQ-076b6 | Scene-state ledger (Part b6) | 2026-08-11 | — |
| REQ-076b7 | Scene-state ledger (Part b7) | 2026-08-11 | T331 |
| REQ-076a1 | Structured scene fields (Part a1) | 2026-08-11 | — |
| REQ-076a2 | Structured scene fields (Part a2) | 2026-08-11 | T133 |
| REQ-252a | Narrative fast-forward (Part a) | 2026-08-11 | — |
| REQ-252b | Narrative fast-forward (Part b) | 2026-08-11 | — |
| REQ-252c | Narrative fast-forward (Part c) | 2026-08-11 | T312 |
| REQ-307a | Entity presence (Part a) | 2026-08-11 | — |
| REQ-307b | Entity presence (Part b) | 2026-08-11 | — |
| REQ-307c | Entity presence (Part c) | 2026-08-11 | T351 |
| REQ-308a | Knowledge gating by presence (Part a) | 2026-08-11 | — |
| REQ-308b | Knowledge gating by presence (Part b) | 2026-08-11 | T352 |
| REQ-330a | Knowledge-world coupling (Part a) | 2026-08-11 | — |
| REQ-330b | Knowledge-world coupling (Part b) | 2026-08-11 | — |
| REQ-330c | Knowledge-world coupling (Part c) | 2026-08-11 | T374, T377 |
| REQ-311a | NPC memory model (Part a) | 2026-08-11 | — |
| REQ-311b | NPC memory model (Part b) | 2026-08-11 | — |
| REQ-311c | NPC memory model (Part c) | 2026-08-11 | — |
| REQ-311d | NPC memory model (Part d) | 2026-08-11 | — |
| REQ-311e | NPC memory model (Part e) | 2026-08-11 | — |
| REQ-311f | NPC memory model (Part f) | 2026-08-11 | — |
| REQ-311g | NPC memory model (Part g) | 2026-08-11 | T356 |
| REQ-077a | Entity personality fields (Part a) | 2026-10-24 | — |
| REQ-077b | Entity personality fields (Part b) | 2026-08-11 | — |
| REQ-077c | Entity personality fields (Part c) | 2026-08-11 | — |
| REQ-077d | Entity personality fields (Part d) | 2026-08-11 | — |
| REQ-077e | Entity personality fields (Part e) | 2026-08-11 | — |
| REQ-077f | Entity personality fields (Part f) | 2026-08-11 | T58, T65, T140 |
| REQ-126a | Voice examples rendering (Part a) | 2026-08-11 | — |
| REQ-126b | Voice examples rendering (Part b) | 2026-08-11 | T140 |
| REQ-282a | NPC voice directive (Part a) | 2026-08-11 | — |
| REQ-282b | NPC voice directive (Part b) | 2026-08-11 | — |
| REQ-282c | NPC voice directive (Part c) | 2026-08-11 | — |
| REQ-282d | NPC voice directive (Part d) | 2026-08-11 | T332 |
| REQ-127a | Ruleset-native personality mapping (Part a) | 2026-08-11 | — |
| REQ-127b | Ruleset-native personality mapping (Part b) | 2026-08-11 | T141 |
| REQ-165a | Entity ownership for personality gating (Part a) | 2026-08-11 | — |
| REQ-165b | Entity ownership for personality gating (Part b) | 2026-08-11 | T200 |
| REQ-166a | Personality briefing rendering (Part a) | 2026-08-11 | — |
| REQ-166b | Personality briefing rendering (Part b) | 2026-08-11 | — |
| REQ-166c | Personality briefing rendering (Part c) | 2026-08-11 | T201 |
| REQ-167a | Personality resource URIs (Part a) | 2026-08-11 | — |
| REQ-167b | Personality resource URIs (Part b) | 2026-08-11 | T58 (extend), T65 (extend), T129 (extend), T202 |
| REQ-069a | Player feedback signal (Part a) | 2026-08-11 | — |
| REQ-069b | Player feedback signal (Part b) | 2026-08-11 | — |
| REQ-069c | Player feedback signal (Part c) | 2026-08-11 | T8, T26, T142, T211, T450 |
| REQ-128a | Signal briefing surface (Part a) | 2026-08-11 | — |
| REQ-128b | Signal briefing surface (Part b) | 2026-08-11 | T142 |
| REQ-255a | Boundary signal propagation (Part a) | 2026-08-11 | — |
| REQ-255b | Boundary signal propagation (Part b) | 2026-08-11 | — |
| REQ-255c | Boundary signal propagation (Part c) | 2026-08-11 | T314 |
| REQ-173a | Connection counter (Part a) | 2026-08-11 | — |
| REQ-173b | Connection counter (Part b) | 2026-08-11 | — |
| REQ-173c | Connection counter (Part c) | 2026-08-11 | T211 |
| REQ-129a | Property group cardinality (Part a) | 2026-08-11 | — |
| REQ-129b1 | Property group cardinality (Part b1) | 2026-08-11 | — |
| REQ-129b2 | Property group cardinality (Part b2) | 2026-08-11 | — |
| REQ-129c | Property group cardinality (Part c) | 2026-08-11 | — |
| REQ-129d | Property group cardinality (Part d) | 2026-08-11 | T143, T218 |
| REQ-079a | Adventure modules (Part a) | 2026-08-11 | — |
| REQ-079b | Adventure modules (Part b) | 2026-08-11 | — |
| REQ-079c | Adventure modules (Part c) | 2026-08-11 | — |
| REQ-079d | Adventure modules (Part d) | 2026-08-11 | — |
| REQ-079e | Adventure modules (Part e) | 2026-08-11 | — |
| REQ-079f | Adventure modules (Part f) | 2026-08-11 | — |
| REQ-079g | Adventure modules (Part g) | 2026-08-11 | — |
| REQ-079h | Adventure modules (Part h) | 2026-08-11 | — |
| REQ-079i | Adventure modules (Part i) | 2026-08-11 | — |
| REQ-079j1 | Adventure modules (Part j1) | 2026-08-11 | — |
| REQ-079j2 | Adventure modules (Part j2) | 2026-08-11 | T59, T60, T61, T206, T287, T368 |
| REQ-292a | Adventure catalog (Part a) | 2026-08-11 | — |
| REQ-292b | Adventure catalog (Part b) | 2026-08-11 | — |
| REQ-292c | Adventure catalog (Part c) | 2026-08-11 | T338 |
| REQ-292d | Adventure catalog (Part d) | 2026-08-11 | — |
| REQ-229a | Adventure synthesis linkage (Part a) | 2026-08-11 | — |
| REQ-229b | Adventure synthesis linkage (Part b) | 2026-08-11 | — |
| REQ-229c | Adventure synthesis linkage (Part c) | 2026-08-11 | — |
| REQ-229d | Adventure synthesis linkage (Part d) | 2026-08-11 | T305 |
| REQ-170 | Adventure discovery surface | 2026-08-11 | T207 |
| REQ-171a | Adventure content validation (Part a) | 2026-08-11 | — |
| REQ-171b | Adventure content validation (Part b) | 2026-08-11 | T208 |
| REQ-172 | Adventure content drift detection | 2026-08-11 | T209 |
| REQ-247a | Adventure structure extraction (Part a) | 2026-08-11 | — |
| REQ-247b1 | Adventure structure extraction (Part b1) | 2026-08-11 | — |
| REQ-247b2 | Adventure structure extraction (Part b2) | 2026-08-11 | — |
| REQ-247c | Adventure structure extraction (Part c) | 2026-08-11 | T283 |
| REQ-248a | Adventure overview resource (Part a) | 2026-08-11 | — |
| REQ-248b | Adventure overview resource (Part b) | 2026-08-11 | T285 |
| REQ-249a | Adventure navigation resource (Part a) | 2026-08-11 | — |
| REQ-249b | Adventure navigation resource (Part b) | 2026-08-11 | T286 |
| REQ-250a | Adventure scene waypoint (Part a) | 2026-08-11 | — |
| REQ-250b | Adventure scene waypoint (Part b) | 2026-08-11 | — |
| REQ-250c | Adventure scene waypoint (Part c) | 2026-08-11 | T284 |
| REQ-132a | Adventure generation lifecycle (Part a) | 2026-08-11 | — |
| REQ-132b | Adventure generation lifecycle (Part b) | 2026-08-11 | — |
| REQ-132c | Adventure generation lifecycle (Part c) | 2026-08-11 | — |
| REQ-132d | Adventure generation lifecycle (Part d) | 2026-08-11 | — |
| REQ-132e | Adventure generation lifecycle (Part e) | 2026-08-11 | T146 |
| REQ-044 | Ruleset hash recording | 2026-08-11 | T17 |
| REQ-302a | Per-section content hashing (Part a) | 2026-08-11 | — |
| REQ-302b | Per-section content hashing (Part b) | 2026-08-11 | T346 |
| REQ-065a | Build fingerprint (Part a) | 2026-08-11 | — |
| REQ-065b | Build fingerprint (Part b) | 2026-08-11 | — |
| REQ-065c | Build fingerprint (Part c) | 2026-08-11 | — |
| REQ-065d | Build fingerprint (Part d) | 2026-08-11 | — |
| REQ-065e | Build fingerprint (Part e) | 2026-08-11 | — |
| REQ-065f | Build fingerprint (Part f) | 2026-08-11 | T224 |
| REQ-313a | Server implementation fingerprinting (Part a) | 2026-08-11 | T497 |
| REQ-313b | Server implementation fingerprinting (Part b) | 2026-08-11 | T497 |
| REQ-313c | Server implementation fingerprinting (Part c) | 2026-08-11 | T497 |
| REQ-313d | Server implementation fingerprinting (Part d) | 2026-08-11 | T497 |
| REQ-314a | Fingerprint-driven partial rebuild (Part a) | 2026-08-11 | T497 |
| REQ-314b | Fingerprint-driven partial rebuild (Part b) | 2026-08-11 | T497 |
| REQ-314c | Fingerprint-driven partial rebuild (Part c) | 2026-08-11 | T497 |
| REQ-314d | Fingerprint-driven partial rebuild (Part d) | 2026-08-11 | T497 |
| REQ-232a | Pause/resume context (Part a) | 2026-08-11 | — |
| REQ-232b | Pause/resume context (Part b) | 2026-08-11 | — |
| REQ-232c | Pause/resume context (Part c) | 2026-08-11 | — |
| REQ-232d | Pause/resume context (Part d) | 2026-08-11 | T268 |
| REQ-232e | Derived context consistency | 2026-12-22 | T823 |
| REQ-233b1 | Factions (Part b1) | 2026-08-11 | — |
| REQ-233b2 | Factions (Part b2) | 2026-08-11 | T269 |
| REQ-233b3 | Factions (Part b3) | 2026-08-11 | T269 |
| REQ-233a1 | World reactivity (Part a1) | 2026-08-11 | — |
| REQ-233a2 | World reactivity (Part a2) | 2026-08-11 | — |
| REQ-233a3 | World reactivity (Part a3) | 2026-08-11 | T358 |
| REQ-236a | Entity relationships (Part a) | 2026-08-11 | — |
| REQ-236b | Entity relationships (Part b) | 2026-08-11 | — |
| REQ-236c | Entity relationships (Part c) | 2026-08-11 | T270 |
| REQ-237a | Session segmentation (Part a) | 2026-08-11 | — |
| REQ-237b1 | Session segmentation (Part b1) | 2026-08-11 | — |
| REQ-237b2 | Session segmentation (Part b2) | 2026-08-11 | T275 |
| REQ-073a1 | Clock types (Part a1) | 2026-08-11 | — |
| REQ-073a2 | Clock types (Part a2) | 2026-08-11 | T271 |
| REQ-239a | Audit log compaction (Part a) | 2026-08-11 | — |
| REQ-239b | Audit log compaction (Part b) | 2026-08-11 | — |
| REQ-239c | Audit log compaction (Part c) | 2026-08-11 | — |
| REQ-239d | Audit log compaction (Part d) | 2026-08-11 | T277 |
| REQ-241a | Checkpoints (Part a) | 2026-09-04 | — |
| REQ-241b | Checkpoints (Part b) | 2026-08-11 | — |
| REQ-241c | Checkpoints (Part c) | 2026-08-11 | T279 |
| REQ-241d | Checkpoint state encoding | 2026-12-22 | T279, T824 |
| REQ-242a | Notes (Part a) | 2026-08-11 | — |
| REQ-242b | Notes (Part b) | 2026-08-11 | — |
| REQ-242c | Notes (Part c) | 2026-08-11 | — |
| REQ-242d | Notes (Part d) | 2026-08-11 | T280 |
| REQ-242e | Structured ending declarations | 2026-12-22 | T821 |
| REQ-285a | Server notes (Part a) | 2026-08-11 | — |
| REQ-285b | Server notes (Part b) | 2026-08-11 | — |
| REQ-285c | Server notes (Part c) | 2026-08-11 | T334 |
| REQ-321a | Codex (Part a) | 2026-08-11 | — |
| REQ-321b | Codex (Part b) | 2026-08-11 | — |
| REQ-321c | Codex (Part c) | 2026-08-11 | — |
| REQ-321d | Codex (Part d) | 2026-08-11 | — |
| REQ-321e | Codex (Part e) | 2026-08-11 | — |
| REQ-321f | Codex (Part f) | 2026-08-11 | — |
| REQ-321g | Codex (Part g) | 2026-08-11 | — |
| REQ-321h | Codex (Part h) | 2026-08-11 | — |
| REQ-321i | Codex (Part i) | 2026-08-11 | — |
| REQ-321j | Codex (Part j) | 2026-08-11 | — |
| REQ-321k | Codex (Part k) | 2026-08-11 | — |
| REQ-321l | Codex (Part l) | 2026-08-11 | — |
| REQ-321m1 | Codex (Part m1) | 2026-08-11 | — |
| REQ-321m2 | Codex (Part m2) | 2026-08-11 | — |
| REQ-321m3 | Codex (Part m3) | 2026-08-11 | — |
| REQ-321m4 | Codex (Part m4) | 2026-08-11 | T366, T382, T383 |
| REQ-321n | Codex (Part n) | 2026-09-26 | — |
| REQ-321o | Codex export (Part o) | 2026-11-16 | T792 |
| REQ-332a | Codex provenance (Part a) | 2026-08-11 | — |
| REQ-332b | Codex provenance (Part b) | 2026-08-11 | — |
| REQ-332c | Codex provenance (Part c) | 2026-08-11 | T380, T384 |
| REQ-050a | Determinism (Part a) | 2026-08-11 | T27 |
| REQ-050b | Determinism (Part b) | 2026-08-11 | — |
| REQ-050c | Determinism (Part c) | 2026-08-11 | G2, T111 |
| REQ-273a | Independent verification reproducibility tolerance (Part a) | 2026-08-11 | — |
| REQ-273b | Independent verification reproducibility tolerance (Part b) | 2026-08-11 | T293 |
| REQ-274 | Independent verifier confidence score | 2026-08-11 | T294 |
| REQ-213a | Weighted table result mapping (Part a) | 2026-08-11 | — |
| REQ-213b | Weighted table result mapping (Part b) | 2026-08-11 | — |
| REQ-213c | Weighted table result mapping (Part c) | 2026-08-11 | T254 |
| REQ-291a | Oracle tool (Part a) | 2026-08-11 | — |
| REQ-291b | Oracle tool (Part b) | 2026-08-11 | — |
| REQ-291c | Oracle tool (Part c) | 2026-08-11 | — |
| REQ-291d | Oracle tool (Part d) | 2026-08-11 | T481, T337 |
| REQ-157a | Combat determinism (Part a) | 2026-08-11 | — |
| REQ-157b | Combat determinism (Part b) | 2026-08-11 | T192 |
| REQ-051 | No runtime network access | 2026-08-11 | Appendix D; G4 |
| REQ-052 | Path containment | 2026-08-11 | T739 |
| REQ-251a | Generation intent guard (Part a) | 2026-08-11 | — |
| REQ-251b | Generation intent guard (Part b) | 2026-08-11 | — |
| REQ-251c | Generation intent guard (Part c) | 2026-08-11 | — |
| REQ-251d | Generation intent guard (Part d) | 2026-08-11 | T311 |
| REQ-100a | Performance benchmark (Part a) | 2026-08-11 | — |
| REQ-100b | Performance benchmark (Part b) | 2026-08-11 | T87 |
| REQ-100c | Performance benchmark (Part c) | 2026-08-11 | — |
| REQ-100d | Performance benchmark (Part d) | 2026-08-11 | T87 |
| REQ-253a | Tool-output verbosity control (Part a) | 2026-08-11 | — |
| REQ-253b | Tool-output verbosity control (Part b) | 2026-08-11 | — |
| REQ-253c | Tool-output verbosity control (Part c) | 2026-08-11 | T313 |
| REQ-054 | Input safety | 2026-08-11 | T20, T42 |
| REQ-055 | Durability | 2026-08-11 | T9, T31, T98, T111 |
| REQ-055a | Badge precedence on resume | 2026-08-11 | T9, T108 |
| REQ-055b | Story-in-progress notice | 2026-08-11 | T108 |
| REQ-312d1 | Pre-narration validation gate (Part d1) | 2026-08-11 | — |
| REQ-312d2 | Pre-narration validation gate (Part d2) | 2026-08-11 | T357 |
| REQ-312a | Bounds conformance | 2026-08-11 | T357 |
| REQ-312b | Permission conformance | 2026-08-11 | T357 |
| REQ-312c | State conformance | 2026-08-11 | T357 |
| REQ-246b1 | Story journal (Part b1) | 2026-08-11 | — |
| REQ-246b2 | Story journal (Part b2) | 2026-08-11 | T282 |
| REQ-246a | Story journal surfacing | 2026-08-11 | T282 |
| REQ-331a | Story journal-world coupling (Part a) | 2026-08-11 | — |
| REQ-331b | Story journal-world coupling (Part b) | 2026-08-11 | T375, T378 |
| REQ-333a | Story journal to lore promotion (Part a) | 2026-08-11 | — |
| REQ-333b | Story journal to lore promotion (Part b) | 2026-08-11 | — |
| REQ-333c | Story journal to lore promotion (Part c) | 2026-08-11 | T380 |
| REQ-310a | Campaign Memory (Part a) | 2026-08-11 | — |
| REQ-310b | Campaign Memory (Part b) | 2026-08-11 | — |
| REQ-310c | Campaign Memory (Part c) | 2026-08-11 | — |
| REQ-310d | Campaign Memory (Part d) | 2026-08-11 | — |
| REQ-310e | Campaign Memory (Part e) | 2026-08-11 | — |
| REQ-310f | Campaign Memory (Part f) | 2026-08-11 | — |
| REQ-310g | Campaign Memory (Part g) | 2026-08-11 | T355 |
| REQ-080a | Synthesis boundaries (Part a) | 2026-08-11 | — |
| REQ-080b | Synthesis boundaries (Part b) | 2026-08-11 | — |
| REQ-080c | Synthesis boundaries (Part c) | 2026-08-11 | — |
| REQ-080d | Synthesis boundaries (Part d) | 2026-08-11 | — |
| REQ-080e | Synthesis boundaries (Part e) | 2026-08-11 | — |
| REQ-080f | Synthesis boundaries (Part f) | 2026-08-11 | — |
| REQ-080g1 | Synthesis boundaries (Part g1) | 2026-08-11 | — |
| REQ-080g2 | Synthesis boundaries (Part g2) | 2026-08-11 | T63, T95, T97, T102, T125, T288 |
| REQ-080h | Citation verification | 2026-10-24 | T695 |
| REQ-081a | Narrative directive (Part a) | 2026-08-11 | — |
| REQ-081b | Narrative directive (Part b) | 2026-08-11 | — |
| REQ-081c | Narrative directive (Part c) | 2026-08-11 | — |
| REQ-081d | Narrative directive (Part d) | 2026-08-11 | T64, T134, T450 |
| REQ-082a | Prompt section ordering (Part a) | 2026-08-11 | T66 |
| REQ-082b | Prompt section ordering (Part b) | 2026-08-11 | T205 |
| REQ-082c | Prompt section ordering (Part c) | 2026-08-11 | T66 |
| REQ-185a | Section token vocabulary (Part a) | 2026-08-11 | — |
| REQ-185b | Section token vocabulary (Part b) | 2026-08-11 | — |
| REQ-185c | Section token vocabulary (Part c) | 2026-08-11 | T300 |
| REQ-186a | Section token discoverability (Part a) | 2026-08-11 | — |
| REQ-186b | Section token discoverability (Part b) | 2026-08-11 | T225 |
| REQ-083a | Dynamic lore (Part a) | 2026-08-11 | — |
| REQ-083b | Dynamic lore (Part b) | 2026-08-11 | — |
| REQ-083c | Dynamic lore (Part c) | 2026-08-11 | T67, T79, T81, T82, T83 |
| REQ-083d | Dynamic lore (Part d) | 2026-08-11 | — |
| REQ-083e | Dynamic lore (Part e) | 2026-08-11 | T342 |
| REQ-083f | Dynamic lore (Part f) | 2026-08-11 | — |
| REQ-155a | Sticky counter decay (Part a) | 2026-08-11 | — |
| REQ-155b | Sticky counter decay (Part b) | 2026-08-11 | T299 |
| REQ-328a | Lore-world coupling (Part a) | 2026-08-11 | — |
| REQ-328b | Lore-world coupling (Part b) | 2026-08-11 | T372 |
| REQ-158a | Independent verification obligation (Part a) | 2026-08-11 | — |
| REQ-158b | Independent verification obligation (Part b) | 2026-08-11 | H12, T193, §10 Phase 1 execution |
| REQ-084b1 | Action suggestions (Part b1) | 2026-08-11 | — |
| REQ-084b2 | Action suggestions (Part b2) | 2026-08-11 | — |
| REQ-084b3 | Action suggestions (Part b3) | 2026-08-11 | — |
| REQ-084b4 | Action suggestions (Part b4) | 2026-08-11 | T68, T96, T120 |
| REQ-084a1 | Proactive action surfacing (Part a1) | 2026-08-11 | — |
| REQ-084a2 | Proactive action surfacing (Part a2) | 2026-08-11 | — |
| REQ-084a3 | Proactive action surfacing (Part a3) | 2026-08-11 | T359 |
| REQ-115a | Action pattern activation (Part a) | 2026-08-11 | — |
| REQ-115b | Action pattern activation (Part b) | 2026-08-11 | T119 |
| REQ-114a | Suggestion coverage (Part a) | 2026-08-11 | — |
| REQ-114b | Suggestion coverage (Part b) | 2026-08-11 | T117 |
| REQ-103a | Synthesis reversion (Part a) | 2026-08-11 | — |
| REQ-103b | Synthesis reversion (Part b) | 2026-08-11 | — |
| REQ-103c | Synthesis reversion (Part c) | 2026-08-11 | — |
| REQ-103d | Synthesis reversion (Part d) | 2026-08-11 | T94, T125 |
| REQ-260a | Granular synthesis activation (Part a) | 2026-08-11 | — |
| REQ-260b | Granular synthesis activation (Part b) | 2026-08-11 | — |
| REQ-260c | Granular synthesis activation (Part c) | 2026-08-11 | — |
| REQ-260d | Granular synthesis activation (Part d) | 2026-08-11 | T319 |
| REQ-260e | Granular synthesis activation (Part e) | 2026-09-25 | T319, T326 |
| REQ-261a | Player synthesis (Part a) | 2026-08-11 | — |
| REQ-261b | Player synthesis (Part b) | 2026-08-11 | — |
| REQ-261c | Player synthesis (Part c) | 2026-08-11 | — |
| REQ-261d | Player synthesis (Part d) | 2026-08-11 | — |
| REQ-261e | Player synthesis (Part e) | 2026-08-11 | T320 |
| REQ-262a | Synthesis tool (Part a) | 2026-08-11 | — |
| REQ-262b | Synthesis tool (Part b) | 2026-08-11 | — |
| REQ-262c | Synthesis tool (Part c) | 2026-08-11 | T321 |
| REQ-263a | Synthesis auto-trigger (Part a) | 2026-08-11 | — |
| REQ-263b | Synthesis auto-trigger (Part b) | 2026-08-11 | T322 |
| REQ-264a | Synthesis confidence model (Part a) | 2026-08-11 | — |
| REQ-264b | Synthesis confidence model (Part b) | 2026-08-11 | — |
| REQ-264c | Synthesis confidence model (Part c) | 2026-08-11 | T323 |
| REQ-265a | Synthesis in badge_briefing (Part a) | 2026-08-11 | — |
| REQ-265b | Synthesis in badge_briefing (Part b) | 2026-08-11 | — |
| REQ-265c | Synthesis in badge_briefing (Part c) | 2026-08-11 | T324, T326 |
| REQ-266a | Synthesis in dashboard (Part a) | 2026-08-11 | — |
| REQ-266b | Synthesis in dashboard (Part b) | 2026-08-11 | T325, T327 |
| REQ-130a | Synthesis rebuild contract (Part a) | 2026-08-11 | — |
| REQ-130b | Synthesis rebuild contract (Part b) | 2026-08-11 | — |
| REQ-130c | Synthesis rebuild contract (Part c) | 2026-08-11 | T144 |
| REQ-226a | Narrative voice profiles (Part a) | 2026-08-11 | — |
| REQ-226b | Narrative voice profiles (Part b) | 2026-08-11 | — |
| REQ-226c | Narrative voice profiles (Part c) | 2026-08-11 | T302 |
| REQ-227a | Synthesis model (Part a) | 2026-08-11 | — |
| REQ-227b | Synthesis model (Part b) | 2026-08-11 | T303 |
| REQ-228a | Synthesis consistency during spec-driven updates (Part a) | 2026-08-11 | — |
| REQ-228b | Synthesis consistency during spec-driven updates (Part b) | 2026-08-11 | — |
| REQ-228c | Synthesis consistency during spec-driven updates (Part c) | 2026-08-11 | T304 |
| REQ-230a | Synthesis status dashboard (Part a) | 2026-08-11 | — |
| REQ-230b | Synthesis status dashboard (Part b) | 2026-08-11 | T306 |
| REQ-231a | Per-module synthesis toggle (Part a) | 2026-08-11 | — |
| REQ-231b | Per-module synthesis toggle (Part b) | 2026-08-11 | T307 |
| REQ-243a | Synthesis population during spec-driven updates (Part a) | 2026-08-11 | — |
| REQ-243b | Synthesis population during spec-driven updates (Part b) | 2026-08-11 | — |
| REQ-243c | Synthesis population during spec-driven updates (Part c) | 2026-08-11 | — |
| REQ-243d | Synthesis population during spec-driven updates (Part d) | 2026-08-11 | T308 |
| REQ-244a | Convergence cache key (Part a) | 2026-08-11 | — |
| REQ-244b | Convergence cache key (Part b) | 2026-10-21 | — |
| REQ-244c | Convergence cache key (Part c) | 2026-08-11 | — |
| REQ-244d | Convergence cache key (Part d) | 2026-08-11 | — |
| REQ-244e | Convergence cache key (Part e) | 2026-08-11 | T309 |
| REQ-245a | Pre-computed synthesis manifest (Part a) | 2026-08-11 | — |
| REQ-245b | Pre-computed synthesis manifest (Part b) | 2026-08-11 | — |
| REQ-245c | Pre-computed synthesis manifest (Part c) | 2026-08-11 | — |
| REQ-245d | Pre-computed synthesis manifest (Part d) | 2026-08-11 | — |
| REQ-245e | Pre-computed synthesis manifest (Part e) | 2026-08-11 | T310, T495 |
| REQ-085a | Macro system (Part a) | 2026-08-11 | — |
| REQ-085b | Macro system (Part b) | 2026-08-11 | T69 |
| REQ-086a | Audit compression (Part a) | 2026-08-11 | — |
| REQ-086b | Audit compression (Part b) | 2026-08-11 | — |
| REQ-086c | Audit compression (Part c) | 2026-08-11 | T70 |
| REQ-087a | Scene type tagging (Part a) | 2026-08-11 | — |
| REQ-087b | Scene type tagging (Part b) | 2026-08-11 | — |
| REQ-087c | Scene type tagging (Part c) | 2026-08-11 | T71, T135 |
| REQ-125a | Scene transition hook (Part a) | 2026-08-11 | — |
| REQ-125b | Scene transition hook (Part b) | 2026-08-11 | T136, T269 |
| REQ-234a | Secrets and knowledge (Part a) | 2026-08-11 | — |
| REQ-234b | Secrets and knowledge (Part b) | 2026-08-11 | — |
| REQ-234c | Secrets and knowledge (Part c) | 2026-08-11 | — |
| REQ-234d | Secrets and knowledge (Part d) | 2026-08-11 | T274 |
| REQ-234e | Secrets and knowledge (Part e) | 2026-11-15 | T274 |
| REQ-088a | Novel lifecycle (Part a) | 2026-08-11 | — |
| REQ-088b | Novel lifecycle (Part b) | 2026-08-11 | — |
| REQ-088c | Novel lifecycle (Part c) | 2026-08-11 | — |
| REQ-088d | Novel lifecycle (Part d) | 2026-09-04 | — |
| REQ-088e | Novel lifecycle (Part e) | 2026-08-11 | T796 |
| REQ-088f | Novel lifecycle (Part f) | 2026-09-04 | — |
| REQ-088g | Novel lifecycle (Part g) | 2026-08-11 | — |
| REQ-088h1 | Novel lifecycle (Part h1) | 2026-08-11 | — |
| REQ-661 | Context resolution | 2026-11-25 | T794, T795, T798 |
| REQ-088h2 | Novel lifecycle (Part h2) | 2026-09-04 | T72, T73, T98, T159, T379 |
| REQ-117 | Novel retention period | 2026-08-11 | T122 |
| REQ-095a | Novel switching (Part a) | 2026-08-11 | — |
| REQ-095b | Novel switching (Part b) | 2026-08-11 | T98 |
| REQ-256a | Rename Novel (Part a) | 2026-08-11 | — |
| REQ-256b | Rename Novel (Part b) | 2026-08-11 | T315 |
| REQ-259 | Update Novel description | 2026-08-11 | T318 |
| REQ-257a | List Novels (Part a) | 2026-08-11 | — |
| REQ-257b | List Novels (Part b) | 2026-08-11 | T316 |
| REQ-258a | Novel info (Part a) | 2026-08-11 | — |
| REQ-258b | Novel info (Part b) | 2026-08-11 | T317 |
| REQ-089a | Novel setup (Part a) | 2026-08-11 | — |
| REQ-089b | Novel setup (Part b) | 2026-08-11 | — |
| REQ-089c | Novel setup (Part c) | 2026-08-11 | — |
| REQ-089d | Novel setup (Part d) | 2026-08-11 | T74, T74a |
| REQ-089e | Novel setup authoring phase | 2026-10-12 | T74a |
| REQ-089f | Novel setup completion writer | 2026-10-12 | T74a |
| REQ-294 | Genre declaration | 2026-08-11 | T339 |
| REQ-090a | Adventure generation (Part a) | 2026-08-11 | — |
| REQ-090b | Adventure generation (Part b) | 2026-08-11 | — |
| REQ-090c | Adventure generation (Part c) | 2026-08-11 | — |
| REQ-090d | Adventure generation (Part d) | 2026-08-11 | — |
| REQ-090e | Adventure generation (Part e) | 2026-08-11 | T75, T367 |
| REQ-091a | Enhanced encounter generation (Part a) | 2026-08-11 | — |
| REQ-091b | Enhanced encounter generation (Part b) | 2026-08-11 | T76 |
| REQ-295a | Genre-filtered generation (Part a) | 2026-08-11 | — |
| REQ-295b | Genre-filtered generation (Part b) | 2026-08-11 | — |
| REQ-295c | Genre-filtered generation (Part c) | 2026-08-11 | T340 |
| REQ-092a | Novel persistence (Part a) | 2026-08-11 | — |
| REQ-092b | Novel persistence (Part b) | 2026-09-04 | — |
| REQ-092c | Novel persistence (Part c) | 2026-09-04 | — |
| REQ-092d | Novel persistence (Part d) | 2026-09-04 | — |
| REQ-092e | Novel persistence (Part e) | 2026-08-11 | — |
| REQ-092f | Novel persistence (Part f) | 2026-08-11 | — |
| REQ-092g | Novel persistence (Part g) | 2026-08-11 | — |
| REQ-092h1 | Novel persistence (Part h1) | 2026-08-11 | — |
| REQ-092h2 | Novel persistence (Part h2) | 2026-08-11 | T77, T88, T156, T282 |
| REQ-093a | Novel listing and metadata (Part a) | 2026-08-11 | — |
| REQ-093b | Novel listing and metadata (Part b) | 2026-08-11 | — |
| REQ-093c | Novel listing and metadata (Part c) | 2026-08-11 | T78, T99 |
| REQ-094a | Lorebook interchange (Part a) | 2026-08-11 | — |
| REQ-094b | Lorebook interchange (Part b) | 2026-08-11 | T80 |
| REQ-094c | Lorebook interchange (Part c) | 2026-08-11 | — |
| REQ-096a | Novel interchange (Part a) | 2026-08-11 | — |
| REQ-096b | Novel interchange (Part b) | 2026-08-11 | — |
| REQ-096c | Novel interchange (Part c) | 2026-08-11 | — |
| REQ-096d1 | Novel interchange (Part d1) | 2026-08-11 | — |
| REQ-096d2 | Novel interchange (Part d2) | 2026-08-11 | — |
| REQ-096e | Novel interchange (Part e) | 2026-08-11 | — |
| REQ-096f | Novel interchange (Part f) | 2026-08-11 | — |
| REQ-096g | Novel interchange (Part g) | 2026-08-11 | — |
| REQ-096h | Novel interchange (Part h) | 2026-08-11 | — |
| REQ-096i1 | Novel interchange (Part i1) | 2026-08-11 | — |
| REQ-096i2 | Novel interchange (Part i2) | 2026-08-11 | T100, T281 |
| REQ-096j | Novel interchange (Part j) | 2026-10-24 | T691, T694 |
| REQ-096k | Novel interchange (Part k) | 2026-10-24 | T693 |
| REQ-096l | Novel interchange (Part l) | 2026-10-24 | T691, T692 |
| REQ-097a1 | Novel health (Part a1) | 2026-08-11 | — |
| REQ-097a2 | Novel health (Part a2) | 2026-08-11 | — |
| REQ-097b | Novel health (Part b) | 2026-08-11 | — |
| REQ-097c | Novel health (Part c) | 2026-08-11 | T101, T160 |
| REQ-131a | Novel initialization order (Part a) | 2026-08-11 | — |
| REQ-131b | Novel initialization order (Part b) | 2026-08-11 | — |
| REQ-131c | Novel initialization order (Part c) | 2026-08-11 | T145 |
| REQ-238a | Backup rotation (Part a) | 2026-08-11 | — |
| REQ-238b | Backup rotation (Part b) | 2026-09-04 | T276 |
| REQ-240a | Clone Novel (Part a) | 2026-09-04 | — |
| REQ-240b | Clone Novel (Part b) | 2026-08-11 | — |
| REQ-240c | Clone Novel (Part c) | 2026-08-11 | T278 |
| REQ-334a | Novel archive (Part a) | 2026-08-11 | — |
| REQ-334b | Novel archive (Part b) | 2026-09-04 | — |
| REQ-334c | Novel archive (Part c) | 2026-08-11 | — |
| REQ-334d | Novel archive (Part d) | 2026-08-11 | T381 |
| REQ-195a | World-model state tier (Part a) | 2026-08-11 | — |
| REQ-195b | World-model state tier (Part b) | 2026-08-11 | T238 |
| REQ-196a | Parser command dispatch (Part a) | 2026-08-11 | T239, T643 |
| REQ-196b | Parser command dispatch (Part b) | 2026-08-11 | — |
| REQ-196c | Parser command dispatch (Part c) | 2026-08-11 | — |
| REQ-196d | Parser command dispatch (Part d) | 2026-08-11 | — |
| REQ-196e | Parser command dispatch (Part e) | 2026-08-11 | — |
| REQ-196f | Parser command dispatch (Part f) | 2026-08-11 | T239 |
| REQ-196g | Parser command dispatch (Part g) | 2026-11-27 | T799 |
| REQ-196h | State-claim fidelity across tool surfaces | 2026-11-29 | T802 |
| REQ-196i | Parser command dispatch (Part i) | 2026-11-30 | T806 |
| REQ-283a | Verb coverage tiers (Part a) | 2026-08-11 | — |
| REQ-283b | Verb coverage tiers (Part b) | 2026-08-11 | — |
| REQ-283c | Verb coverage tiers (Part c) | 2026-08-11 | T333 |
| REQ-283d | Verb coverage tiers (Part d) | 2026-11-30 | T807 |
| REQ-284a | Implicit action hints (Part a) | 2026-08-11 | — |
| REQ-284b | Implicit action hints (Part b) | 2026-08-11 | — |
| REQ-284c | Implicit action hints (Part c) | 2026-08-11 | — |
| REQ-284d | Implicit action hints (Part d) | 2026-08-11 | — |
| REQ-284e | Implicit action hints (Part e) | 2026-08-11 | T354 |
| REQ-284f | Implicit action hints (Part f) | 2026-09-29 | T553 |
| REQ-316a | Device kind (Part a) | 2026-08-11 | — |
| REQ-316b | Device kind (Part b) | 2026-08-11 | T361 |
| REQ-317a | Vehicle kind (Part a) | 2026-08-11 | — |
| REQ-317b | Vehicle kind (Part b) | 2026-08-11 | — |
| REQ-317c | Vehicle kind (Part c) | 2026-08-11 | — |
| REQ-317d | Vehicle kind (Part d) | 2026-08-11 | T362 |
| REQ-318a | Extended property contracts (Part a) | 2026-08-11 | — |
| REQ-318b | Extended property contracts (Part b) | 2026-08-11 | T363 |
| REQ-319a | Extended parser command vocabulary (Part a) | 2026-08-11 | — |
| REQ-319b | Extended parser command vocabulary (Part b) | 2026-08-11 | — |
| REQ-319c | Extended parser command vocabulary (Part c) | 2026-08-11 | — |
| REQ-319d | Extended parser command vocabulary (Part d) | 2026-08-11 | T364 |
| REQ-320a | Narrative-intent parser verbs (Part a) | 2026-08-11 | — |
| REQ-320b | Narrative-intent parser verbs (Part b) | 2026-08-11 | — |
| REQ-320c | Narrative-intent parser verbs (Part c) | 2026-08-11 | T365 |
| REQ-197a | Room description generation (Part a) | 2026-08-11 | — |
| REQ-197b | Room description generation (Part b) | 2026-08-11 | — |
| REQ-197c | Room description generation (Part c) | 2026-08-11 | — |
| REQ-197d | Room description generation (Part d) | 2026-08-11 | T240 |
| REQ-198 | World-model CRUD | 2026-08-11 | T241, T820 |
| REQ-198a | World-graph validation | 2026-12-22 | T820 |
| REQ-199 | Property state tracking | 2026-08-11 | T242 |
| REQ-200 | Kind mechanical contracts | 2026-08-11 | T243 |
| REQ-201 | Hybrid source conversion | 2026-08-11 | T244 |
| REQ-202a | World-model resources (Part a) | 2026-08-11 | — |
| REQ-202b | World-model resources (Part b) | 2026-08-11 | T245 |
| REQ-222a | Parser command vocabulary extension (Part a) | 2026-08-11 | — |
| REQ-222b | Parser command vocabulary extension (Part b) | 2026-08-11 | — |
| REQ-222c | Parser command vocabulary extension (Part c) | 2026-08-11 | T264 |
| REQ-222d | Parser command vocabulary extension (Part d) | 2026-11-30 | T803 |
| REQ-222e | Parser command vocabulary extension (Part e) | 2026-11-30 | T804 |
| REQ-222f | Parser command vocabulary extension (Part f) | 2026-11-30 | T805 |
| REQ-222g | Parser command vocabulary extension (Part g) | 2026-12-11 | T806 |
| REQ-309a | World and narrative surface prominence (Part a) | 2026-08-11 | — |
| REQ-309b | World and narrative surface prominence (Part b) | 2026-08-11 | — |
| REQ-309c | World and narrative surface prominence (Part c) | 2026-08-11 | — |
| REQ-309d | World and narrative surface prominence (Part d) | 2026-08-11 | — |
| REQ-309e | World and narrative surface prominence (Part e) | 2026-08-11 | — |
| REQ-309f | World and narrative surface prominence (Part f) | 2026-08-11 | — |
| REQ-309g | World and narrative surface prominence (Part g) | 2026-08-11 | — |
| REQ-309h | World and narrative surface prominence (Part h) | 2026-08-11 | T353, T643 |
| REQ-325a | Constraint override catalog (Part a) | 2026-08-11 | — |
| REQ-325b | Constraint override catalog (Part b) | 2026-08-11 | — |
| REQ-325c | Constraint override catalog (Part c) | 2026-08-11 | T370, T372 |
| REQ-326a | Scene-world coupling (Part a) | 2026-08-11 | — |
| REQ-326b | Scene-world coupling (Part b) | 2026-08-11 | — |
| REQ-326c | Scene-world coupling (Part c) | 2026-08-11 | — |
| REQ-326d | Scene-world coupling (Part d) | 2026-08-11 | T373 |
| REQ-327a | NPC-world coupling (Part a) | 2026-08-11 | — |
| REQ-327b | NPC-world coupling (Part b) | 2026-08-11 | — |
| REQ-327c | NPC-world coupling (Part c) | 2026-08-11 | T374 |
| REQ-367a | Property propagation across containment (Part a) | 2026-08-11 | — |
| REQ-367b1 | Property propagation across containment (Part b1) | 2026-08-11 | — |
| REQ-367b2 | Property propagation across containment (Part b2) | 2026-08-11 | — |
| REQ-367c | Property propagation across containment (Part c) | 2026-08-11 | T418 |
| REQ-368a | Countdown-world effect coupling (Part a) | 2026-08-11 | — |
| REQ-368b | Countdown-world effect coupling (Part b) | 2026-08-11 | — |
| REQ-368c | Countdown-world effect coupling (Part c) | 2026-08-11 | — |
| REQ-368d | Countdown-world effect coupling (Part d) | 2026-08-11 | — |
| REQ-368e | Countdown-world effect coupling (Part e) | 2026-08-11 | T419 |
| REQ-218a | Ruleset-free build (Part a) | 2026-08-11 | — |
| REQ-218b | Ruleset-free build (Part b) | 2026-08-11 | — |
| REQ-218c | Ruleset-free build (Part c) | 2026-08-11 | T259 |
| REQ-219a1 | Ruleset-free entity creation (Part a1) | 2026-08-11 | — |
| REQ-219a2 | Ruleset-free entity creation (Part a2) | 2026-08-11 | T260 |
| REQ-219b | Ruleset-free entity creation (Part b) | 2026-08-11 | T260 |
| REQ-335a | Scene beat taxonomy (Part a) | 2026-08-11 | — |
| REQ-335b | Scene beat taxonomy (Part b) | 2026-08-11 | — |
| REQ-335c | Scene beat taxonomy (Part c) | 2026-08-11 | T385 |
| REQ-353 | Beat-accelerated countdown advancement | 2026-08-11 | T404 |
| REQ-336a | Dramatic pacing signal (Part a) | 2026-08-11 | — |
| REQ-336b | Dramatic pacing signal (Part b) | 2026-08-11 | T386 |
| REQ-351a | Pacing-triggered autonomy (Part a) | 2026-08-11 | — |
| REQ-351b | Pacing-triggered autonomy (Part b) | 2026-08-11 | — |
| REQ-351c | Pacing-triggered autonomy (Part c) | 2026-08-11 | T401 |
| REQ-337a | Narrative arc visibility (Part a) | 2026-08-11 | — |
| REQ-337b | Narrative arc visibility (Part b) | 2026-08-11 | T387 |
| REQ-352a | Codex adventure beat sequences (Part a) | 2026-08-11 | — |
| REQ-352b | Codex adventure beat sequences (Part b) | 2026-08-11 | — |
| REQ-352c | Codex adventure beat sequences (Part c) | 2026-08-11 | — |
| REQ-352d | Codex adventure beat sequences (Part d) | 2026-08-11 | T402 |
| REQ-338a | Faction autonomous advancement (Part a) | 2026-08-11 | — |
| REQ-338b | Faction autonomous advancement (Part b) | 2026-08-11 | — |
| REQ-338c | Faction autonomous advancement (Part c) | 2026-08-11 | T388 |
| REQ-339a | NPC goal pursuit (Part a) | 2026-08-11 | — |
| REQ-339b | NPC goal pursuit (Part b) | 2026-08-11 | — |
| REQ-339c | NPC goal pursuit (Part c) | 2026-08-11 | T389 |
| REQ-339d | NPC goal pursuit (Part d) | 2026-09-04 | T514 |
| REQ-339e | NPC goal pursuit (Part e) | 2026-10-24 | T726 |
| REQ-348a | Faction-NPC goal coordination (Part a) | 2026-08-11 | — |
| REQ-348b | Faction-NPC goal coordination (Part b) | 2026-08-11 | — |
| REQ-348c | Faction-NPC goal coordination (Part c) | 2026-08-11 | T398 |
| REQ-340a | Discovered consequences (Part a) | 2026-08-11 | — |
| REQ-340b | Discovered consequences (Part b) | 2026-08-11 | — |
| REQ-340c | Discovered consequences (Part c) | 2026-08-11 | T390 |
| REQ-349a | Consequence-to-knowledge coupling (Part a) | 2026-08-11 | — |
| REQ-349b | Consequence-to-knowledge coupling (Part b) | 2026-08-11 | — |
| REQ-349c | Consequence-to-knowledge coupling (Part c) | 2026-08-11 | T399 |
| REQ-349d | Per-entity discovery attribution | 2026-10-31 | T690 |
| REQ-341a | Player-facing spatial surface (Part a) | 2026-08-11 | — |
| REQ-341b | Player-facing spatial surface (Part b) | 2026-08-11 | — |
| REQ-341c | Player-facing spatial surface (Part c) | 2026-08-11 | T391 |
| REQ-342a | Scene description from world-model state (Part a) | 2026-08-11 | — |
| REQ-342b | Scene description from world-model state (Part b) | 2026-08-11 | T392 |
| REQ-343a | Unified intent resolution (Part a) | 2026-08-11 | — |
| REQ-343b | Unified intent resolution (Part b) | 2026-08-11 | — |
| REQ-343c | Unified intent resolution (Part c) | 2026-08-11 | — |
| REQ-343d | Unified intent resolution (Part d) | 2026-08-11 | T393 |
| REQ-344a | Voice example feedback (Part a) | 2026-08-11 | — |
| REQ-344b | Voice example feedback (Part b) | 2026-08-11 | — |
| REQ-344c | Voice example feedback (Part c) | 2026-08-11 | T394 |
| REQ-347a | Voice feedback codex capture (Part a) | 2026-08-11 | — |
| REQ-347b | Voice feedback codex capture (Part b) | 2026-08-11 | — |
| REQ-347c | Voice feedback codex capture (Part c) | 2026-08-11 | T397 |
| REQ-345a | Background-derived knowledge (Part a) | 2026-08-11 | — |
| REQ-345b | Background-derived knowledge (Part b) | 2026-08-11 | — |
| REQ-345c | Background-derived knowledge (Part c) | 2026-08-11 | T395 |
| REQ-350a | Background lore triggering (Part a) | 2026-08-11 | — |
| REQ-350b | Background lore triggering (Part b) | 2026-08-11 | — |
| REQ-350c | Background lore triggering (Part c) | 2026-08-11 | T400 |
| REQ-355a | Secret-countdown coupling (Part a) | 2026-08-11 | — |
| REQ-355b | Secret-countdown coupling (Part b) | 2026-08-11 | T406 |
| REQ-356a | Vow-lore coupling (Part a) | 2026-08-11 | — |
| REQ-356b | Vow-lore coupling (Part b) | 2026-08-11 | T407 |
| REQ-357a | Story journal-faction coupling (Part a) | 2026-08-11 | — |
| REQ-357b | Story journal-faction coupling (Part b) | 2026-08-11 | T408 |
| REQ-358a | Countdown-NPC disposition coupling (Part a) | 2026-08-11 | — |
| REQ-358b | Countdown-NPC disposition coupling (Part b) | 2026-08-11 | T409 |
| REQ-359a | Relationship-countdown coupling (Part a) | 2026-08-11 | — |
| REQ-359b | Relationship-countdown coupling (Part b) | 2026-08-11 | T410 |
| REQ-360a | Lore-countdown coupling (Part a) | 2026-08-11 | — |
| REQ-360b | Lore-countdown coupling (Part b) | 2026-08-11 | T411 |
| REQ-361a | NPC-vow coupling (Part a) | 2026-08-11 | — |
| REQ-361b | NPC-vow coupling (Part b) | 2026-08-11 | T412 |
| REQ-362a | Faction-vow coupling (Part a) | 2026-08-11 | — |
| REQ-362b | Faction-vow coupling (Part b) | 2026-08-11 | T413 |
| REQ-363a | Secret-world coupling (Part a) | 2026-08-11 | — |
| REQ-363b | Secret-world coupling (Part b) | 2026-08-11 | T414 |
| REQ-364a | Faction-world coupling (Part a) | 2026-08-11 | — |
| REQ-364b | Faction-world coupling (Part b) | 2026-08-11 | T415 |
| REQ-365a | Server notes narrative coupling (Part a) | 2026-08-11 | — |
| REQ-365b | Server notes narrative coupling (Part b) | 2026-08-11 | — |
| REQ-365c | Server notes narrative coupling (Part c) | 2026-08-11 | T416 |
| REQ-366a | Observer narrative surface (Part a) | 2026-08-11 | — |
| REQ-366b | Observer narrative surface (Part b) | 2026-08-11 | T417 |
| REQ-366c | Observer narrative surface (Part c) | 2026-08-11 | — |
| REQ-366d | Observer narrative surface (Part d) | 2026-08-11 | T417 |
| REQ-346a1 | Narrative coherence attestation (Part a1) | 2026-08-11 | — |
| REQ-346a2 | Narrative coherence attestation (Part a2) | 2026-08-11 | T396, T403 |
| REQ-346b | Narrative coherence attestation (Part b) | 2026-08-11 | T403 |
| REQ-369a | Holodeck archetype taxonomy (Part a) | 2026-08-11 | — |
| REQ-369b | Holodeck archetype taxonomy (Part b) | 2026-08-11 | T420, T436, T437, T438, T814 |
| REQ-370a | Coupling derivation (Part a) | 2026-08-11 | T815 |
| REQ-370b | Coupling derivation (Part b) | 2026-08-11 | T421 (amended), T434, T435 |
| REQ-370c | Coupling derivation (Part c) | 2026-12-11 | T420, T816 |
| REQ-371a | Ruleset Wisdom as rendered reality (Part a) | 2026-08-11 | — |
| REQ-371b | Ruleset Wisdom as rendered reality (Part b) | 2026-08-11 | T422, T428, T496 |
| REQ-374a | Archetype coverage (Part a) | 2026-08-11 | — |
| REQ-374b | Archetype coverage (Part b) | 2026-08-11 | T425, T439 |
| REQ-375a | Wisdom mechanical coupling rate (Part a) | 2026-08-11 | — |
| REQ-375b | Wisdom mechanical coupling rate (Part b) | 2026-08-11 | T426 |
| REQ-376a1 | Holonovel Pattern Buffer traceability (Part a1) | 2026-08-11 | — |
| REQ-376a2 | Holonovel Pattern Buffer traceability (Part a2) | 2026-08-11 | — |
| REQ-376a3 | Holonovel Pattern Buffer traceability (Part a3) | 2026-08-11 | T431 |
| REQ-372a | Supplementary ruleset import (Part a) | 2026-08-11 | — |
| REQ-372b | Supplementary ruleset import (Part b) | 2026-08-11 | — |
| REQ-372c | Supplementary ruleset import (Part c) | 2026-08-11 | — |
| REQ-372d | Supplementary ruleset import (Part d) | 2026-08-11 | — |
| REQ-372e | Supplementary ruleset import (Part e) | 2026-08-11 | T423 |
| REQ-373a1 | Dynamic tool registration (Part a1) | 2026-08-11 | — |
| REQ-373a2 | Dynamic tool registration (Part a2) | 2026-08-11 | T424 |
| REQ-377a | Mechanical coupling extraction (Part a) | 2026-08-11 | — |
| REQ-377b | Mechanical coupling extraction (Part b) | 2026-08-11 | — |
| REQ-377c | Mechanical coupling extraction (Part c) | 2026-08-11 | — |
| REQ-377d | Mechanical coupling extraction (Part d) | 2026-08-11 | T432 |
| REQ-378a | Mechanical coupling verification (Part a) | 2026-08-11 | — |
| REQ-378b | Mechanical coupling verification (Part b) | 2026-08-11 | T433 |
| REQ-379a | Tool namespacing (Part a) | 2026-08-11 | — |
| REQ-379b | Tool namespacing (Part b) | 2026-08-11 | — |
| REQ-379c | Tool namespacing (Part c) | 2026-08-11 | T440 |
| REQ-380a | Novel ruleset binding (Part a) | 2026-08-11 | — |
| REQ-380b | Novel ruleset binding (Part b) | 2026-08-11 | — |
| REQ-380c | Novel ruleset binding (Part c) | 2026-08-11 | T441, T451 |
| REQ-381a | Ruleset-scoped tool gating (Part a) | 2026-08-11 | — |
| REQ-381b | Ruleset-scoped tool gating (Part b) | 2026-08-11 | — |
| REQ-381c | Ruleset-scoped tool gating (Part c) | 2026-08-11 | T442 |
| REQ-382a | Per-ruleset extraction isolation (Part a) | 2026-08-11 | — |
| REQ-382b | Per-ruleset extraction isolation (Part b) | 2026-10-21 | — |
| REQ-382c | Per-ruleset extraction isolation (Part c) | 2026-08-11 | T443 |
| REQ-383a | Host ruleset health (Part a) | 2026-08-11 | — |
| REQ-383b | Host ruleset health (Part b) | 2026-08-11 | T444 |
| REQ-384a | Cross-ruleset Novel switching (Part a) | 2026-08-11 | — |
| REQ-384b | Cross-ruleset Novel switching (Part b) | 2026-08-11 | — |
| REQ-384c | Cross-ruleset Novel switching (Part c) | 2026-08-11 | T445 |
| REQ-385a | command suggest cross-ruleset scoping (Part a) | 2026-08-11 | — |
| REQ-385b | command suggest cross-ruleset scoping (Part b) | 2026-08-11 | T446 |
| REQ-386a | Cross-ruleset import rejection (Part a) | 2026-08-11 | — |
| REQ-386b | Cross-ruleset import rejection (Part b) | 2026-08-11 | T447 |
| REQ-387a | Codex ruleset annotation (Part a) | 2026-08-11 | — |
| REQ-387b | Codex ruleset annotation (Part b) | 2026-08-11 | T448 |
| REQ-389a | Ruleset package format (Part a) | 2026-08-17 | — |
| REQ-389b | Ruleset package format (Part b) | 2026-08-17 | T452 |
| REQ-389c | Ruleset install surface (Part c) | 2026-08-17 | T453 |
| REQ-390a | Lazy ruleset hydration (Part a) | 2026-08-17 | — |
| REQ-390b | Lazy ruleset hydration (Part b) | 2026-08-17 | T454, T455 |
| REQ-391a | Scoped tool listing (Part a) | 2026-08-17 | T456 |
| REQ-391b | On-demand schema delivery (Part b) | 2026-08-17 | T457 |
| REQ-391c | Tool listing pagination (Part c) | 2026-08-17 | T458 |
| REQ-392 | Tool-description budget | 2026-08-17 | T459 |
| REQ-393 | Update preservation | 2026-08-17 | T460, T498 |
| REQ-394 | Spec publication integrity | 2026-08-17 | T462 |
| REQ-394a | Publication update evidence | 2026-10-25 | T84e |
| REQ-395a | Ruleset-build entry point (Part a) | 2026-08-18 | T463, T650 |
| REQ-395b | Workflow runbooks (Part b) | 2026-08-18 | T464 |
| REQ-395c | Update entry point (Part c) | 2026-10-22 | T689 |
| REQ-396 | Deploy preservation | 2026-08-18 | T465 |
| REQ-397 | Untracked state location | 2026-08-19 | T466 |
| REQ-398 | Deploy-model scope | 2026-08-19 | T467, T462, T491 |
| REQ-399a | Character-creation package data (Part a) | 2026-08-21 | T468 |
| REQ-399b | Character-creation computation (Part b) | 2026-08-21 | T468 |
| REQ-399c | Character creation without package data (Part c) | 2026-08-21 | T260, T468 |
| REQ-400 | State-Persistence Directive | 2026-09-04 | T469 |
| REQ-401 | State ledger briefing token | 2026-08-21 | T470 |
| REQ-402 | Session no-mutation detection | 2026-08-21 | T471 |
| REQ-403a | State-drift detection (Part a) | 2026-08-21 | — |
| REQ-403b | State-drift detection (Part b) | 2026-08-21 | T472 |
| REQ-404 | Roll-to-commit coupling | 2026-09-04 | T473 |
| REQ-405 | Auto-moment on transitions | 2026-08-21 | T474 |
| REQ-406 | Backup-restore regression visibility | 2026-08-21 | T475 |
| REQ-407 | Persist-tools never truncated | 2026-09-04 | T476 |
| REQ-408 | Tool parameter ceiling | 2026-08-21 | T477 |
| REQ-409 | Response-lean enumeration reads | 2026-08-21 | T478 |
| REQ-410 | Token footprint in performance record | 2026-08-21 | T479 |
| REQ-411 | Stable-metadata caching | 2026-08-21 | T480 |
| REQ-412 | Turn-handoff directive | 2026-08-22 | T482 |
| REQ-413 | Action-discriminator tool surface | 2026-10-21 | T486 |
| REQ-414 | Schema-surface economy | 2026-08-22 | T487 |
| REQ-415 | Summary-first tool catalog | 2026-08-22 | T488 |
| REQ-416 | Config default inheritance | 2026-08-22 | T489 |
| REQ-417 | Non-blocking startup probes | 2026-08-22 | T490 |
| REQ-418 | Deployment verification | 2026-08-22 | T491 |
| REQ-419 | Editorial delta classification | 2026-08-22 | T492, G2 |
| REQ-420 | Ruleset package-format fingerprint | 2026-08-30 | T498, T503 |
| REQ-421 | Ruleset source registry | 2026-08-30 | T499 |
| REQ-422 | Ruleset update entry point | 2026-08-30 | T500 |
| REQ-423 | User-data format fingerprint | 2026-09-04 | T501 |
| REQ-424 | User-data migration entry point | 2026-08-30 | T502, T504 |
| REQ-650 | Shipped update command | 2026-11-08 | T773 |
| REQ-651 | Startup reconciliation of stale artifacts | 2026-11-08 | T774 |
| REQ-652 | Stale-artifact health and notice | 2026-11-08 | T775 |
| REQ-653 | Event-indexed decay | 2026-11-10 | T777 |
| REQ-654 | Reinforcement ledger | 2026-11-10 | T778 |
| REQ-655 | Derived validity windows | 2026-11-10 | T779 |
| REQ-656 | Window-aware displaced verdict | 2026-11-10 | T780 |
| REQ-658 | Comparable recall benchmark | 2026-11-10 | T781 |
| REQ-659 | Slug derivation | 2026-11-14 | T787 |
| REQ-660 | Preparation parity | 2026-11-16 | T792 |
| REQ-425a | Output format catalog (Part a) | 2026-09-01 | T505 |
| REQ-425b | Output format validation (Part b) | 2026-09-01 | T505 |
| REQ-425c | Output format consistency (Part c) | 2026-09-01 | T505 |
| REQ-425d | Ruleset-declared formats (Part d) | 2026-09-01 | T506 |
| REQ-426a | MCP Apps UI resource surface (Part a) | 2026-09-01 | T507 |
| REQ-426b | Tool-UI linkage (Part b) | 2026-09-01 | T507 |
| REQ-426c | MCP Apps capability negotiation (Part c) | 2026-09-01 | T507, T508 |
| REQ-426d | UI resource security (Part d) | 2026-09-01 | T507 |
| REQ-427 | Tool parameter semantics | 2026-09-02 | T509 |
| REQ-428 | Registry-published distribution | 2026-09-02 | T510 |
| REQ-429 | Server-wide action-discriminator surface | 2026-09-02 | T511 |
| REQ-430 | Ruleset tool-quality conformance | 2026-09-03 | T512, T648 |
| REQ-431a | Procedural world generation (Part a) | 2026-09-04 | — |
| REQ-431b | Procedural world generation (Part b) | 2026-09-04 | — |
| REQ-431c | Procedural world generation (Part c) | 2026-09-04 | T515 |
| REQ-431d | Procedural world generation (Part d) | 2026-10-24 | T706 |
| REQ-432a | Vendor ruleset package certification (Part a) | 2026-09-04 | — |
| REQ-432b | Vendor ruleset package certification (Part b) | 2026-09-04 | T517 |
| REQ-433a | Event notification surface (Part a) | 2026-09-04 | — |
| REQ-433b | Event notification surface (Part b) | 2026-09-04 | T519 |
| REQ-434 | Fudge dice | 2026-09-04 | T520 |
| REQ-435 | Fate aspects | 2026-09-04 | T521 |
| REQ-436 | Fate points | 2026-09-04 | T522 |
| REQ-437 | Stress and consequences | 2026-09-04 | T523 |
| REQ-438 | Ironsworn momentum | 2026-09-04 | T524 |
| REQ-439 | Ironsworn move framework | 2026-09-04 | T525 |
| REQ-440 | Ironsworn progress tracks | 2026-09-04 | T526 |
| REQ-441 | Action roll with position and effect | 2026-09-04 | T527 |
| REQ-442 | Stress, trauma, and resistance | 2026-09-04 | T528 |
| REQ-443 | Downtime | 2026-09-04 | T529 |
| REQ-444 | Import-channel inertness | 2026-09-06 | T530 |
| REQ-445 | Error-value disclosure control | 2026-09-06 | T531 |
| REQ-446 | Ruleset package provenance | 2026-09-06 | T532 |
| REQ-447 | Audit-log growth cap | 2026-09-06 | T533, T786 |
| REQ-448 | Security-event audit completeness | 2026-09-06 | T534 |
| REQ-449 | Excessive-agency mutation ceiling | 2026-09-06 | T535 |
| REQ-450 | TDQS-conformant tool definitions | 2026-09-06 | T536 |
| REQ-451 | Vendor manifest verification | 2026-09-06 | T541 |
| REQ-451a | Vendor manifest provenance | 2026-11-15 | T541 |
| REQ-452 | Conversion evidence verification | 2026-12-29 | T542 |
| REQ-453 | Extraction evidence-map parity | 2026-09-06 | T543 |
| REQ-454 | Intended-gap whitelist discipline | 2026-09-08 | T544 |
| REQ-455 | Event log append | 2026-09-24 | T545 |
| REQ-456 | Non-semantic record | 2026-09-24 | T546 |
| REQ-457 | Alternative events | 2026-09-24 | T547 |
| REQ-458 | Novel branching | 2026-09-24 | T548 |
| REQ-459 | Branch lineage and isolation | 2026-09-24 | T549 |
| REQ-460 | Event provenance lookup | 2026-09-24 | T550 |
| REQ-461 | Evidence acquisition record | 2026-09-24 | T551 |
| REQ-462 | Evidence provenance | 2026-09-24 | T552 |
| REQ-463 | Polarity-independent question identity | 2026-09-24 | T793 |
| REQ-464 | Evidence admission states | 2026-09-24 | T554 |
| REQ-465 | Belief stance materialization | 2026-09-24 | T555, T629 |
| REQ-466 | Independent corroboration | 2026-09-24 | T556 |
| REQ-467 | Contradiction preservation | 2026-09-24 | T557 |
| REQ-468 | Belief refresh | 2026-09-24 | T558 |
| REQ-469 | Belief family policies | 2026-09-24 | T559 |
| REQ-470 | Single-value predicates | 2026-09-24 | T560 |
| REQ-471 | Belief branch inheritance | 2026-09-24 | T561 |
| REQ-472 | Belief visibility and badge gating | 2026-09-24 | T562 |
| REQ-473 | Identity candidate staging | 2026-09-24 | T563, T631, T771 |
| REQ-474 | Identity stability classes | 2026-09-24 | T564 |
| REQ-475 | Identity perspective | 2026-09-24 | T565 |
| REQ-476 | Compiled identity kernel | 2026-09-24 | T566 |
| REQ-477 | Identity write-authority isolation | 2026-09-24 | T567 |
| REQ-478 | Identity revision | 2026-09-24 | T568 |
| REQ-479 | Character-card bootstrap exclusions | 2026-09-24 | T569 |
| REQ-480 | Identity kernel exposure | 2026-09-24 | T570 |
| REQ-481 | Identity visibility and badge gating | 2026-09-24 | T571 |
| REQ-482 | Developmental proposal-only | 2026-09-24 | T572 |
| REQ-483 | Identity source provenance | 2026-09-24 | T573 |
| REQ-484 | Transition proposal | 2026-09-24 | T574 |
| REQ-485 | Admission decision | 2026-09-24 | T575 |
| REQ-486 | Location exclusivity | 2026-09-24 | T576 |
| REQ-487 | Ordered scalar transitions | 2026-09-24 | T577 |
| REQ-488 | Scope-coordinate validation | 2026-09-24 | T578 |
| REQ-489 | Transition idempotency and version | 2026-09-24 | T579 |
| REQ-490 | Latent transition handling | 2026-09-24 | T580 |
| REQ-491 | Rejected-transition evidence | 2026-09-24 | T581 |
| REQ-492 | Causal-epistemic firewall | 2026-09-24 | T582 |
| REQ-493 | Deterministic machine ingress | 2026-09-24 | T583 |
| REQ-494 | Causal state exposure | 2026-09-24 | T584 |
| REQ-495 | Causal visibility and badge gating | 2026-09-24 | T585 |
| REQ-496 | Corpus document registration | 2026-09-24 | T586 |
| REQ-497 | Source-profile routing | 2026-09-24 | T587 |
| REQ-498 | Corpus access predicate | 2026-09-24 | T588 |
| REQ-499 | Consumption modes | 2026-09-24 | T589 |
| REQ-500 | Acquisition ledger | 2026-09-24 | T590 |
| REQ-501 | Cold until consumed | 2026-09-24 | T591 |
| REQ-502 | Reference deixis | 2026-09-24 | T592 |
| REQ-503 | Corpus visibility and badge gating | 2026-09-24 | T593 |
| REQ-504 | Offline index construction | 2026-09-24 | T594 |
| REQ-505 | Index staleness and rebuild | 2026-09-24 | T595 |
| REQ-506 | Advisory candidate ranking | 2026-09-24 | T596 |
| REQ-507 | Advisory relation metadata | 2026-09-24 | T597 |
| REQ-508 | Authority boundary | 2026-09-24 | T598 |
| REQ-509 | Index scope filtering | 2026-09-24 | T599 |
| REQ-510 | Derived projection | 2026-09-24 | T600 |
| REQ-511 | Node typing | 2026-09-24 | T601 |
| REQ-512 | Edge derivation | 2026-09-24 | T602 |
| REQ-513 | Rebuild idempotency and staleness | 2026-09-24 | T603 |
| REQ-514 | Read-only scope-filtered exposure | 2026-09-24 | T604 |
| REQ-522 | Task creation | 2026-09-24 | T605 |
| REQ-523 | Task lifecycle | 2026-09-24 | T606 |
| REQ-524 | Admitted transitions | 2026-09-24 | T607 |
| REQ-525 | Action log | 2026-09-24 | T608 |
| REQ-526 | Autonomy policy | 2026-09-24 | T609 |
| REQ-527 | Task subject | 2026-09-24 | T610 |
| REQ-528 | Terminal immutability | 2026-09-24 | T611 |
| REQ-529 | Goal-suggestion origin | 2026-09-24 | T612 |
| REQ-530 | Agent badge gating | 2026-09-24 | T613 |
| REQ-540 | Perception record | 2026-09-24 | T614 |
| REQ-541 | Observed, not believed | 2026-09-24 | T615 |
| REQ-542 | Per-entity query | 2026-09-24 | T616, T704 |
| REQ-543 | Event provenance | 2026-09-24 | T617 |
| REQ-544 | Persistence | 2026-09-24 | T618 |
| REQ-545 | Perception badge gating | 2026-09-24 | T619, T704 |
| REQ-546 | Corpus retention bound | 2026-09-25 | T628 |
| REQ-547 | Identity candidate retention bound | 2026-09-26 | T630 |
| REQ-548a | Structured tool-result payload | 2026-09-26 | T632 |
| REQ-548b | Output-schema declaration | 2026-09-26 | T633 |
| REQ-548c | Structured error results | 2026-09-26 | T634 |
| REQ-548d | Machine-readable decision options | 2026-09-26 | T635 |
| REQ-067d | Task-map intent routing | 2026-09-26 | T636 |
| REQ-114c | Tool-selection coverage (Part c) | 2026-10-21 | T637 |
| REQ-551 | Extraction structural verification | 2026-12-28 | T638 |
| REQ-551a | Extractor divergence flags (Part a) | 2026-09-26 | T639 |
| REQ-552 | TDQS conformance contract | 2026-10-02 | T644, T679, T680, T730 |
| REQ-553 | Tool-definition hard gates | 2026-12-28 | T645 |
| REQ-554 | Server tool-surface coherence | 2026-10-02 | T646 |
| REQ-555 | Shadowing-risk report | 2026-10-02 | T647 |
| REQ-412a | Play-loop orientation token (Part a) | 2026-09-26 | T640 |
| REQ-611 | Social-scene cast strategy | 2026-10-24 | T727 |
| REQ-612 | Social-scene speaker selection | 2026-10-24 | T728 |
| REQ-312e | Narration grounding set (Part e) | 2026-09-26 | T641 |
| REQ-515 | Readiness cursor | 2026-09-24 | T620 |
| REQ-516 | Consistency declaration | 2026-09-24 | T621 |
| REQ-517 | Derived-surface freshness | 2026-09-24 | T622 |
| REQ-518 | Consistency determinism | 2026-09-24 | T623 |
| REQ-519 | Consistency read-only | 2026-09-24 | T624 |
| REQ-520 | Consistency visibility | 2026-09-24 | T625 |
| REQ-521 | Staleness advisory | 2026-09-24 | T626 |
| REQ-299 | Cross-model audit sufficiency | 2026-08-11 | T343, T430 |
| REQ-108a | Pattern Buffer traceability (Part a) | 2026-08-11 | — |
| REQ-108b | Pattern Buffer traceability (Part b) | 2026-08-11 | T107 |
| REQ-108c | Pattern Buffer coverage-map parity (Part c) | 2026-09-06 | T538 |
| REQ-141a | Input-validation convergence metric (Part a) | 2026-08-11 | — |
| REQ-141b | Input-validation convergence metric (Part b) | 2026-08-11 | T163 |
| REQ-141c | Input-validation convergence metric (Part c) | 2026-08-11 | — |
| REQ-141d | Input-validation convergence metric (Part d) | 2026-08-11 | — |
| REQ-141e | Input-validation convergence metric (Part e) | 2026-08-11 | — |
| REQ-141f | Input-validation convergence metric (Part f) | 2026-08-11 | — |
| REQ-141g | Input-validation convergence metric (Part g) | 2026-08-11 | — |
| REQ-141h | Input-validation convergence metric (Part h) | 2026-08-11 | — |
| REQ-141i | Input-validation convergence metric (Part i) | 2026-08-11 | — |
| REQ-141j | Input-validation convergence metric (Part j) | 2026-08-11 | — |
| REQ-141k | Pattern Buffer harness execution (Part k) | 2026-09-06 | T537 |
| REQ-141l | Pattern Buffer partial-run disposition (Part l) | 2026-09-06 | T539 |
| REQ-141m | Harness fail-loud (Part m) | 2026-09-25 | T627 |
| REQ-142a | Blocking classification principle (Part a) | 2026-08-11 | — |
| REQ-142b | Blocking classification principle (Part b) | 2026-08-11 | T164 |
| REQ-142c | Blocking classification single source (Part c) | 2026-09-06 | T540 |
| REQ-208a | Pattern Buffer convergence metric mapping (Part a) | 2026-08-11 | — |
| REQ-208b | Pattern Buffer convergence metric mapping (Part b) | 2026-08-11 | T250 |
| REQ-376a | Holonovel Pattern Buffer traceability (Part a) | 2026-08-11 | — |
| REQ-376b | Holonovel Pattern Buffer traceability (Part b) | 2026-08-11 | T431 |
| REQ-300 | Structured failure diagnostics | 2026-08-11 | T344 |
| REQ-301 | Convergence loop audit trail | 2026-08-11 | T345 |
| REQ-303 | Scoped re-verification | 2026-08-11 | T347 |
| REQ-098 | Spec-driven update workflow | 2026-08-11 | T84, T84b |
| REQ-556 | Update-workflow user-data reconciliation | 2026-10-02 | T649 |
| REQ-557 | Supplement-build provenance | 2026-10-03 | T650 |
| REQ-558 | Host-level ruleset content access | 2026-10-05 | T651 |
| REQ-559 | Package model contract | 2026-10-05 | T652 |
| REQ-559a | Roll-tool default dice | 2026-12-28 | T652 |
| REQ-560 | Build-time package replay | 2026-10-05 | T653 |
| REQ-561 | Deterministic package emission | 2026-10-05 | T654 |
| REQ-562 | Convert front-matter exclusion | 2026-12-29 | T655 |
| REQ-563 | Ruleset package emitter | 2026-10-10 | T656 |
| REQ-564 | Update-workflow tool-quality remediation | 2026-10-10 | T657 |
| REQ-565 | Bundled starter Novel | 2026-10-12 | T658 |
| REQ-566 | Starter freshness and provenance | 2026-10-12 | T659 |
| REQ-613 | Portable data directory | 2026-10-26 | T731 |
| REQ-614 | Published package integrity | 2026-10-26 | T732 |
| REQ-567 | Tool surface declaration | 2026-10-20 | T660 |
| REQ-568 | Surface conformance report | 2026-10-20 | T661 |
| REQ-569 | Surface baseline evaluation | 2026-10-21 | T662, T682 |
| REQ-570 | Projected catalog | 2026-10-20 | T663, T676, T677 |
| REQ-571 | Catalog budgets | 2026-10-20 | T664, T678 |
| REQ-572 | Group directory | 2026-10-20 | T665 |
| REQ-580 | Surface profile precedence | 2026-10-20 | T673, T676, T677 |
| REQ-573 | Precondition enforcement | 2026-10-20 | T666 |
| REQ-575 | Cross-group edges | 2026-10-20 | T668, T676 |
| REQ-576 | Audited override | 2026-10-20 | T669 |
| REQ-578 | Generated surface conformance | 2026-10-21 | T671 |
| REQ-673 | Package surface declarations | 2026-12-28 | T828 |
| REQ-674 | Ruleset index search ranking | 2026-12-29 | T829 |
| REQ-675 | Extraction coverage accounting | 2026-12-29 | T830 |
| REQ-676 | Web source conversion and Build intake | 2026-12-29 | T831 |
| REQ-577 | Composite session and turn actions | 2026-10-20 | T670 |
| REQ-574 | Turn handles | 2026-10-20 | T667 |
| REQ-579 | Legacy package rebuild | 2026-10-20 | T672 |
| REQ-579a | Format-only package re-emit | 2026-11-08 | — |
| REQ-581 | Split-tool compatibility | 2026-10-20 | T674, T675 |
| REQ-582 | Action user-goal classification | 2026-10-21 | T681 |
| REQ-583 | Selection telemetry | 2026-10-21 | T683 |
| REQ-584 | Derived routing text | 2026-10-21 | T684 |
| REQ-585 | Converted-table tool fidelity | 2026-10-21 | T685 |
| REQ-586 | Pipeline performance record | 2026-10-21 | T686 |
| REQ-587 | Stable catalog prefix | 2026-10-21 | T687 |
| REQ-588 | Search result budget | 2026-10-21 | T688 |
| REQ-589 | Ruling ledger | 2026-10-24 | T696 |
| REQ-072i | Session recap (Part i) | 2026-10-24 | T699 |
| REQ-590 | Compression ladder tiers | 2026-10-24 | T697 |
| REQ-591 | Source pointers and traversal | 2026-10-24 | T698 |
| REQ-592 | Budgeted tier assembly | 2026-10-24 | T699 |
| REQ-593 | Recall probes | 2026-10-24 | T700 |
| REQ-594 | Witness provenance | 2026-10-24 | T705 |
| REQ-595 | Derived witness attribution | 2026-10-24 | T704 |
| REQ-596 | Visibility query | 2026-10-24 | T701, T702 |
| REQ-597 | Audibility query | 2026-10-24 | T703 |
| REQ-598 | Narrator clearance | 2026-10-24 | T707, T708, T729 |
| REQ-598a | Narrator scene tone (Part a) | 2026-11-15 | T788 |
| REQ-599a | Draft visibility scan (Part a) | 2026-10-24 | T709, T710 |
| REQ-599b | Draft visibility scan (Part b) | 2026-10-24 | T709, T757 |
| REQ-600 | Visibility audit | 2026-10-24 | T711 |
| REQ-601 | Canonical state hash | 2026-10-24 | T712 |
| REQ-602 | Per-event state hash | 2026-10-24 | T713 |
| REQ-603 | Divergence verification | 2026-10-24 | T714 |
| REQ-604 | Replay inspection | 2026-10-24 | T715 |
| REQ-605 | Verification read-only and gated | 2026-10-24 | T716 |
| REQ-606 | Context ledger sections | 2026-10-24 | T717 |
| REQ-607 | Cacheable-prefix hash and ratio | 2026-10-24 | T718 |
| REQ-608 | Recall-at-budget probe | 2026-10-24 | T719 |
| REQ-609 | On-demand schema disclosure | 2026-10-24 | T720 |
| REQ-610 | Per-turn budget allocator | 2026-10-24 | T721 |
| REQ-615 | Novel provenance record | 2026-10-29 | T733 |
| REQ-616 | Adventure module provenance | 2026-10-29 | T734 |
| REQ-616a | Provenance surfacing | 2026-10-31 | T734 |
| REQ-616b | Provenance round-trip | 2026-10-31 | T734 |
| REQ-617 | Adventure provenance verification | 2026-10-29 | T735 |
| REQ-618 | Ruleset package creator attribution | 2026-10-29 | T736 |
| REQ-619 | Reference package provenance emission | 2026-10-29 | T737 |
| REQ-620 | Local artifact registry | 2026-10-29 | T738 |
| REQ-621 | Artifact admission | 2026-10-29 | T739 |
| REQ-096m | Novel sharing | 2026-10-29 | T740 |
| REQ-096n | Novel interchange (Part n) | 2026-12-11 | T100, T691 |
| REQ-621a | Novel pack admission | 2026-10-29 | T739 |
| REQ-621b | Artifact removal | 2026-10-31 | T739 |
| REQ-621c | Artifact operation authorization and audit | 2026-10-31 | T739 |
| REQ-621d | Artifact path containment | 2026-10-31 | T739 |
| REQ-662 | Artifact refusal corpus | 2026-11-30 | T808 |
| REQ-663 | World clock (Part a) | 2026-11-30 | T810 |
| REQ-664 | World clock (Part b) | 2026-11-30 | T810 |
| REQ-665 | Derived time of day | 2026-11-30 | T810 |
| REQ-666 | Dated countdowns | 2026-11-30 | T812 |
| REQ-667a | Backup inventory | 2026-12-21 | T817 |
| REQ-667b | Free-space preflight | 2026-12-21 | T817 |
| REQ-668 | Empty-result reason | 2026-12-21 | T818 |
| REQ-669 | Output language | 2026-12-22 | T819 |
| REQ-670 | Source conversion tooling | 2026-12-29 | T825 |
| REQ-671 | Durable-parts package emission and build record | 2026-12-28 | T826 |
| REQ-672 | Ruleset reload operation | 2026-12-28 | T827 |
| REQ-083g | State-condition activation | 2026-11-30 | T813 |
| REQ-083h | Constant lore entries | 2026-11-30 | T813 |
| REQ-622 | Room hazard annotations | 2026-10-30 | T741 |
| REQ-622a | Encounter hazard resolution | 2026-10-30 | T741 |
| REQ-622b | Trap hazard resolution | 2026-10-31 | T742 |
| REQ-622c | Survivable resource countdown | 2026-10-31 | T742 |
| REQ-623 | Subjective memory record | 2026-11-08 | T743, T753 |
| REQ-624 | Subjective memory recording | 2026-11-08 | T743, T744, T753 |
| REQ-625 | Subjective memory read and gating | 2026-11-08 | T744, T754 |
| REQ-626 | Deterministic briefing selection | 2026-11-08 | T745, T755 |
| REQ-627 | Persistence and retention | 2026-11-08 | T746, T757 |
| REQ-628 | Separation from recorded state | 2026-11-08 | T747 |
| REQ-629 | Recorded-state truth projection | 2026-11-08 | T748 |
| REQ-630 | Divergence verdicts | 2026-11-08 | T749 |
| REQ-631 | Game Master truth view | 2026-11-08 | T750 |
| REQ-632 | Divergence marker in the briefing | 2026-11-08 | T751 |
| REQ-633 | Subjective divergence probes | 2026-11-08 | T752 |
| REQ-634 | Player-badge memory exposure | 2026-11-08 | T755 |
| REQ-635 | Memory reclassification | 2026-11-08 | T756 |
| REQ-636 | Facet kinds | 2026-11-08 | T758 |
| REQ-637 | Facet self-awareness | 2026-11-08 | T759 |
| REQ-638 | False but held belief | 2026-11-08 | T760 |
| REQ-639 | Facet valence | 2026-11-08 | T761 |
| REQ-640 | Facet temporal bounds | 2026-11-08 | T762 |
| REQ-641 | Owned contradiction | 2026-11-08 | T763 |
| REQ-642 | Who-they-are renderer | 2026-11-08 | T764 |
| REQ-643 | Identity Player projection | 2026-11-08 | T765 |
| REQ-644 | Deterministic recall score | 2026-11-08 | T766 |
| REQ-645 | Budgeted section assembly | 2026-11-08 | T767 |
| REQ-646 | Evicted-source reporting | 2026-11-08 | T768 |
| REQ-647 | Per-entity retention and consolidation | 2026-11-08 | T769 |
| REQ-648 | Subjective recall probes | 2026-11-08 | T770 |
| REQ-649 | NPC identity summary | 2026-11-08 | T772 |

<!-- req-index:end -->

### Convert extraction speed and reading-order memory — 2026-12-29

Increment C replaces the full-matrix reading-order DP with a linear-space block-hash
LCS and adds a shared extraction cache for `probe`, `annotate`, and `fidelity`.

- **Before:** the 2026-12-29 Cyberpunk RED / Mothership evaluation
  (`/tmp/opencode/holonovel-ruleset-eval-2026-12-29/records/stage1-analysis.json`)
  measured CPR `probe` 114.1s, `annotate` 55.8s, and `fidelity` OOM at the default heap
  (`OOM heap limit (458 pages)`); the 10k×10k block regression measured an 800,889,184-byte
  heap delta from the quadratic matrix.
- **After:** the 10k×10k regression completes under the default heap with a heap delta
  well below 256 MB using O(m) row arrays over FNV-1a block hashes; repeated `probe`
  invocations in one TMPDIR perform two `pdftohtml` calls total (first run) and two on the
  second run (cache hit). The local synthetic suite exercises the cache and linear-space
  reading order; the commercial CPR/Mothership books stay outside git and their recorded
  before timings are the evidence baseline.
- **Rejected alternative:** keep the full-matrix DP and re-extract per command. The DP
  OOMs on large books and re-extraction repeats the largest cost three times; linear-space
  LCS and a bounded TMPDIR cache remove both without changing the fidelity formulas.

### Ruleset search ranking — 2026-12-29

Increment D replaces substring scoring and pretty-printed search hits with a pure
deterministic BM25-style ranking module shared by `RulesetsManager.search` and both
search surfaces.

- **Before:** on the synthetic fixture (5 base entries + 32 lexical distractors + 5
  golden entries), the four golden queries (`Saves`, `Death Table`, `exhaustion`,
  `When to roll dice`) achieved recall@8 0/4; pretty-printed hit JSON for the top 8
  results totaled 5,796 bytes / 1,449 tokens (bytes ÷ 4 estimator).
- **After:** the same four queries achieve recall@8 4/4 with the expected entries
  ranked first; compact JSON hits total 5,176 bytes / 1,294 tokens (−10.7% bytes,
  −10.7% tokens). Existing `thing` query totals and badge-filtered counts are
  preserved.
- **Rejected alternatives:** keep substring scoring (misses tokenized, punctuation,
  and field-weighted matches); add an external vector index (breaks offline,
  deterministic operation and adds a dependency); keep pretty-printed JSON (larger
  payloads without caller benefit).

### Fixture-pack coverage baseline — 2026-12-29

Increment F measures the report-only coverage baseline over the four
repository fixture packages (`npx tsx scripts/check-ruleset-model.ts <package>
--json`; non-converted fixtures carry no source Markdown, so source anchors
are their index anchors and table candidates are 0).

- **fixture:** 0 of 0 source anchors indexed (100% by definition), 0 tables
  represented, 0 excluded.
- **tin-lanterns:** 9 of 9 source anchors indexed (100%), 2 tables represented,
  0 excluded.
- **captain-proton:** 6 of 6 source anchors indexed (100%), 4 tables
  represented, 0 excluded.
- **court-intrigue:** 5 of 5 source anchors indexed (100%), 1 table
  represented, 0 excluded.
- **Aggregate:** 20 of 20 source anchors indexed (100%), 0 uncovered sample,
  7 tables represented, 0 excluded, 0 source-table candidates.
- **Decision:** no numeric coverage cutoff is adopted from this baseline. Any
  future cutoff requires the measured-default rule (before/after figures plus
  the rejected alternative in this file and `CHANGELOG.md`) and a dated
  `ROADMAP.md` entry; coverage remains strictly report-only in this programme.
