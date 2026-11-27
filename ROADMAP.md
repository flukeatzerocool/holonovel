# Roadmap

<!--
  Admission rule: a `## <title>` section is a scheduled work item. It needs an
  action a maintainer can take, 1–3 bullet lines, and a `**Trigger:**` line
  naming what starts the work or what closes it. Priority order, P0 first;
  remove a section when the work ships (it moves to CHANGELOG.md).

  Standing facts are not roadmap items: accepted tradeoffs, by-design
  limitations, and out-of-scope tracks are recorded in `holonovel/DECISIONS.md`,
  and `## Non-goals` is the pointer to them. `npm run check-roadmap` enforces
  this rule; `## Non-goals` is exempt.
-->

## AIP bot identity and token provisioning (P1) — 2026-11-27

- The Holonovel board currently reuses the operator identity: the pilot's five
  bot users are absent from the restored database, and their old role tokens
  return HTTP 401.
- Create `bot-impl-1`, `bot-impl-2`, and `bot-verifier` (admin), write their ids
  to `harness/state/holonovel/agents.json`, and their tokens to `tokens.env` at
  0600.

**Trigger:** before the first supervised A2 card; closes when the dispatcher
claims a card as `bot-impl-1` and the `v-manual` verifier path resolves.

## MCP conformance follow-up (G0b) — 2026-11-25 (P1)

- The protocol conformance run fails nine Appendix D checks: `listChanged` is advertised
  for tools, resources, and prompts; `ui://` is advertised without negotiation; resource
  media types and source headers are missing; `run_workflow` declares no `intent` argument
  (REQ-022b, REQ-426c, REQ-015). Ruled: full REQ-022b conformance — every resource read
  returns Markdown with a source header, every resource declares a media type, `ui://` stays
  hidden until negotiated, and `run_workflow` declares a required `intent` argument.

**Trigger:** the next independent verification; closes when the conformance run passes
against the Appendix W fixture fixed by the G2 increment.

## Ruleset fixture emitters, X.3, and the TTRPG_RULESET consumer (P2)

- Author `scripts/ruleset-builds/{tin-lanterns,captain-proton,court-intrigue}/build-package.mjs`
  and their package parts, then replay the records the golden harness marks
  `[ruleset-package]` (REQ-042, REQ-043, REQ-050).
- Author the Appendix X.3 transcript and its X.4 witness values once the Court
  Intrigue emitter exists (REQ-277).
- Give `TTRPG_RULESET` a consumer or correct its §7.6/B.1/N.1 wording; the
  runtime reads `TTRPG_RULESETS` (REQ-395a, REQ-390).

**Trigger:** the next increment that touches ruleset extraction or a fixture
emitter; closes when B/N/X replay every record or the remainder is
re-dispositioned.

## Campaign-less audit record (P1)

- `manage_character (action: create)` and `manage_npc (action: create)` with no
  active Novel now mutate the roster or the codex, and the audit chain lives in
  the Novel (REQ-040a), so neither writes an audit entry. Codex-only mutations
  share the gap.
- Close it with a bounded server-level audit ring persisted beside the flat-map
  artifacts, or with a REQ-040a carve-out naming the non-Novel stores.

**Trigger:** the next increment that touches roster or codex persistence; closes
when a campaign-less mutation leaves a retrievable audit record or the REQ names
the carve-out.

## Deterministic lens breadth

- The aggregate catch rate is 35 of 35, but its lens stratum is only 5 of 35, so
  a lens-only interval stays under-powered (5/5 `[0.5655, 1.0000]`). Three lens
  mutants (`hallucinated_tool`, `unrecovered_error`, `state_divergence`) are
  excluded as tautologies because the lens re-emits the field the mutant seeds.
- Grow the stratum by de-tautologising those three (the lens derives its signal
  from the transcript) and by giving each deterministic lens at least two fault
  branches, with a clean control per branch. A tenth lens is a §8 change.

**Trigger:** the next change to `computeLenses` — a new or revised lens, or a
lens's signal handed to it; closes when no lens mutant is `ORACLE_DERIVED` and
the lens stratum reaches at least 22 cases with a width ≤ 0.15 at zero misses.

## Split `index.ts` (P2)

- Stage 1 landed 2026-11-17 (`docs/plans/2026-11-17-index-split-1`): `--repath` on
  `refresh-predicates`, the knowledge-tool cluster in `src/tools/knowledge.ts`,
  `index.ts` 19,156 → 17,857 lines.
- Stages 2 and 3 landed 2026-11-18 (`docs/plans/2026-11-18-index-split-2`,
  `2026-11-18-index-split-3`): the `manage_world` CRUD block and the `run_command`
  world-model surface now live in `src/tools/world-crud.ts` and
  `src/tools/world-model.ts`, both behind one shared `toolCtx`; `index.ts`
  17,857 → 16,244 lines. Extract next: dispatch, the ruleset surface, and the
  synthesis router.
- Each stage is one commit passing `test:all` 56/56; no file above 3,000 lines.

**Trigger:** the next increment that moves more than 50 anchors, or a week with
more than 100 reads of one file.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
