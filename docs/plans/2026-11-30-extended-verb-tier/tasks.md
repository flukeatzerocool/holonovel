# Tasks — extended verb tier

Dependency order. A task starts only when every task it depends on is done.

| # | Task | Depends | Evidence |
|---|---|---|---|
| 1 | Amend REQ-222d: single token, not parser-routed (catalog, direction alias, `switch`); fix the `push` criterion to `sneak`; export `PARSER_RESERVED_TOKENS`; amend the validator | — | REQ shape, T803 rows |
| 2 | Amend REQ-222e: a declared verb is listed and answered before classification | 1 | REQ shape |
| 2b | Amend REQ-222f: the package section is GM-only in every case | 2 | REQ shape |
| 3 | Add REQ-196i (parser outcome, T806) | 2b | REQ shape |
| 4 | Add REQ-283d (W.5.3 disposition rule, T807) | 3 | REQ shape |
| 5 | Add `#### W.5.3` with its fenced `parser_verbs` fixture block, the table, and one `exception` row | 4 | appendix shape |
| 6 | Add T806, T807, and the two Appendix E rows; assemble; regenerate the requirement index | 5 | `check-req-index` |
| 7 | `ParserTier` += `"extended"`; `verbCatalog(world, declarations)` fills it `available: false` | 6 | `typecheck` |
| 8 | `worldKinds` gains the tier-only input and the GM-only section gate | 7 | T806 kinds row |
| 9 | `ctx.declaredVerbs`; `NOT_EXECUTABLE` inside `default` before `nearestVerbs`; wired at the context build | 8 | T806 dispatch row |
| 10 | `renderVerbCatalog(world, declarations)`: internal count, extended section, derived marker | 9 | T333 identity row |
| 11 | `parser_verb_coverage` from scoped declarations; kinds receives both lists | 10 | T806 count row |
| 12 | Restructure the harness: a V-bound Novel for parser/tier rows, `x` for refusal rows; update T805 to `NOT_EXECUTABLE` | 9 | harness exit 0 |
| 13 | T806 rows on the V-bound Novel (counts, markers, both outcomes, scoping, GM gate, W.5.3 set) | 11, 12 | harness exit 0 |
| 14 | W.5.3 parse and set equality in `test-appendix-w.ts` (T807) | 13 | `test:appendix-w` |
| 15 | G7 → anchors → assemble → G7 | 14 | `check-anchors`, `check-fingerprint-sync` |
| 16 | `refresh-properties`; coverage register; review-register row for the retired P2 entry | 15 | `check-markers`, `check-registers` |
| 17 | Replace the ROADMAP P2 entry with the execution entry | 16 | `check-roadmap` |
| 18 | CHANGELOG, AAR (Session performance, `LOOP PAUSED`), `session:close` | 17 | `session:close` |

## Red-first rows

- T806 count: `extended` reads 0 today; it must equal the admitted count.
- T806 dispatch: `sneak` answers `Unknown verb` today; it must answer `NOT_EXECUTABLE`.
- T806 GM gate: the package section renders for a Player on a ruleset-free Novel today.
- T807: W.5.3 does not exist, so the parse fails.

## Out of scope (execution increment)

- Executing a package verb; target resolution per effect kind; writer semantics.
- The dispatch-time state-claim guard (REQ-196h enforcement point).
- W.5.2 agreement rows for package verbs.
