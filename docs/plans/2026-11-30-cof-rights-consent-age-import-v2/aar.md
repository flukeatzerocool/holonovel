# After-action report — COF rights, consent, and age import

AAR: SUCCESS — a COF container now keeps the rights, consent record, and depicted age it shipped
with as inert NPC metadata on the card, and a container whose declared rights contradict its
content class is refused before anything is written. Play is unchanged.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-cof-rights-consent-age-import-v2/plan.md` (sha256 `ca53f1f0…`,
standard depth, passed review after the refused `…-import` plan). One increment: map COF rights,
consent, content class, and the default preset's depicted age into `import_metadata`, render the
Imported Rights and Age block with the consent record Game Master only, refuse a contradictory
container, add REQ-075k/T809/Appendix O.14, and regenerate the derived surfaces.

## 2. What happened

| Phase | Evidence |
|---|---|
| 1 Baseline | `npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS` at HEAD `23eeb01` |
| 2 Fixtures | Four stored ZIP fixtures regenerated from the plan's generator; `unzip -t` clean on each |
| 3 Red test | T809 failed first at `expected to contain "**Depicted age:** 29 years (apparent)"` |
| 4 Implement | `cof.ts` metadata + refusals; line-neutral `index.ts` edits (15,582 lines before/after); T782 and T809 PASS |
| 5 Spec | REQ-075j amended, REQ-075k + Appendix E/F rows + O.14; `validate --write-register` → 0 errors, 334 warnings |
| 6 Regeneration | G7, req index (1340 rows), tool definitions, surface budget/replay, fingerprints, starter (315,768 bytes), anchors, package spec copy |
| 7 Bookkeeping | ROADMAP P2 retired; CHANGELOG heading added; `check-roadmap` PASS |

Gate evidence: `npm run check:fast` 53/53 PASS · `npm run test:all` 63 passed, 0 failed (186.6 s) ·
`npx tsx holonovel/scripts/test-memory-recall.ts` 22 passed, 0 failed · `check-anchors`
`predicates current` · `check-plan-blast-radius` PASS · `validate` 0 errors.

## 3. What went right

- The line-neutral `index.ts` recipe held exactly as measured: 15,582 lines before and after, so
  `fix-anchors` rewrote no anchor library and `check-anchors` passed without offset declarations.
  This is what the refused predecessor plan could not do.
- The default-preset age fold is supersession-safe: the sample's `young` preset declares 16, a
  different object, and the card reads the default preset's `min(29 apparent, 34 declared) = 29`.
- The refusal predicate treats only an explicit `false` as denial, so the consent fixture imports
  with three permission keys absent, as intended.
- The red test failed before the implementation and passed after, on the predicted assertion.

## 4. What went wrong

- **Plan step ordering.** Step 18 (`npm run build-order`) was placed before step 22 (write
  `aar.md`), but the full `check` inside build-order runs `check-loop-artifacts` in strict mode,
  which errors on a missing `aar.md`. Build-order failed once for that reason alone. Resolved by
  writing this AAR before the final build-order run; the gate ordering, not the change, was at
  fault. No code or spec impact.
- **Prototype fingerprint drift.** The plan's prototype printed `data_format 4f44136660e0…`; this
  tree regenerated `data_format c95181a7…`. `check-fingerprint-sync` passes against the assembled
  spec, so the prototype's hash was measured on a slightly different assembled body (the plan
  allows O.14 wording freedom). Recorded as an observation, not a defect.
- No orphan edits: every changed path is in the plan's `## Files expected`.

## 5. Session performance

- **Outcome vs done bar.** Every clause holds: T782 and T809 PASS; `check:fast` 53/53; build-order
  exit 0 with the full check at 0 errors; `test:all` 63/63; plan blast radius PASS; `check-anchors`
  `predicates current`; the ROADMAP entry retired; one commit.
- **Scope adherence.** The spec, both server files, the harness, the four fixtures, and the derived
  surfaces only. `holonovel/tsconfig`, split tool modules, and save-format code were untouched;
  the metadata rides inside the existing NPC record.
- **Verification quality.** The discriminating assertions are the restart read (metadata survives
  save/resume), the Player-card absence of the consent subject (badge filtering, not just storage),
  and the unchanged NPC list after two refusals (no snapshot written).
- **Rework.** One plan-review refusal in the predecessor plan (anchors) and the build-order/AAR
  ordering above. The renderer, parser, and refusal predicates needed no second pass.
- **Cost and effort.** Roughly 40 tool calls in this increment; `test:all` ran once (186.6 s).
- **Planning-phase intervention.** One: the predecessor plan was refused for an unreachable anchor
  step and replanned as `…-v2` with line-neutral edits, measured before stamping.
- **User intervention.** None after execution began.

## 6. Findings

- **F-A (recorded, closed, P3).** `holonovel/DECISIONS.md` says the longest host tool description
  is 957 bytes; the measured maximum is 995 (`manage_character`). Pre-existing and out of scope;
  this increment moves `manage_npc` from 812 to 966 bytes, still under the 1000-byte budget and
  under the true maximum. No action.
- **F-B (recorded, closed, P2).** The plan's build-order step preceded its AAR step; strict
  `check-loop-artifacts` requires the AAR. Bounded process fix: order build-order after the AAR in
  future plans. No product action.
- No open action items.

## Changelog entry

**Title:** COF rights, consent, and age import

**Summary:** A COF container now keeps the rights, consent record, and depicted age it shipped
with as inert NPC metadata, surfaced on the NPC card, and a container whose declared rights
contradict its content class is refused instead of silently imported. The import stays inert: no
narration, capability, badge, or registry behavior changes.

- Maps `rights.permissions`, `rights.consent`, `tags.content`, and the default preset's depicted age into an `import_metadata` object on the NPC (REQ-075k), carried verbatim.
- Renders an Imported Rights and Age block on `npc://<id>` and `manage_npc (action: get)`, with the consent record Game Master only.
- Refuses a container whose content class requires a denied permission, or whose `sexual`/`nudity` class lacks a declared age of 18 or more, with `[ERROR] [INVALID_INPUT]` before any write.
- Adds REQ-075k, T809, Appendix O.14, and a `manage_npc` description sentence; regenerates the fingerprint, starter artifact, coverage register, and surface records.
- Extends T809 over the committed fixtures; T782 keeps passing.
- Retires the ROADMAP P2 entry; no save-format bump or migration.

LOOP PAUSED
