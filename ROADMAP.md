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

## Independent verification follow-ups — 2026-11-25 (P1)

- **G0b:** `listChanged` is advertised for tools, resources, and prompts; `ui://` is
  advertised without negotiation; resource media types and source headers are missing
  (REQ-022b, REQ-426c, REQ-015). Ruled: full REQ-022b conformance — every resource
  read returns Markdown with a source header, every resource declares a media type,
  `ui://` stays hidden until negotiated, and `run_workflow` declares a required
  `intent` argument.
- **G2:** the golden transcript diverges on the hard-wrap fixture and the
  no-active-entity setup (fixture, REQ-277) and on door blocking and
  space-containing `room://` URIs (server, REQ-196, REQ-199). Ruled: a scripted
  Appendix W replay plus percent-encoded `room://`/`thing://` list URIs.
- **H2:** no §9(3) traceability table exists (REQ-274). Ruled: generate the
  1,329-row table from Appendix E and each REQ's `_Check:` citations into
  `holonovel/DECISIONS.md`, with a freshness gate.

**Trigger:** the next independent verification; closes when each named workflow
passes or is otherwise dispositioned.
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
