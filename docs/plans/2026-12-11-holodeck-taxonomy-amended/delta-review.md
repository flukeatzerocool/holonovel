# Spec Review: §7.7 Holodeck taxonomy (delta against 12019df)

**Spec:** `spec/04-runtime.md` §7.7 and the related §5.13 requirements
(`REQ-096n`, `REQ-240a`, `REQ-241a`, `REQ-334b`, `REQ-369a`/`REQ-369b`,
`REQ-370a`/`REQ-370c`), with `spec/01a-constitution.md`, Appendix E, and
Appendix F.
**Conventions:** `AGENTS.md` (REQ canonical form, Appendix M authoring rules,
`GN` gate form, `---` separators); the repo's `npm run validate` gate.
**Reviewer:** spec-review

## Overall Assessment

**Status:** ✅ PASS

**Summary:** The delta replaces four scattered descriptions of the same state
surfaces with one §7.7.0a registry, defines membership in `REQ-370c`, and makes
the four lifecycle requirements (`REQ-240a`, `REQ-241a`, `REQ-334b`,
`REQ-096n`) consume the registry's Lifecycle column instead of restating it. The
archetype-example column now names only property-table or registry rows, the
in-code alias map is gone, and three derived-chain predicates (T814–T816) gate
the next drift. Every mechanical check (`npm run validate`, `HOLONOVEL_IMPL_STRICT=1
npm run validate`, `npm run check`, `npm run build-order`) passes with zero
errors.

## Dimension Scores

| Dimension | Score | Key finding |
|---|---|---|
| 1. Structural consistency | 5/5 | — (validate, req-index, and the manifest agree) |
| 2. Contract clarity | 5/5 | — (every lifecycle requirement states a verifiable outcome) |
| 3. Completeness | 5/5 | — (§7.7.0a covers every non-property surface and every exception group) |
| 4. Consistency | 5/5 | — (one spelling per surface; no alias drift) |
| 5. Testability | 5/5 | — (T814–T816 exercise the three predicates; T420/T421 name the registry) |
| 6. Ambiguity | 5/5 | — (membership predicate and lifecycle vocabulary are explicit) |
| 7. Spec smells | 5/5 | — (lifecycle repetition removed; no magic count or absolute without a rule) |
| 8. Coherence | 5/5 | — (the registry reads as one classification; the REQs point at it) |

## Critical Findings

None.

## Major Findings

None.

## Minor Findings

None.

## Info

- **SR-15** `spec/04-runtime.md` §7.7.0a — the registry duplicates the archetype
  of four property groups on purpose (the `property-group exception` rows). The
  intro paragraph states why; no change required.
- **SR-16** `spec/02-requirements.md` `REQ-370a` — the T815 citation sits on the
  Part-a body, as the approved plan directs. The Part-a/Part-b convention is
  otherwise unchanged.
- **SR-17** `spec/audit/review-register.md` — the proofread baseline records 293
  warnings against 320 live; these are the grandfathered proofreading warnings
  tracked by DP-3, not new defects.

## Verdict

✅ Ready to commit — zero Critical, Major, or Minor findings; eight dimensions at the top score.

spec-review delta. §7.7 Holodeck taxonomy — resolved SR-1,SR-2,SR-3,SR-4,SR-5,SR-6,SR-7,SR-8,SR-9,SR-10,SR-11,SR-12,SR-13,SR-14; new SR-15,SR-16,SR-17 (Info only); dims top-score across 1–8
