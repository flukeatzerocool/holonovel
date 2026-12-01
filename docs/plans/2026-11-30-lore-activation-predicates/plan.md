Depth: standard · Changes how the software behaves: yes · Read time: ~4 min

## 1. What you asked for
*Did I get this right?*
Turn the accepted Weaver-borrowing pitches into one scheduled increment: a simple when-eligible rule on lore entries, an always-on flag, and the fix for the health report claiming the lore section has content when nothing renders.

## 2. What changes for you
*Is this the change you expected?*
- A lore entry can say when it is eligible — a countdown, party size, or a room — and fires by itself. Keyword triggers keep working as they do now.
- An entry can be marked always-on, so core facts no longer need a fake keyword planted in the scene text.
- The health report stops reporting lore content for a section that renders nothing, and the lore budget resets instead of showing a stale figure.
- No new tool and no new configuration variable.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: the condition is a positive activation signal, and both lore features ship as one increment — both accepted 2026-11-30.
1. **One comparison, not an expression language.** *Rejected:* AND/OR nesting and arithmetic. Why: a closed grammar stays auditable and leaveable. **Recommend: one comparison; compose by adding entries.**
2. **A condition adds activation; it does not gate keywords.** *Rejected:* AND-gating keyword matches. Why: condition-only entries would be dead on arrival. **Recommend: positive signal.**
3. **Badge identity is not a condition path.** *Rejected:* letting content test the active badge. Why: badge gating is a security boundary. **Recommend: exclude it.**
4. **No save-format bump.** *Rejected:* a version-3 migration. Why: both fields are optional and normalize on read. **Recommend: additive load-time defaults.**
5. **Character stats wait.** *Rejected:* including them now. Why: a stat's type is unknown until an entity is imported, so the write-time type check cannot be honest. **Recommend: countdown, party size, and world room/counters only.**

## 4. What could go wrong
*[my homework]*
- **The grammar grows one operator at a time.** You would notice new expressions in lore content. Guard: unknown path or type mismatch refuses at write; any expansion needs a new requirement. Likelihood: medium.
- **Always-on entries eat the lore budget.** You would notice a briefing where triggered lore stops appearing. Guard: constant entries are counted and their tokens reported in the health report. Likelihood: medium.
- **Line shifts break the evidence anchors.** You would notice a red anchor gate. Guard: in-place edits, then the anchor repair tool with a declared offset. Likelihood: medium.
- **Case against doing this at all:** the spatial case is already covered by world-target activation plus a reveal; the countdown and party-size need is assumed, not observed. Likelihood: medium.

## 5. What it costs
*[my homework]*
- One session, one commit; three code files (one new), two spec sources, three test harnesses, plus regenerated artifacts and anchor carriers; ~250–400 changed lines — estimated.
- No running cost, no new tool, no new environment variable; rollback is one revert — known (additive optional fields).
- Manual step: none beyond the normal gate run.

## 6. What I need from you
*[my homework, yours to overrule]*
- **How wide the first path vocabulary is.** Default: party size, countdown remaining/total, world room and counters. Scene type is deferred because it is a list; character stats are deferred because their type is not knowable until an entity is imported.
- **Whether constant entries count against the lore budget.** Default: yes, they are rendered content and should be visible in the budget report.

<!-- end decision brief -->

# Plan — Lore activation predicates (`condition`, `constant`) and section-content parity

Session 2026-11-30. Roadmap item: `ROADMAP.md:26-37`. Depth: standard.
Rollback cost: 1. Baseline: `npm run check:fast` → `53 passed, 0 failed`,
`check:fast: PASS` at HEAD `9e0f729` (World clock landed; re-measured
2026-12-01). The working tree carries the planned `ROADMAP.md` edit and the
untracked increment directory.

## Context

What is true today:

- Lore activation is keyword text, a live sticky counter, or a `world_target`
  match. There is no state predicate and no always-on path:
  `holonovel/src/index.ts:972-989` (`loreActiveForSection`).
- `LoreEntry` carries `priority`, `sticky`, `sticky_remaining`, `enabled`,
  `group`, `visibility`, `known_by`, `source`, `world_target` — no condition or
  constant: `holonovel/src/core/state.ts:326-346`.
- The spec contract is keyword activation with a world-target exception:
  `spec/02-requirements.md:2715` (REQ-083a), `:2737` (REQ-328a). Sticky decay
  is `:2731` (REQ-155a). The macro path vocabulary is REQ-085a at `:2929`.
- Two surfaces share the activation predicate: badge briefing
  (`index.ts:997-1015`) and rich-detail newly-active keys (`:1019-1026`).
  Knowledge state (`:1051-1065`) deliberately re-implements keyword matching for
  learned knowledge and is out of scope.
- `party.size` is `novel.entities.size` (`index.ts:3588`), so a condition over
  the v1 paths is a pure function of Novel state.
- The lore section declares `hasContent: (c) => c.novel.lore.size > 0`
  (`index.ts:14467-14475`) while `composeLoreSection` returns `""` when no
  entry is active (`:1013`). `spec_health.section_tokens.has_content` reads
  that predicate (`:12275-12279`, `:15087-15094`; REQ-186a at
  `spec/02-requirements.md:2709`).
- `recordedLoreBudget` is only assigned when the section renders
  (`index.ts:992`, `:1012`); `spec_health.lore_budget` falls back to the last
  value or the max (`:12140`). A section that stops rendering keeps a stale
  figure.
- The global budget is `TTRPG_MAX_LORE_TOKENS` (`spec/04-runtime.md:185`;
  `state.ts:1127`, `:1187-1191`). Grouped budgets are out of scope.
- Interchange fields are enumerated in Appendix L
  (`spec/appendices-reference.md:2803`); `condition` and `constant` must be
  added there or export/import drops them.
- Tests: T83 lives in `holonovel/scripts/test-narrative.ts:1353`; T225 lives in
  `holonovel/scripts/test-output-contracts.ts:2105` (duplicated in
  `test-backfill.ts:1488`); `test-briefing.ts` is the natural home for a new
  activation test.
- Next free test ID is T813: the World clock increment landed T810–T812 at HEAD
  `9e0f729`, and no T813 exists.
- `index.ts` is large and carries evidence anchors across `holonovel/scripts`:
  the four holosuite libraries and `test-playtest.ts`. `state.ts:124` is the
  migration entry. Adding interface lines shifts anchors, so the anchor repair
  step is mandatory (§ Verification).
- The §5 map (`spec/02-requirements.md:16`) lists the family as `080–087`, and
  the Pattern Buffer coverage map already has `REQ-083 | S16, S32`
  (`spec/03-build.md:1560`), so the new parts need no new map row.

## What changes

A lore entry gains two optional fields. `condition` is one comparison between a
scalar state path and a literal; it is a fourth positive activation signal, so
an entry fires when its keywords match, its sticky counter is live, its world
target matches, **or** its condition holds. `constant` marks an entry active on
every evaluation regardless of those four signals, while visibility, presence,
and the token budget still apply.

The section registry's lore predicate and the renderer both consume one pure
selector that applies the activation filter and the token budget. `has_content`
is therefore true only when at least one line survives the budget. The budget
recorder resets at the start of each briefing composition, so an omitted section
reports zero rather than the last rendered figure.

**Out of scope** (recorded, not scheduled): knowledge-state lore stays
keyword-triggered (REQ-286/308); entity-stat conditions; insertion order,
per-group budgets, history scanning, and content namespaces (the deferred or
rejected Weaver pitches).

The save format stays `2`: both fields are optional and normalization happens in
`migrateNovelData`, matching the additive precedent set by `visibility` and
`known_by` (plan `2026-11-07-lore-visibility`).

## Files expected

- `spec/02-requirements.md`
- `spec/appendices-reference.md`
- `spec/build-phase-map.md`
- `holonovel.md`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/src/generated/contract-fingerprints.ts`
- `spec/audit/req-coverage.md`
- `spec/audit/evidence-linkage-baseline.json`
- `spec/audit/tool-surface-baseline.json`
- `spec/audit/tool-surface-replay.json`
- `holonovel/DECISIONS.md`
- `holonovel/src/core/lore-condition.ts`
- `holonovel/src/core/state.ts`
- `holonovel/src/index.ts`
- `holonovel/scripts/test-briefing.ts`
- `holonovel/scripts/test-narrative.ts`
- `holonovel/scripts/test-output-contracts.ts`
- `holonovel/scripts/test-playtest.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `holonovel/tool-definitions.json`
- `ROADMAP.md`
- `CHANGELOG.md`
- `docs/plans/2026-11-30-lore-activation-predicates/plan.md`
- `docs/plans/2026-11-30-lore-activation-predicates/tasks.md`
- `docs/plans/2026-11-30-lore-activation-predicates/aar.md`

## Files excluded

- `spec/audit/action-conflicts-baseline.json` — no new action or overload.
- `holonovel/AGENTS.md` — the tool count and action list are unchanged; only
  parameter descriptions move.
- `holonovel/tool-surface-registry.json`, `holonovel/tool-disambiguation.json`
  — no tool added, removed, or renamed.
- `holonovel/tool-routing.json` — intent routing is unchanged by two optional
  parameters; a routing drift reported by `surface-replay` is handled through
  the replay re-record step, not a silent rewrite.

## Decisions

- **D1 — One comparison per entry.** Grammar: `path op literal`, with
  `op ∈ {==, !=, <, <=, >, >=}`; `==`/`!=` on any path, ordering only on numeric
  paths. No nesting, arithmetic, or boolean chains. Rejected: a general
  expression parser (unbounded authoring surface, untestable by shape checks).
- **D2 — Condition is a positive signal (OR).** Activation order: enabled →
  constant → keyword → sticky → world target → condition. Rejected: AND-gating
  the keyword path (condition-only entries become unreachable). Accepted by the
  user 2026-11-30.
- **D3 — Path vocabulary is a closed scalar set.** Fixed paths: `party.size`,
  `world.room` (string), `world.room_count`, `world.thing_count`; structural:
  `countdown.<name>.remaining`, `countdown.<name>.total`. `party.size` resolves
  from `novel.entities.size` (`index.ts:3588`). `badge.active` and entity stats
  are excluded; entity stats return when the ruleset schema can supply the type
  at write time. `spec_health` enumerates the valid roots so a caller can
  discover them without probing an error. Rejected: exposing the badge (content
  would probe the security boundary); citing the macro vocabulary (REQ-085a
  lists `entity.<stat>` and omits `world.*`, while the expander does the
  reverse).
- **D4 — Write-time validation, read-time tolerance.** Unknown root, ordering on
  `world.room`, or a literal type mismatch returns `[ERROR] [INVALID_INPUT]`
  at `set`/`update` and enumerates the valid roots. A countdown path that no
  longer resolves evaluates false and appears in
  `spec_health.lore_conditions_unresolved` as `{key, path}`.
  `manage_lore (action: import)` validates each incoming condition and imports
  the entry with a `[WARNING]` when the condition is invalid. Rejected: refusing
  the whole entry at read (a removed countdown must not make a Novel
  unloadable).
- **D5 — String comparison is case-insensitive; numeric comparison is numeric.**
  Matches room-name resolution and keyword matching. Rejected: byte-exact
  strings (a `Vault`/`vault` mismatch would be a silent trap).
- **D6 — No save-format bump.** `migrateNovelData` normalizes
  `condition` to a non-empty string or `undefined`, and `constant` to `true`
  only when the stored value is `true`. Rejected: a version-4 branch (no shape
  change; the World clock increment already took the format to `3`, and this
  increment stays at `3` because both fields are optional).
- **D7 — Constant wins over the other signals; budgeted.** A constant entry is
  active even when its condition is false, and it supersedes sticky decay for
  that entry (REQ-155a continues to govern non-constant entries). It counts
  toward `TTRPG_MAX_LORE_TOKENS`, and `spec_health.lore_constants` reports
  `{count, tokens}`. Rejected: exempting constants from the budget (silent
  context growth).
- **D8 — `has_content` means "at least one line renders".** The shared selector
  applies visibility, presence, activation, and the budget, so a section whose
  entries are all filtered or over budget reports `has_content: false` and
  renders nothing. REQ-186a's "runtime content" is amended to "renderable
  content" with the budget clause and a lore-specific predicate sentence; T225
  asserts the two surfaces agree under a fitting and an over-tight budget.
- **D9 — One increment, no new tool or config.** Parameter additions leave the
  37-tool budget and the REQ-137a classification untouched.

## Contract changes

```ts
// holonovel/src/core/state.ts — additive optional fields
export interface LoreEntry {
  // ...existing fields
  condition?: string;   // REQ-083g — one comparison over a closed scalar path
  constant?: boolean;   // REQ-083h — always active; budgeted
}
```

```ts
// holonovel/src/core/lore-condition.ts — new pure module
export type LoreCondition = { path: string; op: string; literal: string | number };
export type ConditionOutcome = { ok: boolean; unresolvedPath?: string };
export function parseLoreCondition(text: string): LoreCondition | { error: string };
export function evaluateLoreCondition(text: string, novel: NovelState): ConditionOutcome;
export function validConditionRoots(): string[]; // for INVALID_INPUT enumeration
```

```ts
// holonovel/src/index.ts — activation and registry wiring
function loreActiveForSection(novel: NovelState, entry: LoreEntry): boolean;
type LoreLine = { key: string; text: string };
function selectLoreLines(novel: NovelState, badge: Badge): { lines: LoreLine[]; usedChars: number; omitted: number };
// selector = loreVisible + lorePresenceSatisfied + loreActiveForSection + budget
// budget = state.maxLoreTokens (the accessor is module state; T813/T225 set it deliberately)
// composeLoreSection formats selectLoreLines(...).lines and records the budget from its counts
// registry hasContent: (c) => selectLoreLines(c.novel, c.badge).lines.length > 0
// composition loop (before the BRIEFING_SECTIONS iteration): recordedLoreBudget = null
```

`spec_health` gains three fields: `lore_conditions_unresolved`
(`Array<{key, path}>`), `lore_constants` (`{count, tokens}`), and
`lore_condition_paths` (the valid roots, for discovery without an error
probe). All are computed by pure scans of the active Novel.

### Spec text (draft)

**REQ-083g — State-condition activation.** Lore entries SHALL accept an optional
`condition` — one comparison between a scalar state path and a literal. The path
SHALL be a closed scalar: party size, a countdown's remaining or total ticks, the
world room, or a world room or thing count; `badge.active` and entity stats are
excluded. A condition is a fourth positive activation signal beside keywords,
sticky counters, and world targets. `manage_lore (action: set|update)` SHALL
reject an unknown root, a malformed path, or ordering on a text path, enumerating
the paths. A path that no longer resolves SHALL leave the entry inactive
and SHALL appear in `spec_health`. An entry imported with an invalid condition
SHALL import with a `[WARNING]` and drop the condition. Evaluation
SHALL be a pure function of Novel state. _Check:_ T813.

**REQ-083h — Constant lore entries.** Lore entries SHALL accept an optional
boolean `constant`, defaulting to false. A constant entry SHALL be active on
every evaluation regardless of its triggers, sticky counter, world target, and
condition, and SHALL remain subject to visibility gating, presence scoping, and
the lore token budget. `spec_health` SHALL report the constant entry count and
their rendered tokens. *Acceptance criterion:* an entry created with no triggers
and `constant: true` appears in the Game Master briefing and, when `visibility`
is `gm_only`, does not appear for the Player badge; its rendered tokens count
toward `lore_budget` and `lore_constants` reports it. _Check:_ T813.

REQ-186a is amended in place; the part carries no check trailer because the
family's check is on REQ-186b (`_Check:_ T225).

**REQ-186a — Section token discoverability (Part a).** The valid section token
set SHALL be discoverable without triggering an error. `spec_health` SHALL
include a `section_tokens` field listing every valid token with its
corresponding REQ-109 group name and whether the group currently has renderable
content in the active Novel. For a group subject to a token budget, a section
whose entries are all omitted SHALL report no content. The lore group's
predicate SHALL reflect visibility, presence, activation, and budget. The
`manage_context (action: discover)` action, when queried with `"briefing"` or
`"section ordering"`, SHALL enumerate the valid token set.

## Phases

1. **Red test.** Add T813 to `holonovel/scripts/test-briefing.ts`: condition
   false/true, condition-only entry, unknown root refused, ordering on the room
   path refused, removed-countdown path inert and reported, constant entry with
   no triggers, constant hidden from the Player badge, `lore_constants` count
   and tokens, and a budget too tight to fit any entry (section omitted,
   `lore_budget` zero, `has_content` false). Run
   `npm --prefix holonovel run test:briefing` → fails.
2. **Condition module.** `src/core/lore-condition.ts`: parser, evaluator, root
   list. Pure; no state writes; no model calls.
3. **State shape.** `state.ts`: add the fields; normalize in
   `migrateNovelData` (`:124`); probe a legacy save.
4. **Lifecycle.** `index.ts`: `MANAGE_LORE_SCHEMA` gains `condition` and
   `constant`; `set` defaults/preserves; `update` assigns; `list`, `get`,
   `export`, and `import` carry both (import validates each condition and warns
   while importing the entry without an invalid one); parameter descriptions
   name the contract.
5. **Activation and health.** `loreActiveForSection` gains the constant
   short-circuit and the condition signal; `spec_health` computes
   `lore_conditions_unresolved`, `lore_constants`, and `lore_condition_paths`.
6. **Section parity.** Add `selectLoreLines` (visibility + presence + activation
   + budget); `composeLoreSection` formats its lines and records the counts; the
   registry `hasContent` uses `.lines.length > 0`; reset `recordedLoreBudget`
   before the composition loop.
7. **Spec.** Add REQ-083g/h; amend REQ-186a ("renderable content" plus the
   budget clause); add T813 and extend T83 (budget resets to zero when nothing
   renders) and T225 (parity under a fitting and an over-tight budget, badge set
   explicitly); add both fields to Appendix L; assemble.
8. **Regeneration and records.** Regenerate the coverage register, requirement
   index, tool definitions, surface baseline, and (through `build-order`) the
   contract fingerprints and G7 attestation; refresh the DECISIONS action and
   token counts; run `npm run surface-replay` and re-record
   `spec/audit/tool-surface-replay.json` only on a reported drift; run
   `npm run validate` and regenerate
   `spec/audit/evidence-linkage-baseline.json` only if it reports unclassified
   linkage rows; add the DECISIONS data-format note; remove the ROADMAP section;
   author the CHANGELOG block.
9. **Verify and close.** Run the harnesses, `assemble && check:fast`,
   `build-order`; repair anchors; write the AAR; `session:close`.

## Blast radius

| File | Change | Size |
|---|---|---|
| `holonovel/src/core/lore-condition.ts` | new parser/evaluator | M |
| `holonovel/src/core/state.ts` | two optional fields, migration normalize | S |
| `holonovel/src/index.ts` | schema, handlers, activation, health, selector, budget reset | M |
| `holonovel/scripts/test-briefing.ts` | T813 | M |
| `holonovel/scripts/test-narrative.ts` | T83 extension | S |
| `holonovel/scripts/test-output-contracts.ts` | T225 extension | S |
| `holonovel/scripts/test-playtest.ts` | anchor repath | S |
| `spec/02-requirements.md` | REQ-083g/h, REQ-186a amendment | S |
| `spec/appendices-reference.md` | T813, T83, T225, Appendix L | M |
| `spec/build-phase-map.md`, `holonovel.md`, `g7-attestation.ts` | regenerated | S |
| `spec/audit/req-coverage.md`, `evidence-linkage-baseline.json` | regenerated | S |
| `holonovel/tool-definitions.json`, `spec/audit/tool-surface-baseline.json` | regenerated schema and footprint | S |
| `holonovel/scripts/lib/holosuite-*.ts` | anchor repath | S |
| `holonovel/DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md` | decisions, removal, note | S |
| `docs/plans/2026-11-30-lore-activation-predicates/*` | increment artifacts | S |

Rollback cost: 1 (reversible; additive optional fields; one revert restores the
prior behavior).

## Verification

1. **Red then green.** `npm --prefix holonovel run test:briefing` fails before
   P2 and passes after P6; T813 asserts every condition and constant branch.
2. **Budget and parity.** `npm --prefix holonovel run test:narrative` (T83) and
   `npm --prefix holonovel run test:output-contracts` (T225) pass, including the
   zero-budget reset and the `has_content` agreement under a fitting and an
   over-tight budget.
3. **Legacy probe.** Load a Novel JSON whose lore entries lack both fields in a
   scratch `TTRPG_DATA_DIR`; assert the saved file carries no `condition` and
   `constant: false` semantics, and the entry still activates on keywords.
4. **No regression.** `npm --prefix holonovel run test:adventure` and
   `npm --prefix holonovel run test:security` pass (`@lore` materialization,
   badge clearance).
5. **Anchors.** `npm run check-anchors`; on drift run `npm run fix-anchors`,
   which must repath every carrier it reports (the four holosuite libraries and
   `test-playtest.ts`). If it refuses, run `npm run fix-anchors -- --offset
   <delta> --path holonovel/src/<file>.ts`, then `npm run test:anchor-tooling`.
6. **Aggregate.** `npm run assemble && npm run check:fast` → un-piped
   `check:fast: PASS` (capture the aggregate exit code, not a piped tail).
7. **Full pipeline.** `npm run build-order` → 0 errors; regenerated
   fingerprints, tool definitions, and the surface baseline are current.
8. **Registers.** `npm run validate -- --write-register` and
   `npm run check-req-index -- --write` (or the documented regenerate form);
   the coverage rows bind REQ-083g/h to T813.

## Done bar

**Done bar:** a lore entry with a condition is inactive when the predicate is
false and active when true in the briefing and rich-detail notices; a constant
entry is active with no triggers; `manage_lore` refuses an unknown root or
ordering on the room path with `INVALID_INPUT`; `spec_health` reports unresolved
paths, the constant count and tokens, and the valid roots; `lore_budget` returns
to zero when nothing renders; `section_tokens` lore `has_content` matches the
rendered section under both a fitting and an over-tight budget; T813, T83, and
T225 assert all of it; the ROADMAP item is removed; CHANGELOG, DECISIONS, and
the regenerated artifacts are in one commit; and `assemble && check:fast` plus
`build-order` are green.

## Risks and rollback

- **Risk: grammar creep (medium).** Each new operator or path is a new contract.
  Guard: D1's closed grammar; `validConditionRoots()` is the single catalog; any
  expansion needs a REQ.
- **Risk: budget bloat from constant entries (medium).** Guard: D7 plus
  `lore_constants` (count and tokens) and the T83 assertion.
- **Risk: anchor drift (medium).** `state.ts` and `index.ts` both gain lines.
  Guard: prefer in-place edits, then `check-anchors`, then `fix-anchors` with a
  declared offset; inspect every repathed carrier, including
  `test-playtest.ts`.
- **Risk: the selector and the renderer diverge (medium).** Guard: one
  `selectLoreLines` function feeds both `hasContent` and the render; T225
  asserts the agreement under a fitting and an over-tight budget.
- **Risk: stale lore budget hides a regression (low).** Guard: the reset at the
  composition loop and the T83 zero assertion.
- **Risk: room-path resolution surprises (low).** Guard: D3 reads the active
  entity's room with the scene location as fallback; T813 asserts both.
- **Rollback:** `git revert` the increment commit. Old code ignores the two
  optional fields; no destructive migration.

## Open questions (resolved at execution)

1. **Literal case handling for `world.room`.** D5 recommends case-insensitive;
   confirm against the room resolver during P2.
2. **Room-path fallback order.** D3 recommends the active entity's room, then
   the scene location; confirm with the T813 fixture when the two disagree.

## Evidence

Baseline re-measured at HEAD `9e0f729` (World clock): `npm run status` → version
2026.11.30, 59 unpushed commits, 2 open roadmap items; `npm run check:fast` →
`53 passed, 0 failed`, `check:fast: PASS` (aggregate exit 0). The working tree
carries this increment's `ROADMAP.md` addition (`M ROADMAP.md`) and the untracked
increment directory. Test-ID probe: the spec now uses T810–T812 (World clock);
no T813 exists. Save-format probe: `NOVEL_FORMAT_VERSION = 3`
(`holonovel/src/core/state.ts:45`). Coverage probe: the §5 map lists `080–087`
(`spec/02-requirements.md:16`) and the Pattern Buffer map has
`REQ-083 | S16, S32` (`spec/03-build.md:1560`), so the new parts need no map
row. Purity probe: `partySize: novel ? novel.entities.size : undefined`
(`holonovel/src/index.ts:3588`). Anchor probe: `package.json` exposes
`check-anchors` and `fix-anchors`; the repair form is `--offset <n> --path
<recorded-path>`; carriers include the four holosuite libraries and
`holonovel/scripts/test-playtest.ts:187`. Script-name probe:
`test:briefing`, `test:narrative`, `test:output-contracts`, `test:adventure`,
and `test:security` are the exact `holonovel/package.json` keys.
