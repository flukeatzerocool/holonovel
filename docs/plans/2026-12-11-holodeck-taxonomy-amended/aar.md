# AAR — Holodeck taxonomy remediation (amended)

**Status:** complete — four increments, one commit each.
**Amended:** 2026-12-11 — Info findings SR-15–SR-17 listed per the done-bar.
**Plan:** `docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`
(sha256 `828cf8948e7df4121a309910571292b7cc6d1c40d73ecec6f3035c37c159fc77`).
**Baseline:** `12019df2ca0a48924db8184451d2f071ebfb04f9`.
**Review cap:** 1 delta §7.7 review (step 4.12).
**Rollback:** each commit is reversible with `git revert`; no data migration.

## What was supposed to happen

Execute the approved four-increment plan: repair the enabling requirement and
the five text defects, add the §7.7.0a surface registry and the `REQ-370c`
membership predicate, reconcile clone/checkpoint/archive/export against the
registry, then wire the three checks and close the register. Close SR-1–SR-14
with terminal dispositions and bring the §7.7 delta review to 8/8 at the top
score.

## What happened

- **Increment 1** (`32c335a`) restored `REQ-369a`'s subject, replaced the
  archetype-example column with resolvable names, aligned T420, removed T421's
  prose assertion, defined *Holodeck archetype*, added the first dated
  CHANGELOG section, and advanced the CalVer to 2026.12.11.
- **Increment 2** (`de14413`) added §7.7.0a (23 rows), removed the "same
  footing" lifecycle sentences, folded the duplicate NPC-mind coupling, added
  `REQ-370c`, and registered it in Appendix E, the §9(3) index, and the §6.6 map.
- **Increment 3** (`7edc1dd`) rewrote `REQ-240a`, `REQ-241a`, and `REQ-334b` to
  consume the registry Lifecycle column, added `REQ-096n` for `export`, removed
  the restated lifecycle notes, and regenerated the coverage register.
- **Increment 4** (`taxonomy gate hardening and closure (T814–T816)`) added the
  three predicates and their fixtures, replaced `ALIASES` with the registry
  resolver, added T814–T816 to Appendix F, and recorded SR-1–SR-14.

### Execution deviations (ordering, not scope)

Three plan steps depended on output an earlier step had not yet produced; each
was resolved with the plan's own sanctioned command, and no file outside
Files expected changed:

1. **Step 1.11** — `build-order` runs the full `check` (step 2) before its
   version bump (step 5), so a new dated CHANGELOG heading makes `version-check`
   red before the bump can run. Ran `scripts/version-bump.ts` explicitly, then
   `refresh-properties`, then `build-order` (green).
2. **Step 2.5a** — `check-req-index` reads the assembled `holonovel.md`
   (`scripts/check-req-index.ts:33`), so the index write needs `npm run
   assemble` first. Assembled, then wrote and checked the index.
3. **Step 4.3d/4.6** — the fast/full gates enforce `check-fingerprint-sync`,
   `check-g7-attestation`, `check-markers`, and coverage-register freshness
   before the plan's later regeneration steps. Regenerated the fingerprints, G7
   attestation, starter Novel, markers, and coverage register ahead of the
   gates.

## Verification

- `npm run check:fast` → PASS (57/0).
- `npm run check` → `check: PASS` (0 errors).
- `HOLONOVEL_IMPL_STRICT=1 npm run validate` → 0 errors.
- `npm run build-order` → complete, no drift, CalVer 2026.12.11.
- `npm run check-registers` → PASS; `npm run check-anchors` → predicates current.
- `npm run test:validators` → 100 passed, 0 failed (T814–T816 green; the four
  fixtures were confirmed red under sentinel stubs first).
- Delta §7.7 review → PASS, 8/8 dimensions at 5/5, zero Critical/Major/Minor.

## §7.7 delta review scores

| Dimension | Score |
|---|---|
| 1. Structural consistency | 5/5 |
| 2. Contract clarity | 5/5 |
| 3. Completeness | 5/5 |
| 4. Consistency | 5/5 |
| 5. Testability | 5/5 |
| 6. Ambiguity | 5/5 |
| 7. Spec smells | 5/5 |
| 8. Coherence | 5/5 |

### Info findings (permitted at 5/5)

The delta review opened three Info-level findings; none requires a change.

- **SR-15** `spec/04-runtime.md` §7.7.0a — the four `property-group exception`
  rows deliberately repeat their archetype from the property table; the intro
  paragraph states why, so the duplication is documented rather than drift.
- **SR-16** `spec/02-requirements.md` `REQ-370a` — the T815 citation sits on the
  Part-a body, as the approved plan directs; the Part-a/Part-b convention is
  otherwise unchanged.
- **SR-17** `spec/audit/review-register.md` — the proofread baseline records 293
  warnings against 320 live; these are the grandfathered proofreading warnings
  tracked by DP-3, not new defects.

## Commits

1. `2026-12-11 — Holodeck taxonomy repairs (SR-1, SR-4, SR-10, SR-12, SR-14)`
2. `2026-12-11 — §7.7.0a surface registry and membership predicate (SR-5…SR-7, SR-11)`
3. `2026-12-11 — lifecycle reconciliation for clone, checkpoint, archive, export (SR-2, SR-3, SR-9, SR-13)`
4. `2026-12-11 — taxonomy gate hardening and closure (T814–T816)`

## Session performance

- **Outcome vs done bar.** Met: all 14 findings carry a `Resolved` row, the
  delta review returns the top score on all eight dimensions, the full and
  strict gates are green, and four commits landed.
- **Scope adherence.** Specification text, its validator, and the generated
  artifacts only. No tool-surface change; the server source stayed read-only
  apart from the version literal.
- **Verification quality.** Every step ran its named command; three derived-
  chain regenerations were pulled forward to satisfy gate ordering.
- **Rework.** The three ordering deviations cost one build-order retry each.
  The `REQ-369a` gauge printed the parser body (447) rather than the plan's
  content count (444); the exact approved text is in place and the plan's
  figures are content-only, as the prior review's `444/447/3` note recorded.
- **Cost and effort.** Four increments in one session; the dominant cost was
  the three full `check` runs (each includes the server harness suite).
- **Planning-phase intervention.** The plan was reviewed by an independent
  reviewer (delta and amended-plan passes) before execution; this session was
  the execution pass.
- **User intervention.** None during execution.

## Changelog entry

**Title:** taxonomy gate hardening and closure (T814–T816)

**Summary:** The three derived-chain predicates, the registry resolver, the SR-1–SR-14 dispositions, and the increment-4 close.

- Adds `parseSurfaceRegistry` and T814–T816; wires them into `checkCouplingCompleteness`.
- Deletes `ALIASES`; the property table and the §7.7.0a registry are the resolver.
- Records Resolved dispositions for SR-1–SR-14 in the review register.

LOOP PAUSED
