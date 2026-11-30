Depth: standard · Changes how the software behaves: yes · Read time: ~9 min

## 1. What you asked for
*Did I get this right?*
You asked for item 2 of the handoff: the precursor to the ROADMAP "Extended parser verb tier
(P2)" entry. That entry is blocked by design until every package-declared verb declares
`stateClaiming` and carries a typed effect, and until the W.5 completeness check extends to
package verbs. Today no package can declare a parser verb at all, so the precursor is the
missing surface itself, not a leftover task.

## 2. What changes for you
*Is this the change you expected?*
- A ruleset package can declare parser verbs in its `model` payload, and must say, per verb,
  whether it claims persistent state and what kind of effect it has.
- A package whose claim and effect disagree is refused at install, naming the verb and field.
  A package already in the data directory loads with that declaration skipped and recorded.
- `world://kinds` gains a `## Package Parser Verbs` section; `manage_diagnostics (action: health)`
  reports admitted and refused counts with each refusal. Nothing new reaches the parser: the
  `extended` tier stays empty and an admitted package verb answers as an unknown verb when
  dispatched. That is the next increment.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; green baseline before build; contracts
rather than implementations; the specification is the source; fixture and test cannot drift.
1. **Two increments, this one is the surface.** *Rejected:* spec-only increment. Why: a contract
   with no enforcement leaves increment B building against a promise. This increment is a
   precondition for B, not completion of the trigger — the trigger's W.5 half is B's.
   **Recommend: A ships declaration + validation + exposure + tests; B ships the tier.**
2. **A closed effect-kind set with a claim-agreement rule.** *Rejected:* a free-text `effect`
   string plus a boolean. Why: the boolean would be the only guard, and a typo would pass.
   *Rejected:* a per-verb JSON write schema. Why: the engine cannot honour an unverifiable write,
   so the package would be declaring behaviour nothing implements. **Recommend:
   `read` and `narrate` require `stateClaiming: false`; `navigate`, `transfer`, and `mutate`
   require `stateClaiming: true`.**
3. **Reject at install, skip at load.** *Rejected:* reject at both. Why: validation is new, and a
   package can reach the install directory without passing through `manage_ruleset (action:
   install)` — an artifact-registry import (REQ-620/621) or a copied-in directory does exactly
   that. Such a package must not take the server down. **Recommend: `installPackage` refuses
   before the first write; `hydrate` skips the declaration, records the refusal, continues.**
4. **Package verbs are exposed, not catalogued.** *Rejected:* register them in the catalog now.
   Why: REQ-283a requires every registered verb to carry a tier, `ParserTier` has no `extended`
   member yet, and the tier is increment B. **Recommend: a `## Package Parser Verbs` section,
   explicitly outside `PARSER_CATALOG`, with REQ-222b's `parser_commands` output unchanged.**
5. **The harness carries two inline models and one data directory.** *Rejected:* testing against
   a deployed ruleset. Why: ruleset packages live only in the deployed instance (REQ-395a).
   *Rejected:* one model for both outcomes. Why: `installPackage` refuses the whole payload, so a
   single model cannot be both installed and skipped. **Recommend: Model V installed through
   `installPackage`; Model X written into the same data directory with a correct content hash,
   then hydrated lazily.**

## 4. What could go wrong
*[my homework]*
- **The surface ships and nothing ever uses it.** You would notice `admitted: 0` forever. Guard:
  the harness exercises both paths in `test:all`, and ROADMAP keeps B as the only consumer.
  Likelihood: medium.
- **The enum is too narrow for a real ruleset verb.** You would notice a package author needing a
  sixth kind. Guard: `ruleset_custom` stays a parser *category*, not an effect kind; adding an
  effect kind is an additive spec change. Likelihood: low.
- **A refused package hides a working install.** You would notice a package that is installed but
  never hydrates. Guard: the skip is per declaration; the package itself still loads and its
  tools still register. Likelihood: low.
- **Anchor churn from the `index.ts` edit.** You would notice `check-anchors` failing. Guard: the
  prescribed refresh sequence runs in the same increment. Likelihood: medium.
- **Case against doing this at all:** the parser already answers `[UNIMPLEMENTED]` for unknown
  verbs, so a package could simply document its verbs. Likelihood: low — that path has no claim
  record, which is the exact defect class F9 names.

## 5. What it costs
*[my homework]*
- One session, one commit: spec, server, harness, gates — estimated.
- Full `check` plus the server suite (62 entries today, 63 after this) plus the anchor refresh
  — estimated.
- Additive package field, no migration, no save-format change, no new tool — known.
- Rollback is one revert; no persisted Novel state is written by this increment — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approval scope.** Default: approve this increment and stop before B. B is a separate plan.
- **Enum width.** Default: five kinds as above. Narrow it if a real package already needs fewer.
- **ROADMAP.** Default: keep the P2 section, rewrite its trigger to name increment B's bar only.

<!-- end decision brief -->

# Extended parser verb precursor — plan

## 1. Questions

1. Where do package-declared parser verbs live, and what makes a declaration valid?
2. How does the engine guarantee a claimed verb cannot be dispatched without a state-claim
   record, when dispatch does not exist yet?
3. What must the exposure and health surfaces report so increment B can consume the set?
4. What proves the contract, given no real package declares verbs today?

## 2. Research

Repo evidence, unless marked otherwise.

- `holonovel/src/world/model.ts:258-267` — `ParserCommand` carries `effect: string`, `tier`, and
  optional `stateClaiming?: true`. `ParserTier` (`:256`) is `core | standard | alias`; it has no
  `extended` member.
- `holonovel/src/world/model.ts:254-255` — `ParserCategory` has six members: navigation,
  inspection, object_interaction, inventory, narrative, wait. No `ruleset_custom`.
- `holonovel/src/world/model.ts:1187-1197` — `verbCatalog()` returns `extended: []`
  unconditionally; it exposes no by-name lookup.
- `holonovel/src/world/model.ts:1100-1130` — `worldKinds()` renders markdown sections
  (`## Kind Hierarchy`, `## Property Contracts`, `## Parser Commands`); it takes no package input.
- `holonovel/src/index.ts:12766-12772` — the `world://kinds` resource returns `text/markdown`
  from `worldKinds(badge, !!novel?.ruleset)`; there is no JSON payload on this resource.
- `holonovel/src/rulesets.ts:558-594` — `hydrate()` recomputes
  `computeContentHash(index, model, tools, resources, prompts)` and throws on mismatch; hydration
  is lazy (REQ-390, `:596-600`), deferred until a bound Novel activates or a package tool is
  called.
- `holonovel/src/rulesets.ts:161` — `computeContentHash` is exported, so a harness builds a
  correct manifest without reimplementing the hash.
- `holonovel/src/rulesets.ts:511-518` — `loadFailures` is the package-*rejection* channel,
  prefixed `[load-rejected]`; a slug-keyed map holds one reason per package.
- `holonovel/src/rulesets.ts:770-781` — `installPackage` writes the six files and then calls
  `hydrate`; this is the only writer.
- `holonovel/src/tools/ruleset-packages.ts:195-197` — the install handler wraps every thrown
  error as `STATE_CONFLICT` with the message text; there is no package-specific code to add.
- `holonovel/src/core/claim-classes.ts:350-361` — ruleset-derived tools derive their claim class
  from `schema.kind`; package verbs have no equivalent.
- `spec/02-requirements.md:3474-3481` — REQ-222a-c define vocabulary discovery; none defines a
  package declaration surface, so REQ-222d-f are new parts of that family.
- `spec/appendices-fixtures.md:1063-1142` — W.5 asserts outcomes per catalog verb; T799's
  "every state-claiming catalog verb has a W.5 row" is the completeness claim B extends.
- `scripts/validate.ts:1276-1320` — the §5 section-map check matches each REQ's three-digit base
  against its section row, so new parts of base `222` need no map change once the base is listed.
- `holonovel/src/tools/ruleset-packages.ts:240-245` — `bind` calls `rulesets.hydrate(slug)`, so
  binding the active Novel to a slug is the documented MCP seam that forces hydration.
- `holonovel/scripts/lib/mcp-client.ts:41` — `bootServer({ serverDir, dataDir })` returns an
  `McpClient`; the harness uses it rather than importing engine internals.
- `holonovel/src/rulesets.ts:423-446` — `scan()` requires a directory, `manifest.json`, a matching
  `slug`, and `package_format === PACKAGE_FORMAT`; `hydrate` additionally requires a matching
  `content_hash`.
- `holonovel/src/generated/contract-fingerprints.ts` — `PACKAGE_FORMAT` is exported, so the
  harness stamps the right fingerprint instead of hardcoding it.
- `package.json:102-104` — `refresh-predicates` takes `--write --offset <n> --path <recorded-path>`
  for a line shift; `npm run fix-anchors` is the wrapper that adds `--repath` for a cross-file
  move.
- `scripts/lib/req-checks.ts:909-915` — `LINKAGE_CLASSES` is `server-drill`, `build-time`,
  `pattern-buffer-gap`, `operator`, `spec-conflict`; a REQ exercised by a server harness is
  `server-drill`.
- `holonovel/scripts/run-test-suite.ts:26-87` — the `TESTS` array holds 62 entries: 60 `test:*`
  plus `check:vendor` and `check:conversion-evidence`. The gate-manifest `test:all` description
  (`scripts/lib/gate-manifest.ts:294`) and its `:288` comment both say 60, so they are already
  stale by two; this increment corrects them and adds one, ending at 63.
- `holonovel/scripts/test-backfill.ts:1152-1159` — T264 claims REQ-222 coverage but asserts only
  `look`; the discovery contract is not actually exercised. Recorded as a finding, not fixed here.

## 3. Scope

In scope: the declaration contract (spec), its validation at the install and hydration
primitives, its exposure and report (server), one harness covering both paths, and the
regeneration the change forces. The server work, harness, and gate-manifest count are the bulk of
the increment; the spec change is the smallest part.

Out of scope: populating `verbCatalog().extended`, adding an `extended` member to `ParserTier`,
dispatching a package verb, W.5 rows for package verbs, claim-class mapping for dispatch, and any
change to REQ-222's builder-side discovery. All are increment B.

## 4. Blast radius

| File | Change | Size |
|---|---|---|
| `spec/02-requirements.md` | REQ-222d, REQ-222e, REQ-222f after REQ-222c | M |
| `spec/appendices-reference.md` | T803, T804, T805 rows in Appendix E | S |
| `spec/audit/req-coverage.md` | regenerated in Phase 6, after the harness exists | S |
| `spec/audit/evidence-linkage-baseline.json` | new REQs land unbaselined; class and evidence per REQ | S |
| `spec/build-phase-map.md` | unchanged counts; verify | S |
| `holonovel.md` | assembled | S |
| `holonovel/src/world/model.ts` | `PackageVerbCategory`, `PackageEffectKind`, `PackageParserVerb`, validator, `worldKinds` section | M |
| `holonovel/src/rulesets.ts` | validate in `installPackage` before the write and in `hydrate` after the hash check; per-slug refusal store; counts and accessors | M |
| `holonovel/src/index.ts` | `spec_health.package_parser_verbs`; pass the set to `worldKinds` at `:12770` | S |
| `holonovel/src/generated/g7-attestation.ts` | regenerated (anchor shift from the `index.ts` edit) | S |
| `holonovel/scripts/lib/holosuite-conformance.ts` | anchor at `index.ts:14171` shifts; refresh-predicates rewrites it, plus any other anchor `check-anchors` reports | S |
| `holonovel/scripts/test-package-parser-verbs.ts` | new harness (T803–T805) | M |
| `holonovel/package.json` | `test:package-parser-verbs` script | S |
| `holonovel/scripts/run-test-suite.ts` | `TESTS` entry (62 → 63) | S |
| `scripts/lib/gate-manifest.ts` | `test:all` description and the `:288` comment: 60 → 63 commands | S |
| `AGENTS.md` | gate table regenerated (`npm run gates -- --list --format=md`) | S |
| `DECISIONS.md` (root) | requirement index regenerated (`check-req-index -- --write`) | S |
| `ROADMAP.md` | P2 trigger rewritten to B's bar | S |
| `CHANGELOG.md` | entry | S |
| `docs/plans/2026-11-30-extended-parser-verb-precursor/{plan,tasks,aar}.md` | this increment | S |

## 5. Phases

### Phase 1 — Contract (spec only)

1. Add REQ-222d after REQ-222c: a package MAY declare `parser_verbs` in its `model`; each entry
   SHALL carry `verb`, `category`, `args`, `effect` (`{kind}` from the closed set), `stateClaiming`
   (explicit boolean), and `source`; a missing field, an unknown kind, a duplicate verb, or a verb
   shadowing a base catalog verb SHALL be refused.
2. Add REQ-222e: `read` and `narrate` require `stateClaiming: false`; `navigate`, `transfer`, and
   `mutate` require `true`. `installPackage` refuses a violating package before writing; `hydrate`
   skips the violating declaration, records the refusal, and continues. REQ-222e SHALL state that
   a package-declared verb is not a registered command verb until it is admitted into the catalog,
   and that REQ-283a's classification is what admits it — so REQ-283b's `extended` sentence
   applies to registered verbs and is satisfied when they are classified, not by this increment.
   No package verb enters `PARSER_CATALOG` or reaches `dispatchCommand` before then.
3. Add REQ-222f: the admitted set of each **hydrated** package is listed under a
   `## Package Parser Verbs` section of `world://kinds`, subject to REQ-309b (Game Master only on
   a ruleset-bound Novel). Health reports `spec_health.package_parser_verbs` as admitted and
   refused counts, one entry per refusal naming slug, verb, field, and reason, and one entry per
   verb declared by more than one hydrated package naming the slugs (`duplicates`).
   `manage_diagnostics (action: health)` returns that object verbatim.
4. Add T803 → REQ-222d, T804 → REQ-222e, T805 → REQ-222f to Appendix E, in the existing
   `| T-id | Type | Description | REQs |` shape, typed `Automated`.
5. `npm run assemble`; regenerate the requirement index (`check-req-index -- --write`). The §5
   section map needs no change: its check matches the three-digit base and `222` is already listed
   (`scripts/validate.ts:1276-1320`). Record that as evidence, not an assumption.

### Phase 2 — Model types and validator

6. In `world/model.ts`:
   `PACKAGE_EFFECT_KINDS = ["read","navigate","transfer","mutate","narrate"]`,
   `PackageEffectKind`, `PackageVerbCategory = ParserCategory | "ruleset_custom"`,
   `PackageParserVerb { verb: string; category: PackageVerbCategory; args: string[];
   effect: { kind: PackageEffectKind }; stateClaiming: boolean; source: string }`, and
   `validatePackageParserVerbs(input: unknown): { admitted: PackageParserVerb[]; refusals: PackageVerbRefusal[] }`,
   with `PackageVerbRefusal { verb: string; field: string; reason: string }`.
   The validator is pure and returns every refusal in declaration order. Rules: field presence;
   `category` in `PackageVerbCategory`; `effect.kind` in the closed set; the claim-agreement rule;
   `verb` lowercase; no duplicate verb within the package; no shadowing of a `PARSER_CATALOG`
   verb. `field` is the offending field name, with `verb` for the lowercase, duplicate, and
   shadowing cases and `stateClaiming` for the agreement case.

   **One name per thing.** The input field is `model.parser_verbs`. The `world://kinds` heading
   is `## Package Parser Verbs`, and the health object is the key `package_parser_verbs`; the
   health object is the only place a count lives. The collection itself is "the admitted
   declarations". `packageVerbs` is the parameter name on `worldKinds` and nothing else.
7. Extend `worldKinds(badge, rulesetBound, packageVerbs?)` to append `## Package Parser Verbs`
   listing each admitted verb with category, effect kind, claim flag, and source. Emit the section
   only when the set is non-empty.

**Type relationships, so B is not guessing.**

- `PackageParserVerb` is a new type. `ParserCommand` and `PARSER_CATALOG` are untouched in this
  increment; a declaration never becomes a `ParserCommand` here.
- `PackageVerbCategory` is a new union; `ParserCategory` is unchanged. B widens
  `ParserCommand.category` if and when it translates package verbs into the catalog.
- B adds `"extended"` to `ParserTier`, derives the tier list, and fills `verbCatalog().extended`.
  This increment does not touch `ParserTier` and leaves `extended: []`.
- `stateClaiming` is an explicit `boolean` on the declaration and stays `true | undefined` on
  `ParserCommand`; B's translation drops `false`, since the catalog encodes "claims" by presence.
- `source` reuses the anchor form `ParserCommand.source` carries (REQ-010, REQ-222b).

### Phase 3 — Validation at the primitives

8. In `rulesets.ts`, call `validatePackageParserVerbs(files.model?.parser_verbs)` inside
   `installPackage` **before** the first `fs.mkdirSync`; on any refusal throw
   `[INVALID_INPUT] <verb>: <field> — <reason>`, naming the first refusal and appending
   `(+N more)` when others exist. The existing handler surfaces that text. Nothing is written.
9. In `rulesets.ts`, call the same validator inside `hydrate` after the content-hash check.
   Admitted declarations are cached in a manager-owned `Map<string, PackageParserVerb[]>` keyed
   by slug, and refusals in a parallel `Map<string, PackageVerbRefusal[]>`. `RulesetPackage` is
   unchanged. Neither map feeds `loadFailures` — that channel means "package rejected", and a
   package with one skipped declaration has loaded.
10. Expose `packageVerbAdmitted(): { slug: string; verb: PackageParserVerb }[]` and
    `packageVerbRefusals(): { slug: string; verb: string; field: string; reason: string }[]` on
    the manager, plus a counts helper. `removePackage` deletes that slug's entries in both maps,
    and `scan()` clears both maps outright — the same treatment `toolQuality` and `loadFailures`
    get — so an external directory deletion cannot leave a stale verb or a monotonic count.

### Phase 4 — Exposure and health

11. In `index.ts`, pass `rulesets.packageVerbAdmitted()` to the `world://kinds` resource at
    `:12770`, and add a GM-gated `package_parser_verbs` object beside `claim_classes` at `:12122`,
    using the same `isGM &&` guard as its neighbours:
    `{ admitted: n, refused: n, refusals: [{slug, verb, field, reason}], duplicates: [{verb, slugs}] }`.
    Duplicates are verbs declared by more than one hydrated package: both are listed in the
    section, grouped by slug, and named in `duplicates` for increment B to resolve. The section
    renders one line per verb, ordered by slug then verb:
    ``- `sneak <direction>` (navigate, claims state) [package: v] — <source>``.

### Phase 5 — Harness

12. The harness carries two inline models and one isolated `TTRPG_DATA_DIR`, and drives the server
    through `bootServer({ serverDir, dataDir })` from `holonovel/scripts/lib/mcp-client.ts`.
    **Model V** declares `sneak` (`navigate`, claiming) and `study` (`read`, non-claiming) with an
    empty `index`/`tools`/`resources`/`prompts`. **Model X** declares `vandalise` (`mutate`,
    `stateClaiming: false`) with the same four empty files. Each manifest is
    `{ slug, name, package_format: PACKAGE_FORMAT, content_hash: computeContentHash(index, model, tools, resources, prompts), counts, built_at }`.
13. New harness `holonovel/scripts/test-package-parser-verbs.ts`, role `[gate]`, with
    `installHarnessGuard()` and `harnessComplete()` (REQ-141m). It builds each manifest with the
    exported `computeContentHash` and the exported `PACKAGE_FORMAT`, never a local copy, and
    asserts:
    - T803: the validator classifies Model V as two admitted, zero refusals, and Model X as one
      refusal with `field` = `stateClaiming`; a repeated verb, a verb named `look`, and an
      uppercase verb are each refused with `field` = `verb`;
    - T804: `manage_ruleset (action: install, …)` of V succeeds; the same call for X returns the
      error naming `vandalise` and `stateClaiming` and leaves no `rulesets/x` directory; the
      harness then writes X's six files — hashed with `computeContentHash` — into the same data
      directory, boots a second server on it, creates a Novel, and binds it to V then to X
      (`manage_ruleset (action: bind)` hydrates each), confirming the process continues with X
      recorded as one refusal;
    - T805: on that second server, as Game Master, `world://kinds` carries the heading, `sneak`,
      and `study`, and not `vandalise`; health reports `{admitted: 2, refused: 1}` with one
      refusal entry and no duplicates; and `run_command (action: execute, "sneak")` answers the
      unknown-verb response — the admitted verb is not dispatchable.
14. Run the harness green **before** registering it, then add `test:package-parser-verbs` to
    `holonovel/package.json` and to `TESTS`, update the `test:all` description and its `:288`
    comment to 63 commands in `scripts/lib/gate-manifest.ts`, and regenerate the AGENTS.md gate
    table.

### Phase 6 — Regeneration and gates

15. Finish all `src` edits, then run `npm run check-anchors` to discover which anchors moved,
    regenerate G7, repair line shifts with `npx tsx scripts/refresh-predicates.ts --write --offset
    <n> --path <recorded-path>` and cross-file moves with `npm run fix-anchors`, reassemble, and
    regenerate G7 again. `holonovel/scripts/lib/holosuite-conformance.ts:37` is the known shift.
16. Regenerate the coverage register and the evidence-linkage baseline **now**, after the harness
    exists: `npm run validate -- --write-register` and `npm run validate --
    --write-linkage-baseline`. Each new REQ takes class `server-drill` with the harness row as its
    evidence; an unclassified entry fails the gate.
17. Rewrite the ROADMAP P2 entry so its trigger names increment B only, and confirm
    `spec/build-phase-map.md` needs no change (no new subsection or appendix count).
18. Run the fast gate, the server suite, and the conformance check; then the CHANGELOG entry,
    `aar.md`, and `session:close`.

## 6. Done bar

This increment is done when all of the following hold:

- REQ-222d/e/f are in `spec/02-requirements.md`, each with a `_Check:` citation resolving to a
  T-id that exists in Appendix E (T803, T804, T805 respectively).
- `npm run assemble && npm run check:fast` ends `check:fast: PASS` with 0 errors.
- `npm --prefix holonovel run test:package-parser-verbs` passes, and `test:all` passes at 63
  commands.
- `verbCatalog().extended` is still empty, and dispatching the **admitted** verb `sneak` answers
  the unknown-verb response — not merely that the refused verb is absent.
- Model X is refused at install with no directory written, and skipped at hydration with exactly
  one recorded refusal.
- `check-anchors`, `check-fingerprint-sync`, `check-req-index`, and `check:conformance` pass after
  regeneration.
- `ROADMAP.md` carries only increment B under P2, with a trigger naming the tier.

## 7. Verification

| Step | Command | Pass condition |
|---|---|---|
| Assemble | `npm run assemble` | exit 0, `holonovel.md` updated |
| Fast gate | `npm run check:fast` | `check:fast: PASS`, 0 errors |
| New harness | `npm --prefix holonovel run test:package-parser-verbs` | exit 0, T803–T805 pass |
| Server suite | `npm --prefix holonovel run test:all` | 63 commands, all pass |
| Conformance | `npm run check:conformance` | 0 bundle-dependent |
| Anchors | `npm run check-anchors` | 0 unresolved |
| Fingerprints | `npm run check-fingerprint-sync` | no stale fingerprint |
| Requirement index | `npm run check-req-index` | covers every Appendix E REQ once |
| Roadmap | `npm run check-roadmap` + manual read of the P2 section | P2 names increment B only, trigger names the tier |

## 8. Rollback

Revert the single commit. The package field is optional and additive, so no installed package
needs migration; no Novel state, save format, or tool surface changes. Rollback cost: 1.

## 9. Risks

| Risk | Guard |
|---|---|
| Surface with no consumer | Harness exercises it; ROADMAP keeps B as the only consumer |
| Enum too narrow | Effect kind is additive; category `ruleset_custom` stays separate |
| A skipped declaration hides a working package | Skip is per declaration; the package and its tools still load |
| Anchor churn from `index.ts` | Phase 6 discovers and refreshes before the gate |
| Register regenerated too early | Coverage and linkage regeneration are Phase 6 |
| Harness hashes drift from the server | The harness calls the exported `computeContentHash` |
| A Player badge sees package verbs | The section stays below `worldKinds`' early return, so REQ-309b holds |
| Stale verbs after a reinstall | `removePackage` clears that slug's admitted set and refusals |

## 10. Open questions

None blocking. The two overrulable items in the Decision Brief are the enum width and the ROADMAP
trigger text. Narrowing the enum changes `PACKAGE_EFFECT_KINDS`, REQ-222d's kind set, REQ-222e's
agreement rule, and the two harness models; the ROADMAP rewrite is Phase 6 step 17. Nothing else
moves.
