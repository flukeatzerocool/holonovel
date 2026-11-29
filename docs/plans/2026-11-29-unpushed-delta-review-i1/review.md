# Review — I1: specification and drift

**Scope:** seven changed specification surfaces in `origin/main..7d9e66a`
**Conventions:** `AGENTS.md` (REQ shape, 800-byte body cap, Appendix M),
`docs/plans/README.md` (review record), and the spec's own authoring rules.
**Mode:** delta review; no source edit.

## 1. Spec review

### Overall assessment

**Status:** 🟡 CONDITIONAL — no Critical finding; five Major findings, one Minor,
one Info. `spec-review passed.` covers a conditional result, but the Major
findings are conditions on the new creation contract.

The delta is structurally sound: the REQ index, anchors, coverage register, and
targeted tests are current, and the new bodies are under the 800-byte cap. The
dominant issue is contract completeness in REQ-042g: the declared creation shape
does not describe `id_prefix`, grant merge semantics, label-only outcomes, or
malformed-declaration refusal, and REQ-040a does not name the `created_by`
value that T800 asserts.

### Dimension scores

| Dimension | Score | Key finding |
|---|---|---|
| 1. Structural consistency | 4/5 | Two new REQ headers follow the previous body without a blank line |
| 2. Contract clarity | 2/5 | `id_prefix` and grant merge semantics are absent |
| 3. Completeness | 2/5 | Label-only boon outcome and malformed-declaration refusal are undefined |
| 4. Consistency | 2/5 | Spec omits `id_prefix` that model and host both use |
| 5. Testability | 2/5 | `created_by` value and boon persistence are not asserted from the REQ |
| 6. Ambiguity | 2/5 | "merging grants" could mean set or add; `created_by` value unstated |
| 7. Spec smells | 4/5 | REQ-042g bundles declaration, registration, drain, and gating, but stays within the sentence limit |
| 8. Coherence | 3/5 | New X.3/X.4 fit Appendix X; the two unseparated REQ headers weaken the reading flow |

### Critical findings

None.

### Major findings

1. **SR-1 / F-UD-S1** `spec/02-requirements.md:1113-1123` — REQ-042g says a
   declaration carries "an entity name, ordered steps, and optional static
   starting stats," but the model and host also require `id_prefix`
   (`holonovel/testdata/rulesets/court-intrigue/model.json:62`,
   `captain-proton/model.json:298`, `holonovel/src/index.ts:15501`). A builder
   following the REQ would generate `character_01`, not the `courtier_01` /
   `hero_01` the fixtures and T801 require. IEEE 29148 *complete*.
2. **SR-2 / F-UD-S2** `spec/02-requirements.md:1116-1120` — "optional stat
   grant" and "merging grants" leave the grant shape and merge semantics
   undefined. The host overwrites each key (`holonovel/src/index.ts:15498`) and
   then overlays static stats (`:15500`); T801 exercises one grant step only.
   Two conformant builders could set or add, and a multi-step chain could
   overwrite an earlier grant. IEEE 29148 *unambiguous* and *verifiable*.
3. **SR-3 / F-UD-S3** `spec/02-requirements.md:1116` — a label-only option (the
   fixture's boon steps) has no defined outcome. The host renders
   `Boon: Ace Pilot` (`holonovel/src/index.ts:15509-15513`), but
   `createRosterEntity` stores only stats (`holonovel/src/core/state.ts:3186-3210`),
   so the chosen boon is not on the roster entry. The REQ promises a label but
   not what the label commits. IEEE 29148 *complete*.
4. **SR-4 / F-UD-S4** `spec/02-requirements.md:1506` — REQ-040a says a
   campaign-less roster entry "carries `created_by`" but does not name the value.
   T800 asserts `"none"` (`holonovel/scripts/test-context.ts:267`), while the
   state default is `null` (`holonovel/src/core/state.ts:3191`). The test is
   stricter than the requirement, so a conformant builder could store `null` and
   fail. IEEE 29148 *verifiable*.
5. **SR-5 / F-UD-S5** `spec/02-requirements.md:1113-1123` — REQ-042g has no
   refusal contract for malformed declarations: duplicate step ids, empty
   steps, an option with neither a resolvable label nor a grant, or a missing
   entity. The package gate may reject some of these, but the REQ and T801 do
   not name the behavior, so the negative path is unspecified. IEEE 29148
   *complete* and *feasible*.

### Minor findings

1. **SR-6 / F-UD-S6** `spec/02-requirements.md:1112-1113` and `:3320-3321` —
   the new REQ-042g and REQ-196g headers follow the previous REQ body without a
   blank line. The assembled spec parses today, but the project convention uses
   a blank line between REQ blocks. Verify the rendered separation after
   `assemble`.

### Info

- **SR-7** `spec/appendices-fixtures.md:1267-1377` — X.3's captured
  `diagnostics` output pins `spec_hash: 4a02e5e3…` and `spec_hash_current: true`.
  That is a historical capture; it should not be read as a current-hash claim.
  No action if the replay does not assert the hash.

### Focused gates

| Check | Result |
|---|---|
| `npm run validate:sdd` | 0 errors, 321 warnings |
| `npm run check-req-index` | 1331 rows current |
| `npm run check-anchors` | `predicates current` |
| REQ-040a body | 792 bytes |
| REQ-042g body | 767 bytes |
| REQ-196g body | 785 bytes |
| Bare `TTRPG_RULESET` | no match; `TTRPG_RULESETS` / `_DIRS` are distinct |

## 2. Drift report

**Document set:** `spec/01-foundations.md`, `spec/02-requirements.md`,
`spec/04-runtime.md`, `spec/appendices-reference.md`,
`spec/appendices-fixtures.md`, `spec/build-phase-map.md`, `holonovel.md`.
**Source root:** `holonovel/src`, `holonovel/scripts`, `holonovel/testdata`.
**Claims:** 15 extracted; 11 verified; 1 stale-doc, 3 unverifiable.

### Findings

1. **Major `stale-doc`** REQ-042g's declared shape omits `id_prefix`, while the
   model and host use it. `spec/02-requirements.md:1113-1123` →
   `holonovel/testdata/rulesets/court-intrigue/model.json:62`,
   `holonovel/src/index.ts:15501`.
2. **Unverifiable** Grant merge semantics. `spec/02-requirements.md:1116-1120`
   says "merging grants"; the host overwrites (`holonovel/src/index.ts:15498`)
   and then overlays static stats (`:15500`). The spec does not define set vs
   add, so the claim cannot be settled.
3. **Unverifiable** Label-only outcome. `spec/02-requirements.md:1116` defines
   an option label; the host renders it (`holonovel/src/index.ts:15509-15513`)
   but does not persist it (`holonovel/src/core/state.ts:3186-3210`).
4. **Unverifiable** `created_by` value. `spec/02-requirements.md:1506` says the
   field is carried; T800 asserts `"none"` (`holonovel/scripts/test-context.ts:267`)
   while the state default is `null` (`holonovel/src/core/state.ts:3191`).

### Clean claims

- **TTRPG_RULESET removal** — no bare variable remains; `TTRPG_RULESETS` and
  `TTRPG_RULESET_DIRS` are distinct (`spec/04-runtime.md:151-152`).
- **T94 synthesis revert** — the test description matches the vendor-tier
  preservation behavior: `spec/appendices-reference.md:1576` → the
  `test:all` synthesis cases and the H8/G6 AAR.
- **T239 locked-door responses** — `spec/appendices-reference.md:1712` matches
  `test:appendix-w`: 17 passed, 0 failed, 12/12 contracts.
- **B/N/X replay counts** — `spec/appendices-fixtures.md:181,716,1267` match
  `test:golden-replay`: B 24/1/1, N 27/0/1, X 18/0/1, PASS.
- **F9 count** — `spec/01-foundations.md:294` says nine; the table carries F1–F9
  and the F9 fault tree is present (`:306`, `:374`).
- **REQ-196g outcome agreement** — `spec/02-requirements.md:3321-3322` matches
  T799's four cases and the W.5 fixture (`spec/appendices-fixtures.md:881`).

### Drift token

`drift-report DRIFT 1. [seven spec surfaces] — claims 11/15`
Classes: stale-doc 1 · code-ahead 0 · both-wrong 0 · unverifiable 3
Unverifiable: grant merge semantics, label-only outcome, `created_by` value.

## 3. Finding index

| ID | Alias | Severity | Location | Predicate |
|---|---|---|---|---|
| F-UD-S1 | SR-1 | Major | `spec/02-requirements.md:1113-1123` | `id_prefix` used by model and host, absent from REQ |
| F-UD-S2 | SR-2 | Major | `spec/02-requirements.md:1116-1120` | grant shape and merge semantics undefined |
| F-UD-S3 | SR-3 | Major | `spec/02-requirements.md:1116` | label-only option not persisted |
| F-UD-S4 | SR-4 | Major | `spec/02-requirements.md:1506` | `created_by` value unstated; T800 asserts `"none"` |
| F-UD-S5 | SR-5 | Major | `spec/02-requirements.md:1113-1123` | malformed-declaration refusal unspecified |
| F-UD-S6 | SR-6 | Minor | `spec/02-requirements.md:1112-1113`, `:3320-3321` | missing blank line before new REQ headers |
| F-UD-S7 | SR-7 | Info | `spec/appendices-fixtures.md:1267-1377` | historical spec hash in captured diagnostics |

`Resolved-by plan:` SR-1, SR-2, SR-3, SR-4, SR-5 (Major); SR-6 optional;
SR-7 record-and-close unless the replay asserts the hash.
