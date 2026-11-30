# After-action report — extended parser verb precursor

AAR: SUCCESS — the package-declared verb surface ships with its contract, both refusal paths,
exposure, and a harness; the tier itself stays deferred to increment B.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-extended-parser-verb-precursor/plan.md` (sha256 `36a686d5…`,
standard depth, stamped `fresh` with a 5-stage cold pass). One increment: REQ-222d–f, validation
at the install and hydration primitives, exposure at `world://kinds` and `spec_health`, one
harness (T803–T805), and the regeneration the change forces. Out of scope: populating
`verbCatalog().extended`, dispatch, and W.5 rows.

## 2. What happened

Phases ran in the planned order.

| Phase | Evidence |
|---|---|
| 1 Contract | REQ-222d/e/f added; Appendix E manifest rows; Appendix F T803–T805; `assemble`; `check-req-index -- --write` → 1336 rows |
| 2 Model | `validatePackageParserVerbs`, `PackageParserVerb`, `PackageVerbCategory`, effect kinds; `worldKinds` section below the REQ-309b early return; `typecheck` → exit 0 |
| 3 Primitives | validation in `installPackage` before the first write; in `hydrate` after the hash check; per-slug maps; `removePackage` and `scan()` clear them |
| 4 Exposure | `spec_health.package_parser_verbs` (GM-gated, with refusals and duplicates); `world://kinds` receives the admitted set |
| 5 Harness | `test-package-parser-verbs` → 6/6 pass; registered; suite 62 → 63 |
| 6 Regeneration | anchor `index.ts:14171→14186` (+15); G7 regenerated twice; coverage register; ROADMAP trigger rewritten |

Gate evidence: `check:fast` → 52 passed, 0 failed, `check:fast: PASS`. `test:all` → 63 passed,
0 failed (190.2 s). `check:conformance` → 0 bundle-dependent. `validate` → 0 errors, 332 warnings.
`check-anchors` → predicates current.

## 3. What went right

- The cold pass paid for itself: it found 9 Blockers before any edit, four of which would have
  produced a harness that could not observe what it asserted.
- Placing validation in `installPackage`/`hydrate` rather than the tool handlers came from the
  design critic's read of `rulesets.ts`; the tool-level version would have left the
  artifact-registry import unguarded.
- The red-first T804 row failed for the expected reason on the first run (the refusal message was
  absent), then passed without changing the assertion.

## 4. What went wrong

- The plan named Appendix E as the home for three T-ids; they belong in Appendix F. Corrected in
  place and recorded as a deviation.
- The plan said one Novel would bind V then X; binding is one-way per Novel, so the harness
  creates two. Mechanical, recorded.
- The harness needed `resources/read`, which `mcp-client.ts` did not expose; a 9-line
  `readResource` helper was added. Out-of-plan file, recorded.
- REQ-222e first exceeded the 800-character body limit (811); trimmed to 790.
- The first gate-table regeneration captured npm's banner lines into `AGENTS.md`; regenerated
  from the table rows only.
- `session:close` renders only the first physical line of each AAR changelog bullet, so the
  wrapped bullets landed truncated in `CHANGELOG.md`. Found by reading the committed entry;
  fixed by making each bullet one line, and the renderer's behaviour is recorded as F-C below.

Blameless reading: the plan's seams were named from `file:line` evidence but three of them —
E vs F, one-way binding, the missing resource reader — were properties of the surfaces that only
execution could reveal. Each surfaced as a gate or assertion failure, not as silent drift.

## 5. Session performance

- **Outcome vs done bar.** Every clause holds: REQs cited and indexed, fast gate green, harness
  green, suite at 63, `extended` still empty with the admitted verb proven non-dispatchable,
  Model X refused and skipped, anchors and fingerprints current.
- **Scope adherence.** No increment-B work landed. Five files changed outside the plan's blast
  radius, all recorded above.
- **Verification quality.** The dispatch row is the discriminating one: it exercises an *admitted*
  verb, not the refused one, so it can fail if the tier is ever wired without a claim record.
- **Rework.** Plan rewritten three times during review (before execution), then one test-run
  failure and one body-length failure during execution.
- **Cost and effort.** Roughly 120 tool calls; the cold pass's ~60 reads were the largest single
  block. The server suite ran once at 190 s.
- **Planning-phase intervention.** One: the cold pass re-opened the artifact three times after
  stage 1, then stage 4 and stage 5 each forced another revision. All before the first edit.
- **User intervention.** One decision at the seam: the sequencing "3 then 2 then 1", and the
  `execute plan` authorization. No mid-build correction.

## 6. Findings

- **F-A (recorded, closed).** T264 claims REQ-222 coverage and asserts only `look`; the
  discovery contract is unexercised. P3: no demonstrated failure; it is the reason the new
  harness asserts the contract directly. Recorded here, no action.
- **F-B (recorded, closed).** The package-verb refusal detail lives on `spec_health` rather than
  in `loadFailures`, which keeps "package rejected" meaningful. This deviates from the plan's
  first draft and is the design as shipped.
- **F-C (recorded, closed).** `session:close` takes the first physical line of each AAR
  changelog bullet, so a wrapped bullet is truncated in `CHANGELOG.md` with no warning. P2:
  bounded, demonstrated once this session. Guard applied now: bullets are one line. A renderer
  fix belongs with the session-close owner, not this increment.
- No open action items.

## 7. Invocation audit

Expected: `programming-orchestrator` → Planned Change, `plan-review`, `independent-review`,
`build-review`, `after-action-report`. Loaded: all five. `changelog-before-commit` was loaded in
the earlier item-3 work in this session and its reader standard was applied to the entry below.
Misses: none. Overs: none.

## Changelog entry

**Title:** Package-declared parser verbs carry a claim and a typed effect

**Summary:** Ruleset packages can now declare parser verbs, and the engine refuses a declaration
whose typed effect and state claim disagree. This is the surface the extended verb tier was
blocked on; the tier itself is still empty and no package verb can be dispatched.

- Packages may now declare parser verbs in `model.parser_verbs`, with an explicit `stateClaiming` flag, a typed effect kind, and a source anchor (REQ-222d).
- Install refuses a declaration whose effect and claim disagree before writing any file; an installed package loads with that declaration skipped and recorded (REQ-222e).
- `world://kinds` lists admitted declarations in a Game Master-only section; health reports admitted, refused, refusal detail, and cross-package duplicates (REQ-222f).
- A new harness covers the validator, both refusal paths, the exposure, and a dispatch attempt on an admitted verb (T803–T805); the server suite is now 63 commands.
- The ROADMAP P2 trigger now names only the remaining tier work.

LOOP PAUSED
