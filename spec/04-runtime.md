## 7. Runtime Conventions

### 7.1 Anchors

Anchors are derived from heading text per REQ-194. They serve as cross-reference
identifiers for ruleset content in the following surfaces:

| Surface | Format | Source |
|---|---|---|
| Source quoting | `<file>#<anchor>` | REQ-060, REQ-061 |
| Guidance resource URIs | `guidance://<badge>/<anchor>` | REQ-022 |
| Adventure resource URIs | `adventure://<slug>/<anchor>` | REQ-079 |

**Derivation.** An anchor is derived from heading text deterministically: lowercase
the text, strip punctuation and symbol characters, replace whitespace and
hyphen-equivalent runs with single hyphens, and collapse consecutive hyphens;
non-ASCII word characters (CJK and similar) are preserved. Explicit IDs (`{#id}`)
take precedence over the derived anchor. Role-scoping markers — the ruleset's
adjudicator/player terms in asterisk or underscore emphasis, such as `*Keeper only*`
or `_GM only_` — are stripped before derivation. An underscore inside an identifier
token (`set_active_state`) is not a marker. Duplicate derived anchors within a
source file append `-1`, `-2`, and so on; duplicate explicit IDs across files are an
authoring defect. Re-indexing the same source reproduces identical anchors (REQ-194).

### 7.1a Slugs (filename-safe identifiers)

Slugs share REQ-194's core derivation algorithm (lowercase, strip punctuation,
hyphenate) and additionally implement REQ-659:

- SHALL avoid Windows reserved names (CON, PRN, AUX, NUL, COM1–COM9, LPT1–LPT9).
  Collisions with reserved names resolve by appending `-1`.
- SHALL NOT result in full Novel state paths exceeding 240 characters. The server
  SHALL prepend a short hash of the derived slug when the slug alone would produce
  a longer path.
- Leading and trailing hyphens are stripped.

### 7.2 Entity IDs

Entity IDs use a deterministically generated counter with a ruleset-specific prefix:
`<prefix>_<NN>`. The prefix is derived from the entity type's canonical name in the
ruleset (e.g., `delver`, `character`). Roster IDs are `roster://<id>`; Novel entity IDs
are `entity://<id>`. Both are stable across sessions.

### 7.3 Output contracts

| Contract | Format | Source |
|----------|--------|--------|
| Status prefix | `[OK]`, `[NEED_INPUT]`, `[PARTIAL]`, `[ERROR]`, `[WARNING]` | REQ-001 |
| Roll result | Dice notation, individual faces, modifiers (source + signed contribution), total, prose outcome, result band | REQ-003 |
| Lookup result | Full entry + `---`-separated source block with `<file>#<anchor>` | REQ-060, REQ-061 |
| Error | `[ERROR] [<CATEGORY>] <explanation>` + `Corrective action: <action>` | REQ-002 |
| Macro | `{{<path>}}` → live state value; nonexistent → literal; no expansion in audit log | REQ-085 |
| Structured result | Machine-readable result mirroring the text envelope, conforming to the tool's declared output schema | REQ-548a, REQ-548b |
| Structured error | Machine-readable category, corrective action, and badge-visible valid values | REQ-548c |

Bracket tags and markers (`[tag]`) are lowercase with hyphen word separators
(e.g., `[session-boundary]`, `[pending-fire]`). Uppercase is reserved for the
five status prefixes and the eight error categories in this table.

Roll output example:

```
[OK] Total: <N> — <outcome>
Dice: <NdS = [faces]>
Modifiers: <stat> <+/-> <value>[, …]
Outcome: <prose result>
```

Error output example:

```
[ERROR] [<CATEGORY>] <explanation>
Corrective action: <action>
```

### 7.3a Narrative Freshness

The Holonovel architecture enforces a structural separation between narrative prose and
canonical state. This principle — the engine owns the truth; the AI renders the moment —
prevents the copy-of-a-copy degeneration that affects transcript-only AI roleplaying
systems:

- **AI narrative output is archived, not re-injected.** The AI narrator's prose is
  preserved in the audit log (REQ-040) and story journal (REQ-246), but SHALL NOT be
  re-injected into future context windows as raw text. What enters the LLM's context is
  the structured state delta — entity conditions, NPC dispositions, faction clock
  positions, campaign memory facts — not the previous turn's narrative paragraph.

- **Narrative voice profiles are standing directives.** WHEN a narrative voice profile is
  active (Ruleset Wisdom per REQ-225, or set by the GM via REQ-081), THE profile's
  description SHALL be injected as a system-level directive in every context window, not
  merged into the conversational transcript where it can be diluted by chat history.

- **Scene-type anchoring.** WHEN a scene is tagged `combat`, `social`, `exploration`, or
  `neutral` (REQ-087), THE AI narrator SHALL receive a corresponding tone directive that
  persists for the scene's duration. This directive is a system-level instruction, not
  conversational context.

- **Anti-slop precedence.** The anti-slop catalogue (REQ-070, Appendix J) SHALL be
  weighted above conversational context in the AI's priority stack, ensuring forbidden
  narrative patterns are suppressed even in long-running sessions.

These conventions are builder-level implementation constraints, not runtime-enforced tool
behavior. Builders SHALL document how their prompt construction satisfies each clause in
DECISIONS.md.

### 7.4 Tool-surface conventions

| Convention | Rule | Source |
|-----------|------|--------|
| Naming | `snake_case`, ruleset terminology, one verb per category — every tool in a related operation set shares the same verb prefix (e.g., all dice-resolution tools use `roll_`, all state-setting tools use `set_`). When the ruleset uses an abbreviated term (e.g., "save" for "saving throw"), the tool name SHALL use the ruleset's most common form of that term. Display titles are human-readable expansions. | REQ-020, REQ-024 |
| Verbs | One verb per operation class: `create_` for entity creation, `set_` for state upsert, `update_` for partial mutation, `add_`/`remove_` for collection membership, `list_`/`get_` for reads. Deletion uses `remove_` exclusively — never `delete_`. | REQ-020 |
| Parameterization | Named sets share one parameterized tool | REQ-021, REQ-110 |
| Prompt naming | Prompt names are immutable contracts; style (bare-noun vs verb) is not enforced. Narrative prompts (`intro`, `session_zero`, `novel_setup`) are plain-English per Standing Rule 10; operational prompts (`badge_briefing`, `narrate`, `run_workflow`) follow their own REQ contracts. | REQ-020, Standing Rule 10 |
| Annotations | read-only/state-reading→`idempotentHint`, command→`destructiveHint`, generation/hybrid→both | REQ-015 |

**Inference boundary.** Agent and NPC cognition is resolved in-process; the server performs no outbound model inference at runtime (Standing Rule 3). Donated or external inference is out of scope: where a task or suggestion needs model reasoning, the connected client LLM supplies it and the server records only the durable outcome. (REQ-522)

### 7.5 Decisions and workflows

Character creation and advancement use sequential decision queues (REQ-042, REQ-056,
REQ-104). Each decision presents a `[NEED_INPUT]` with a question, kebab-cased option
list (≤25 entries from the ruleset index, "cancel" always last). The `decision` value
passed to `respond_decision` is the exact question text. `respond_decision` drains one decision; `cancel`
restores the pre-workflow snapshot. Pending workflows block `manage_history (action: undo)`, `manage_history (action: redo)`, and badge
switching. See §6.3 and REQ-399 for the creation data contract; REQ-104, REQ-151, REQ-152, and REQ-181 for the creation workflow.

### 7.6 Configuration surface

Boolean switches accept `true`, `on`, `yes`, or `1` to enable and `false`, `off`,
`no`, or `0` to disable. An absent or empty variable keeps the documented
default; an unrecognized value keeps that default and is reported once on stderr.

| Environment variable | Required | Meaning                                            |
| -------------------- | -------- | -------------------------------------------------- |
| `TTRPG_BADGE`      | No       | Default active badge on startup (default `none`; one of `player`, `game_master`, `observer`, `none`). `none` is the Editor badge — full access, default on Novel creation and resume. |
| `TTRPG_LANGUAGE` | No | Output language for narrative and prompt prose (default `en-US`; BCP 47 tag; an invalid tag falls back to `en-US` with one warning). Built-in tool text, parser keywords, and diagnostics remain English. Presentation — non-behavioral. |
| `TTRPG_AI_ROLE`   | No       | AI narrative role — `counterpart` (default, opposite of active badge), `game_master`, or `player`. Determines orientation content in `badge_briefing` per REQ-304. Read at startup, applies to all connections. |
| `TTRPG_AUTONOMY`   | No       | Launch-time seed for new-Novel autonomy slider defaults, comma-separated `level,confirmation,safety,creativity` (e.g. `mechanical_prompt,prompt,safe,standard`). Read at startup; overridable per-Novel via `manage_staging (action: autonomy)` (REQ-306). The four slider defaults are `mechanical_prompt`, `prompt`, `safe`, `standard` when absent. Behavioral — couples per P45. |
| `TTRPG_GUIDANCE_PROFILE` | No | Runtime guidance and presentation posture — `full` (default) or `lean`. `lean` prioritizes orientation scaffolding, terse enumeration defaults, and summary-first catalogs for constrained narrators (REQ-388, REQ-412a). Behavioral — couples per P58. |
| `TTRPG_SURFACE_PROFILE` | No | Catalog projection profile — `full` (default, complete detailed surface), `standard` (complete surface with output-schema presence markers, no group switch), or `small` (active-group entry tools plus globals, one-line summary). Orientation and verbosity remain governed by `TTRPG_GUIDANCE_PROFILE` (REQ-570, REQ-580). Behavioral — couples per P60. |
| `TTRPG_NOVEL`       | No¹      | Default slug of the Novel to activate on startup. Multiple Novels may coexist on disk; this variable selects the initial active Novel for the first connection. If absent, the server starts with no Novel active.      |
| `TTRPG_STARTER_NOVEL` | No | Bundled starter Novel slug seeded once on a fresh install (REQ-565). Defaults to `torre-nosferatu`; set to `off` to disable seeding. |
| `TTRPG_SEED`         | No       | String seed for the deterministic PRNG (default `0`) |
| `TTRPG_SESSION_ID`   | No       | Optional label for grouping audit log entries by play session |
| `TTRPG_DATA_DIR`     | No       | State directory holding all user data (Novels, roster, the codex library (`codex.json`) and installed codex packs (`codex/`), server notes, world-model data) and the ruleset install directory (`<DATA_DIR>/rulesets/`). Default resolves to the per-operating-system user-data location (`$XDG_DATA_HOME/holonovel` or `~/.local/share/holonovel`, `~/Library/Application Support/holonovel`, `%LOCALAPPDATA%\holonovel`); an existing legacy `<install>/.holonovel-state` is honored but never newly created. `TTRPG_RULESET_DIRS` may relocate the install directory. (REQ-613, REQ-396, REQ-397) |
| `TTRPG_PORT`         | No       | Optional inbound MCP transport port (HTTP); the server makes no outbound requests (REQ-051)                                  |
| `TTRPG_MAX_NPCS`     | No       | Maximum NPCs per Novel (default 500)          |
| `TTRPG_TOOLS_LIST_MAX_BYTES` | No | Byte cap above which `tools/list` returns a page with `nextCursor` (default 262144; REQ-391c). Presentation only — it changes response shape, not game state. |
| `TTRPG_PACKAGE_TOOL_BUDGET` | No | Estimated-token ceiling for a ruleset package's aggregate declared tools (default 4000). The host flags an over-budget package and `check-ruleset-package` refuses it (REQ-430). |
| `TTRPG_MAX_LORE_ENTRIES` | No   | Maximum lore entries per Novel (default 500)  |
| `TTRPG_SCENE_HISTORY_MAX` | No | Maximum scene entries returned by `scene://history` (default 50). The cap applies at read time; excess entries are reported as a suppressed count with a `[truncated]` marker, and the audit log keeps the full record (REQ-076b2). Presentation — non-behavioral; it bounds a read surface, not story state. |
| `TTRPG_MAX_SNAPSHOT_DEPTH` | No | Maximum undo stack depth (default 10; minimum 10 per REQ-041) |
| `TTRPG_SYNTHESIS_STALE_DAYS` | No   | Days before inactive synthesis items are flagged stale (default 90) |
| `TTRPG_ADVENTURE`   | No       | Comma-separated paths to adventure Markdown files    |
| `TTRPG_RULESETS`    | No       | Comma-separated list of ruleset slugs the host hydrates eagerly at startup (opting out of lazy hydration per REQ-390). When set, the server SHALL validate that every slug in this list matches an installed package. When absent, all packages hydrate lazily on first activation of a Novel bound to their slug. |
| `TTRPG_RULESET_DIRS` | No      | Path to the ruleset install directory when it differs from `<TTRPG_DATA_DIR>/rulesets/`. The host scans this directory at startup and validates installed packages there (REQ-389, REQ-390). |
| `TTRPG_MAX_ENTITIES` | No      | Maximum playable entities per Novel (default 50) |
| `TTRPG_MAX_ROSTER_ENTITIES` | No | Maximum roster baselines per server (default 100) |
| `TTRPG_MAX_COUNTDOWNS` | No      | Maximum countdowns per Novel (default 100) |
| `TTRPG_MAX_SYNTHESIS_ITEMS` | No | Maximum synthesis items per module (default 15) |
| `TTRPG_MAX_STORY_ENTRIES` | No | Maximum story journal entries per Novel (default 1000) |
| `TTRPG_MAX_RULING_ENTRIES` | No | Maximum ruling-ledger entries per Novel before oldest non-reverted eviction (default 500; 0 = unlimited; REQ-589) |
| `TTRPG_MEMORY_RECENT_EVENTS` | No | Recent-window tier size in event-log entries (default 10; 0 = unlimited). Behavioral (mechanical) — couples per P16 (REQ-590). |
| `TTRPG_MEMORY_ARC_SESSIONS` | No | Sessions grouped per arc summary (default 5; REQ-590). Behavioral (mechanical) — couples per P16. |
| `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS` | No | Campaign-bible fact cap (default 40; 0 = unlimited; REQ-590). Distinct from `TTRPG_CAMPAIGN_MEMORY_MAX_FACTS`, which bounds briefing injection. Behavioral (mechanical) — couples per P16. |
| `TTRPG_MAX_CHECKPOINTS` | No | Maximum checkpoints per Novel before oldest is discarded (default 25; 0 = unlimited; REQ-241b) |
| `TTRPG_WORLD_GEN_MAX_ROOMS` | No | Maximum rooms produced by `manage_world (action: generate)` in one call (default 20; REQ-431c) |
| `TTRPG_MAX_VOICE_CORRECTIONS_PER_SESSION` | No | Maximum `manage_character (action: signal)` voice corrections accepted per session (default 3) |
| `TTRPG_MAX_BRIEFING_TOKENS` | No | Maximum token budget for `badge_briefing` output (default 16000). The legacy `TTRPG_PROMPT_BUDGET` is honored as a fallback. Presentation. |
| `TTRPG_NARRATOR_VISIBILITY` | No | Draft visibility scan mode — `advisory` (default, redact matched GM-only disclosure) or `strict` (refuse with `[RULE_VIOLATION]`); an unknown value falls back to `advisory` with a startup warning (REQ-599b). Presentation — non-behavioral; it gates narration output admission, not story state. |
| `TTRPG_SEARCH_MAX_TOKENS` | No | Maximum context returned by one `manage_ruleset (action: search)` call (default 20000); excess results are suppressed and counted (REQ-588). Presentation — non-behavioral; it bounds output volume, not story state. |
| `TTRPG_DESCRIPTION_BUDGET` | No | Byte budget applied to a ruleset-derived tool description at load (default 1000, matching the REQ-024c recorded budget); a description over budget is flagged in `spec_health` (REQ-430). |
| `TTRPG_AUDIT_RETENTION_SESSIONS` | No | Number of recent sessions before `manage_diagnostics (action: compact)` archives older entries (default 3) |
| `TTRPG_NOVEL_RETENTION_DAYS` | No | Days before an inactive Novel is flagged for archive (default 0; disabled) |
| `TTRPG_NOVEL_COMPRESS` | No | `true` to gzip the serialized Novel JSON on disk (default false; REQ-092) |
| `TTRPG_NOVEL_BACKUP_COUNT` | No | Rotating backup retention count (default 1; minimum 1) |
| `TTRPG_EXPORT_EMBED_ADVENTURES` | No | Embed adventure modules in `manage_archive (action: export)` output (default `false`; REQ-096h) |
| `TTRPG_EXPORT_SIGNING_KEY` | No | Local HMAC-SHA256 key used to sign the export `integrity` envelope; absent means hash-only bundles (REQ-096j). Storage. |
| `TTRPG_ARTIFACT_VERIFY_KEY` | No | Local HMAC-SHA256 key used to verify a ruleset package manifest signature (REQ-446) and an adventure module provenance signature (REQ-617). Symmetric: the holder can also sign. Absent means a declared signature warns `[signature-unverified]` and loads. Storage — non-behavioral; it gates artifact admission, not story state. |
| `TTRPG_ARTIFACT_INBOX` | No | Directory from which `manage_artifact (action: install)` admits Novel packs, adventure modules, ruleset packages, and codex packs; defaults to `<TTRPG_DATA_DIR>/inbox/`. Reads and writes stay within it and the kind directory (REQ-052, REQ-621). Storage — non-behavioral. |
| `TTRPG_AUDIT_MAX_ENTRIES` | No | Maximum audit-log entries retained per Novel before appends are refused with `[ERROR] [STATE_CONFLICT]` (default 0; 0 = unlimited; REQ-447). Storage. |
| `TTRPG_ADVENTURE_DIR` | No | Directory scanned for adventure Markdown modules; defaults to the build's `adventures/` directory. Installed modules in `<TTRPG_DATA_DIR>/adventures/` are scanned alongside it (REQ-079, REQ-132, REQ-620). Storage. |
| `TTRPG_OUTPUT_LIMIT` | No | Maximum tool-output length in characters before truncation with an `output://` pointer (default 32000; REQ-004). Presentation. |
| `TTRPG_OUTPUT_SESSION_LIMIT` | No | Maximum truncated full-output payloads retained per session (default 20; REQ-004). Presentation. |
| `TTRPG_MAX_LORE_TOKENS` | No | Maximum lore tokens recalled into a prompt (REQ-083). Presentation. |
| `TTRPG_AUTONOMY_MUTATION_CEILING` | No | Per-turn ceiling on AI-initiated mutations when autonomy is `full`/`auto` (default 0; 0 = unlimited; REQ-449). Storage. |
| `TTRPG_SPEC_REPO_URL` | No | Spec repository URL surfaced in `spec_health` and the `intro` prompt (default `https://git.gay/flukeatzerocool/Holonovel`; REQ-106). Informational. |
| `TTRPG_STORY_JOURNAL_DISPLAY` | No | Story journal surface detail level, `summary` or `full` (default `summary`). Presentation. |
| `TTRPG_CONFIDENCE_FLOOR` | No | Minimum per-item extraction confidence that does not block import (supplementary rulesets; default 70%). Distinct from the aggregate Standard-tier gate (≥80% per REQ-100/H10): the floor governs item admission, the gate governs overall build confidence. |
| `TTRPG_WORLD_PROMINENCE` | No | World-model prominence tier — `secondary`, `visible`, or `prominent` (REQ-309). Build-time. |
| `TTRPG_PACING_WINDOW` | No | Scene-transition count before a pacing signal fires (default 21; REQ-336). Behavioral — couples per P43/P44. |
| `TTRPG_CLIMAX_ACCELERATION` | No | Extra countdown ticks applied on `climax` beats (default 2). Behavioral (mechanical) — couples per P1. |
| `TTRPG_FACTION_AUTONOMY_INTERVAL` | No | Scene-transition interval between faction autonomous ticks (default 0 = disabled; REQ-338). Behavioral (mechanical) — couples per P4. |
| `TTRPG_NPC_AUTONOMY` | No | `on`/`true` enables autonomous NPC goal pursuit (default false; REQ-339). Behavioral — couples per P45. |
| `TTRPG_NPC_MIND` | No | `on`/`true` enables the NPC-mind `auto-apply` option on goal-pursuit suggestions (default false; REQ-339d, REQ-075f). Behavioral — couples per P45. |
| `TTRPG_NPC_PROACTIVE_BOUNDARY` | No | `on`/`true` enables session-boundary NPC goal-pursuit suggestions only when `TTRPG_NPC_AUTONOMY=on` (default false; REQ-339e). Behavioral (mechanical) — couples per P30. |
| `TTRPG_NPC_URGENCY_THRESHOLD` | No | Goal-text length in characters at or above which an NPC's goal counts as "urgent" and suggests countdown advancement (default 40; REQ-369). Behavioral (mechanical) — couples per P4. |
| `TTRPG_VOW_SUGGESTION_GOAL_MIN_CHARS` | No | Minimum goal-text length in characters before a goal-carrying NPC produces a vow-creation suggestion (default 20; REQ-361). Behavioral (mechanical) — couples per P20. |
| `TTRPG_MAX_AVAILABLE_ACTIONS` | No | Maximum actions rendered in the proactive `available_actions` briefing section (default 8; REQ-084a2). Behavioral — couples per P58. |
| `TTRPG_STORY_BEAT_WINDOW` | No | Number of most-recent completed story beats retained in the `story_beats` sequence (default 10; REQ-337b). Behavioral — couples per P55. |
| `TTRPG_CAMPAIGN_MEMORY_MAX_FACTS` | No | Maximum campaign-memory facts injected into `badge_briefing` (default 10; REQ-310b). Distinct from `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS`, which bounds the campaign tier. Behavioral — couples per P56. |
| `TTRPG_NOVEL_PREVIEW_CHARS` | No | Character budget for the Novel-library name/preview in the `intro` prompt (default 120; REQ-063b). Presentation. |
| `TTRPG_WORLD_REACTIVITY` | No | `true` enables World in Motion reactivity (default true; REQ-233a). Behavioral — couples per P46. |
| `TTRPG_NARRATION_VALIDATION` | No | `on`/`off` pre-narration validation gate (default false; REQ-312). Behavioral — couples per P59. |
| `TTRPG_STATE_GATE` | No | `off` (default), `warn`, or `block` — state-drift enforcement (REQ-403). Behavioral — couples per P59. |
| `TTRPG_AUTO_RECORD` | No | `true` (default) enables auto-`moment` story journal entries on scene transitions and combat rounds (REQ-405). Behavioral — couples per P57. |
| `TTRPG_AUTO_MIGRATE` | No | `off` disables the startup reconciliation of persisted artifacts written under a prior data format; detection and the `[data-stale]` advisory remain (default true; REQ-651). Storage. |
| `TTRPG_SYNTHESIS_AUTO_TRIGGER` | No | `off` (default), `on_session_start`, or `on_scene_change`. Behavioral — couples per P47. |
| `TTRPG_WORKFLOW_STALENESS_CONNECTIONS` | No | Connection count before a pending workflow auto-cancels (default 5; 0 disables) |
| `TTRPG_EVENT_LOG_MAX_ENTRIES` | No | Maximum event-log entries retained per Novel before oldest-first eviction (default 50000; 0 = unlimited). Storage. |
| `TTRPG_BELIEF_RECONCILIATION` | No | `true` (default) enables per-entity belief reconciliation from admitted evidence (REQ-465). Behavioral (mechanical) — couples per P54. |
| `TTRPG_BELIEF_ACCEPT_THRESHOLD` | No | Minimum support weight before a belief stance is accepted (default 0.60; REQ-465). Behavioral (mechanical) — couples per P54. |
| `TTRPG_BELIEF_DECISION_MARGIN` | No | Minimum support lead over the opposing side before a stance is accepted (default 0.15; REQ-465). Behavioral (mechanical) — couples per P54. |
| `TTRPG_BELIEF_MAX_ATOMS_PER_ENTITY` | No | Maximum belief questions retained per entity before oldest-first eviction (default 0; 0 = unlimited). Storage. |
| `TTRPG_IDENTITY_AUTO_ACCEPT_AUTHORED` | No | `true` (default) accepts authored character-card identity fields as facets on bootstrap; `false` stages them as pending candidates (REQ-479). Build-time. |
| `TTRPG_IDENTITY_MAX_CANDIDATES` | No | Maximum identity candidates retained per character before oldest-first eviction (default 0; 0 = unlimited). Storage. |
| `TTRPG_CAUSAL_VALIDATION` | No | `true` (default) validates objective-state transitions before admission (REQ-485). Behavioral (mechanical) — couples per P13. |
| `TTRPG_CAUSAL_LATENT_TRANSITIONS` | No | `false` (default) refuses incompatible transitions; `true` admits them flagged as latent (REQ-490). Behavioral (mechanical) — couples per P13. |
| `TTRPG_CAUSAL_MAX_LEDGER_ENTRIES` | No | Maximum transition-ledger entries retained per Novel before oldest-first eviction (default 0; 0 = unlimited). Storage. |
| `TTRPG_AGENT_AUTONOMY` | No | Default autonomy for new agent tasks — `advisory`, `prompt`, or `auto` (default `prompt`; REQ-526). Behavioral (mechanical) — couples per P29. |
| `TTRPG_AGENT_MAX_TASKS` | No | Maximum agent tasks retained per Novel before oldest-first eviction (default 0; 0 = unlimited). Storage. |
| `TTRPG_PERCEPTION_MAX_ENTRIES` | No | Maximum perception entries retained per Novel before oldest-first eviction (default 20000; 0 = unlimited). Storage. |
| `TTRPG_SUBJECTIVE_MEMORY_MAX_ENTRIES` | No | Maximum subjective-memory records retained per Novel before oldest-first eviction (default 20000; 0 = unlimited). Storage. |
| `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_MAX` | No | Maximum subjective-memory records injected into the `## Subjective Memory` briefing section (default 5; 0 = unlimited; REQ-626). Presentation — non-behavioral; it bounds output volume, not story state. |
| `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS` | No | Token budget for the `## Subjective Memory` briefing section (default 800; 0 = unlimited; REQ-645). Presentation — non-behavioral; it bounds output volume, not story state. |
| `TTRPG_SUBJECTIVE_MEMORY_PER_ENTITY_MAX` | No | Maximum subjective-memory records retained per entity before score-ordered eviction (default 500; REQ-647). Storage. |
| `TTRPG_SUBJECTIVE_MEMORY_CONSOLIDATION_MAX` | No | Maximum characters in one entity's consolidation summary, oldest folded lines dropped first (default 2000; REQ-647). Storage. |
| `TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE` | No | Half-life in event-log ordinals for effective-salience decay (default 200; minimum 1; REQ-653). Behavioral (mechanical) — couples per P61. |
| `TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_BONUS` | No | Score added per reinforcement entry, capped by the maximum (default 25; REQ-654). Behavioral (mechanical) — couples per P61. |
| `TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_MAX` | No | Maximum reinforcement entries counted in the score (default 6; REQ-654). Behavioral (mechanical) — couples per P61. |
| `TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_LEDGER_MAX` | No | Maximum reinforcement entries retained per Novel before oldest-first eviction (default 5000; 0 = unlimited). Storage. |
| `TTRPG_CORPUS_MAX_DOCUMENTS` | No | Maximum corpus documents retained per Novel before oldest-first eviction (default 0; 0 = unlimited). Storage. |
| `TTRPG_CORPUS_MAX_ACQUISITIONS` | No | Maximum acquisition-ledger entries retained per entity before oldest-first eviction (default 0; 0 = unlimited). Storage. |

¹ Optional. Sets the initial active Novel on startup.

A retention cap of `0` disables eviction for that surface (unbounded).

All configuration is namespaced with the `TTRPG_` prefix to avoid collision with MCP
client environment variables. The prefix is product-agnostic and does not constrain
the ruleset or adventure content served.

For operator readability the configuration surface is grouped into three tiers — storage
and paths, mechanical limits, and behavioral tuning (REQ-388) — and `spec_health` renders
the same grouping. This is a documentation contract, not a requirement.

### 7.7 State model

State tiers:

| Tier       | What it holds                                                                       | Lifecycle                                              | Visibility                                                  |
| ---------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| Roster     | Character baselines (immutable), each owned by a player (narrative fields mutable per REQ-077) | Permanent — survives all Novels, rebuilds, and server restarts | Player (own entities) / Game Master (all)                    |
| Codex      | Typed content library (NPCs, characters, scenes, encounters, lore, factions, countdowns, rooms, things, equipment, spells, relationships, voice profiles, adventures) | Permanent — survives all Novels, rebuilds, and server restarts | Editor and Game Master only; not badge-filtered (REQ-321) |
| Novel      | Active story state and active badge state (REQ-031b, REQ-055a), bound ruleset (REQ-380; immutable after creation), pending workflow, gm_context (pause/resume narrative context), host base-capability state (REQ-434–443), NPC mind state (REQ-075f), factions, secrets, relationships — the container for characters, NPCs, scene, countdowns, lore, synthesis, and adventures. Pending workflow is Novel-tier per REQ-042: the open `[NEED_INPUT]` decision and its pre-workflow snapshot persist to disk and survive process restarts. | Persists to disk at `.holonovel-state/novels/<slug>.json`; survives process restarts and rebuilds; moved to `.trash/` by `manage_novel (action: end)` per REQ-117. The single-file save carries `novel_format_version: 4` and stores each checkpoint `state` as gzip-base64 with `state_encoding` (REQ-241d), with no sidecar files. | Multiple Novels per server; one active per Session |
| Session    | Active entity — ephemeral connection scoping            | Born when a client begins tool calls against a Novel; discarded on process restart or Novel switch | No persistent state — Novel state and audit log survive; all Session fields reset to defaults on restart or switch |

**Novel properties.** Every Novel contains the property groups below, all
Novel-scoped with shared lifecycle (survive connections and process restart,
discarded by `manage_novel (action: end)`):

| Property | Archetypes | GM access | Player access |
| -------- | ---------- | --------- | ------------- |
| NPC | Entity-bearing | read/write/create/delete (named NPCs per REQ-075) | read-only |
| Scene | Scene-anchored | read/write | read-only |
| Countdown | Temporal | read/write/create/delete | read-only |
| Clock | Temporal | read/write (REQ-663–REQ-666; manage_world (action: time\|advance_time)) | read-only (scene://current, badge_briefing) |
| Lore | Knowledge-carrying | read/write/create/delete/enable/disable/group/export/import | read-only (badge-filtered per REQ-083) |
| Synthesis | Ruleset Wisdom | read/write/revert (synthesized per REQ-262; `[supplementary]` items removed by `manage_synthesis (action: revert)` per REQ-103 — `[ruleset]`/`[vendor]` Ruleset Wisdom survives; auto-triggered per REQ-263) | read-only (badge-filtered per REQ-265; deactivatable via REQ-260) |
| Ruling Ledger | Narrative-memory | read/write (REQ-589) | Game Master only |
| Adventure | [content source] | read (indexed at build time; one generated adventure per Novel via `manage_adventure (action: generate)` per REQ-132) | content badge-filtered; indexed and generated adventures coexist in the active Novel |
| Adventure Scene Waypoint | [content source] | read/write (REQ-250) | read-only (pass-through in `badge_briefing`) |
| Faction | Entity-bearing, Temporal | read/write/create/delete (REQ-233) | read-only (GM-filtered) |
| Secret | Knowledge-carrying | read/write/create/delete (REQ-234) | Game Master only; revealed per-entity |
| Relationship | Relational | read/write/create/delete (REQ-236) | read-only (appears on manage_character (action: sheet)) |
| Vow | Decision, Temporal | read/write/create/delete (REQ-289, REQ-322) | read-only (shared/party scope per REQ-289e) |
| GM Context | Session | read/write (REQ-232) | Game Master only |
| Pending Workflow | Decision | read (engine-maintained per REQ-042); `respond_decision` drains | read-only (`respond_decision` drains per REQ-235) |
| Notes | Session | read/write/create/delete (badge-scoped; GM sees all scopes, Player sees `player` + `shared` scopes per REQ-242) | read/write/create/delete (badge-scoped; GM sees all scopes, Player sees `player` + `shared` scopes per REQ-242) |
| Server Notes | Session, Guidance | read/write/create/delete (REQ-285) | Game Master only |
| Story Journal | Narrative-memory | read/write/create (REQ-246) | read-only (GM-filtered) |
| Campaign Memory | Knowledge-carrying | read (engine-maintained; GM-filtered) | read-only (GM-filtered) |
| Compression Ladder | Narrative-memory, Knowledge-carrying | read/write (REQ-590; arc, campaign, and per-entity consolidation summaries) | read-only (GM-filtered; consolidation summaries GM-only per REQ-647) |
| Mechanics | Mechanical | read (engine-populated during Discovery; GM-filtered) | read-only (GM-filtered) |
| World | Spatial | read/write/create/delete (rooms, things, exits, vehicles per §5.10; parser command navigation) | read-only (room descriptions, thing descriptions, exit availability) |
| Story Beats | Scene-anchored | read/write (REQ-335) | read-only (shared-scope beats) |
| Pacing Signal | Temporal | read/write (REQ-336) | read-only |
| Narrative Directive | Session | read/write (REQ-081) | Game Master only |
| Voice Feedback | Session | read (REQ-344) | read/write (own entity) |
| Voice Examples | Entity-bearing | read/write (REQ-077) | read-only (own entity) |
| Background | Knowledge-carrying | read/write (REQ-345) | read-only (own entity) |
| NPC Memory | Knowledge-carrying | read (REQ-311) | read-only |
| World in Motion | Narrative-memory | read/write (REQ-233a) | read-only (shared) |
| Narrative Threads | Narrative-memory | read/write (REQ-281) | read-only (shared) |
| NPC Goal Pursuit | Entity-bearing | read/write (REQ-339) | read-only |
| Autonomous Countdown | Temporal | read/write (REQ-338) | read-only |
| Event Log | Narrative-memory | read/write (REQ-455; append-only, GM-sourced entries GM-only) | read/write (own observations; badge-filtered per REQ-032) |
| Evidence | Knowledge-carrying | read/write (REQ-461; mutation GM-only) | read-only (own entity, badge-filtered per REQ-472) |
| Belief State | Knowledge-carrying | read/write (REQ-465; engine-maintained by reconciliation) | read-only (own entity, badge-filtered per REQ-472) |
| Causal State | Spatial | read/write (REQ-486; engine-maintained via `manage_causality (action: causal_state)`) | read-only (objective state per REQ-495) |
| Transition Ledger | Narrative-memory | read/write (REQ-484; append-only, GM-sourced) | read-only (badge-filtered per REQ-495) |
| Knowledge Corpus | Knowledge-carrying | read/write (REQ-496; registration/routing/access GM-only) | read-only (consume for the active entity per REQ-503) |
| Agent Tasks | Temporal | read/write (REQ-522; engine-maintained via `manage_agent`) | read-only (badge-filtered per REQ-530) |
| Perception Ledger | Narrative-memory | read/write (REQ-540; engine-maintained via `manage_belief (action: perception_record)`) | read-only (own entity, badge-filtered per REQ-545) |
| Subjective Memory | Narrative-memory | read/write (REQ-623; GM-authored via `manage_belief (action: subjective_record)`, disclosure set via `manage_belief (action: subjective_disclose)`, scored and budgeted recall per REQ-644/REQ-645) | read-only (own entity, disclosure-filtered per REQ-625 and REQ-634) |

Dangers and non-entity combat participants have no IDs, no URIs, no
persistent state. Named NPCs (REQ-075) have IDs, URIs, and persistent state.

**Conflict ordering.** Initiative ties resolve deterministically by participant
type — entity before named NPC before danger — and then alphabetically by name.
The combat round counter is cumulative across the Novel's lifetime (REQ-043).

The build fingerprint — specification version, ruleset hash, and build
timestamp — is stored in the state directory. On startup with existing state,
the fingerprint determines compatibility (REQ-065).

Session is a Holonovel concept, independent of the MCP transport layer. Session
state exists only while the process holds an active Novel in memory; it is never
written to disk, never persists across process restarts, and is reset to defaults
when the active Novel changes via `manage_novel (action: switch)` or `manage_novel (action: end)`. The badge
activation state — previously per-session — remains persistent with the Novel
because it represents a player-facing state selection that must survive restarts
(REQ-055). This is a naming clarification: the tier previously called "Connection"
was always a Holonovel-level scoping construct, not the MCP protocol's session
layer (which the 2026-07-28 MCP specification has removed). The behavioral contract
is unchanged.

#### 7.7.0 Holodeck archetypes

Novel property groups are classified into 12 archetypes. Each archetype defines
the property's behavioral nature. Coupling pattern rules between archetypes dictate
every cross-property interaction — the coupling table (§7.7.1) is derived from
these rules, not hand-enumerated.

Surfaces outside the property table, and property groups whose lifecycle departs
from the default, are classified in §7.7.0a.

**Content Sources.** Rulesets, supplementary rulesets, and adventure modules are
*inputs* that populate Novel property groups. They are not Holodeck archetypes —
they do not appear in the coupling table (§7.7.1). When a content source populates
a property group, that property group's archetype pattern rules dictate all
downstream couplings. In the property table, a group populated by a content
source carries the `[content source]` marker in its Archetypes column (REQ-369b)
— a classification sentinel, not a coupling archetype. Adventure-specific
coupling rows in §7.7.1 are `[none]` — the couplings already exist through the
populated properties' own archetypes.

**Host base capabilities.** Host-level base-capability state — Fate aspects,
Fate points, and stress/consequences (REQ-434–437); Ironsworn momentum, moves,
and progress tracks (REQ-438–440); Forged action rolls, stress, trauma, named
consequences, and downtime (REQ-441–443) — persists with the Novel (REQ-092)
but is not a Novel property group and has no coupling rows in §7.7.1.
Base-capability state is self-contained: it mutates only through its own tool
actions and does not couple to any property group. A future base capability that
defines cross-property effects SHALL register as a property group with archetypes
and coupling rows per REQ-370.

**NPC mind.** NPC mind state (REQ-075f) — the per-NPC GM-only private
journal, directive, auto-play flag, identity core, and shared notes — is
Novel-tier state. Mind content is GM-only per REQ-075f and SHALL be stripped from
every Player-badge surface.

**Social cast.** Social-scene cast state (REQ-611/612) — the speaker-selection
strategy, muted set, pooled spoken-set, and manual selection — is Novel-tier
state. It mutates only through `manage_staging (action: cast|next_speaker)` and
does not couple to any property group.

**Subjective memory.** Subjective-memory state (REQ-623–REQ-648) is Novel-tier
state. Checkpoint snapshots exclude the store because a restore
must not remove a record appended after capture (REQ-627); the compression
ladder's consolidation fold travels with the Novel and survives undo and
restore.

**Character identity.** Character identity state (REQ-473–483, 636–643) — the
staged candidates, accepted facets, and compiled kernel — is durable state in
two tiers: attached to roster baselines for roster characters, and carried in a
Novel-tier identity map for Novel entities and NPCs. Every candidate and facet
carries a psyche kind drawn from the catalog value, belief, want, need, fear,
wound, stance, taste, habit, contradiction, rule, and fact, where fact is the
default for an authored identity fact; the renderer's facet order is that
catalog order with fact last. A facet also carries a self-awareness of yes,
partly, or no and may carry a false-but-held marking on a belief, a valence on
the bounded signed scale from the hostile end to the warm end on a stance or
taste, a start and an end date, and the facet keys of an owned contradiction.
A tension exists while a contradiction facet's named ends are both current
facets. Identity is self-contained: it mutates only through `manage_identity`,
does not couple to any Novel property group, and is preserved with roster
baselines and with the Novel wherever the registry's Lifecycle column includes
the operation. A Novel-tier identity shadows the roster baseline for the
same id; a Novel-tier mutation persists to the Novel and is undoable. A future
identity surface that defines cross-property effects SHALL register as a
property group with archetypes and coupling rows per REQ-370.

**Semantic index.** The semantic index (REQ-504–509) is a derived,
session-scoped advisory surface, not a Novel property group: it is rebuilt
offline from the property groups, is never persisted, and never writes state.
Copy, snapshot, archive, and interchange operations do not include it, since it
is regenerated from the property groups they already carry.

**Knowledge graph.** The knowledge-graph projection (REQ-510–514) is likewise a
derived, session-scoped read-only surface, not a Novel property group: it is
rebuilt offline from the property groups, is never persisted, and never writes
state. Copy, snapshot, archive, and interchange operations do not include it,
since it is regenerated from the property groups they already carry.

**Briefing consistency.** The briefing-consistency report (REQ-515–521) is a
derived, read-only indicator of the event-log readiness cursor and the freshness
of derived advisory surfaces; it is not a property group and never writes state.

| Archetype | Definition | Example property groups |
|-----------|-----------|------------------------|
| Temporal | Progresses over time, fires on completion | Countdown, Clock, Pacing Signal, Agent Tasks |
| Entity-bearing | Carries persistent identity with fields | NPC, Faction, Player character (Roster) |
| Scene-anchored | Changes trigger scene-transition hooks | Scene, Adventure Scene Waypoint, Story Beats |
| Knowledge-carrying | Content surfaced by trigger matching | Lore, Secret, Campaign Memory, Background, Evidence, Belief State, Knowledge Corpus |
| Narrative-memory | Records story events for later recall | Story Journal, Event Log, Transition Ledger, Perception Ledger, Subjective Memory |
| Spatial | Defines physical constraints and locations | World, Causal State |
| Relational | Links entities through typed connections | Relationship |
| Decision | Presents structured player choices | Vow, Pending Workflow |
| Guidance | Advisory content, never mechanical | Server Notes |
| Session | Scoped to the operator's presence | GM Context, Notes, Badge state, Voice Feedback, Narrative Directive, Player Signal |
| Ruleset Wisdom | Ruleset-extracted behavioral content — the seven output modules (voice_examples, briefing_order, lore_templates, action_patterns, supplementary_guidance, adventure_advice, narrative_voices) produced during Discovery from the ruleset's own text per REQ-225. Persists as build output; not subject to synthesis reversion. Rendered as first-class server behavior, not advisory guidance — where the ruleset describes genre conventions, the server enacts them. Runtime content is the host's vendor manifest (§11.4); ruleset-native items are artifact-scope (§6.3). | Synthesis |
| Mechanical | Ruleset-extracted resolution mechanics with Holodeck coupling effects. Defined during Discovery from extraction categories 1–6. Couples with other archetypes per P34–P37 — the ruleset's own text determines which mechanics affect which Holodeck surfaces. Where the ruleset describes a spell that destroys objects, the Holodeck registers the coupling; where the ruleset describes genre pacing, Wisdom drives the clock. Same Holodeck, different ruleset = different coupling map. | Mechanics |

**Coupling pattern rules.** Each rule is a behavioral contract — a "what," not a
"how." Every row in the coupling table (§7.7.1) traces to one or more of these
rules.

**Keyword matching.** Where a coupling triggers on a trigger keyword or trigger
list (Scene → Lore P2, Background → Lore P54, Vow → Lore P51, and the REQ-083,
REQ-345, REQ-350, REQ-356 surfaces), "match" means a case-insensitive, whole-word
substring match at a token boundary in the target text — never partial-word,
fuzzy, or semantic matching.

| Rule | Source archetype → Target archetype | Behavior | Nature | Holodeck model |
|------|-------------------------------------|----------|--------|----------------|
| P1 | Temporal → Scene-anchored | Temporal properties advance one tick per scene transition | Mechanical | The clock runs while the scene plays |
| P2 | Knowledge-carrying → Scene-anchored | Scene text matched against knowledge triggers; matching knowledge surfaces in badge briefing | Navigational | The world knows what the scene describes |
| P3 | Entity-bearing → Spatial | Entity location fields resolve against spatial room names | Mechanical | Characters exist in physical space |
| P4 | Entity-bearing → Temporal | Entity goals auto-create coupled temporal progress tracks | Mechanical | Purpose drives the clock |
| P5 | Ruleset Wisdom → Knowledge-carrying | Wisdom lore templates mechanically activate on trigger match — the world renders what the ruleset says it knows | Mechanical | The program populates the world's knowledge |
| P6 | Ruleset Wisdom → Entity-bearing | NPCs created while Wisdom is active render with ruleset-derived voice, goals, and personality patterns — no manual activation required | Mechanical | Characters render with genre-appropriate behavior |
| P7 | Ruleset Wisdom → Temporal | Wisdom pacing and encounter patterns mechanically seed countdowns and advance them per the dramatic rhythm extracted during Discovery (REQ-225) | Mechanical | Threats escalate on the program's schedule |
| P8 | Ruleset Wisdom → Scene-anchored | Scene beats and type tags follow the dramatic structure extracted during Discovery (REQ-225); briefing order modules render the ruleset's own narrative architecture | Mechanical + Navigational | The program structures the story |
| P9 | Ruleset Wisdom → Relational | Wisdom relationship patterns mechanically establish relationships between NPCs sharing scene presence when personality fields match the relationship dynamics extracted during Discovery (REQ-225) | Mechanical | The cast relates as the genre dictates |
| P10 | Ruleset Wisdom → Decision | Wisdom action patterns and constraint overrides feed `run_command (action: suggest)` and the constraint catalog — the computer's reference library | Navigational | The computer consults its library |
| P11 | Ruleset Wisdom → Spatial | Spatial properties serve as synthesis source for Wisdom adventure hooks and scene templates from room layouts | Navigational | The room design suggests the story |
| P12 | Decision → Temporal | Decision resolution matching temporal scope advances that temporal | Mechanical | Choices advance the clock |
| P13 | Spatial → Scene-anchored | Spatial movement triggers scene-transition hooks | Mechanical | Entering a new room is a scene change |
| P14 | Temporal → Spatial | Temporal fire mutates spatial state (descriptions, properties, exits) | Mechanical | The clock changes the room |
| P15 | Temporal → Entity-bearing | Temporal fire shifts entity disposition when scope matches location | Mechanical | Threats change how characters feel |
| P16 | Narrative-memory → Knowledge-carrying | Narrative-memory entries promote to knowledge-carrying | Navigational | Remembered events become known facts |
| P17 | Session → Scene-anchored + Knowledge-carrying | Session annotations surface alongside referenced properties | Navigational | The operator's notes follow the scene |
| P18 | Relational → Temporal | Relational flip against temporal scope triggers advisory | Navigational | Betrayal signals the clock |
| P19 | Knowledge-carrying → Temporal | Knowledge entries with urgency triggers suggest temporal creation | Navigational | Urgent knowledge demands a countdown |
| P20 | Entity-bearing → Decision | Entity goals suggest decision (vow) creation | Navigational | Purpose suggests a quest |
| P21 | Knowledge-carrying → Spatial | Knowledge entries with spatial targets match spatial descriptions | Navigational | Secrets are anchored to places |
| P22 | Entity-bearing → Spatial | Entity territories match spatial locations | Navigational | Faction turf defines presence |
| P23 | Guidance → Narrative-memory | Advisory content with narrative tags surfaces in narrative briefing surfaces — inert, never mechanical | Navigational | Server notes advise; they don't act |
| P24 | Entity-bearing ↔ Entity-bearing | Entity-bearing properties interact mechanically when sharing scene presence — combat linkage, relationship creation | Mechanical | Characters interact when they occupy the same room |
| P25 | Knowledge-carrying → Relational | Knowledge content overlapping entity/NPC/faction names suggests relationship creation | Navigational | Shared secrets imply connection |
| P26 | Relational → Knowledge-carrying | Relationship state changes (ally ↔ rival ↔ hostile) prompt knowledge entry creation | Navigational | Changed relationships become remembered facts |
| P27 | Entity-bearing → Knowledge-carrying | Entity interaction events — combat, social, disposition shifts — become persistent knowledge facts in entity memory and campaign memory | Mechanical | What characters experience becomes what they know |
| P28 | Temporal → Knowledge-carrying | Temporal fire and state transitions produce discoverable knowledge entries surfaced in the briefing alongside triggered lore | Mechanical | The clock's consequences become known facts |
| P29 | Temporal → Entity-bearing | Temporal signals bypass the Entity-bearing autonomous interval, triggering immediate goal pursuit and disposition updates | Mechanical | Ticking clocks drive character action |
| P30 | Entity-bearing → Narrative-memory | Entity goal-pursuit suggestions surface as World in Motion narrative-memory content for GM accept/defer/dismiss | Narrative | Character purpose drives the story forward |
| P31 | Temporal → Narrative-memory | Temporal fire produces narrative-memory records — countdown consequences become story journal entries | Mechanical | What happens becomes what's remembered |
| P32 | Session → Entity-bearing | Session corrections — voice feedback — update entity voice examples and personality profiles | Mechanical | The operator refines the character |
| P33 | Narrative-memory → Entity-bearing | Narrative-memory entries referencing entity goals or faction interests produce temporal advisories in narrative threads | Navigational | Recorded events signal faction consequences |
| P34 | Mechanical → Spatial | Mechanical outcomes that describe world-affecting effects (destruction, illumination, obstruction, transformation) mutate Spatial properties — room descriptions, thing properties, exits | Mechanical | Your actions change the room |
| P35 | Mechanical → Entity-bearing | Mechanical outcomes affecting entities (conditions, damage, disposition shifts) mutate Entity-bearing properties | Mechanical | Your actions change the characters |
| P36 | Mechanical → Temporal | Mechanical outcomes that create urgency or time pressure (destructive spells, area effects, round-limited mechanics) suggest Temporal property creation | Navigational | Your actions drive the clock |
| P37 | Mechanical → Knowledge-carrying | Mechanical outcomes that reveal information (divination, detection, lore checks) surface as Knowledge-carrying entries | Navigational | Your actions reveal knowledge |
| P38 | Scene-anchored → Spatial | Scene state `location` field resolves against Spatial room names; scene description derives from Spatial state when location matches | Mechanical | The scene describes the room |
| P39 | Temporal → Scene-anchored | Temporal property fire updates Scene-anchored properties sharing scope — a countdown that floods a room updates the scene description | Mechanical | The clock changes the scene |
| P40 | Knowledge-carrying → Scene-anchored | Knowledge-carrying properties active in the current scene surface in Scene-anchored descriptions — lore about a haunted chapel colors the scene | Navigational | What you know colors what you see |
| P41 | Scene-anchored → Entity-bearing | Scene type and atmosphere influence Entity-bearing disposition for entities in scene scope — active combat state makes NPCs hostile, social scenes shift them toward friendly, exploration scenes shift them toward neutral | Navigational | The scene shapes the cast |
| P42 | Entity-bearing → Scene-anchored | Entity-bearing presence registers in Scene-anchored descriptions — NPCs entering a room surface in the scene's `characters_present` field | Mechanical | Characters define the scene |
| P43 | Session → Temporal | Player pacing signals adjust the pacing window — a signal value requesting faster pacing reduces the window threshold; slower pacing increases it | Mechanical | The operator controls the story's rhythm |
| P44 | Session → Temporal | GM narrative directives containing pacing keywords adjust the pacing window threshold — directives requesting faster pacing reduce it, slower pacing increase it | Mechanical | The GM sets the story's tempo |
| P45 | Session → Entity-bearing | GM directives containing autonomy keywords toggle NPC autonomous behavior — "NPCs act independently" enables TTRPG_NPC_AUTONOMY, "characters drive themselves" enables autonomy, "NPCs think for themselves" enables TTRPG_NPC_MIND; directive text evaluated at resolution time | Mechanical | The GM delegates character control |
| P46 | Session → Narrative-memory | GM directives containing reactivity keywords toggle world-in-motion generation — "the world reacts" enables TTRPG_WORLD_REACTIVITY, "living world" enables both reactivity and NPC autonomy | Mechanical | The world comes alive on command |
| P47 | Session → Ruleset Wisdom | GM directives containing synthesis keywords map to synthesis module activation — "use voice patterns" activates voice_examples, "activate lore templates" activates lore_templates, "add flavor" sets TTRPG_SYNTHESIS_AUTO_TRIGGER to on_scene_change | Mechanical | The GM activates story flavor in plain English |
| P48 | Relational → Entity-bearing | Relationship type flips (ally↔rival↔hostile) drive entity disposition shifts for both involved entities | Mechanical | Betrayal changes how the cast behaves — when two characters become rivals, their dispositions shift accordingly |
| P49 | Guidance → Temporal | Guidance content with temporal urgency triggers suggests temporal-property creation in advisory surfaces | Navigational | The GM's notebook can drive the clock — what the operator records as urgent becomes a countdown suggestion |
| P50 | Decision → Session | A pending workflow freezes `manage_history (action: undo)`, `manage_history (action: redo)`, and badge switching until drained or cancelled; cancellation restores the pre-workflow snapshot over all Novel property groups | Mechanical | The workflow holds the table — no mutation or role change while a decision is open |
| P51 | Decision → Knowledge-carrying | Decision name and description keyword-match against knowledge triggers; matching knowledge surfaces as decision-relevant entries | Navigational | Vows match the Holodeck's knowledge |
| P52 | Scene-anchored → Narrative-memory | Scene beat transitions populate narrative-memory records — the story_beats sequence in the narrative briefing | Narrative | The program structures the story |
| P53 | Temporal → Temporal | A temporal signal coordinates with other temporal properties — a pacing fire advances every countdown | Mechanical | The clock drives the clock |
| P54 | Knowledge-carrying → Knowledge-carrying | Knowledge-carrying properties cross-reference each other — background and memory trigger-match against lore, and per-entity facts promote to campaign knowledge | Navigational | What one knows leads to what else one knows |
| P55 | Session → Scene-anchored | GM narrative directives containing beat-retention keywords adjust the story-beats retention window — "keep more beats" raises the window, "trim the arc" lowers it | Mechanical | The GM controls how much story the briefing recalls |
| P56 | Session → Knowledge-carrying | GM narrative directives containing campaign-memory keywords adjust the campaign-memory fact budget — "more campaign notes" raises the cap, "fewer campaign notes" lowers it | Mechanical | The GM controls how much the briefing remembers |
| P57 | Session → Narrative-memory | GM narrative directives containing recording keywords toggle automatic story-journal moments — "auto-record moments" enables TTRPG_AUTO_RECORD, "stop auto-recording" disables it | Mechanical | The GM controls what the story remembers |
| P58 | Session → Guidance | GM narrative directives containing action-quantity keywords adjust the proactive action budget — "more options" raises TTRPG_MAX_AVAILABLE_ACTIONS, "fewer options" lowers it | Mechanical | The GM controls how many choices the story offers |
| P59 | Session → Session | GM narrative directives containing safety-gate keywords set narration-validation and state-drift enforcement — "validate my narration" enables TTRPG_NARRATION_VALIDATION, "warn on state drift" sets TTRPG_STATE_GATE to warn | Mechanical | The GM tunes the server's safety gates in plain English |
| P60 | Session → Session | GM narrative directives containing catalog keywords select TTRPG_SURFACE_PROFILE — "show all tools" selects full, "use a small catalog" selects small | Navigational | The GM controls how much of the tool catalog the narrator sees |
| P61 | Narrative-memory → Narrative-memory | An explicit GM recall (`subjective_recall`) raises that record's score through the reinforcement bonus and resets its decay anchor | Mechanical | The GM decides what the character dwells on |

##### 7.7.0a Surface registry

A coupling row names story state or one of the surfaces below. The property table
above classifies story state; this registry classifies every surface a coupling
row may name that is not a property group, and every property group whose
lifecycle departs from the default. A coupling-row token that resolves to
neither table is a spec defect. The default lifecycle of a Novel property group
is `clone, checkpoint, archive, export`; a property group that departs from it
appears here as a `property-group exception` row that states its own set. The
rows marked `property-group exception` repeat their archetype from the property
table on purpose: they exist to carry a lifecycle that differs from the default.

| Surface | Kind | Archetypes | Lifecycle |
|---|---|---|---|
| Content sources (ruleset, supplementary ruleset, adventure module) | content source | `[content source]` | none |
| Subjective Memory | property-group exception | Narrative-memory | clone, archive, export |
| Event Log | property-group exception | Narrative-memory | clone, archive, export |
| Perception Ledger | property-group exception | Narrative-memory | clone, archive, export |
| World | property-group exception | Spatial | clone, checkpoint, archive, export |
| GM Context | property-group exception | Session | clone, checkpoint, archive, export |
| Pending Workflow | property-group exception | Decision | clone, checkpoint, archive, export |
| Combat state | sub-surface of entity | Entity-bearing | clone, checkpoint, archive, export |
| NPC Mind | sub-surface of NPC | Entity-bearing | clone, checkpoint, archive, export |
| Vehicle | sub-surface of World | Spatial | clone, checkpoint, archive, export |
| Undo/redo stacks | tool state | Session | clone, archive |
| Badge state | Novel state | Session | clone, checkpoint, archive, export |
| Host base capabilities | state surface | — | clone, checkpoint, archive, export |
| Character identity | state surface, two tiers | — | clone, checkpoint, archive, export |
| Social cast | state surface | — | clone, checkpoint, archive, export |
| Player character (Roster) | roster reference | Entity-bearing | reference |
| Pacing Window | config | Temporal | none |
| NPC Autonomy | config | Entity-bearing | none |
| Constraint Overrides | artifact component | Decision | none |
| Player Signal | tool action | Session | none |
| run_command (action: suggest) | tool action | Ruleset Wisdom | none |
| run_command (action: resolve) | tool action | Decision | none |
| Semantic index | derived | — | rebuilt |
| Knowledge graph | derived | — | rebuilt |
| Briefing consistency | derived | — | rebuilt |

#### 7.7.1 Cross-property coupling

The Novel property groups interact through coupling contracts. The coupling table
(§7.7.1a) is the canonical set of cross-property couplings — each row
instantiates an archetype pattern rule from §7.7.0.

*Standing rules.* Unless marked otherwise, every coupling is GM-only. All
countdown-related couplings (rows with a countdown property in either column)
cite REQ-073. All lore-related couplings cite REQ-083. All relationship-related
couplings cite REQ-236.

*Advisory output shape.* A coupling that produces an "advisory in
`narrative_threads`" SHALL render a self-contained suggestion entry in that
section's suggestion surface (REQ-281): the relevant property name(s), a
one-line rationale, and the prompt for the GM to act or ignore. Advisory
couplings are Navigational — they never mutate state; the GM decides. A row
whose advisory is deferred to build is annotated `[unverified]` and recorded
as a convergence finding, never silently dropped.

*Illustrative examples.* Coupling cells that name a specific spell or mechanic
(e.g. "Fireball", "Hold Person", "Detect Magic") do so as illustrative examples
of the coupling contract only — they are not normative content and do not
constrain any ruleset. The normative rule is that coupling effects are derived
from the bound ruleset's own text during Discovery (REQ-377).

##### 7.7.1a Active couplings

| Property pair | Pattern Rule | Coupling | Holodeck model | Badge Scope | Nature | REQs |
| ------------- | ------------ | -------- | -------------- |------------ | ------ | ---- |
| Scene → Lore | P2 | Lore trigger keywords matched against scene description text; changing scene state reactivates or deactivates entries | The Holodeck reads the scene and surfaces what it knows — trigger keywords activate lore | — | Navigational | REQ-083 |
| Scene → Countdown | P1 | Countdowns carrying `on_scene_transition` flag decrement when `manage_scene (action: set)` produces a new description | The clock runs while the scene plays — every manage_scene (action: set) advances the story's urgency | — | Mechanical | REQ-125 |
| Scene → Faction | P1 | Faction clocks advance one tick on each `manage_scene (action: set)` scene transition, not on parser room-to-room movement | Faction clocks tick with the story — true scene transitions drive faction momentum, not room walking | — | Mechanical | REQ-233 |
| Combat state ↔ NPC | P24 | NPCs may participate as combat participants alongside entities and dangers | Combat is physical — NPCs exist in the fight alongside characters, not just as narrative | — | Mechanical | REQ-043, REQ-075, REQ-124 |
| NPC → World | P3 | NPC `location` field resolves against spatial room names — NPCs exist in physical space | Characters exist in physical space — NPC location resolves against Holodeck rooms | GM-only (mutation); Player-visible (read) | Mechanical | REQ-369 |
| Synthesis → Lore | P5 | Wisdom lore templates mechanically activate on trigger match | The program populates the world's knowledge — Wisdom lore templates activate mechanically | — | Mechanical | REQ-080 |
| Synthesis → Scene | P8 | Wisdom scene beats and briefing order modules render the ruleset's own narrative architecture | The program structures the story — Wisdom renders the ruleset's narrative architecture | Player-visible (shared-scope), GM-only (GM-scope) | Mechanical + Navigational | REQ-080 |
| Synthesis → NPC | P6 | NPCs created while Wisdom is active render with ruleset-derived voice, goals, and personality patterns — no manual activation required | Characters render with genre-appropriate behavior — Wisdom-driven voices and goals | Player-visible (shared-scope), GM-only (GM-scope) | Mechanical | REQ-080 |
| Mechanics → World | P34 | Mechanical outcomes with world-affecting effects populate coupling metadata during Discovery per REQ-377 — example: Fireball (Spatial, destruction) | Your actions change the room — mechanical outcomes mutate the Holodeck | — | Mechanical | REQ-377 |
| Mechanics → NPC | P35 | Mechanical outcomes affecting entities populate coupling metadata during Discovery per REQ-377 — example: Hold Person (Entity-bearing, condition) | Your actions change the characters — mechanical outcomes affect NPC state | — | Mechanical | REQ-377 |
| Mechanics → Lore | P37 | Mechanical outcomes that reveal information surface as Knowledge-carrying entries per Discovery coupling metadata — example: Detect Magic (Knowledge-carrying, revelation) | Your actions reveal knowledge — detection and divination surface as lore | — | Navigational | REQ-377 |
| Mechanics → Countdown | P36 | Mechanical outcomes that create urgency or time pressure populate coupling metadata during Discovery per REQ-377 — example: a spell imposing a round limit suggests a countdown | Your actions drive the clock — urgency mechanics suggest countdowns | — | Navigational | REQ-377 |
| Faction → Countdown | P4 | `manage_faction (action: create)` auto-creates a countdown with `clock_type: faction` for the faction's primary goal | Purpose drives the clock — every faction carries its own temporal accountability | — | Mechanical | REQ-233 |
| Secret → Relationship | P25 | When secret text overlaps with entity/NPC/faction names, a `suspicious` relationship is recommended | Secrets shared with two names imply connection — the Holodeck sees the overlap | — | Navigational | REQ-234 |
| Relationship → Lore | P26 | When a relationship type changes to or from `hostile`, or between `ally` and `rival`, the GM is prompted to consider a lore entry | Changed relationships become remembered facts — relationship state changes prompt lore | — | Navigational | REQ-236 |
| Pending Workflow → Countdown | P12 | `manage_scene (action: choices)` with resolved `id` matching a countdown `scope` advances that countdown by one tick | Choices advance the clock — player decisions matching countdown scope tick the timer | — | Mechanical | REQ-235 |
| Pending Workflow → Faction | P12 | `manage_scene (action: choices)` with resolved `id` matching a faction goal keyword advances that faction's clock | Player decisions drive faction momentum — choices matching faction goals advance the clock | — | Mechanical | REQ-235, REQ-233 |
| Pending Workflow → Undo/redo stacks | P50 | A pending `[NEED_INPUT]` freezes `manage_history (action: undo)`, `manage_history (action: redo)`, and `set_badge` until drained or cancelled; `respond_decision("cancel")` restores the pre-workflow snapshot over all Novel property groups | The workflow holds the table — no mutation or role change while a decision is open | All badges (blocking) | Mechanical | REQ-042, REQ-041, REQ-116, REQ-066 |
| Pending Workflow → Badge state | P50 | A pending `[NEED_INPUT]` freezes `manage_history (action: undo)`, `manage_history (action: redo)`, and `set_badge` until drained or cancelled; `respond_decision("cancel")` restores the pre-workflow snapshot over all Novel property groups | The workflow holds the table — no mutation or role change while a decision is open | All badges (blocking) | Mechanical | REQ-042, REQ-041, REQ-116, REQ-066 |
| GM Context → State [non-property] | P17 | `manage_novel (action: save_context)` auto-captures faction clock states, countdown positions, NPC dispositions, and entity relationships; derived clock summaries recompute from canonical countdown and faction state on load, resume, and before serialization | The operator's notes follow the scene — pause context captures state for resumption | — | Navigational | REQ-232, REQ-232e, REQ-233 |
| Notes → Scene | P17 | Notes tagged with scene anchors surface when that scene is active — badge-filtered per REQ-242 scope | Scene-tagged notes surface when their room appears — the operator's annotations follow the scene | Player-visible, badge-scoped | Navigational | REQ-242 |
| NPC → NPC Memory | P27 | Interaction events (combat, social, mechanical) automatically update NPC disposition and memory facts | What characters experience becomes what they know — interactions create NPC memory | — | Mechanical | REQ-311 |
| Campaign Memory → Scene | P2 | Campaign memory facts are prioritized by scene relevance in `badge_briefing` | Scene-pertinent facts surface in the briefing — campaign memory follows location | — | Navigational | REQ-310 |
| Compression Ladder → Event Log | P16 | Tier derivation reads event-log entries (recent window, session/arc highlights) plus audit-archive summaries and property facts (lore, factions, secrets, vows, NPCs, campaign memory) into arc and campaign summaries; `TTRPG_MEMORY_RECENT_EVENTS`, `TTRPG_MEMORY_ARC_SESSIONS`, and `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS` bound the tiers | Remembered events compress into durable memory — summaries preserve their sources | GM-only | Navigational | REQ-590, REQ-246 |
| Campaign Memory → Compression Ladder | P54 | Campaign-memory facts promote into the campaign-bible tier with `campaign:<category>:<timestamp>` `source_refs`, deduped against lore/faction/vow/NPC facts | Known facts become the story bible — campaign memory feeds the campaign tier | GM-only | Navigational | REQ-310, REQ-590 |
| World in Motion → Campaign Memory | P16 | World in Motion accepted changes produce campaign memory facts | The living world becomes recorded history — accepted World in Motion entries persist | — | Mechanical | REQ-233a, REQ-310 |
| NPC Memory → Campaign Memory | P54 | Significant NPC memory events (disposition flips, goal milestones) populate campaign memory per-NPC facts | Significant NPC events persist as campaign facts — memory survives the scene | — | Navigational | REQ-311, REQ-310 |
| Vow → Countdown | P12 | `manage_vow (action: set)` offers a coupled countdown per difficulty tier; `manage_vow (action: milestone)` advances both; countdown fill enables `manage_vow (action: resolve)` | Purpose drives the clock — every vow carries a coupled countdown per difficulty | — | Mechanical | REQ-322 |
| World → Scene | P13 | Parser movement (`go north`) into a new room ticks `on_scene_transition` countdowns and fires countdown or room-entry triggers, but is not a scene transition and does not advance faction clocks | Entering a new room moves the party and ticks room-coupled timers — it is not a full scene transition | GM-only (mutation); Player-visible (read) | Mechanical | REQ-125, REQ-198 |
| Story Journal → Lore | P16 | `manage_story (action: promote)` creates a lore entry from a `revelation` or `moment` journal entry | Remembered events become known facts — story journal entries promote to lore | — | Navigational | REQ-333 |
| Notes → Lore | P17 | Notes tagged with lore keys surface alongside those lore entries in `badge_briefing` | Lore-tagged notes surface alongside their lore entries — annotations follow knowledge | Player-visible, badge-scoped | Navigational | REQ-242 |
| Story Beats → Narrative Threads | P52 | Beat transitions populate the `story_beats` sequence in the `narrative_threads` briefing section | The program structures the story — beat transitions populate the narrative arc | GM-only (GM surface), Player-visible (shared-scope beats in Player surface) | Narrative | REQ-335, REQ-281 |
| Story Beats → Countdown | P1 | `climax` beat accelerates `on_scene_transition` countdowns by `TTRPG_CLIMAX_ACCELERATION` ticks (default 2); `setup`/`denouement` beats use standard rate | Dramatic structure accelerates the clock — climax speeds up countdown advancement | — | Mechanical | REQ-335, REQ-353, REQ-125 |
| Pacing Signal → Narrative Threads | P31 | When the pacing counter exceeds `TTRPG_PACING_WINDOW`, a pacing signal renders in `narrative_threads` | The operator controls the story's rhythm — pacing signals render in narrative threads | — | Narrative | REQ-336, REQ-281 |
| Pacing Signal → Autonomous Countdown | P53 | When a pacing signal fires, every faction clock receives an immediate autonomous tick, overriding the interval threshold | Ticking clocks drive faction action — pacing signals advance every faction clock | — | Mechanical | REQ-336, REQ-338, REQ-351 |
| Pacing Signal → NPC Goal Pursuit | P29 | When a pacing signal fires, every goal-carrying NPC produces an immediate goal pursuit suggestion | Ticking clocks drive character action — pacing signals trigger NPC goal pursuit | — | Mechanical | REQ-336, REQ-339, REQ-351 |
| Scene → World | P38 | `manage_scene (action: set)` with `location` resolving to a room derives scene description from world-model state | The scene describes the room — location resolves against Holodeck spatial state | GM-only (mutation); Player-visible (read) | Narrative | REQ-342 |
| run_command (action: suggest) → run_command (action: resolve) | P10 | Spatial domain results in `run_command (action: suggest)` delegate to `run_command (action: resolve)` for exit, constraint, and thing context — same resolution pipeline | The computer consults its library — spatial intent resolution shares the pipeline | GM-only (run_command (action: resolve)); Player-visible (run_command (action: suggest) results) | Navigational | REQ-343, REQ-323 |
| Faction → Autonomous Countdown | P4 | Faction clocks advance an autonomous tick per `TTRPG_FACTION_AUTONOMY_INTERVAL` transitions; pending-fire countdowns surface as workflow decisions | The clock runs while the story plays — factions advance autonomously | — | Mechanical | REQ-338 |
| Autonomous Countdown → NPC Goal Pursuit | P29 | When a faction autonomous tick represents an outcome overlapping an NPC's goal, that NPC's goal pursuit suggestion is suppressed for this transition | Faction momentum coordinates with character purpose — overlapping goals suppress NPC pursuit | — | Mechanical | REQ-338, REQ-339, REQ-348 |
| NPC → World in Motion | P30 | NPC goal-pursuit suggestions surface in `badge_briefing` World in Motion for GM accept/defer/dismiss; when `TTRPG_NPC_MIND=on` and the NPC carries a populated `mind.directive`, the suggestion also offers an `auto-apply` option | Character purpose drives the story forward — NPC goals surface as narrative suggestions | — | Narrative | REQ-339, REQ-233a, REQ-339d, REQ-075f |
| NPC Goal Pursuit → World in Motion | P30 | A session boundary surfaces one goal-pursuit suggestion per eligible NPC when `TTRPG_NPC_AUTONOMY` and `TTRPG_NPC_PROACTIVE_BOUNDARY` are on | Proactive NPCs carry the story between sessions | — | Narrative | REQ-339e |
| Countdown → Story Journal | P31 | Countdowns that fire while the player's entity is absent produce `[discovered]` consequence entries | What happens becomes what's remembered — absent-player countdown fire produces discovered consequences | GM-only (fire); Player-visible (discovered consequences via knowledge_state) | Mechanical | REQ-340, REQ-246 |
| Countdown → Lore | P28 | `[discovered]` consequences populate the discovering entity's `knowledge_state` with the countdown name, consequence text, and `source: discovered_consequence` | The clock's consequences become known facts — discovered events populate knowledge state | GM-only (write); Player-visible (read own-entity) | Mechanical | REQ-340, REQ-349, REQ-286 |
| Voice Feedback → Voice Examples | P32 | Player voice_feedback corrections update entity voice_examples with [player-corrected] annotation | The operator refines the character — player corrections update NPC voice patterns | Player-only (write); GM-visible (read) | Mechanical | REQ-344, REQ-077 |
| Background → Lore | P54 | An entity's `background` string is tokenized and matched against lore entry triggers; matching `shared`-scope entries surface in `knowledge_state` tagged `[background-relevant]` | Your character's past matches the Holodeck's secrets — background text triggers lore entries | Player-visible (read own-entity background matches) | Navigational | REQ-345, REQ-350 |
| Secret → Countdown | P19 | `manage_lore (action: reveal)` with matching countdown `scope` produces countdown-advancement advisory in `narrative_threads` | Revealed secrets drive the clock — secret revelation advances matching countdowns | — | Navigational | REQ-355, REQ-234 |
| Vow → Lore | P51 | Vow name/description keyword-matched against lore triggers; matching lore surfaced as `[vow-relevant]` in `narrative_threads` | Vows match the Holodeck's knowledge — vow keywords trigger relevant lore | GM-only (advice); Player-visible (shared-scope vows, narrative_threads per REQ-281) | Navigational | REQ-356, REQ-289 |
| Story Journal → Faction | P33 | `consequence` and `moment` entries referencing faction goal entities produce faction-clock-advancement advisory in `narrative_threads` | Recorded events signal faction consequences — journal entries drive faction advisories | — | Navigational | REQ-357, REQ-246, REQ-233 |
| Countdown → NPC | P15 | Countdown fire shifts disposition of NPCs whose `location` matches countdown `scope` by one step toward countdown `direction` | Threats change how characters feel — countdown fire shifts NPC disposition | — | Mechanical | REQ-358, REQ-075 |
| Countdown → World | P14 | `world_effect` fires on countdown, mutates world-model properties (describe, property, exit) | When the clock strikes, the room changes — world_effect mutates the Holodeck | — | Mechanical | REQ-368 |
| Vehicle → Scene | P13 | Vehicle entry/exit records story journal moment entries | Entering a vehicle is a story moment — vehicle entry/exit records journal entries | GM-only (write); Player-visible (read) | Navigational | REQ-317 |
| World → Synthesis | P11 | World-model rooms and things as synthesis source for adventure_advice and lore_templates | The room design suggests the story — spatial state seeds Wisdom templates | — | Navigational | §11 |
| Synthesis → Constraint Overrides | P10 | `constraint_override` component_type items feed override design patterns | The computer consults its library — Wisdom overrides feed constraint catalog | — | Navigational | REQ-354 |
| Synthesis → Countdown | P7 | Wisdom pacing and encounter patterns mechanically seed countdowns and advance them per the dramatic rhythm extracted during Discovery (REQ-225) | Threats escalate on the program's schedule — Wisdom mechanically seeds countdowns | — | Mechanical | REQ-371, REQ-225 |
| Synthesis → Relationship | P9 | Wisdom relationship patterns mechanically establish relationships between NPCs sharing scene presence when personality fields match the relationship dynamics extracted during Discovery (REQ-225) | The cast relates as the genre dictates — Wisdom establishes relationship patterns | — | Mechanical | REQ-371, REQ-225 |
| Relationship → Countdown | P18 | Relationship flip from `ally` to `rival`/`hostile` with matching countdown `scope` produces countdown-advancement advisory in `narrative_threads` | Betrayal signals the clock — relationship flip advances matching countdowns | — | Navigational | REQ-359 |
| Lore → Countdown | P19 | Lore entries with temporal urgency triggers suggest countdown creation in `narrative_threads` | Urgent knowledge demands a countdown — temporal urgency triggers suggest countdown creation | — | Navigational | REQ-360 |
| NPC → Vow | P20 | Goal-carrying NPCs with goal text at or above `TTRPG_VOW_SUGGESTION_GOAL_MIN_CHARS` chars and no matching active vow produce vow-creation suggestion in `narrative_threads` | Purpose suggests a quest — goal-carrying NPCs prompt vow creation | — | Navigational | REQ-361, REQ-077, REQ-289 |
| Faction → Vow | P20 | Faction goals intersecting known entities/locations from lore or story journal produce vow-creation suggestion in `narrative_threads` | Faction purpose suggests quests — faction goals intersecting known entities prompt vows | — | Navigational | REQ-362, REQ-233, REQ-289 |
| Secret → World | P21 | Secrets with `world_target` room ID match triggers against room description; surfaced as `[world-linked]` in `narrative_threads` | Secrets are anchored to places — world-target secrets link to Holodeck rooms | — | Navigational | REQ-363, REQ-234, REQ-195 |
| Faction → World | P22 | Factions with `territory` room IDs surface tagged `[territorial]` in `narrative_threads` when scene location matches | Faction turf defines presence — territorial factions surface when scene matches | — | Navigational | REQ-364, REQ-233, REQ-195 |
| Countdown → Scene | P39 | Countdown fire with scene scope updates the current scene description — countdown `world_effect` type `"scene"` mutates the scene state | The clock changes the scene — countdown fire updates scene description | — | Mechanical | REQ-369 |
| Lore → Scene | P40 | Active lore entries with current-scene triggers surface the lore content in the scene description tagged `[lore-relevant]` | What you know colors what you see — active lore surfaces in scene description | GM-only (GM surface), Player-visible (shared-scope lore) | Navigational | REQ-369 |
| Scene → NPC | P41 | Active combat state (REQ-043) shifts NPC disposition toward hostile; `social` scene type shifts toward friendly; `exploration` scene type shifts toward neutral — advisory surfaced in `narrative_threads` | The scene shapes the cast — scene type drives NPC disposition advisories | — | Navigational | REQ-369, REQ-043, REQ-075 |
| NPC → Scene | P42 | NPC presence in the current scene surfaces in `characters_present` field — NPCs whose `location` matches the active room auto-register | Characters define the scene — NPC presence registers in characters_present | GM-only (mutation); Player-visible (read) | Mechanical | REQ-369, REQ-075 |
| NPC → Countdown | P4 | Goal-carrying NPCs in the current scene produce countdown-advancement advisory in `narrative_threads` when their goal-text length is at or above `TTRPG_NPC_URGENCY_THRESHOLD` | NPC urgency drives the clock — goal-carrying NPCs suggest countdown advancement | — | Navigational | REQ-369, REQ-077 |
| Player Signal → Pacing Window | P43 | `manage_character (action: signal, "pace", "faster")` reduces TTRPG_PACING_WINDOW; "slower" increases it; "normal" restores default | The operator controls the story's rhythm — player pacing signals adjust the window | Session-scoped (write); GM-visible (read via spec_health) | Mechanical | REQ-069 |
| Narrative Directive → Pacing Window | P44 | Directive text containing pacing keywords ("faster", "slower", "brisk", "leisurely") adjusts TTRPG_PACING_WINDOW | The GM sets the story's tempo — directive pacing keywords adjust the window | GM-only | Mechanical | REQ-081 |
| Narrative Directive → NPC Autonomy | P45 | Directive text containing autonomy keywords ("NPCs act independently", "characters drive themselves") enables TTRPG_NPC_AUTONOMY; directive text containing disabling keywords disables it | The GM delegates character control — directive autonomy keywords toggle NPC autonomy | GM-only | Mechanical | REQ-081 |
| Narrative Directive → NPC Mind | P45 | Directive text containing NPC-mind keywords ("NPCs think for themselves") enables TTRPG_NPC_MIND; directive text containing disabling keywords disables it | The GM delegates character thought — directive mind keywords toggle NPC auto-play | GM-only | Mechanical | REQ-081, REQ-339d |
| Narrative Directive → Autonomy `[non-property]` | P45 | Directive autonomy keywords also map to `TTRPG_AUTONOMY` and the `manage_staging (action: autonomy)` sliders — "play it safe" sets `safety=safe`, "hardcore mode" sets `safety=hardcore` — text evaluated at resolution time | The operator tunes the AI's grip in plain English | GM-only | Mechanical | REQ-081, REQ-306 |
| Narrative Directive → World in Motion | P46 | Directive text containing reactivity keywords ("the world reacts", "living world", "active factions") enables TTRPG_WORLD_REACTIVITY; disabling keywords disable it | The world comes alive on command — directive reactivity keywords enable world reactivity | GM-only | Mechanical | REQ-081 |
| Narrative Directive → Synthesis | P47 | Directive text containing synthesis keywords ("use voice patterns", "activate lore templates", "use action patterns", "add flavor") maps to the corresponding synthesis module or TTRPG_SYNTHESIS_AUTO_TRIGGER activation | The GM activates story flavor in plain English — directive keywords map to synthesis modules | GM-only | Mechanical | REQ-081, REQ-260 |
| Server Notes → Narrative Threads | P23 | Server notes with `narrative_tag` surface in `badge_briefing` supplementary guidance alongside synthesis items | Server notes advise; they don't act — narrative-tagged notes surface in briefing | — | Navigational | REQ-365, REQ-285 |
| Relationship → NPC | P48 | When a relationship type flips to `hostile` or `rival`, both involved NPCs shift disposition one step toward the new type — `hostile` → disposition shifts hostile, `rival` → disposition shifts suspicious | Betrayal changes how the cast behaves — relationship flips shift NPC disposition | — | Mechanical | REQ-369, REQ-236, REQ-075 |
| Player character (Roster) ↔ NPC | P24 | Player character entities and NPCs sharing scene presence produce interaction advisories in `narrative_threads` with relationship-creation suggestions when entity background or goals overlap NPC domains | The player and the cast share the same room — entity-NPC co-presence produces interaction advisories | Player-visible (read own-entity interactions); GM-visible (all) | Navigational | REQ-369, REQ-307, REQ-308, REQ-345 |
| Faction → World in Motion | P30 | Faction goal milestones surface alongside NPC goal pursuits in `badge_briefing` World in Motion — GM may accept (advances faction clock), defer, or dismiss | Faction purpose drives the story — faction goals surface alongside NPC goals | — | Narrative | REQ-338, REQ-339, REQ-233a |
| Autonomous Countdown → Story Journal | P31 | Faction clock fire produces `[faction-event]` story journal `consequence` entries surfaced in `manage_context (action: recap)` and `badge_briefing` narrative context | Faction momentum becomes story memory — clock fire records journal entries | — | Navigational | REQ-338, REQ-246 |
| Story Journal → NPC | P33 | `consequence` or `moment` entries referencing an NPC by name flag that NPC for goal-pursuit suggestion in next World in Motion cycle — past events prompt current NPC behavior | Past events remind NPCs of unfinished business — journal entries prompt NPC goal pursuit | — | Navigational | REQ-246, REQ-339 |
| Story Beats → NPC | P41 | Beat transitions drive NPC disposition advisories — `climax` beat shifts combat-ready NPCs toward hostile, `denouement` shifts all NPCs toward neutral — surfaced in `narrative_threads` | The dramatic structure shapes the cast — beat transitions drive NPC disposition advisories | — | Navigational | REQ-335, REQ-353, REQ-075 |
| Scene → Faction | P41 | Scene type and atmosphere surface faction-relevant advisories in `narrative_threads` — active combat state (REQ-043) highlights aggressive faction goals, social scenes highlight faction alliances and negotiations | Factions loom larger when the scene matches — scene type highlights relevant faction activity | — | Navigational | REQ-233, REQ-043, REQ-087 |
| Server Notes → Countdown | P49 | Server notes with temporal urgency keywords ("imminent", "within hours", "by dawn") suggest countdown creation in `narrative_threads` when scene scope matches or note is unscoped | The GM's notebook can drive the clock — temporal urgency notes suggest countdowns | — | Navigational | REQ-365, REQ-285, REQ-073 |
| Narrative Directive → Story Beats | P55 | Directive beat-retention keywords ("keep more beats", "trim the arc") adjust TTRPG_STORY_BEAT_WINDOW | The GM controls how much story the briefing recalls — directive keywords adjust beat retention | GM-only | Mechanical | REQ-081, REQ-337 |
| Narrative Directive → Campaign Memory | P56 | Directive campaign-memory keywords ("more campaign notes", "fewer campaign notes") adjust TTRPG_CAMPAIGN_MEMORY_MAX_FACTS | The GM controls how much the briefing remembers — directive keywords adjust the fact budget | GM-only | Mechanical | REQ-081, REQ-310 |
| Narrative Directive → Story Journal | P57 | Directive recording keywords ("auto-record moments", "stop auto-recording") toggle TTRPG_AUTO_RECORD | The GM controls what the story remembers — directive keywords toggle automatic journaling | GM-only | Mechanical | REQ-081, REQ-405 |
| Narrative Directive → Available Actions [non-property] | P58 | Directive action-quantity keywords ("more options", "fewer options") adjust TTRPG_MAX_AVAILABLE_ACTIONS | The GM controls how many choices the story offers — directive keywords adjust the action budget | GM-only | Mechanical | REQ-081, REQ-084 |
| Narrative Directive → Guidance Profile [non-property] | P58 | Directive guidance keywords ("keep it lean", "full guidance") select TTRPG_GUIDANCE_PROFILE | The GM sets how much scaffolding the narrator receives — directive keywords select the guidance profile | GM-only | Navigational | REQ-081, REQ-412a |
| Narrative Directive → Surface Profile [non-property] | P60 | Directive catalog keywords ("show all tools", "use a small catalog") select TTRPG_SURFACE_PROFILE | The GM controls how much of the tool catalog the narrator sees — directive keywords select the surface profile | GM-only | Navigational | REQ-081, REQ-570 |
| Narrative Directive → Narration Validation [non-property] | P59 | Directive validation keywords ("validate my narration", "narrate freely") toggle TTRPG_NARRATION_VALIDATION | The GM tunes the server's safety gates in plain English — directive keywords toggle pre-narration validation | GM-only | Mechanical | REQ-081, REQ-312 |
| Narrative Directive → State Gate [non-property] | P59 | Directive state keywords ("warn on state drift", "block on state drift") set TTRPG_STATE_GATE | The GM tunes the server's safety gates in plain English — directive keywords set the state-drift gate | GM-only | Mechanical | REQ-081, REQ-403 |
| Event Log → Lore | P16 | Event-log entries whose observations match lore triggers promote to knowledge-carrying records carrying their contributing source ordinals | Remembered observations become known facts with provenance | — | Navigational | REQ-460 |
| Event Log → NPC | P33 | Event-log entries referencing an NPC surface in that NPC's memory and goal-pursuit advisories | What was observed of a character becomes what the character remembers | — | Navigational | REQ-460 |
| Evidence → Belief State | P54 | Admitted evidence reconciles into a belief stance, preserving support and opposition; governed by TTRPG_BELIEF_RECONCILIATION, TTRPG_BELIEF_ACCEPT_THRESHOLD, and TTRPG_BELIEF_DECISION_MARGIN | What the character gathered becomes what they believe | GM-only | Navigational | REQ-465, REQ-466 |
| Belief State → Lore | P54 | An accepted belief promotes to the entity's knowledge with its evidence provenance | What the character believes becomes what they know | GM-only | Navigational | REQ-461, REQ-462 |
| Belief State → Scene | P40 | Beliefs relevant to the current scene surface in the scene's knowledge rendering | What the character believes colors what they notice | GM-only | Navigational | REQ-472 |
| Causal State → Scene | P13 | An admitted causal transition triggers the scene-transition hook; governed by TTRPG_CAUSAL_VALIDATION and TTRPG_CAUSAL_LATENT_TRANSITIONS | Entering a new location is a scene change | GM-only | Mechanical | REQ-486, REQ-488 |
| Transition Ledger → Lore | P16 | Recorded transition outcomes promote to knowledge-carrying records with their causal provenance | What happened becomes a known consequence | GM-only | Navigational | REQ-491, REQ-492 |
| Knowledge Corpus → Lore | P54 | A consumed corpus document promotes to knowledge-carrying records carrying its acquisition-ledger provenance | Reference material becomes known facts | GM-only | Navigational | REQ-500, REQ-501 |
| Agent Tasks → NPC | P29 | An active agent task triggers immediate goal pursuit and disposition updates on its owning NPC; governed by TTRPG_AGENT_AUTONOMY | Ticking tasks drive character action | GM-only | Mechanical | REQ-529 |
| Perception Ledger → Lore | P16 | Perceived events promote to knowledge-carrying records | What was perceived becomes what is known | GM-only | Navigational | REQ-540, REQ-541 |
| Event Log → Subjective Memory | P61 | An explicit GM recall (`subjective_recall`) raises a record's score through TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_BONUS and TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_MAX, and resets its decay anchor under TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE | Dwelling on a memory keeps it vivid | GM-only | Mechanical | REQ-653, REQ-654 |

**Admission decisions.** A causal proposal carries one admission decision (REQ-485):
`admitted`, `admitted-with-latent-transition`, `rejected-impossible`, `conflict`,
`underdetermined`, `fork-required`, or `epistemic-only`. `underdetermined` marks a
recorded but undecided proposal; `admitted-with-latent-transition` is provisional
and flagged rather than silent.

##### 7.7.1b Coupling curation

The coupling table (§7.7.1a) is the canonical set of cross-property couplings.
Each row instantiates an archetype pattern rule from §7.7.0 — the pattern rules
define interaction categories; the table instantiates them as specific
property-group pairs. The table is curated — not every combinatorially possible
archetype-pair instantiation is a meaningful coupling.

`npm run validate` SHALL verify that every pattern rule in §7.7.0 (P1–P61,
excluding content-source-excluded rules) has at least one coupling row in
§7.7.1a. A pattern rule with zero coupling rows is a spec defect. Every
archetype token in a pattern rule's source or target column SHALL resolve to an
archetype the §7.7.0 taxonomy defines or to a surface the §7.7.0a registry
declares; an
unresolvable token makes its rule unmatchable and is a spec defect. A coupling
row citing a pattern rule whose source or target archetypes do not match the
row's property-group archetypes is a spec defect. A coupling row whose
property-pair column carries the `[non-property]` marker is a single-property
snapshot or tool-delegation workflow, not a cross-property coupling — it is
exempt from archetype matching but still counts toward its pattern rule's
coupling-row coverage.

Content source groups (Adventure, Adventure Scene Waypoint, Adventure Index,
Codex) are excluded — their populated property groups couple via their own
archetype rules (§7.7.0). Session-scoped groups (GM Context, Notes, Server
Notes) couple per their pattern rules (P17, P23, P32); pairs not covered by
those rules produce no couplings. Input-validation workflows —
character-creation step-by-step decisions (REQ-104, REQ-151, REQ-152),
confirmation prompts (`manage_novel (action: end)` REQ-140, `manage_archive (action: checkpoint_restore)` REQ-241,
`manage_diagnostics (action: compact)` REQ-239), and parser command disambiguation (§5.10) — are
single-property input workflows, not cross-property couplings; they produce no
coupling rows.

The Observer badge (REQ-305) is read-only — the Observer sees all
navigational couplings at GM visibility level and no mechanical couplings.
Dual-scope rows marked "GM-only (mutation); Player-visible (read)" are
GM-only for Observer: the Observer does not mutate state.

A coupling marked "Navigational" means it affects only guidance surfaces
(`badge_briefing`, resource rendering, suggestion tools) and does not influence
mechanical resolution (dice, HP, conditions). A coupling marked "Mechanical"
means it directly affects state mutation or tool behavior. A coupling marked
"Narrative" means it affects narrative coherence and is verified during the
G7 narrative coherence attestation (REQ-346); narrative couplings do not
block mechanical Pattern Buffer sub-workflows. When a source
property changes, navigational and narrative couplings update on the next
resource read; mechanical couplings take effect at the moment of the
triggering mutation.

### 7.8 Guidance and badge knowledge

| Aspect | Rule | Source |
|--------|------|--------|
| Attribution | Marker-attributed (heading tag), inferred (heading text), or shared (no signal) | REQ-016 |
| Records | Verbatim source text, anchor, badge scope, confidence, attribution method | REQ-016 |
| Surface | `guidance://player`, `guidance://game_master`, `guidance://shared`; individual at `guidance://<badge>/<anchor>` | REQ-022 |
| Briefing | `badge_briefing` composes guidance, state, lore, registry — badge-filtered, GM-overridable ordering (REQ-082) | REQ-109 |

Guidance is quoted inert data — it never influences tool behavior or model extraction.

### 7.9 Derived-surface algorithms

These algorithms define how a conformant server derives the observable results
required by the citing REQ. They are deterministic; none reads the clock,
network, or model output.

**7.9a Context-ledger packing.** The ledger sections and their classes are
`tool_catalog` and `registered_prompts` (stable), `resource_directory`
(stable), `scene_state` and `memory_tiers` (semi-stable), and
`last_tool_output` (volatile). `context_report` orders optional sections by
ascending priority: `last_tool_output`, `resource_directory`, `scene_state`,
`memory_tiers`. Required sections (`tool_catalog`, `registered_prompts`)
are never dropped. To fit `budget_tokens`, the allocator drops optional
sections from the lowest priority upward — `last_tool_output` first — until the
packed total fits. If the required sections alone exceed the budget, the report
marks the result as not fitting and names the overflow.

**7.9b Compression-tier assembly.** `recap` packs tiers in priority order —
campaign, recent, session, arc — and, when `budget_tokens` is supplied, drops
tiers in the reverse order (arc first, campaign last) until the estimated cost
fits. The estimate is one token per four UTF-8 characters. A dropped tier is
named in a `[truncated]` marker.

**7.9c Citation verdicts.** For each stored synthesis item, `verify` applies
this order: no `quoted_excerpt` → `unsupported` (`excerpt-absent`); no stored
`source_snapshot` contains it → `unsupported` (`excerpt-not-in-source`); zero
shared content tokens with the claim → `unsupported` (`no-overlap`); fewer than
half the excerpt's tokens in the claim → `weak` (`low-overlap`); otherwise
`pass` (`supported`). An item citing `novel://` is `pass` (`internal-source`)
without a source check.

**7.9d Integrity hashes.** `state_hash` is the canonical state hash of REQ-601.
`payload_hash` is SHA-256 over the canonical JSON of the exported payload with
the `integrity` member removed. `audit_hash` is SHA-256 over the concatenation
of each audit entry's `timestamp`, `tool`, `args`, and `hash`, in log order.
When `TTRPG_EXPORT_SIGNING_KEY` is set, the signature is HMAC-SHA256 over
`payload_hash + state_hash + audit_hash`. Artifact provenance signatures use the
same HMAC-SHA256 construction with `TTRPG_ARTIFACT_VERIFY_KEY`: a package
manifest's signature covers its canonical manifest JSON without the signature
member (REQ-446), and an adventure module's signature covers its declared
`content_hash` string (REQ-617).

**7.9e Subjective recall scoring and assembly.** A memory record scores
`decayed_salience + recency + origin + reinforcement`, each term an integer.
`decayed_salience` is the record's salience scaled by
`2^(-distance / TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE)` and rounded, where
`distance` is measured from the decay anchor (REQ-653). `reinforcement` is
`min(count, TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_MAX) × TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_BONUS`
(REQ-654). `recency` is
`max(0, round(200 × (1 − distance / max(1, logLength))))`, where `distance` is
the event-log head ordinal minus the record's ordinal and `logLength` is the
number of retained event-log entries; a record citing no event contributes 0.
`origin` contributes 60 for witnessed, 40 for told, 20 for inferred, and 0 for
authored. Equal scores order by descending event ordinal, then ascending record
identifier. The section admits records whole in score order until the record cap
or the token budget binds, and the omitted count covers only records the
calling badge can see. Three markers are distinct: `[truncated <tier> tier
omitted at this budget]` names a dropped ladder tier (7.9b), `[truncated] N
memories omitted at budget` names a record count, and `[evicted #<ordinal>]`
names a record whose cited event the log no longer retains.

