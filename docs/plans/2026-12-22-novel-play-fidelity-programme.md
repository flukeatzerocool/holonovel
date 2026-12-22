Depth: deep · Changes how the software behaves: yes · Read time: ~5 min

## 1. What you asked for
*Did I get this right?*
You want one plan split into reviewable increments that fixes Holonovel so novels created, imported, or played through it no longer hit the game defects found in this session's five novel runs, without editing the novels themselves or putting saves or rulesets in git.

## 2. What changes for you
*Is this the change you expected?*
- You can approve ten separately reviewable increments; each leaves a green tree and can be stopped at.
- Creating or importing a broken novel (unreachable rooms, one-way exits, unresolved references) fails early with named defects instead of producing a stuck game later.
- Setting a scene beat no longer moves the party by accident; looking around no longer consumes undo steps or pollutes the audit log; walking around no longer completes faction clocks.
- Endings are represented in state the engine can check instead of prose-only flags, and large checkpoint histories stop making every save slow.
- No save files, ruleset packages, or benchmark scenario data enter the repository.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: no novel or ruleset content in git; do not edit existing novels; behavior changes need a red test and green gate; measured-default rule for any default change.
1. **Parser movement no longer advances all faction clocks.** *Rejected:* keep the behavior and ask authors to work around it. Why: factions complete goals just because the player walks around. **Recommend: only true scene transitions advance faction clocks.**
2. **Endings use structured declarations over existing recorded state, not a new free-form flag store.** *Rejected:* add arbitrary flags. Why: larger specification surface and still allows unreachable flags. **Recommend: structured ending declarations over vow outcome, terminal beat, inventory and countdown conditions; reject unsupported prose-only ending contracts.**
3. **World-graph validation refuses malformed graphs at creation and import.** *Rejected:* warnings only. Why: broken novels would still ship. **Recommend: hard refusal for unresolved references, orphan rooms, and unannotated one-way exits on create/import, with explicit one-way opt-in and warnings on existing saves.**

## 4. What could go wrong
*[my homework]*
- **Stricter graph validation rejects a valid one-way design or an existing fixture.** You would notice import or creation failures naming rooms. Guard: explicit one-way annotation, corpus dry-run over shipped fixtures before enforcement, and warnings on already-saved novels. Likelihood: medium.
- **Spec changes move fingerprints or generated tool definitions.** You would notice stale-hash or definition-sync gate failures. Guard: name the regeneration commands in each spec-touching increment and run the fast gate before commit. Likelihood: medium.
- **Changing checkpoint storage breaks restore, export, or clone.** You would notice checkpoint regression tests or round-trip failures. Guard: preserve existing checkpoint tests, add synthetic large-history coverage, and record before/after figures. Likelihood: medium.
- **Case against doing this at all:** ten increments is substantial maintenance work for defects not every novel hits, and stricter validation may reject content users previously imported. Guard: stop after any increment and keep explicit one-way opt-in. Likelihood: medium.

## 5. What it costs
*[my homework]*
- Ten increments, one session and one commit each; no new dependencies; four increments edit the specification and refresh generated artifacts — estimated.
- Rollback: one revert per increment; every increment is reversible — known.
- Rehearsal and backout: before the persistence-format increment, rehearse migration on a temp copy of a large-history save, record payload/load/verify results, bump the saved format version so the prior host refuses post-increment saves read-only, and verify both old-version load on the new host and new-version refusal on the prior host before merge — estimated.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approve the ten-increment series A–J and the three defaults above.** Default: execute in order A–J and stop after any increment.

<!-- end decision brief -->

# Novel play fidelity programme — 2026-12-22

**Done bar:** increments A–J each land as their own commit with a local `plan.md`, `tasks.md`, and `aar.md` ending `LOOP PAUSED`; every behavior-fix increment (B–I) names a red test observed failing before its fix and passing after (A lands already-tested harness work; J is verification/closeout); commit order is A, B, C, D, E, F, G, H, I, J, each verified by its own post-edit checks and `npm run check:fast`; final state passes `npm run check`, `npm --prefix holonovel run test:all`, `npm run check-gate-table`, `npm run check-registers`, `npm run check-goal-evidence`; every finding below has a terminal disposition; external benchmark runs are clean using temp-only copies of deployed saves and rulesets.

**Scope:** Holonovel engine behavior, creation/import validation, ending/vow authoring state, persistence scaling, and regression coverage needed for the defects exposed by the 2026-12-22 five-novel benchmark runs. Existing deployed novels and rulesets are not edited.

**Out of scope:** editing Ruined Hour, Torre Nosferatu, or Another Bug Hunt content; committing novel saves, ruleset packages, or scenario fixtures; new gameplay systems beyond structured ending validation; changing default configuration values without a measured-default record.

## Evidence preflight

All evidence is `repo` evidence from the 2026-12-22 session unless noted as `user`.

- **Clean baseline of current engine paths.** Five benchmark runs (Torre bundled route, Ruined Hour `e_filed_hole` and `e_publish`, Another Bug Hunt contract and Hinton accord) passed with 0 anomalies, intact audit chains, clean `manage_diagnostics verify`, and passing resolution checks. The defects below are behavior/content-system findings, not failed turn checks.
- **A1.** `holonovel/src/tools/scene-character.ts:640-662` computes `sceneRoomName = location || plan.panels.description` and substring-matches rooms, moving the present party. Reproduced: Another Bug Hunt `manage_scene (action:set, beat:escalation)` at Greta Base Crew Habitat moved the active PC to Samsa VI Landing Zone while `scene_location` stayed Crew Habitat. `spec/02-requirements.md:1853` says omitted fields preserve stored values.
- **A2.** `holonovel/src/tools/world-model.ts:535-538` snapshots for every non-`readOnlyBadge` parser call, including read-only `look`/`read`; `snapshot()` at `holonovel/src/core/state.ts:2478-2501` appends `[snapshot-truncated]` audit entries when the stack is full. Runs recorded 60 such entries in Torre and 41–49 per narrative run, including on `look`.
- **A3.** `holonovel/src/tools/world-model.ts:696-697` calls `advanceSceneTransitionCountdowns` on parser moves; `holonovel/src/tools/combat-states.ts:2380-2390` calls `advanceFactionClocksOnTransition` from it. Ruined Hour Halcyon Instruments clock filled during room walking; Another Bug Hunt recorded 12 faction-clock completions across six factions in one 51-turn run. `spec/02-requirements.md:2222` states faction clocks advance on scene transitions; REQ-125/REQ-198 treat parser moves as scene transitions.
- **B1.** Deployed Another Bug Hunt has unreachable `Greta Base Pantry`, only 12/28 rooms reachable after crossing `Heron Hangar → The Dam`, and asymmetric exits. `holonovel/scripts/lib/playability-model.ts` has static reachability/structure helpers used only by the playability gate; creation/import paths do not invoke equivalent graph checks. `spec/02-requirements.md:3507` states generated worlds must be connected with reverse exits.
- **B2.** `holonovel/src/tools/novel-archive.ts:625-675` validates that exit targets exist, not graph quality; `holonovel/scripts/lib/playability-run.ts` retries a strict import without strict when title-case exit targets fail against lowercase keys.
- **C1.** Ruined Hour `ending_contract` declares five endings and flags (`filed_with_evidence`, `filed_with_hole`, `took_the_jeep`, `struck_deal_with_ainsley`, `recovered_memory`, `confronted_calder`), but no engine state or tool stores/triggers them; endings are adjudicated. Benchmark resolution used vow outcome, terminal beat, and inventory checks.
- **C2.** Ruined Hour `File the story` description lists three milestones while `rank_track` is 20; `spec/02-requirements.md:1682` defines 10 milestones per difficulty rank. Resolving required 20 milestone calls.
- **C3.** Deployed Ruined Hour had `gm_context.countdown_positions` Halcyon 8/10 while canonical `countdowns` ticks were 10/10.
- **D1.** Ruined Hour deployed save: 40.25 MB total; `checkpoints` 20.56 MB (11 snapshots, 0.77–1.96 MB each), `undo_stacks` 2.0 MB, `audit_log` 0.23 MB. Measured per-turn latency: Ruined Hour mean 667–673 ms, moves 1.1–1.4 s, one `take` 1.97 s; Another Bug Hunt mean 29–36 ms; Torre mean 90 ms.
- **E1.** `git status --short` reports four uncommitted files: `CHANGELOG.md`, `holonovel/scripts/benchmark-session.ts`, `holonovel/scripts/lib/session-benchmark.ts`, `holonovel/scripts/test-session-benchmark.ts`. `npm --prefix holonovel run test:session-benchmark` passes 16 tests; `npm run check:fast` passes 70/70 on this tree.
- **E3.** Harness constraints observed: package tools appear only after a ruleset-bound Novel is active; package lookups can return raw JSON (`[?]`); `[snapshot-truncated]` is bookkeeping, not a mutation audit; directed graphs require directed traversal; external saves/rulesets copy only into temp directories.

## Findings map

| Finding | Summary | Increment |
|---|---|---|
| A1 | `manage_scene set` beat-only relocation bug | B |
| A2 | Read-only parser commands take undo snapshots and append trimming audits | C |
| A3 | Parser moves advance all faction clocks | D |
| B1 | Malformed room graphs accepted at creation/import | F |
| B2 | Strict-import reference failures masked; refs not normalized | E |
| C1 | Prose-only ending flags unsupported by engine | G |
| C2 | Vow milestone description/rank mismatch | H |
| C3 | Derived `gm_context` summaries drift from canonical state | H |
| D1 | Checkpoint/undo history dominates save latency | I |
| E1 | Scenario benchmark extension uncommitted | A |
| E2 | Missing regression tests for fixes | per increment; final sweep J |
| E3 | Harness constraints to retain | A/J |

## Proposed decisions (open for approval)

- **D1 (A3):** parser room-to-room movement advances only countdowns explicitly marked `on_scene_transition` (and countdown/world triggers), not every faction clock; true `manage_scene set` transitions continue to advance faction clocks. Update REQ-125/REQ-233b2 wording and acceptance criteria plus the §7.7.1a Scene→Faction and World→Scene coupling rows in `spec/04-runtime.md`; verify whether REQ-198 needs any edit rather than editing it by default.
- **D2 (C1):** structured ending declarations over existing engine state (`vow outcome` + terminal story beat + optional inventory/countdown conditions), with authoring/import validation; reject unsupported prose-only ending flag contracts. No new arbitrary flag store.
- **D3 (B1):** hard-refuse unresolved references, orphan/unreachable rooms, and unannotated non-reciprocal exits on creation/import; allow explicit one-way annotation where intentional; emit warnings only when validating already-persisted Novels.

## Spec-change protocol

For every increment that adds or amends a requirement (D, E if the REQ-096 import criteria change, F, G, H, and I if storage wording changes): update `spec/02-requirements.md` (and `spec/appendices-reference.md` when adding/moving a requirement or term), add or update the `_Check:_` T-ID in the applicable appendix and matching harness test name when a criterion changes, verify each new/amended REQ body against Appendix M limits (800 characters, 8 sentences, one paragraph, no tables/bullets/steps) and record that check in the increment AAR, run `npm run assemble`, run `npx tsx scripts/validate.ts --write-register` to refresh `spec/audit/req-coverage.md`, and let `npm run check:fast` direct any fingerprint/tool-definition/baseline regeneration (`holonovel/src/generated/contract-fingerprints.ts`, `holonovel/tool-definitions.json`, `spec/audit/branch-coverage-baseline.json`, `spec/audit/evidence-linkage-baseline.json`); list every regenerated file in that increment's commit.

## Files expected

- `CHANGELOG.md`
- `holonovel.md`
- `spec/02-requirements.md`
- `spec/04-runtime.md`
- `spec/appendices-reference.md`
- `spec/audit/req-coverage.md`
- `spec/audit/branch-coverage-baseline.json`
- `spec/audit/evidence-linkage-baseline.json`
- `spec/audit/review-register.md`
- `holonovel/src/generated/contract-fingerprints.ts`
- `holonovel/tool-definitions.json`
- `holonovel/DECISIONS.md`
- `holonovel/src/tools/scene-character.ts`
- `holonovel/src/tools/world-model.ts`
- `holonovel/src/tools/combat-states.ts`
- `holonovel/src/tools/novel-archive.ts`
- `holonovel/src/tools/world-crud.ts`
- `holonovel/src/tools/lore-codex.ts`
- `holonovel/src/tools/diagnostics.ts`
- `holonovel/src/core/state.ts`
- `holonovel/src/core/shared-helpers.ts`
- `holonovel/src/world/model.ts`
- `holonovel/narrative_world_model/world/world-model-provider.md`
- `holonovel/src/core/world-validation.ts` (new)
- `holonovel/src/core/endings.ts` (new)
- `holonovel/src/core/novel-validation.ts` (new)
- `holonovel/scripts/benchmark-session.ts`
- `holonovel/scripts/lib/session-benchmark.ts`
- `holonovel/scripts/test-session-benchmark.ts`
- `holonovel/scripts/lib/playability-model.ts`
- `holonovel/scripts/lib/playability-run.ts`
- `holonovel/scripts/test-narrative.ts`
- `holonovel/scripts/test-adventure.ts`
- `holonovel/scripts/test-backfill.ts`
- `holonovel/scripts/test-belief.ts`
- `holonovel/scripts/test-upgrade.ts`
- `holonovel/scripts/test-persistence.ts`
- `holonovel/scripts/test-persistence-guardrails.ts`

## Increment A — Land the scenario benchmark extension (E1, E3)

- **Change:** finalize and commit the existing working-tree benchmark extension (`--novel-file`, `--ruleset-dir`, `--scenario-file`, resolution predicates, 16 helper tests, CHANGELOG); no engine behavior change.
- **Files:** `CHANGELOG.md`, `holonovel/scripts/benchmark-session.ts`, `holonovel/scripts/lib/session-benchmark.ts`, `holonovel/scripts/test-session-benchmark.ts`.
- **Red/green:** existing tests are already red-green evidence for the extension; verify `npm --prefix holonovel run test:session-benchmark` (post-edit) and `npm run check:fast`.
- **Content rule:** no saves/rulesets/scenarios committed; keep scenarios in `.holonovel-state/benchmark-scenarios/` (ignored).

## Increment B — Scene set placement safety (A1)

- **Red first:** add a `holonovel/scripts/test-narrative.ts` case: call `manage_scene (action: set, beat: "escalation")` in a room whose description contains another room name; assert `active_entity.current_room` and `scene_location` are unchanged. Run `npm --prefix holonovel run test:narrative` before the fix and record failure.
- **Change:** in `holonovel/src/tools/scene-character.ts`, only run party placement when `args.location` is provided; resolve explicit locations using the existing REQ-326a fuzzy-match/closest-match rules (do not add new ambiguity refusal semantics); when location is omitted, leave the party untouched and preserve stored fields.
- **Edge cases:** location absent, unknown location (free-text label per REQ-326c), ambiguous explicit location using existing closest-match resolution, explicit location with a beat, and a repeat set that changes only description. No specification change is required for B; keep REQ-326a behavior aligned.
- **Post-edit verification:** `npm --prefix holonovel run test:narrative`, `npm run check:fast`; add a line to `CHANGELOG.md`.

## Increment C — Read-only parser undo/audit hygiene (A2)

- **Red first:** add a `holonovel/scripts/test-narrative.ts` case asserting stack depth and audit length are unchanged after `run_command (action: execute, command: "look")`, `"examine ..."`, `"inventory"`, and `"read ..."`, while a mutating command still snapshots; observe failure.
- **Change:** in `holonovel/src/tools/world-model.ts`, skip `worldSnapshot()` entirely for read-only parser verbs; never push then pop a snapshot after effects run. Ensure no snapshot stack entry or `[snapshot-truncated]` audit entry can be produced by read-only commands.
- **Post-edit verification:** `npm --prefix holonovel run test:narrative`, `npm run check:fast`; `CHANGELOG.md`.

## Increment D — Parser movement vs faction clocks (A3, D1)

- **Decision prerequisite:** confirm D1 before editing; if rejected, replace this increment with a design-note increment and stop.
- **Red first:** add a `holonovel/scripts/test-narrative.ts` case: seed a faction clock with goal data, issue repeated parser `go` commands, assert the clock does not advance; then issue `manage_scene (action: set)` and assert true scene transition still advances it by one. Observe failure before the fix.
- **Change:** in `holonovel/src/tools/world-model.ts`, stop calling the all-faction transition path from parser movement; retain countdown `on_scene_transition` ticks and room-entry triggers. In `holonovel/src/tools/combat-states.ts`, separate the countdown-only advance from `advanceFactionClocksOnTransition`. Update `spec/02-requirements.md` REQ-125 and REQ-233b2 wording/acceptance criteria and the §7.7.1a coupling rows for Scene→Faction and World→Scene in `spec/04-runtime.md` (the P1 row says faction clocks advance on each scene transition and P13 says parser movement triggers the scene-transition hook); inspect REQ-198 (`manage_world` CRUD) and edit it only if the resolved semantics require it. Grep for sibling REQs mentioning parser moves/scene transitions/faction clocks and update conflicting acceptance criteria before editing.
- **Spec regeneration:** `npm run assemble`; refresh `spec/audit/req-coverage.md` if coverage citations change (`npx tsx scripts/validate.ts --write-register`); refresh `holonovel/src/generated/contract-fingerprints.ts` and `holonovel/tool-definitions.json` only if the project's sync gates report drift (`npm run check-fingerprint-sync`, `npm run check-tool-definitions-sync`); run `npm run check:fast` and record pass.
- **Post-edit verification:** targeted test, `npm run check:fast`, `CHANGELOG.md`.

## Increment E — Import reference normalization and strict-path hardening (B2)

- **Red first:** add a `holonovel/scripts/test-adventure.ts` fixture where a room exit targets a display-name casing that fails canonical lookup; assert `manage_archive (action:import, strict:true)` succeeds and the imported room exits resolve canonically (current code fails, so the test fails red); assert the playability driver performs no non-strict retry on imported temp fixtures.
- **Change:** normalize display-name exit targets and other room references to canonical room ids during `manage_archive (action: import)`; reject unresolved/ambiguous references with exact JSON paths. Remove the non-strict retry from `holonovel/scripts/lib/playability-run.ts`; do not edit shipped novel content. If normalized strict import still fails on a shipped fixture, record a blocking finding rather than editing content. Check sibling REQs for import validation conditions (`spec/02-requirements.md` REQ-096 import conditions) and update text if needed.
- **Post-edit verification:** `npm --prefix holonovel run test:adventure`, `npm run check:fast`; `CHANGELOG.md`.

## Increment F — Creation/edit world-graph validation (B1, D3)

- **Existing-check discovery:** before writing a validator, inspect `holonovel/scripts/lib/playability-model.ts` static findings and `holonovel/scripts/playability.ts`; extract shared pure checks into `holonovel/src/core/world-validation.ts` and import from both gate and runtime rather than duplicating logic.
- **Corpus dry run first:** run the new validator report-only over all in-repo shipped novels/fixtures and the external temp-copied novels; classify findings and update synthetic fixtures or explicit one-way annotations before making it enforcing. Record the classification in the increment AAR.
- **Red first:** synthetic fixture with an unreachable room, unresolved exit target, and unreciprocated exit; assert refusal at `manage_archive import`, `manage_world create_exit/update`, and generated/adventure load paths; explicit one-way annotation passes. Test in `holonovel/scripts/test-adventure.ts` (import) and `holonovel/scripts/test-narrative.ts` (world mutation).
- **Change:** implement validator rules from D3. One-way representation: add optional `oneWayExits?: string[]` to `WorldRoom` in `holonovel/src/world/model.ts`, persist/load it in `worldToJSON`/`worldFromJSON` (`holonovel/src/core/state.ts`), and add optional `one_way: boolean` (default false) to `manage_world (action: create_exit)` in `holonovel/src/tools/world-crud.ts`; when true, record the direction in the source room's `oneWayExits` and omit the reverse exit. Imported room JSON may carry `oneWayExits`; the validator accepts a missing reverse exit only when that direction is listed there. Regenerate `holonovel/tool-definitions.json` for the new parameter and `holonovel/narrative_world_model/world/world-model-provider.md` if the provider document changes (`npm run build:world-provider`, verified by `npm run check:world-provider`). Hook validation into `holonovel/src/tools/novel-archive.ts`, `holonovel/src/tools/world-crud.ts`, `holonovel/src/tools/world-model.ts` as applicable, and generated-world apply paths. Existing already-saved Novels receive warnings via validator/diagnostics (`holonovel/src/tools/diagnostics.ts`), not mutation. Update spec REQ-198 reverse-exit exception and world-model/import validation requirements, including `spec/04-runtime.md` if the coupling wording changes, and regenerate artifacts as in D.
- **Post-edit verification:** targeted tests, `npm run check:fast`, `CHANGELOG.md`.

## Increment G — Structured endings validation (C1, D2)

- **Decision prerequisite:** confirm D2; if rejected, replace with a validation-only increment that refuses unsupported ending flag claims through explicit structured markers.
- **Existing-check discovery:** grep `holonovel/scripts/` and `scripts/` for existing ending/vow validation implementations before adding `endings.ts`, and reuse any overlapping validator; grep sibling ending/outcome/vow REQs in `spec/` for conflicting contracts before changing the requirement.
- **Design (D2 default):** endings are declared in a structured GM note (`notes` key `endings`, JSON array of `{id, requires}` entries) whose `requires` fields can only name existing supported state: vow resolution/outcome, terminal story beat, inventory item presence/absence, and countdown tick conditions. No new arbitrary flag store and no new tool action. Add `holonovel/src/core/endings.ts` with a pure parser/validator; wire validation into `manage_archive import`, `manage_note (action: set)` when the key is `endings`, and reporting through `manage_diagnostics (action: verify)` without changing tool parameter schemas. Authoring guidance/generation uses the structured `endings` note; for creation and new imports, a prose-only `ending_contract` note declaring flags without a matching structured `endings` declaration is rejected with exact note/flag details. Already-persisted Novels (including deployed Ruined Hour temp copies) receive warnings only, never rejection, so the benchmark and existing campaigns stay loadable. Any heuristic prose scan starts report-only after a corpus dry run.
- **Red first:** structured multi-ending fixture validates; prose-only flag contract fails validation on creation/import naming the unsupported flags; an existing persisted prose-only Novel loads with a warning; test in `holonovel/scripts/test-adventure.ts` and `holonovel/scripts/test-narrative.ts`.
- **Change:** add validator/declaration handling and imports; update `spec/02-requirements.md` and `spec/appendices-reference.md` (REQ/section-map/acceptance criteria for structured ending declarations); update `holonovel.md`, `spec/audit/req-coverage.md`, branch/evidence baseline only if gates report drift, and definition/fingerprint artifacts only if schemas/descriptions change. Grep sibling ending/outcome/vow REQs before editing.
- **Post-edit verification:** targeted tests, `npm run check:fast`, `CHANGELOG.md`.

## Increment H — Vow progress and derived-context consistency (C2, C3)

- **Red first:** tests for a vow description claiming `Milestones:` entries whose count disagrees with `rank_track` (reproducing 3 claims against track 20), and for a persisted Novel whose `gm_context` clock positions disagree with canonical countdowns; observe failures. Test in `holonovel/scripts/test-narrative.ts` and `holonovel/scripts/test-backfill.ts`.
- **Existing-check discovery and sibling contracts:** grep existing scripts for vow/context validation before creating `novel-validation.ts`; grep sibling vow/context/clock REQs in `spec/` and update any conflicting acceptance criteria before editing.
- **Change:** add pure content validation in `holonovel/src/core/novel-validation.ts` for future creation/import (called from `manage_vow (action: set)` in `holonovel/src/tools/combat-states.ts`, which handles both create and in-place update, and from `manage_archive import` in `holonovel/src/tools/novel-archive.ts`): reject vow descriptions whose explicit `Milestones:` list count differs from `rank_track`, naming the vow and counts (run report-only corpus dry run first and avoid free-text heuristics beyond an explicit `Milestones:` list); already-persisted Novels warn only. For derived context, recompute `gm_context.countdown_positions` and `faction_clocks` from canonical countdown/faction state on load/resume and before serialization in `holonovel/src/core/state.ts`, so canonical state wins. Update spec acceptance criteria for both (`spec/02-requirements.md`, `spec/04-runtime.md` if context field wording changes, `spec/appendices-reference.md` if a term/REQ is added) and regenerate artifacts as in D.
- **Post-edit verification:** targeted tests, existing checkpoint/export/import tests, `npm run check:fast`, `CHANGELOG.md`.

## Increment I — Persistence checkpoint scaling (D1)

- **Measure first:** in `holonovel/scripts/test-backfill.ts` (existing harness; no new script registration), add a synthetic large-history benchmark with 10 checkpoints and deep undo stacks, recording save payload bytes, checkpoint bytes, save writes per operation, and median write latency (no real save files in repo). Record baseline before edits; if a default changes, also record before/after figures and rejected alternative in `holonovel/DECISIONS.md` and `CHANGELOG.md`.
- **Design:** keep the single-file Novel layout and existing checkpoint metadata/semantics. Encode each checkpoint's `state` on save as gzip-base64 with an explicit checkpoint `state_encoding: "gzip-base64"` field; decode transparently on load, and accept legacy raw-object checkpoint states (re-encoding them on the next save). Bump `NOVEL_FORMAT_VERSION` from 3 to 4 in `holonovel/src/core/state.ts`; the existing load/migration path must accept v3 raw checkpoints and v4 encoded checkpoints, while a prior host treats v4 saves as future-format read-only via the established `[format-future]` refusal (no silent misread or corruption); update format-version assertions/fixtures in the persistence and upgrade harnesses. Do not use sidecar files. Acceptance gate on the synthetic fixture is deterministic: checkpoint payload bytes reduced by at least 70% versus recorded baseline, with restore/list/remove/export/import/clone and v3/v4 load assertions all passing; median save latency improvement (target ≥50%) is recorded as advisory telemetry, not a wall-clock gate. If the byte target or compatibility assertions fail after implementation, stop and record the measured shortfall instead of claiming the defect fixed.
- **Compatibility and edge cases:** v3 raw checkpoints load via v4 host; v4 saves are refused read-only by a v3 host with `[format-future]`; restore/list/remove work after decoding; export with `include_checkpoints` and re-import round-trip; clone preserves checkpoints; corrupt/unsupported `state_encoding` fails loudly with its path; backup rotation/reconcile handles the new format version. Run `npm run check-upgrade-compat` and update its expected-format surface only through the gate's documented process if the format bump requires it. Update `spec/04-runtime.md` storage/format wording and regenerate spec artifacts.
- **Post-edit verification:** `npm --prefix holonovel run test:backfill`, `test:belief`, `test:competitive-gaps`, `test-upgrade`, `test:persistence`, `test:persistence-guardrails` (checkpoint/format paths), new synthetic byte/perf check, `npm run check:fast`, `CHANGELOG.md`.

## Increment J — Final cross-novel verification and closeout (E2, E3)

- **Change:** fill any test gaps surfaced by earlier increments, run the external temp-only benchmark matrix (Torre default, Ruined Hour `e_filed_hole`/`e_publish`, Another Bug Hunt contract/Hinton accord), confirm persisted-novel validation warnings do not count as benchmark anomalies, update `spec/audit/review-register.md` if any finding is deferred with a disposition, record programme AAR locally (`LOOP PAUSED`), update `CHANGELOG.md`.
- **Done bar:** `npm run check`, `npm --prefix holonovel run test:all`, `npm run check-gate-table`, `npm run check-registers`, `npm run check-goal-evidence` pass; external benchmark runs clean with no committed save/ruleset/scenario files.

## Blast radius

| File | Increment(s) | Change | Rollback |
|---|---|---|---|
| `CHANGELOG.md` | A–J | Append dated entries | 1 |
| `holonovel.md` | D, F, G, H, I | Assembled from spec | 1 |
| `spec/02-requirements.md` | D, E, F, G, H | Parser/faction, import/validation, ending/vow criteria | 1 |
| `spec/04-runtime.md` | D, F, H, I | Coupling rows, derived context/storage criteria if needed | 1 |
| `spec/appendices-reference.md` | D, F, G, H | Requirement index/section map or new terms | 1 |
| `spec/audit/req-coverage.md` | D, F, G, H, I | Regenerated coverage citations | 1 |
| `spec/audit/branch-coverage-baseline.json` | D, F, G, H | Regenerate only if branch-baseline gate reports drift | 1 |
| `spec/audit/evidence-linkage-baseline.json` | D, F, G, H | Regenerate only if validate reports new linkage findings | 1 |
| `spec/audit/review-register.md` | J | Dispositions only if deferred | 1 |
| `holonovel/src/generated/contract-fingerprints.ts` | D, F, G, H, I | Regenerate when sync gate reports drift | 1 |
| `holonovel/tool-definitions.json` | D, F, G, H, I | Regenerate when schema/description sync reports drift | 1 |
| `holonovel/DECISIONS.md` | I | Measured-default record only if a default changes | 1 |
| `holonovel/src/tools/scene-character.ts` | B | Scene placement only on explicit location | 1 |
| `holonovel/src/tools/world-model.ts` | C, D, F | Read-only snapshot skip; parser countdown path; validation hook | 1 |
| `holonovel/src/tools/combat-states.ts` | D, H | Separate countdown/faction advances; vow validation | 1 |
| `holonovel/src/tools/novel-archive.ts` | E, F, G, H, I | Reference normalization, graph validation, ending/vow validation, checkpoint storage | 1 |
| `holonovel/src/tools/world-crud.ts` | F | World mutation graph validation | 1 |
| `holonovel/src/tools/lore-codex.ts` | G | `manage_note set` validation hook for `endings` note | 1 |
| `holonovel/src/tools/diagnostics.ts` | F, G | Report persisted-Novel validation findings | 1 |
| `holonovel/src/core/state.ts` | F, H, I | World-room one-way serialization; derived context sync; checkpoint storage | 1 |
| `holonovel/src/core/shared-helpers.ts` | H | Shared derived-context helper if needed | 1 |
| `holonovel/src/world/model.ts` | F | Optional `oneWayExits` room field | 1 |
| `holonovel/narrative_world_model/world/world-model-provider.md` | F | Regenerated provider document if schema changes | 1 |
| `holonovel/src/core/world-validation.ts` | F | New pure graph validator | 1 |
| `holonovel/src/core/endings.ts` | G | New structured ending validator | 1 |
| `holonovel/src/core/novel-validation.ts` | H | New vow/content consistency validator | 1 |
| `holonovel/scripts/benchmark-session.ts` | A | Commit existing scenario extension | 1 |
| `holonovel/scripts/lib/session-benchmark.ts` | A | Commit existing helper | 1 |
| `holonovel/scripts/test-session-benchmark.ts` | A | Commit existing 16 tests | 1 |
| `holonovel/scripts/lib/playability-model.ts` | F | Import shared graph checks | 1 |
| `holonovel/scripts/playability.ts` | F | Read-only discovery of existing checks (no diff) | — |
| `holonovel/scripts/lib/playability-run.ts` | E | Remove non-strict retry | 1 |
| `holonovel/scripts/test-narrative.ts` | B, C, D, F, G, H | Regression cases | 1 |
| `holonovel/scripts/test-adventure.ts` | E, F, G | Import/graph/ending cases | 1 |
| `holonovel/scripts/test-backfill.ts` | H, I | Context/checkpoint and synthetic byte checks | 1 |
| `holonovel/scripts/test-belief.ts` | I | Checkpoint verification (no expected diff) | — |
| `holonovel/scripts/test-upgrade.ts` | I | Format-version v3/v4 load assertions | 1 |
| `holonovel/scripts/test-persistence.ts` | I | Persistence round-trip expectations | 1 |
| `holonovel/scripts/test-persistence-guardrails.ts` | I | Format/version guardrail expectations | 1 |

## Risks and rollback

- **Spec/fingerprint regeneration:** runs `npm run assemble` and sync gates after spec edits; stop if any generated artifact conflicts outside the listed blast radius.
- **Existing fixtures:** corpus dry run before enforcement; annotate intentional one-way exits; no silent rewriting of existing novels.
- **Checkpoint changes:** cover restore/export/import/clone and belief/backfill checkpoint tests, legacy raw checkpoint loading, and before/after measurements before commit; rollback single increment if regressions appear.
- **Ending validation:** creation/import rejects unsupported prose-only declarations, but already-persisted Novels warn only; a heuristic prose scan stays report-only until corpus false-positive counts are recorded.
