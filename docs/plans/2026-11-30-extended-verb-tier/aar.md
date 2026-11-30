# After-action report — extended verb tier

AAR: SUCCESS — the `extended` tier is populated from admitted declarations, a declared verb
answers `NOT_EXECUTABLE` with its own code, and W.5 completeness now covers package verbs through
a spec-defined disposition table. Nothing executes, by design.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-extended-verb-tier/plan.md` (sha256 `9a46f53a…`, standard depth,
stamped `fresh` after five cold passes). One increment: populate the tier from declarations, scope
it to the bound ruleset, add the `NOT_EXECUTABLE` outcome, make the package section GM-only, add
the W.5.3 disposition table, and gate it (T806, T807).

## 2. What happened

| Phase | Evidence |
|---|---|
| 1 Contract | REQ-222d token rules + criterion fix; REQ-222e tier-listing clause; REQ-222f GM-only; REQ-196i and REQ-283d added; T803 corrected; W.5.3 with its fenced declaration; assemble; req index 1338 rows |
| 2 Model | `ParserTier` += `extended`; `DIRECTION_ALIASES` and `PARSER_RESERVED_TOKENS` in the model; validator token rules; `verbCatalog(world, declarations)` |
| 3 Parser | `ctx.declaredVerbs`; `NOT_EXECUTABLE` inside `default`; wired at the context build |
| 4 Consumers | `renderVerbCatalog(world, declarations)` with the derived marker; `parser_verb_coverage` and kinds scoped; section GM-only |
| 5 Harness | `test-package-parser-verbs` 10/10; `test-appendix-w` 21/21 with T807 |
| 6 Regeneration | anchors for three files; G7 twice; coverage register; ROADMAP replaced; markers refreshed |

Gate evidence: `check:fast` 52/52 PASS · `test:all` 63 passed, 0 failed (190.0 s) ·
`check:conformance` 0 bundle-dependent · `validate` 0 errors · `lint` clean.

## 3. What went right

- The cold pass's direction-alias finding was a genuine defect: `n` would have been admitted and
  moved the character, because `DIRECTION_ALIASES` dispatch before the switch and are absent from
  `PARSER_CATALOG`. The reserved-token set derived from the parser's own tables closes it, with a
  divergence row.
- Restricting declarations to one token removed the prefix matcher, the word cap, and the
  table/set mismatch that three earlier revisions carried.
- The harness's red-first ordering was honest: the tier count, the `NOT_EXECUTABLE` answer, and
  the GM gate each failed before the change.

## 4. What went wrong

- The plan said the refusal would be observable wherever health is read; it is recorded only after
  the violating package hydrates. The harness binds X before reading the counts. Recorded as a
  deviation.
- The parser needs a populated world: the dispatch row initially answered "world model not
  populated" until it created a room. Deviation, fixed in the harness.
- The first ROADMAP replacement corrupted the file — the boundary match hit `## Non-goals` inside
  the header comment. Recovered with `git checkout -- ROADMAP.md` and redone against the real
  heading. No trace in the final diff.
- `check:fast` failed four ways on the first run after the code change: a double blank line from
  the W.5.3 insertion, a stale coverage register, and three anchor shifts. Each was mechanical and
  is now covered by the plan's own phases.

## 5. Session performance

- **Outcome vs done bar.** Every clause holds: two REQs and two T-ids, the four surfaces agreeing,
  the two parser outcomes, W.5.3 set equality, and the six named gates.
- **Scope adherence.** No execution landed. One file outside the plan's table was touched:
  `holonovel/src/world/index.ts` was not edited, but `parser.ts` lost its local alias table to the
  model as planned. The ROADMAP recovery touched only that file.
- **Verification quality.** The discriminating rows are the `x`-bound scoping row (a hardcoded
  tier would pass the others) and the reserved-token divergence row (a future alias cannot
  silently break `default` reachability).
- **Rework.** Five cold passes before the first edit, then one harness-ordering failure, one
  missing room, and the gate sweep above.
- **Cost and effort.** Roughly 150 tool calls in this increment; `test:all` ran once (190 s).
- **Planning-phase intervention.** Five: the plan was rejected four times and rewritten once at
  the operator's instruction. Every finding was resolved before execution.
- **User intervention.** Two decisions: "rewrite now (single-token)" at the planning fork, and
  `execute plan`.

## 6. Findings

- **F-D (recorded, closed).** The plan's cold pass took five rounds because the analysis surface
  (parser dispatch, package validation, W.5 reader, renderer) spans four files with behaviours
  the artifact did not originally name. P3: the process worked; no action.
- **F-E (recorded, closed).** The harness's health row depends on hydration order. P2: bounded;
  the row now binds the violating package first, and the dependency is documented in the test.
- No open action items.

## 7. Invocation audit

Expected: `programming-orchestrator` → Planned Change, `plan-review`, `independent-review`,
`build-review`, `after-action-report`. Loaded: all five. Misses: none. Overs: none.

## Changelog entry

**Title:** Extended verb tier lists declared package verbs as not executable

**Summary:** The parser now has an `extended` tier built from the verbs a package declares, scoped
to the Novel's ruleset and marked unavailable because nothing executes them yet. A declared verb
answers `NOT_EXECUTABLE` instead of "Unknown verb", and W.5 completeness covers package verbs
through a disposition table the spec defines.

- `help`, `verbs`, `world://kinds`, and `spec_health.parser_verb_coverage` report the extended tier from the active Novel's ruleset, each verb marked `(unavailable)`.
- A declared verb answers `[NOT_EXECUTABLE]`; a typo still answers `Unknown verb`.
- A package-declared verb must be a single token the parser does not already route, so `n`, `switch`, and `take two` are refused; this closes a path where `n` would have moved the character.
- The `world://kinds` package-verb section requires the Game Master badge in every case, including ruleset-free Novels.
- W.5.3 carries the fixture declaration and a disposition row per state-claiming verb, gated by T807; the disposition rule is normative.
- The ROADMAP P2 entry now names execution instead of classification.

LOOP PAUSED
