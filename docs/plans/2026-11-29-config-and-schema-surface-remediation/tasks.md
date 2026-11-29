# Tasks — configuration and served-schema remediation

**Plan:** `plan.md` · **Date:** 2026-11-29 · **Kind:** planned

Each task is one executable unit with its own verification. `[R]` marks a red
test that must fail before its fix lands.

- [x] T1 — Add `holonovel/src/core/config.ts` (`configBool`, `configInt`,
      `configNumber`); make `src/index.ts`'s local `configInt` delegate. Verify:
      `npm run typecheck`.
- [x] T2 — [R] Add the CR-3 red case **against the current reader** in
      `holonovel/scripts/test-limits.ts` (`TTRPG_AUTO_RECORD=off` →
      `autoRecordDefaultFromEnv() === false`; it returns `true` today). Confirm
      it fails with an assertion message, not a missing-module error.
- [x] T3 — Record the completeness grep in this file:
      `grep -rn 'process.env.TTRPG_' holonovel/src --include=*.ts` filtered to
      `=== "true"|"on"` / `!== "false"|"off"`, listing all thirteen sites.
- [x] T4 — Route the thirteen boolean sites through `configBool`, preserving
      each default. Verify: T2 passes after re-pointing the table at
      `configBool`.
- [x] T5 — Route the ruling cap and both budgets through the guarded number
      readers (CR-5). Verify: `TTRPG_MAX_RULING_ENTRIES=abc` keeps 500.
- [x] T6 — [R] Add the served-schema assertion to T801 in
      `holonovel/scripts/test-workflow.ts` (served `name` description ===
      "Scout name.") and the `jsonSchemaToZod` unit table to `test-limits.ts`
      (description, default past the optional wrap, enum, nested object).
      Confirm both fail on the unfixed tree.
- [x] T7 — Apply `.describe()` and post-wrap `.default()` in
      `jsonSchemaToZod`; export it. Verify: T6 passes.
- [x] T8 — Replace the entity-noun name fallback with a `[MISSING_PARAM]`
      refusal carrying a corrective action (CR-10), and extend T801 with a
      declaration that omits `required`. Verify: an absent name is refused, not
      invented.
- [x] T9 — Sibling-contract grep over REQ-233a, REQ-339/339d/339e, REQ-405,
      REQ-465, REQ-312, REQ-651, REQ-092. Hits: REQ-339 uses
      `TTRPG_NPC_AUTONOMY=on`; REQ-092 uses `off` for the migration switch.
      Neither contradicts "any documented off-value disables".
- [x] T10 — Correct `spec/04-runtime.md:190-192`; add the accepted-spellings
      prose line under §7.6; amend only the health-field clause of T423 in
      `spec/appendices-reference.md:1897`, keeping `[LOW]` and citing
      `index.ts:13285`. Verify: §7.6 T450-filter rows = 31 before and after.
- [x] T11 — Fix `holonovel/README.md` (six default-on switches, pointer to
      §7.6) and `holonovel/AGENTS.md` (duplicate sentence at `:121`/`:130`,
      pinned counts replaced by a pointer).
- [ ] T12 — `npm run assemble`; `npm run build-order`; `npm run check-anchors`
      and `npm run fix-anchors` if drift is reported.
- [x] T13 — Write the CR-1…CR-11 dispositions to
      `spec/audit/review-register.md` with predicates, in the file's existing
      form: `- **<ID> — <title>. <Disposition> <date>.** Predicate: <file:line>`.
      Verify: `npm run check-registers`.
- [ ] T14 — `npm run check:fast`, `npm run check`, `npm run test:all`,
      `npm run check-plan-blast-radius`; all green.
- [ ] T15 — Write `aar.md`; close with `npm run session:close` (single commit,
      CalVer advanced by the close).

## Open decisions carried from the brief

- T10's narrow T423 amendment is the default in section 6 of the brief; a ruling
  to implement the runtime floor instead replaces the amendment with: add the
  `supplementary_confidence_warnings` field, apply the floor at import
  admission, and extend `test-supplementary.ts`.
- T8's refusal is the default in section 6; a ruling to invent a numbered name
  instead requires first trimming REQ-042g to open 33+ bytes of headroom, then
  adding the contract sentence and extending the T801 catalogue row.
