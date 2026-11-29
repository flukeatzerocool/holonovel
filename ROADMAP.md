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

## Split `index.ts` (P2)

- Stage 1 landed 2026-11-17 (`docs/plans/2026-11-17-index-split-1`): `--repath` on
  `refresh-predicates`, the knowledge-tool cluster in `src/tools/knowledge.ts`,
  `index.ts` 19,156 → 17,857 lines.
- Stages 2 and 3 landed 2026-11-18 (`docs/plans/2026-11-18-index-split-2`,
  `2026-11-18-index-split-3`): the `manage_world` CRUD block and the `run_command`
  world-model surface now live in `src/tools/world-crud.ts` and
  `src/tools/world-model.ts`, both behind one shared `toolCtx`. Stage 4 landed
  2026-11-28 (`docs/plans/2026-11-28-index-split-4`): the `manage_synthesis`
  router moved to `src/tools/synthesis.ts` (17,857 → 16,349 lines). Stage 5
  landed 2026-11-28 (`docs/plans/2026-11-28-index-split-5-v2`): the MCP
  request-handler wrappers moved to `src/tools/transport.ts` (16,454 → 16,107
  lines). Stage 6 landed 2026-11-28 (`docs/plans/2026-11-28-index-split-6`): the
  ruleset-derived tool/resource surface moved to `src/tools/ruleset-surface.ts`
  (16,107 → 15,763 lines). Stage 7 landed 2026-11-28
  (`docs/plans/2026-11-28-index-split-7`): the package-management surface moved
  to `src/tools/ruleset-packages.ts` (15,763 → 15,515 lines). Remaining: the
  startup scan and eager hydration at `src/index.ts:2218-2223` and `2236-2241`.
- Each stage is one commit passing `test:all` 60/60; no extracted file above 3,000 lines.

**Trigger:** the next increment that moves more than 50 anchors, or a week with
more than 100 reads of one file.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
