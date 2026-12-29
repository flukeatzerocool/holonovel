# AGENTS.md — holonovel engine (v2026.12.29)

AI maintainer orientation for the holonovel engine and its reference MCP adapter.

## Layer Map

```
src/world/model.ts      World-model data structures: kind hierarchy (thing,
                        container, supporter, door, device, vehicle, person,
                        backdrop, region), property contracts (portable,
                        openable/lockable/lit/switchable/switched_on/enterable/
                        wearable/readable/edible/drinkable/climbable/transparent),
                        rooms, things, exits, convert_source parser, verb coverage
                        tiers (verbCatalog), resource serialization (worldMap,
                        worldKinds).
        ↓
src/world/parser.ts     Command dispatch: lexer, resolver against world-model
                        state. Core (look, go, take, drop, open, close, unlock,
                        lock, inventory, examine, wait) plus standard-tier verbs
                        (switch on/off, wear, remove, read, eat, drink, climb,
                        enter, exit, sit, stand, push, pull, light, extinguish,
                        listen, smell, touch, insert). Returns ParserResult;
                        side-effect resolution (movement, property mutations)
                        lives in src/index.ts.
        ↓
src/core/state.ts       StateManager singleton: novels, roster, NPCs, scenes,
                        countdowns, lore, Ruleset Wisdom, snapshots (per-badge
                        undo/redo stacks), audit log, badge gating, workflows,
                        build fingerprint. Atomic persistence.
        ↓
src/core/macros.ts      expandMacros — {{entity.name}}, {{scene.current}},
                        {{scene.type}}, {{countdown.<n>.remaining}},
                        {{countdown.<n>.total}}, {{novel.slug}}, {{badge.active}},
                        {{party.size}}, {{world.room}}, {{world.room_count}},
                        {{world.thing_count}}.
        ↓
src/core/wisdom.ts     Ruleset Wisdom manifest — 7 output modules populated
                        from vendor content (Tier 1). Ruleset-free mode
                        uses vendor as the sole Ruleset Wisdom source.
                        `manage_synthesis (action: revert)` rebuilds this
                        tier rather than erasing it; the reverted marker
                        survives restart and exports as `synthesis: null`.
        ↓
src/tool-registry.ts    Tool registry: the single definition site. `ToolRegistry`
                        records `RegisteredTool` entries in insertion order;
                        `bindMcp` binds them to the MCP adapter. Dynamic
                        definitions register immediately once bound.
        ↓
src/core/host-state.ts  Shared host constants and live mutable state for index.ts,
                        core helpers, and tool modules: path/spec constants, the
                        StateManager singleton, MCP server handle, ruleset manager,
                        event hub, tool registry, maps/sets, caches/counters, and
                        late-created tool surfaces, with typed setters so index.ts
                        remains the initialization owner and no module imports
                        ../index.js (cycle removal).
src/core/shared-helpers.ts
                        Cross-module helper pool used by both server-helpers.ts and
                        the split tool modules: envelopes and structured results,
                        audit/event helpers, prompt budgeting, surface/catalog
                        guards, subjective-memory composition, faction clocks, and
                        state-drift helpers. Never imports index.ts, server-helpers.ts,
                        or a tool module.
src/tools/context.ts    ToolContext — the host services a tool module destructures: the
                        StateManager singleton, the OK/raw/error envelope builders, the
                        audit writer, the behavioral `TTRPG_*` readers, the detail
                        normalizer, the subjective-memory scoring inputs, the
                        window-aware divergence verdict, the scoped-action merger, and
                        (split stage 2) the ruleset manager, the world-generation helper
                        family, the adventure-annotation materializer, and the lazy
                        knowledge-tool accessor. (Split stage 3) `ParserState` and its
                        factory: the session-local command-parser state the world-model
                        module shares by reference. One `toolCtx` literal in index.ts
                        feeds every module.
src/world/generation-types.ts
                        World-generation types shared across the split: WorldGenRole,
                        GeneratedSecret, GeneratedWitness, WorldGenTable, WorldGenRoll.
                        Imports nothing, so both sides of the cut can use them.
src/tools/world-crud.ts The `manage_world` surface — rooms, things, exits, converts, world
                        generation, and causal proposals — moved verbatim from index.ts
                        (split stage 2) behind registerWorldCrudTools(register, ctx),
                        which returns the schema resolve_intent still spreads.
src/tools/world-model.ts
                        The `run_command` world-model surface (REQ-084, REQ-196e,
                        REQ-197, REQ-319, REQ-622) plus the hazard and countdown
                        helpers it owns, moved from index.ts (split stage 3) behind
                        registerWorldModelTools(register, ctx, ports). It returns the
                        two helpers index.ts still calls, so no module-scope context
                        store exists; `ports` carries the sixteen index-local names the
                        block needs, three of them session accessors and one the shared
                        parser-state object (src/tools/context.ts).
src/tools/synthesis.ts  The `manage_synthesis` router (REQ-080h, REQ-103, REQ-231,
                        REQ-260–REQ-264, REQ-589) — run/revert, activation, player
                        authoring, citation verification, and the ruling ledger — moved
                        from index.ts (split stage 4) behind
                        registerSynthesisTools(register, ctx, ports). Its 12-member
                        `SynthesisPorts` object carries the index-local helpers the
                        router reads; the read-time effective-view resolver stays in
                        index.ts for a later stage.
src/tools/knowledge.ts  Knowledge, identity, and agency tools — manage_belief (evidence,
                        stances, perception ledger, subjective memory), manage_identity,
                        manage_knowledge (semantic index and knowledge graph), and
                        manage_agent. Moved verbatim from index.ts (split stage 1) behind
                        registerKnowledgeTools(register, ctx), which returns the five
                        helpers index.ts still calls.
src/tools/transport.ts  MCP transport surface — the tools/list, prompts/*, resources/*,
                        and capability wrappers (REQ-022b, REQ-023a, REQ-031a/REQ-032a,
                        REQ-137b, REQ-214c, REQ-389c, REQ-391a–REQ-391c, REQ-426a/REQ-426c,
                        REQ-568, REQ-570, REQ-580, REQ-581), moved from index.ts (split
                        stage 5) behind createTransportSurface(server, ports). Its
                        19-member `TransportPorts` object carries the index-local helpers
                        the wrappers read; the two measurement caches cross as a setter
                        and an invalidator, and the active Novel as an accessor. main()
                        keeps its install order and asks the surface for each step.
src/tools/ruleset-surface.ts
                        Ruleset-derived tool/resource surface — jsonSchemaToZod, the badge-scope
                        predicates (REQ-210c/REQ-210d, REQ-445), gatedRulesetTool (REQ-057–REQ-061,
                        REQ-389, REQ-558), and per-package tool/resource registration with lazy
                        hydration (REQ-379, REQ-389b/REQ-389c, REQ-430), moved from index.ts (split
                        stage 6) behind createRulesetSurface(server, ports). Its 14-member
                        `RulesetSurfacePorts` object carries the index-local helpers the bodies
                        read; the module owns the package resource maps and the `loadErrors` list
                        `spec_health` reports, and exports `visibleIndexEntry` for the `ruleset://`
                        resource.
src/tools/scene-character.ts
                        Scene, staging, playable characters, and NPCs — manage_scene,
                        manage_staging, manage_character, and manage_npc, moved from
                        index.ts (split stage 8 / L1) behind one register*Tool(register, ctx)
                        per tool at its original index.ts registration order. The shared
                        ToolContext carries the index-local helpers the bodies read; the
                        module owns the scene schemas (MANAGE_SCENE_SCHEMA,
                        MANAGE_SCENE_STAGING_PARAMS, MANAGE_SCENE_SCHEMA_ACTIONS) and
                        BEAT_VALUES.
src/tools/novel-archive.ts
                        Novel lifecycle, archive/checkpoints, local artifact registry, and
                        adventure tools — manage_adventure, manage_novel, manage_archive,
                        and manage_artifact, moved from index.ts (split stage 9 / L2) behind
                        one register*Tool(register, ctx) per tool at its original index.ts
                        registration order. The shared ToolContext carries the index-local
                        helpers; the module owns GENRE_CATALOG, MANAGE_NOVEL_SCHEMA, and
                        MANAGE_NOVEL_SCHEMA_ACTIONS.
src/tools/lore-codex.ts
                        Lore, corpus, story, note, and codex tools — manage_lore,
                        manage_corpus, manage_story, manage_note, and manage_codex, moved
                        from index.ts (split stage 10 / L3) behind one register*Tool(register,
                        ctx) per tool at its original index.ts registration order. The
                        shared ToolContext carries the index-local helpers; the module owns
                        MANAGE_LORE_SCHEMA, CORPUS_PARAMS, and MANAGE_LORE_SCHEMA_ACTIONS.
src/tools/combat-states.ts
                        Combat, condition, countdown, faction, vow, and relationship
                        registrations plus their state helpers, moved from index.ts (split
                        stage 11 / L4) behind registerCombatStatesTool(register, name), called
                        at each original registration site.
src/tools/diagnostics.ts
                        Diagnostics, context, resolution, and session registrations plus the
                        context handler, recap/verify/replay, and health/artifact helpers,
                        moved from index.ts (split stage 11 / L4) behind
                        registerDiagnosticsTool(register, name), called at each original
                        registration site.
src/core/server-helpers.ts
                        Shared non-tool helper pool (config readers, formatting, visibility,
                        briefing composition, surface/catalog measurement, generation and
                        adventure helpers), moved from index.ts (split stage 11 / L4). It
                        imports host state from core/host-state.ts and cross-module
                        helpers from core/shared-helpers.ts; entry state, toolCtx,
                        registration order, resources, prompts, and startup composition
                        stay in index.ts.
src/tools/ruleset-packages.ts
                        The `manage_ruleset` surface — search, install, remove, list, bind,
                        roll, reload, import_supplementary, and remove_supplementary — moved from
                        index.ts (split stage 7) behind
                        registerRulesetPackageTool(server, ctx, ports). The shared `toolCtx`
                        supplies seven of its names; the 12-member `RulesetPackagePorts`
                        object carries the rest, with `searchBudgetStats` crossing as a
                        setter because index.ts holds the binding `spec_health` spreads. The
                        module owns `extractSupplementaryWisdom` (REQ-372a); the startup
                        scan and eager hydration stay in index.ts.
src/index.ts            McpServer adapter: 37 action-discriminator tools, 6 host prompts (five model-composed) plus installed package prompts. Live resource and template counts are reported by `manage_diagnostics (action: health)` (`spec_health.resource_count`); do not pin them here.
                        Registers tools through the registry, then binds MCP. Knowledge-family
                        tools register from src/tools/knowledge.ts, the world-model CRUD
                        surface from src/tools/world-crud.ts, the world-model command
                        surface from src/tools/world-model.ts, the synthesis router
                        from src/tools/synthesis.ts, the MCP request-handler wrappers
                        from src/tools/transport.ts, the ruleset-derived tool/resource
                        surface from src/tools/ruleset-surface.ts, and the package-management
                        surface from src/tools/ruleset-packages.ts, the scene/character/NPC surface
                        from src/tools/scene-character.ts, and the novel/archive/artifact/
                        adventure surface from src/tools/novel-archive.ts, and the
                        lore/corpus/story/note/codex surface from src/tools/lore-codex.ts,
                        the combat/condition/countdown/faction/vow/relationship surface
                        from src/tools/combat-states.ts, and the diagnostics/context/
                        resolution/session surface from src/tools/diagnostics.ts; helpers
                        come from src/core/server-helpers.ts. index.ts is 2,853 lines after
                        the stage-11 split (L4 recomputed ceiling 2,967; target: no file
                        above 3,000).
                        Entry point for STDIO transport, guarded by
                        HOLONOVEL_NO_AUTOSTART. Badge gating via
                        requireGM()/requirePlayer()/requireNotObserver().
                        Exposes the in-process createEngine() façade. Error taxonomy.
        ↓
src/engine.ts           In-process façade entry: exports async createEngine(),
                        which sets HOLONOVEL_NO_AUTOSTART and only then loads
                        index.ts (importing this module has no side effects).
                        One engine per process; no transport.
src/library.ts          Package library entry: core and world namespaces plus
                        createEngine() for build-time and headless consumers.
                        Narrative-intent verbs (ask/tell/give/show/throw) and
                        vehicle-aboard state are resolved here (Novel + entity serve
                        as the surfaces for NPC resolution, item transfer, and
                        [vehicle-entry]/[vehicle-exit] story-journal moments).
```

## Tool Surface (37 tools — the REQ-429 recorded budget in DECISIONS.md)

- **Badges & Workflow:** set_badge, respond_decision, manage_history (action: undo/redo)
- **manage_character** (action: create/stage/import/sheet/set_active/personality/voice/signal/update/remove/roster_remove/roster_list) — player characters, roster, step-by-step [NEED_INPUT] workflow; with no Novel active, create writes a roster entry (profile-only unless `ruleset` is named)
- **manage_npc** (action: create/update/remove/list/get/import_card/export_card/import_cof) — GM NPC management, Character Card V3 import/export, and one-way COF import; with no Novel active, create writes a Codex entry of kind npc
- **manage_world** (action: list/get/create_room/update_room/remove_room/create_thing/update_thing/remove_thing/create_exit/remove_exit/convert/generate/time/advance_time) — world-model rooms, things, exits, and the Novel clock (REQ-484–REQ-495, REQ-663–REQ-666)
- **manage_causality** (action: causal_propose/causal_admit/causal_reject/causal_list/causal_state/causal_ingress) — objective causal state and transition ledger; split from `manage_world` (REQ-413/REQ-581)
- **run_command** (action: execute/resolve/suggest/visibility/audibility) — parser dispatch, spatial intent resolution, action suggestions, and read-only visibility/audibility queries
- **manage_combat** (action: init/advance/end/add_participant/remove_participant/damage/status) — GM combat lifecycle and damage resolution
- **manage_condition** (action: apply/remove/list) — mechanical/narrative conditions
- **manage_countdown** (action: set/advance/remove/list) — GM countdown timers
- **manage_faction** (action: create/update/remove/list) — GM factions and progress clocks
- **manage_vow** (action: set/milestone/resolve/forsake/list) — GM narrative vows
- **manage_relationship** (action: set/get) — directed entity relationships
- **manage_lore** (action: set/update/remove/toggle/group/suggest/list/get/export/import/set_secret/reveal/secret_list/knowledge) — Novel lore entries and secrets (REQ-496–REQ-503)
- **manage_corpus** (action: corpus_register/corpus_list/corpus_get/corpus_route/corpus_grant/corpus_deny/corpus_access/corpus_consume/corpus_acquisitions) — cold-reference corpus; split from `manage_lore` (REQ-413/REQ-581)
- **manage_story** (action: record/update/remove/list/promote) — story journal beats
- **manage_note** (action: set/remove/list/set_server/remove_server/list_server) — Novel-scoped and server notes
- **manage_codex** (action: set/list/get/capture/import/delete) — server-level, out-of-play reusable content library (Editor and Game Master badges; a Player badge mid-adventure is refused; reads are not badge-filtered)
- **manage_novel** (action: create/resume/switch/end/rename/description/list/info/genre/complete_session_zero/save_context/get_context/provenance) — save-file lifecycle (REQ-458/REQ-459) and creator-rights provenance (REQ-615)
- **manage_archive** (action: export/import/archive/unarchive/clone/branch/checkpoint_set/checkpoint_list/checkpoint_restore/checkpoint_remove) — archival and checkpoint surfaces; split from `manage_novel` (REQ-413/REQ-581)
- **manage_artifact** (action: list/install/remove/verify) — host-level artifact registry and offline exchange admission for Novel packs, adventure modules, ruleset packages, and codex packs (REQ-620/REQ-621)
- **manage_adventure** (action: generate/generate_encounter/load/list) — adventure scaffolds and encounters
- **manage_synthesis** (action: run/revert/list/activate/deactivate/toggle/toggle_action/player_add/player_remove/player_list/verify/record_ruling/revert_ruling/ruling_list) — Ruleset Wisdom, local citation verification, and the GM-only ruling ledger
- **manage_ruleset** (action: search/install/remove/list/bind/reload/import_supplementary/remove_supplementary) — ruleset lookup and package management, including live reload from disk (call `reload` after a rebuild or install and restart only when reload warns `restart_required`; see the Convert/Build command map); the table roll moved to `resolve_mechanic (action: roll)`
- **manage_scene** (action: set/directive/choices/oracle) — scene state and narrative framing
- **manage_staging** (action: presence/autonomy/cast/next_speaker) — scene presence, autonomy, and social-cast staging; split from `manage_scene` (REQ-413/REQ-581)
- **manage_context** (action: recap/verbosity/briefing_order/discover) — play-facing recap, verbosity, briefing order, and tool discovery

- **manage_diagnostics** (action: health/context_report/compress/compact/subscribe/category/event/history/verify/replay/visibility_check/visibility_audit) — diagnostics and maintenance, including the per-section context ledger (REQ-606–REQ-608), state-hash verification, and read-only replay inspection (REQ-601–REQ-605); the retired `manage_session` action aliases return `[NOT_FOUND]` naming this tool, and the retired `manage_session` tool name returns `[NOT_FOUND]` naming `manage_context` (REQ-413/REQ-581)

- **open_session** (novel?/badge?) — composite: resume, badge, recap (REQ-577);
  with no slug and no active Novel it resumes the only Novel on the server (the
  seeded starter on a fresh install) and refuses by slug when several exist
- **close_session** (no params) — composite: recap and save context (REQ-577)
- **take_turn** (intent/entity_id?) — composite: parser resolution, suggestions, and a turn handle (REQ-574/REQ-577)
- **manage_belief** (action: list/get/evidence/admit/retract/conflicts/reconcile/knowledge_query/perception_record/perception_list/perception_for_entity/perception_for_event/subjective_record/subjective_list/subjective_verify/subjective_disclose/subjective_recall) — per-entity evidence, reconciled belief stances, one-entity knowledge queries, the perception ledger, and the subjective-memory store with its disclosure axis, scored and budgeted recall, per-entity retention with consolidation, and divergence truth view (REQ-461–REQ-472, REQ-540–REQ-545, REQ-623–REQ-656)
- **manage_identity** (action: stage/accept/reject/list/snapshot/bootstrap) — Roster-tier character identity: staged candidates and accepted facets carrying psyche attributes (kind, self-awareness, false-but-held belief, valence, date bounds, owned contradictions), the versioned kernel with its tension list, and the briefing's who-they-are section; a Player read is projected (REQ-473–REQ-483, REQ-636–REQ-643)
- **manage_knowledge** (action: index_build/index_status/index_list/index_search/index_relations/graph_build/graph_status/graph_get/graph_nodes/graph_edges/graph_neighbors) — derived semantic index (REQ-504–REQ-509) and knowledge-graph projection (REQ-510–REQ-514); in-memory, advisory, read-only reads
- **manage_agent** (action: create/list/get/start/advance/complete/fail/cancel) — durable NPC/agent task and action lifecycle (REQ-522–REQ-530)
- **resolve_mechanic** (action: roll/fate_roll/fate_aspect/fate_point/fate_stress/ironsworn_momentum/ironsworn_move/ironsworn_progress/forged_action_roll/forged_stress/forged_downtime) — ruleset table rolls plus Fate, Ironsworn, and Forged in the Dark base capabilities; the retired `resolve_fate`, `resolve_ironsworn`, and `resolve_forged` tombstones return `[NOT_FOUND]` naming this tool (REQ-413/REQ-581)

**Resources (REQ-022b).** Every non-`ui://` `resources/read` returns
`text/markdown` with a `> **Source:** \`<uri>\`` header; a machine reader requests
the structured payload with `?format=json`, and `ui://` views stay
`text/html;profile=mcp-app` only for a client that negotiated the MCP Apps
extension.

**Prompts (REQ-023a, REQ-078a, REQ-138, REQ-389c, REQ-598).** The six host
prompts are registered at startup. Five of them (`intro`, `badge_briefing`,
`session_zero`, `novel_setup`, `run_workflow`) are assembled at invocation time
by `src/core/prompt-composition.ts` from the loaded package model's
`prompt_inputs` plus live state, with the ruleset-free body as the fallback;
`narrate` is state-composed. Installed package `prompts.json` entries are
registered at startup and after `manage_ruleset (action: install)`, and
deregistered after `manage_ruleset (action: remove)`. `spec_health.prompt_count`
and `prompt_health` include package prompts; collisions are reported under
`spec_health.package_prompts.errors`.

The `initialize` result also carries server `instructions` (REQ-577), the
handshake-level session path (`open_session` → `take_turn` → `close_session`).
Keep it to tool names and the first call: it is read by clients that never open
a prompt, and it is not a substitute for the tool descriptions.

**Tool annotations (REQ-450 / REQ-015).** Every host tool carries all four MCP
mutation-class hints (`readOnlyHint`, `destructiveHint`, `idempotentHint`,
`openWorldHint`) as explicit booleans, set in the `TOOL_ANNOTATIONS` map in
`src/index.ts`. All 37 tools are command/hybrid (`destructiveHint: true`);
`openWorldHint` is `false` everywhere (REQ-051 — no network). Registering a host
tool without a map entry throws at startup; ruleset-derived tools (REQ-379)
compute their hints from `schema.kind` in three classes: lookup/search/info are
read-only and idempotent; roll/table are read-only and non-idempotent; `create`
(REQ-042g) is mutating (`readOnlyHint: false`) because it writes the pending
workflow and, at drain, a roster entry (REQ-430). Adding a tool requires a corresponding
`TOOL_ANNOTATIONS` entry — T536 (in `scripts/test-security.ts`) enforces the
four-hint contract. The deterministic TDQS conformance report (hard gates,
dimension proxies, coherence, shadowing) is exposed as `spec_health.tdqs`
(REQ-552–REQ-555) and enforced statically by `scripts/tool-definitions-lint.ts`
and, for packages, by `scripts/check-ruleset-package.ts` (REQ-430).

## Running

```bash
cd holonovel && npm run start     # start server
npm run typecheck               # TypeScript type checking
```

Verification harnesses (`npm run test:*`) include the Holonovel Pattern Buffer
(`test:pattern-buffer`, §6.6 Holonovel Pattern Buffer sub-workflows I1–I18) and
the Ruleset-scope suite (`test:pattern-buffer-ruleset`, §6.6 sub-workflows
S1–S37 — in-tree scaffolding for ruleset builds; server-native ones execute;
mechanics-fidelity ones record `skipped — ruleset hash unchanged`; S10/S11 are
stubs merged into S4/S20; S27/S33 skip when synthesis is inactive; all
sub-workflow verdicts are summarized in the emitted
`ruleset-pattern-buffer-manifest.json`).

The Holosuite deterministic tiers (`scripts/holosuite.ts`) add protocol
conformance (`test:holosuite-conformance`), bounded model-based invariants
(`test:holosuite-invariants`), the bundled Torre Nosferatu Novel walkthrough
(`test:holosuite-novel`), adversarial input fuzzing
(`test:holosuite-adversarial`), and differential/replay determinism
(`test:holosuite-differential`); all five gate CI and pre-push. Evidence
integrity gates alongside them: per-REQ coverage is derived from assertion
events (declared-but-unasserted REQs fail), every finding predicate resolves
against the source tree, provenance pins `git_sha`/`spec_hash`, and
`--check-determinism` proves a repeat run matches. The pure evidence helpers
are self-tested by `test:holosuite-evidence`. The tiers also assert pacing
counts tool calls but not briefing renders, artifact source admission, shared
Novel integrity, recap bounds, provenance-absent warnings, and the Torre
prose/state-separation contract. The playtest harness is the Holosuite's
stochastic tier (Understudies, `plans/2026-10-02-holosuite`); its transcript
exercised surface is derived by `observedSurface()` on the shared playtest
library, used to compare live play against the deterministic coverage.

Tests live in `scripts/test-*.ts` and run as tsx harnesses via `npm run test:all`.
There are no conventional `*.test.ts` files or a `test/` directory, so registry
crawlers that detect tests by filename will report none — this is expected.

## Measured defaults

A cost, latency, recall, token, or quality-default change records before/after
figures and the rejected alternative in `holonovel/DECISIONS.md` and
`CHANGELOG.md`.

## Session-log audit

`holonovel/scripts/audit-session-logs.ts` is a local, read-only audit of the
opencode session database (`--db` default `~/.local/share/opencode/opencode.db`)
that reports only fixed summary fields and never copies raw arguments, output,
prompts, paths, or URLs. It is advisory and never runs against the live database
in CI; only `scripts/test-session-audit.ts` is gated and uses a temporary
fixture database.

## Boot

```bash
npm install
npm run start
```

`npm install` runs the package's `prepare` hook (`scripts/embed-spec.mjs`), which
emits the generated `holonovel/holonovel.md` from the repository's assembled
`holonovel.md`. That copy is not tracked; `npm run assemble` writes it in the
workspace and the deploy step restores it after a pull.

## Packaging

`npm pack` / `npm publish` run `prepack` (`clean` → `build` → `prepare-package`),
then `prepare`, so the assembled `holonovel.md` (REQ-105) is compared by
`prepare-package` and re-emitted byte-identically by `scripts/embed-spec.mjs`.
There is no `postpack`. The tarball ships `dist/`, `src/`, `bin/`, the starter
Novel, the spec copy, `tool-surface-registry.json`, and
`tool-disambiguation.json`, and excludes build-only inputs (REQ-614); the spec
copy ships because `package.json` lists it in `files`, which takes precedence
over the `.gitignore` entry. `test:package-smoke` packs the artifact, installs it
in isolation, and drives an MCP handshake; it runs in CI and the publish `verify`
job, not in `test:all` (it needs a registry install). Node 22+ is required.

## State Model

`<DATA_DIR>` defaults to the per-OS user-data location (REQ-613):
`~/.local/share/holonovel`, `~/Library/Application Support/holonovel`, or
`%LOCALAPPDATA%\holonovel`. `TTRPG_DATA_DIR` overrides it; an existing
`.holonovel-state/` beside the server is preserved.

- **Roster:** Persistent character store at `.holonovel-state/roster.json`. Staged via `manage_character (action: stage)` / `manage_character (action: create, stage_to_roster=true)`; imported into a novel via `manage_character (action: import)`. Entries carry name, personality, voice examples, inventory, and optional ruleset-derived `stats`.
- **Novels:** Named persistent save files at `.holonovel-state/novels/<slug>.json`. Atomic saves. End moves to `.trash/`. A save whose `novel_format_version` is newer than the host loads with `[format-future]` and is read-only: mutating calls, autosave, startup migration, and backup creation are refused with `[ERROR] [STATE_CONFLICT]` naming the save path and its sibling backups; read-only tools and resources keep working and bytes stay untouched.
- **Artifacts:** installed exchange artifacts live in `<DATA_DIR>/novels/`, `<DATA_DIR>/adventures/`, `<DATA_DIR>/rulesets/`, and `<DATA_DIR>/codex/` (one JSON pack per slug); the registry is scan-derived (REQ-620).
- **Bundled starter Novel:** on a fresh data directory the server seeds a ruleset-free tutorial Novel, `torre-nosferatu`, from the packaged `content/torre-nosferatu.json` before hydration (REQ-565). Seeded once — tombstone at `.holonovel-state/starter-seeded.json`; opt out with `TTRPG_STARTER_NOVEL=off`. The artifact is emitted from `content/torre-nosferatu.source.json` by `npm run build:starter-novel` and freshness-gated by `check-starter-freshness` (REQ-566). An older or differently shaped Torre save is warned about by `scripts/update.ts` and left untouched, with a checkpoint offer (REQ-424, REQ-556).
- **World Model:** Rooms, things, exits persisted within the Novel's JSON. Indexed at runtime as Maps.
- **Adventure modules and index:** `adventures/*.md` is the build input; `adventures/index.json` and the `adventure-index` table in `DECISIONS.md` are emitted by `npm run build:adventure-index` and freshness-gated by `check-adventure-index` (REQ-170, REQ-171, REQ-172, REQ-247c). The server reads each directory's index for `spec_health.indexed_adventures` and compares hashes at startup for `[adventure-drift]`.
- **World-model provider document:** `narrative_world_model/world/world-model-provider.md` is generated from `world-model-provider.template.md` plus the schema constants in `src/world/model.ts` (`WORLD_MODEL_KINDS`, `WORLD_MODEL_PROPERTIES`, `BASE_PARSER_COMMANDS`). Regenerate with `npm run build:world-provider`; `check-world-provider` gates freshness, and `test:world-provider` gates the `world://kinds` payload.
- **Snapshots:** Per-mutation snapshots per badge stack (`manage_history` action: undo/redo).
- **Audit:** Append-only chained log embedded in novel state.

## Troubleshooting

Operator-facing recovery for the four failure classes REQ-153 names. Each entry gives the symptom,
the recovery step, and the command that exercises the failure mode.

### Config mismatch

Symptom: the client launches the server but `tools/list` fails, or an `mcpServers` entry points at
a stale binary. Recovery: compare the `mcpServers` block in `README.md` with the client config and
reinstall from the current package. Verify with `npm run test:all`.

### Corrupted state file

Symptom: `[STATE_CONFLICT]` on launch or resume because a Novel JSON file is truncated. Recovery:
restore `.holonovel-state/novels/<slug>.json` from its `.bak` sibling; the atomic-save rotation
keeps one backup per write. Verify with `npx tsx holonovel/scripts/test-persistence.ts`.

### Badge confusion

Symptom: a Player session sees GM-only fields, or `set_badge` refuses a known badge. Recovery: call
`set_badge` with `player`, `gm`, or none explicitly and re-read the briefing; a missing badge
inherits the connection default. Verify with `npx tsx holonovel/scripts/test-briefing.ts`.

### Missing environment variables

Symptom: the server starts with defaults that ignore the intended data directory or seed. Recovery:
set `TTRPG_DATA_DIR` and `TTRPG_SEED` in the client `env` block; the `TTRPG_` prefix is the full
configuration surface. Verify with `npx tsx holonovel/scripts/test-data-dir.ts`.

## Two-Repo Workflow (commit canonical source first)

This server ships in one repo but runs in two locations:

- **Workspace** `/home/fluke/Holonovel/holonovel/` — the canonical source of
  truth. This is where you edit and **commit**.
- **Deployed** `/home/fluke/Holonovel-deployed/holonovel/` — the running
  instance. It is updated by a deployment job that runs
  `git pull --ff-only origin main`, which **discards any uncommitted working
  tree edits** and resets the tree to `origin/main`. Runtime data
  (`.holonovel-state/`, novels, rulesets, roster) is preserved by REQ-396,
  but source edits are not. Because the generated `holonovel/holonovel.md` is
  untracked, the deploy step restores it from the pulled repository root after a
  spec-only pull; a deploy that cannot restore it fails instead of serving a
  build with no embedded specification.

**Standing rules:**

1. Never begin coding against the deployed copy. Edit and test against the
   workspace source; commit there.
2. If you must edit the deployed copy (e.g. to inspect runtime state or
   install a ruleset package), be aware that source-level edits there will be
   wiped on the next deploy pull. Re-do any source change in the workspace
   and commit it.
3. After committing in the workspace, the deployment pipeline (push-pipeline)
   propagates the change to the deployed instance. Do not hand-copy source
   files between the two repos.
4. Ruleset packages (e.g. `dnd5e`) live only in the deployed instance's
   install directory — keep them out of the workspace git tree (REQ-395a).

### Convert/Build command map

Canonical commands for adding, converting, rebuilding, and checking rulesets.
Run repository scripts from the workspace source repository
(`/home/fluke/Holonovel` root), never from the deployed copy
(`/home/fluke/Holonovel-deployed/holonovel`); installed packages and runtime
data live in the deployed data directory. Root scripts run as
`npm run <script>` from the repository root; holonovel-only harnesses run as
`npm --prefix holonovel run <script>`.

| Command | Purpose | Where it runs |
|---|---|---|
| `npm run convert-source probe` / `annotate` / `fidelity` | Probe a PDF, write annotated Markdown, and emit the Appendix G.5 conversion record | Source repository root (root script) |
| `npm run convert-source combine -- --out <combined.md> <label>=<md>...` | Combine annotated books with label-prefixed anchors and links | Source repository root (root script) |
| `npm run convert-source fetch -- <url> --out <dir>` | Download a web snapshot, annotated Markdown, and handoff records | Source repository root (root script) |
| `npm run convert-source web-fidelity -- <snapshot> --converted <md> --out <json>` | Emit report-only HTML fidelity metrics | Source repository root (root script) |
| `docs/ruleset-evaluation.md` + `docs/ruleset-evaluation-template.json` | Blind/holdout evaluation protocol and synthetic question-bank template | Repository docs (reference) |
| `npx tsx holonovel/scripts/check-conversion-evidence.ts --strict --record <record.json>` | Verify structured conversion evidence | Source repository root |
| `npm run build-ruleset <slug>=<path>` | Intake a source, web URL/snapshot, or durable-parts directory, emit, gate, install, and record the recipe | Source repository root (root script) |
| `npm run ruleset:check -- <package-dir> [--source <source.md>] [--record <record.json>]` | Run the combined package gate before handoff, with source-anchor and conversion-evidence checks | Source repository root (root script) |
| `npm run update-rulesets` | Print the per-package compatibility report | Source repository root (root script) |
| `npm run update -- --packages-only` | Reconcile stale packages and user data | Source repository root (root script) |
| `manage_ruleset (action: reload)` | Refresh changed package content in the running host | Running host (MCP tool) |
| `npm --prefix holonovel run test:all` | Run the server harness suite | Source repository root (workspace script) |

**Reload before restart.** After a package is rebuilt or installed, call
`manage_ruleset (action: reload)` in the running host. Reload refreshes changed
package content and adds or hides slugs live; restart only when reload warns
`restart_required` because a tool schema digest changed. Appendix V.1, V.2, and
V.7 carry the full runbook command maps.

## Retiring a server (data preservation)

When a server generation is retired, its `.holonovel-state/` data is user
campaigns, not build output. **Retire by migrate-or-trash, never hard-delete:**

1. Consolidate first — run
   `npx tsx scripts/consolidate-novels.ts --data-dir <canonical> --scan-dir <legacy>/novels`
   and import any Novels not already present in the canonical dir.
2. Move the legacy state dir to the OS Trash rather than `rm -rf`, so the
   Novels remain recoverable if step 1 missed something.
3. Prune bounded runtime junk (crash snapshots, old ruleset backups) with
   `npx tsx scripts/retention-prune.ts --data-dir <canonical> --prune`.

This is the process that would have preserved the `mothership-holonovel`
campaign "Another Bug Hunt"; its state dir was hard-deleted on retirement and
the save file had to be reconstructed from the session transcript.
