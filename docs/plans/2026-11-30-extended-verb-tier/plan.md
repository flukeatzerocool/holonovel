Depth: standard · Changes how the software behaves: yes · Read time: ~8 min

## 1. What you asked for
*Did I get this right?*
You asked to work the remaining ROADMAP P2 item: populate `verbCatalog().extended`, add `"extended"`
to `ParserTier`, and extend the W.5 completeness check to package verbs. The declaration surface
shipped last increment (REQ-222d–f, `a944bde`). Two additions follow from making the tier
truthful: a declared verb answers `NOT_EXECUTABLE` rather than `Unknown verb`, and each
state-claiming fixture verb carries a W.5 disposition. Execution stays out of scope.

## 2. What changes for you
*Is this the change you expected?*
- `help`, `run_command (action: execute, "verbs")`, `world://kinds`, and
  `spec_health.parser_verb_coverage` report an `extended` tier built from the declarations of the
  active Novel's ruleset, each verb marked `(unavailable)`. A Novel bound elsewhere reports none.
- Typing a declared verb answers `NOT_EXECUTABLE`; a typo still answers `Unknown verb`.
- A package-declared verb must be a single word. That is new in this increment and it is what
  keeps the whole feature small (see decision 2).
- The `world://kinds` package-verb section becomes Game Master only in every case, closing a leak
  the last increment left open on ruleset-free Novels.
- Nothing executes.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; green baseline before build; contracts
rather than implementations; the specification is the source; fixture and test cannot drift.
1. **Classification now, execution later.** *Rejected:* implementing execution here. Why: five
   effect kinds need target resolution, writer semantics, audit entries, and a claim guard.
   *Rejected:* leaving the tier empty. Why: REQ-283b already requires ruleset-derived verbs in it.
2. **A declared verb is one token and not a token the parser already routes.** *Rejected:* multi-word declared verbs. Why: they force a
   longest-prefix matcher that must run ahead of the switch, a word-count cap, a second fixture
   verb, and a table/set mismatch — for a feature whose verbs are `sneak`-shaped. Restricting the
   declaration is a one-line contract change that deletes that machinery. **Recommend: REQ-222d
   gains "a single whitespace-free token not already routed by the parser", where routed means a
   catalog verb, a direction alias (`n`, `s`, `u`, …), or `switch` — three pre-switch paths that
   the catalog does not cover.**
3. **`available` means "executable in this build" for the extended tier.** *Rejected:* a second
   `extended_available` field. Why: two counts of one set drift, and nothing asserted the second.
   **Recommend: extended entries are `available: false` until execution lands; both renderers
   derive their marker from it.**
4. **Content surfaces are scoped to the bound ruleset.** *Rejected:* a global tier. Why: a Novel
   bound to A would list and answer B's verbs. **Recommend: the tier, the kinds tier line, the
   parser, and `parser_verb_coverage` read declarations filtered by `novel.ruleset`; the separate
   `package_parser_verbs` health report stays all-packages, as shipped.**
5. **The package section is GM-only everywhere.** *Rejected:* leaving it to REQ-309b's existing
   early return. Why: that return fires only on a ruleset-bound Novel, so a Player on a
   ruleset-free Novel sees package verb names today. **Recommend: amend REQ-222f; the section
   requires the Game Master badge.**
6. **The W.5.3 set is the state-claiming fixture verbs, named in the spec.** *Rejected:* a row per
   admitted verb. Why: a package installed later has no row, so the rule could never pass.
   **Recommend: the W.5.3 paragraph is authoritative; the table matches it; both harnesses read
   the paragraph independently.**

## 4. What could go wrong
*[my homework]*
- **The tier lists verbs that can never run.** `help` marks them `(unavailable)` and the roadmap
  names execution next. Likelihood: medium.
- **Single-token restriction rejects a real ruleset verb.** A package wanting `pick lock` must
  declare `pick`. Acceptable while nothing executes; the execution increment can revisit it.
  Likelihood: medium.
- **W.5 completeness passes vacuously.** Guard: cardinality floor plus set equality with a
  spec-named list. Likelihood: low.
- **Counts drift between surfaces.** Guard: one `verbCatalog(world, declarations)` shape at every
  site, asserted across all four. Likelihood: low.
- **Case against doing this at all:** a tier of non-executable verbs may confuse more than an
  empty tier. Likelihood: medium — you may overrule in favour of execution-first.

## 5. What it costs
*[my homework]*
- One session, one commit: spec, model, parser, two renderers, two harnesses, gates — estimated.
- Full `check` plus the server suite (63 commands) plus the anchor and marker refresh — estimated.
- No new persisted state, no save-format change, no new tool — known.
- Rollback is one commit revert. Rollback cost: 1 (one commit).

## 6. What I need from you
*[my homework, yours to overrule]*
- **Single-token restriction.** Default: accepted, because it deletes most of the machinery. Say
  so if a ruleset you care about needs a two-word verb now.
- **Tier scope.** Default: filtered to the bound ruleset, with health as the all-packages view.
- **Roadmap.** Default: the P2 section is replaced by one execution entry at the same priority.

<!-- end decision brief -->

# Extended verb tier — plan

## 1. Questions

1. Where does the `extended` tier live, given `PARSER_CATALOG` is a load-time constant?
2. What does a declared-but-not-executable verb answer, and how does the code differ from a typo?
3. How does W.5 completeness extend to package verbs without an unbounded rule?
4. What proves the tier is derived rather than hardcoded, and consistent across four surfaces?

## 2. Research

- `holonovel/src/world/model.ts:256` — `ParserTier = "core" | "standard" | "alias"`.
- `holonovel/src/world/model.ts:1305-1316` — `verbCatalog(world)` returns `extended: []`.
- `holonovel/src/world/model.ts:1204` (definition), `:1239` (the call), `:1242` (the bare render) —
  `worldKinds` prints `- extended (n): …`; `:1246-1256` is the package section; `:1224` is the
  REQ-309b early return, which fires only when `rulesetBound` is true.
- `holonovel/src/world/model.ts` (package-verb block) — `PackageParserVerb`, `PACKAGE_EFFECT_KINDS`,
  `validatePackageParserVerbs`; shadowing a base verb is already refused.
- `holonovel/src/tools/world-model.ts:899-931` — `renderVerbCatalog(world)`; the count is
  `tiers.extended.length` (`:929`), the internal call is `verbCatalog(world)` (`:903`), and the
  section loop filters `PARSER_CATALOG` (`:910-911`), so extended would render nothing.
- `holonovel/src/tools/world-model.ts:501` — the single `renderVerbCatalog` call site.
- `holonovel/src/tools/world-model.ts:521-530` — a ruleset-bound Player is refused before dispatch;
  `:629` sets `allowedVerbs` only for that case.
- `holonovel/src/tools/world-model.ts:623-631` — the parser context build; `:632` dispatches.
- `holonovel/src/world/parser.ts:36-47` — `ParserResult` shape (`prefix`, `code`, `text`,
  `correctiveAction`, `effect`).
- `holonovel/src/world/parser.ts:49-53` — `DIRECTION_ALIASES` (`n`, `s`, `e`, `u`, `d`, …) are
  dispatched at `:64-67` **before** the switch, and those keys are not in `PARSER_CATALOG`.
- `holonovel/src/world/parser.ts:60-69,117,141-155` — `verb = tokens[0]`; the switch, whose
  `case "switch"` has no catalog entry (the catalog carries `switch on`/`switch off`); the
  `default` case with `nearestVerbs`.
- `holonovel/scripts/generate-world-provider.ts:87-93` — a second `verbCatalog(undefined)` caller;
  the default parameter keeps it byte-identical.
- `holonovel/src/world/parser.ts:1065-1075` — `resolveGoMovement`; referenced only by the re-export
  at `world/index.ts:23` and an unused import at `index.ts:97`. It has no in-tree caller, so no
  context to wire.
- `holonovel/src/index.ts:12256-12265` — `parser_verb_coverage` calls `verbCatalog(novel?.world)`.
- `holonovel/src/index.ts:12785` — `worldKinds(badge, !!novel?.ruleset, rulesets.packageVerbAdmitted())`.
- `holonovel/scripts/test-appendix-w.ts:216-240` — the section helper and `readAgreementRows`, which
  drops rows with fewer than five cells; `:344-349` the completeness loop over `PARSER_CATALOG`.
- `holonovel/scripts/test-output-contracts.ts:2273-2291` — T333: `verbs` is byte-identical to `help`.
- `holonovel/scripts/test-package-parser-verbs.ts:185-188` — T805 asserts `sneak` answers
  `/UNIMPLEMENTED/`; this increment changes that answer, so the row must be updated.
- `spec/02-requirements.md:3330-3337` — REQ-283a–c already require the tier and its counts.
- `spec/appendices-fixtures.md:1063-1142` — W.5 and its agreement table.

## 3. Scope

In scope: the `extended` tier, its scoping to the bound ruleset, the GM-only package section, the
`NOT_EXECUTABLE` outcome, the single-token restriction on declarations, the W.5.3 disposition
table and its gate, and one row set (T806) plus T807.

Out of scope: executing a package verb; target resolution; writer semantics per effect kind; the
dispatch-time claim guard; W.5.2 agreement rows for package verbs. Those are the execution
increment.

**Terms.**

- **Admitted** — a declaration that passed REQ-222d/e validation in a hydrated package.
- **Declarations** — the accessor's list, `{ slug, verb: PackageParserVerb }[]`; one input type.
- **Extended `available`** — executable in this build; false for every declared verb today.
- **Disposition** — a W.5.3 row: `agreement` (a W.5.2 row exists) or `exception` (a stated reason).
- **T803–T805** — shipped in `a944bde`; T805's `sneak` row is updated here. T806 covers the tier
  and both outcomes; T807 covers the W.5.3 disposition gate.
- **`alias`** — a catalog tier for base-verb short forms; never an admitted declaration.

## 4. Blast radius

| File | Change | Size |
|---|---|---|
| `spec/02-requirements.md` | REQ-222d token rules and criterion fix; REQ-222e tier-listing clause; REQ-222f GM-only section; REQ-196i outcome; REQ-283d disposition rule | M |
| `spec/appendices-fixtures.md` | `#### W.5.3 Package-verb dispositions` with the authoritative verb list and rows | M |
| `spec/appendices-reference.md` | T803 corrected to `sneak`; T806 and T807 in Appendix F; Appendix E rows for REQ-196i and REQ-283d | S |
| `spec/audit/req-coverage.md` | regenerated in Phase 6 | S |
| `spec/audit/review-register.md` | update the `Scheduled-roadmap` row for the retired P2 entry, if one exists | S |
| `README.md` | `@spec:` markers refreshed (`npm run refresh-properties`) | S |
| `holonovel.md` | assembled | S |
| `holonovel/src/world/model.ts` | `ParserTier` += `"extended"`; `verbCatalog(world, declarations)`; `worldKinds` tier-declarations input; GM-only section; `PARSER_RESERVED_TOKENS`; validator rules | M |
| `holonovel/src/tools/world-model.ts` | `renderVerbCatalog(world, declarations)`; declarations into its internal call; extended section and marker | M |
| `holonovel/src/world/parser.ts` | `ctx.declaredVerbs`; `NOT_EXECUTABLE` inside `default` before `nearestVerbs`; `DIRECTION_ALIASES` moves to the model | S |
| `holonovel/src/index.ts` | `parser_verb_coverage` from scoped declarations; kinds receives scoped and unfiltered lists | S |
| `holonovel/src/generated/g7-attestation.ts` | regenerated twice: after source edits, and after assembly | S |
| `holonovel/scripts/lib/holosuite-conformance.ts` | the `index.ts` edits precede the recorded anchor; Phase 6 repairs it | S |
| `holonovel/scripts/test-package-parser-verbs.ts` | update T805's answer; T806 rows | M |
| `holonovel/scripts/test-appendix-w.ts` | parse W.5.3 (T807); cardinality floor; set equality with the spec paragraph | M |
| `holonovel/scripts/test-output-contracts.ts` | run by `test:all`; update only if T333 asserts tier counts | S |
| `holonovel/scripts/generate-world-provider.ts` | run by `check-world-provider`; unchanged via the default parameter | S |
| `holonovel/scripts/test-world-provider.ts` | run by `check:fast`; its fixture is ruleset-free, so no declaration reaches the payload | S |
| `DECISIONS.md` (root) | requirement index regenerated | S |
| `ROADMAP.md` | P2 replaced by one execution entry | S |
| `CHANGELOG.md` | entry | S |
| `docs/plans/2026-11-30-extended-verb-tier/{plan,tasks,aar}.md` | this increment | S |

## 5. Phases

### Phase 1 — Contract

1. Amend REQ-222d: a declared `verb` SHALL be a single whitespace-free token that the parser does
   not already route — not a catalog verb, not a direction alias, and not a parser sub-verb prefix
   such as `switch`. A declaration violating either clause SHALL be refused with `field` = `verb`.
   `PARSER_RESERVED_TOKENS` in the model carries the list; the REQ does not enumerate it, because a
   ten-token list in a body trips the spec's enumerated-catalog check. Also correct the acceptance
   criterion and the T803 row, which today declare `push` — itself a catalog verb — to be
   admitted; both move to `sneak` with `effect.kind` `navigate` and `stateClaiming: true`, the same
   declaration W.5.3 carries. Move `DIRECTION_ALIASES` from `parser.ts` into `model.ts` as an
   export so `PARSER_RESERVED_TOKENS` is built from the same table the parser intercepts; add a
   T803 row asserting the two cannot diverge.
2. Amend REQ-222e: a package-declared verb is listed in the extended tier and answered with the
   not-executable result before REQ-283a classifies it; the tier's counts include it, while
   execution still awaits classification. This replaces the sentence that said the tier applies
   only to registered verbs.
3. Amend REQ-222f: the `Package Parser Verbs` section of `world://kinds` requires the Game Master
   badge in every case, not only on a ruleset-bound Novel.
4. Add REQ-196i after REQ-196h: a verb declared by the active Novel's ruleset and admitted by
   REQ-222 SHALL be recognised by the parser and answer a `NOT_EXECUTABLE` result naming the verb
   and the tier, distinct from the unknown-verb result. *Check:* T806.
5. Add REQ-283d after REQ-283c: every state-claiming verb in the W.5.3 fixture declaration SHALL
   be listed in the W.5.3 disposition table and SHALL carry a disposition row — `exception` with a
   reason, or `agreement` when a W.5.2 row exists; the table and the fixture declaration SHALL be
   the same set, and the gate SHALL fail on a missing row, an extra row, or an empty table. The
   extended tier's `available` records executability, not world support. *Check:* T807.
6. Add `#### W.5.3 Package-verb dispositions`: a fenced `parser_verbs` block that *is* the fixture
   declaration (one `sneak` entry, navigate, claiming, with its source anchor), a sentence saying
   the table below is its disposition, then a `| Verb | Disposition | Reason |` table with one
   `exception` row — no execution contract exists in this build. Only `exception` is reachable
   today; `agreement` is defined for the build that adds a W.5.2 row.
7. Add T806 and T807 to Appendix F and both Appendix E rows; assemble; regenerate the requirement
   index.

### Phase 2 — Model and catalog

8. Add `"extended"` to `ParserTier`.
9. `verbCatalog(world, declarations = [])` fills `extended` with `{ verb, available: false }`,
   sorted by verb. `available` for this tier means executable in this build; core and standard
   keep their world-property meaning. The default keeps `generate-world-provider.ts:87-93`
   byte-identical.
10. `worldKinds(badge, rulesetBound, packageVerbs, tierDeclarations = packageVerbs)`: the tier line
   uses `tierDeclarations` and annotates `(unavailable)` from `available`; the package section
   keeps `packageVerbs` (REQ-222f covers every hydrated package) and renders only for the Game
   Master badge.

### Phase 3 — Parser

11. Add `declaredVerbs?: ReadonlySet<string>` to `ParserContext`. In `dispatchCommand`'s `default`
    case, before `nearestVerbs`, a `verb` in the set returns
    `{ prefix: "ERROR", code: "NOT_EXECUTABLE", text: "Declared verb '<verb>' is not executable in
    this build (extended tier).", correctiveAction: "Use `help` to list executable commands." }`.
    The reserved-token rule (Phase 1 step 1) is what makes `default` reachable: a declared verb is
    neither a switch case, a direction alias, nor `switch`, so no earlier branch can consume it.
    `nearestVerbs` is unchanged.
12. Wire `declaredVerbs` at the context build (`tools/world-model.ts:623-631`) from the active
    Novel's ruleset declarations. `resolveGoMovement` (`parser.ts:1065-1075`) has no in-tree
    caller — it is exported for library consumers — and its `precomputed` argument is a caller's
    result, so no in-tree wiring is needed; state that in the commit message.

### Phase 4 — Consumers

13. `renderVerbCatalog(world, declarations)` passes `declarations` to its internal
    `verbCatalog(world, declarations)` so the count matches the section; renders the extended
    section from the declarations (the catalog loop cannot see package verbs); derives the
    `(unavailable)` marker from `available`. Its sole call site (`tools/world-model.ts:501`) passes
    the same scoped declarations as the parser context, taken from the module's `rulesets`.
14. `parser_verb_coverage` calls `verbCatalog(novel?.world, scoped)`, where `scoped` filters
    `rulesets.packageVerbAdmitted()` to `novel.ruleset`; `world://kinds` receives both lists.

### Phase 5 — Harness

15. Restructure the parser rows in `test-package-parser-verbs.ts`: the harness currently ends with
    the active Novel bound to `x`, whose only declaration is refused, so a scoped set there is
    empty. Create a Novel bound to `v` before any parser or tier assertion, and keep `x` for the
    refusal rows only. Update T805's assertion in that state: `sneak` now answers
    `NOT_EXECUTABLE`, not `/UNIMPLEMENTED/`.
16. T806 rows in that harness: on the V-bound Novel, the four surfaces agree on the extended
    count; `help` and `verbs` are byte-identical and mark every extended verb `(unavailable)`; the
    kinds tier line carries the same marker; as Game Master, `sneak` answers `NOT_EXECUTABLE`; a
    nonsense verb answers `Unknown verb`. Then, after rebinding to `x` (binding is one-way, so this row runs
    last), the tier lists none of `v`'s verbs. On a ruleset-free Novel, a Player sees no package
    section (the GM gate).
17. Extend `test-appendix-w.ts` to parse W.5.3 with a local reader built on its `agreementSection`
    helper, assert a floor of 1, and assert the table's verbs equal the verbs in the fenced
    `parser_verbs` block (T807). T806 gains a small local reader of the same block and asserts its
    fixture declares exactly those state-claiming verbs; `study` is non-claiming and outside both.
18. Amend `model.ts:validatePackageParserVerbs` for the single-token and reserved-token rules and
    add T803 rows for both: `n` is refused, `switch` is refused, `take two` is refused.

### Phase 6 — Regeneration and close

19. Regenerate G7 after the source edits; run `check-anchors` and repair offsets; `npm run assemble`
    (which changes the spec hash the attestation embeds); regenerate G7 again — the second run is
    what `check-g7-attestation` gates.
20. `npm run refresh-properties` for the README markers; regenerate the coverage register; update
    the `Scheduled-roadmap` row in `review-register.md` for the retired P2 entry if present.
21. Replace the ROADMAP P2 section with `## Extended verb execution (P2)`.
22. CHANGELOG entry; `aar.md` with a Session-performance section and a terminal `LOOP PAUSED`;
    `session:close`.

## 6. Done bar

- REQ-222d carries the single-token rule; REQ-222f carries the GM-only section; REQ-196i and
  REQ-283d cite T806 and T807; Appendix E and F carry all rows.
- `npm run assemble && npm run check:fast` ends `check:fast: PASS` with 0 errors.
- `test:package-parser-verbs` and `test:appendix-w` pass; `test:all` passes.
- The four surfaces agree on the extended count for a Novel bound to the fixture, and report zero
  elsewhere; every extended verb is marked `(unavailable)`; the package section is GM-only.
- `sneak` answers `NOT_EXECUTABLE`; a nonsense verb answers `Unknown verb`.
- W.5.3's rows and the fixture's state-claiming verbs are the same set, asserted by T807.
- `check-anchors`, `check-fingerprint-sync`, `check-req-index`, `check-conformance`,
  `check-registers`, and `check-markers` pass.
- ROADMAP carries one execution entry and no classification entry.

## 7. Verification

| Step | Command | Pass condition |
|---|---|---|
| Assemble | `npm run assemble` | exit 0 |
| Fast gate | `npm run check:fast` | `check:fast: PASS`, 0 errors |
| Verb harness | `npm --prefix holonovel run test:package-parser-verbs` | T803–T806 pass |
| W.5 harness | `npm --prefix holonovel run test:appendix-w` | W.5, W.5.3, W.8 pass (T807) |
| Server suite | `npm --prefix holonovel run test:all` | 63 commands, all pass |
| Bundle conformance | `npm run check:conformance` | 0 bundle-dependent |
| Anchors | `npm run check-anchors` | 0 unresolved |
| Markers | `npm run check-markers` | all `@spec:` markers match |
| Registers | `npm run check-registers` | no undispositioned row |

## 8. Rollback

One commit revert: the tier empties, the `NOT_EXECUTABLE` branch disappears, the GM gate and
W.5.3 revert with their REQs. The single-token rule reverts with REQ-222d. No persisted state.

## 9. Risks

| Risk | Guard |
|---|---|
| T333 breaks on the new section | Ruleset-free `help` has no extended verbs; the row is run |
| A real ruleset needs a two-word verb | Recorded in the brief; execution increment can revisit |

## 10. Open questions

None blocking. The single-token restriction, the tier scope, and the roadmap entry are the three
overrulable items in the Decision Brief.
