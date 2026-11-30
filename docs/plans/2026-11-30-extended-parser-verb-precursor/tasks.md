# Tasks — extended parser verb precursor

Dependency order. A task starts only when every task it depends on is done. Each gate row
names the command that proves it.

| # | Task | Depends | Evidence |
|---|---|---|---|
| 1 | Add REQ-222d (declaration surface, required fields, closed effect-kind set, duplicate/shadow rules, T803) | — | REQ shape |
| 2 | Add REQ-222e (claim/effect agreement, install refuse, load skip, not catalogued, T804) | 1 | validator pass |
| 3 | Add REQ-222f (kinds section under REQ-309b, health object, T805) | 2 | validator pass |
| 4 | Add T803–T805 to Appendix E, mapped to 222d/e/f in order | 3 | `check-req-index` |
| 5 | `npm run assemble`; regenerate the requirement index; record the section-map evidence | 4 | `check-req-index`, `validate` |
| 6 | Add `PACKAGE_EFFECT_KINDS`, `PackageVerbCategory`, `PackageParserVerb`, `validatePackageParserVerbs` (refusals `{verb, field, reason}`) | 5 | `typecheck` |
| 7 | Extend `worldKinds()` with the `## Package Parser Verbs` section below the REQ-309b early return | 6 | T805 fails before 8 |
| 8 | Call the validator in `RulesetManager.installPackage` before the first write; `[INVALID_INPUT]` naming verb and field | 6 | T804 install row |
| 9 | Call it in `RulesetManager.hydrate` after the hash check; per-slug refusal store; `removePackage` clears it; `loadFailures` untouched | 6 | T804 load row |
| 10 | Expose `packageVerbAdmitted()`, `packageVerbRefusals()`, counts; wire `world://kinds` (`index.ts:12770`) and `spec_health.package_parser_verbs` (`:12122`) | 7, 9 | T805 row |
| 11 | Declare inline **Model V** (`sneak`, `study`) and **Model X** (`vandalise`) in the harness | 6 | harness read |
| 12 | Add `holonovel/scripts/test-package-parser-verbs.ts` (T803–T805, `bootServer`, `computeContentHash` + `PACKAGE_FORMAT`, bind V then X in the second process, dispatch attempt, guard, complete signal) | 10, 11 | harness exit 0 |
| 13 | Run green, then register `test:package-parser-verbs` in `holonovel/package.json`, `TESTS` (62 → 63), the gate-manifest description and `:288` comment, and the AGENTS table | 12 | `test:all` 63, `check-gate-table` |
| 14 | `check-anchors` to discover moved anchors; regenerate G7; refresh each (incl. `holosuite-conformance.ts:37`); reassemble; regenerate G7 | 13 | `check-anchors`, `check-fingerprint-sync` |
| 15 | `validate -- --write-register` and `validate -- --write-linkage-baseline`, class `server-drill` per new REQ | 14 | `validate` |
| 16 | Rewrite the ROADMAP P2 trigger to name increment B only; confirm build-phase-map counts | 15 | `check-roadmap` |
| 17 | CHANGELOG entry, `aar.md`, `session:close` | 16 | `session:close` |

## Red-first rows

The contract rows run red before their implementation:

- T803 — `validatePackageParserVerbs` does not exist, so the harness fails at import.
- T804 — `installPackage` of Model X succeeds today; it must refuse.
- T805 — `world://kinds` has no `package_parser_verbs` section today, and `sneak` answers
  `[UNIMPLEMENTED]` today, which is the expected *post*-change answer — so T805's dispatch row
  is green before the change and must be paired with the section row, which is red.

Record each red run's exit code at execution time, then the green run beside it.

## Out of scope (increment B)

- Populate `verbCatalog().extended`; add `"extended"` to `ParserTier`; classify package verbs.
- Dispatch a package verb; add the dispatch-time state-claim guard.
- W.5 rows per state-claiming package verb, or recorded exceptions.
- Claim-class mapping for package verbs at dispatch (REQ-196h enforcement point).
