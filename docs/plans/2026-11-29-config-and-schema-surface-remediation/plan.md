Depth: standard · Changes how the software behaves: yes · Read time: ~3 min

## 1. What you asked for
*Did I get this right?*
You asked me to audit everything since the last push for correctness, and to make
sure each feature that shipped has sensible defaults and a configuration story a
person can actually follow. You then asked for a plan to fix what I found.

## 2. What changes for you
*Is this the change you expected?*
- Every ruleset-supplied tool will once again tell the model what each of its
  settings means; today those explanations are silently thrown away.
- Switching a feature off will work no matter which of the ordinary English
  words you type. Today "off" is ignored by several switches and "true" is
  ignored by three others.
- The configuration documentation will stop claiming that every switch starts
  off, and will say which ones start on.
- The defaults themselves stay put; only values that were being ignored change
  meaning.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: the decision record already treats four configuration
variables as intentionally outside the running server, and the review rules
close unproven style notes without action. I have followed both, which is why
two items from my earlier report are withdrawn rather than fixed.

1. **Three words become one convention.** *Rejected:* fixing only the three NPC
   switches the table gets wrong. Why: the same trap exists in ten other
   switches, so a partial fix leaves the class alive. **Recommend: one shared
   reader for every on/off switch.**
2. **A behaviour change is accepted for previously ignored values.** *Rejected:*
   keeping "off" meaningless where it is meaningless today, to avoid any change.
   Why: a value that looks like it should work and silently does not is the
   defect. **Recommend: accept it, and record it in the changelog.**
3. **The pinned resource and template counts leave the maintainer notes.**
   *Rejected:* correcting the numbers and adding a gate to keep them true. Why:
   a number that drifts is better deleted than pinned twice. **Recommend: point
   at the live report instead.**
4. **The raw client-side validation complaint for package tools stays as it is.**
   *Rejected:* inserting a wrapper to reformat it. Why: it is cosmetic and the
   wrapper is a real surface change. **Recommend: record it as closed.**

## 4. What could go wrong
*[my homework]*
- **A normalised switch flips a running setup.** You would notice a feature you
  had set to "0" or "no" turning off after an upgrade. Guard: every default is
  preserved and only previously-ignored values change meaning, all listed in the
  changelog. Likelihood: low.
- **A spec row edit breaks a count the test suite checks.** You would notice a
  red fast gate on the behavioural-config total. Guard: the row count carrying
  the behavioural marker is measured before and after, and the new sentence is
  prose, not a table row. Likelihood: low.
- **Moving code shifts the evidence anchors.** You would notice the anchor gate
  naming stale lines. Guard: a repair step with the existing tool. Likelihood:
  medium.
- **Case against doing this at all:** it touches a stable subsystem for a class
  of bug no user has reported. Likelihood: low — the served-schema loss is a
  real conformance break, not a preference.

## 5. What it costs
*[my homework]*
- One new small module, five existing modules edited, two harnesses extended,
  two specification files, two documentation files, the review register, and six
  regenerated surfaces. Estimated: one session.
- No new gate, no new dependency, no data migration. Known.
- Rollback is one revert of a single commit. Known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **The supplementary-import test row asks for a health field nothing emits.**
  Default: amend only that clause to match the decision record (the confidence
  floor is a build-time concern), and keep the marker assertion that is real.
- **The name of a character created without one.** Default: refuse with a clear
  corrective action, because the ruleset's own declaration decides whether a
  name is required; inventing one writes a contract the specification has no
  room to state.

<!-- end decision brief -->

# Plan — Configuration and served-schema remediation

**Status:** draft · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Rollback cost:** 1 (one reversible commit; no data migration)
**Changes how the software behaves:** yes — several configuration values gain
meaning they were silently denied, and one restores lost schema metadata.

**Done bar:** CR-1, CR-2, CR-3, CR-5, CR-6, CR-7, CR-10 fixed; CR-11 resolved by
narrow amendment; CR-9 recorded as `Closed-P3`; CR-4 and CR-8 recorded as
withdrawn with evidence; every disposition written to `spec/audit/review-register.md`;
`check:fast`, full `check`, and `test:all` green; the description assertion fails
before the fix and passes after; the plan's own blast-radius check passes.

## Context — findings after verification

Two findings from the in-session report are **withdrawn**; both are recorded
cases, not defects:

- **CR-4 withdrawn.** `TTRPG_CONFIDENCE_FLOOR`, `TTRPG_PORT`,
  `TTRPG_WORLD_PROMINENCE`, and `TTRPG_ADVENTURE` are disposed in
  `holonovel/DECISIONS.md` under *Intended-gap configuration dispositions* as
  builder-side or an optional transport the reference host does not ship. The
  §7.6 rows are accurate about that. `docs/plans/2026-11-14-unscoped-u3/plan.md`
  already recorded the same four names.
- **CR-8 withdrawn.** `src/tools/context.ts:54` carries the behavioural integer
  reader as a typed port injected from `index.ts`; the module correctly holds no
  direct `process.env` read.

The remaining findings, with the predicate each rests on:

| ID | Severity | Predicate | Defect |
|---|---|---|---|
| CR-1 | Major | `src/tools/ruleset-surface.ts:71-105`, used at `:347` | `jsonSchemaToZod` drops every `description` and `default`; served `tools/list` shows bare parameters for all package tools. `validateToolSchema` (`src/rulesets.ts:348`) checks the declaration, so the gate reports conformant. |
| CR-2 | Major | `src/index.ts:449,450,452` vs `spec/04-runtime.md:190-192` | Three NPC switches require literal `on` while the table documents `true`; REQ-233a uses `=on`, so the spec self-contradicts. |
| CR-3 | Major | `src/core/state.ts:738`; `knowledge.ts:52,480,509,514`; `state.ts:50`; `state.ts:1472` | `off`/`no`/`0` are ignored on default-on switches; demonstrated `TTRPG_AUTO_RECORD=off → true`. Six switches default on: auto-migrate, world reactivity, auto-record, belief reconciliation, causal validation, identity auto-accept. |
| CR-5 | Minor | `src/index.ts:13153`; `src/rulesets.ts:314,319` | Non-numeric input yields `NaN`, silently disabling the ruling cap and both budgets. |
| CR-6 | Minor | `holonovel/AGENTS.md:121,130` | Duplicated sentence; pinned "47 resources and 23 resource templates" vs live 46/20. |
| CR-7 | Minor | `holonovel/README.md:75-76,78-88` | "every switch is inert by default" is false for six switches; 10 of 98 variables documented, no pointer to §7.6. |
| CR-9 | Info | live `tools/call` capture | Package tools return the raw SDK validation error, not the host envelope. |
| CR-10 | Info | `src/index.ts:15456` | `args?.name ?? declaration.entity` yields duplicate names for a declaration that does not require `name`. |
| CR-11 | Major | `spec/appendices-reference.md:1897`; repo-wide grep | T423 asserts `spec_health.supplementary_confidence_warnings`; no such field exists, while `DECISIONS.md:3553` says the floor is builder-side. The row's `[LOW]` half is **real** — `src/index.ts:13285` emits it per REQ-264a — so only the health-field clause is amended. |

## Steps

1. **Add the shared configuration module.** New `holonovel/src/core/config.ts`
   exporting `configBool(name, dflt)` (accepts `true|on|yes|1` and
   `false|off|no|0`, case-insensitive and trimmed; empty or absent returns the
   default; an unrecognized value returns the default and writes one stderr
   warning per name), `configInt(name, dflt)`, and `configNumber(name, dflt)`.
   Move the existing `configInt` body from `src/index.ts:423` and delegate it,
   so no call site changes meaning. Enum-valued settings
   (`TTRPG_GUIDANCE_PROFILE`, `TTRPG_SURFACE_PROFILE`, `TTRPG_STATE_GATE`,
   `TTRPG_AI_ROLE`, `TTRPG_NARRATOR_VISIBILITY`, `TTRPG_SYNTHESIS_AUTO_TRIGGER`)
   already fall back correctly and are out of scope.
2. **Route the thirteen boolean reads through it** (CR-2, CR-3):
   `src/index.ts:449,450,452` (NPC autonomy, mind, proactive boundary),
   `:469` (world reactivity — already accepts the conventional forms; moved for
   one convention), `:3263` (narration validation), `:10073` (export embeds
   adventures), `src/core/state.ts:50` (auto-migrate), `:738` (auto-record),
   `:1472` (novel compression), `src/tools/knowledge.ts:52,480,509,514`
   (belief reconciliation, identity auto-accept, causal latent transitions,
   causal validation). Preserve each variable's current default. Completeness is
   evidenced by the enumeration grep recorded in `tasks.md`
   (`process.env.TTRPG_*` with `=== "true"|"on"` or `!== "false"|"off"`), not
   asserted.
3. **Route the three unguarded numbers through `configInt`/`configNumber`**
   (CR-5): `src/index.ts:13153` ruling cap, `src/rulesets.ts:314,319` budgets.
   A non-numeric value keeps the documented default and warns once.
4. **Carry schema descriptions and defaults** (CR-1): in
   `src/tools/ruleset-surface.ts`, apply `.describe(schema.description)` when it
   is a non-empty string. For `schema.default`, insert `.default(value)`
   **after** the optional wrap at `:92-93` and **only for non-required
   properties**; a required property keeps its required-ness, so the statement
   "required-ness is untouched" stays true. A package-declared default on an
   optional property then applies at parse time. No bundled fixture declares a
   `default` (checked across `holonovel/testdata/rulesets/*/tools.json`), so
   there is no observable change today. State the semantic in the commit
   message and export `jsonSchemaToZod` for testing.
5. **Red tests first, then the fix.** Two homes, both already booting the code
   under test:
   - `holonovel/scripts/test-workflow.ts` already boots a server with an inline
     package whose `create_scout.name` declares `description: "Scout name."`.
     Issue `tools/list` through that file's raw `send()` helper (it has no list
     wrapper; `call()` only wraps `tools/call`) with
     `params._meta.scope = "all"`, then assert
     `result.tools[].inputSchema.properties.name.description === "Scout name."`
     on the package-prefixed tool. This needs no new package plumbing.
   - `holonovel/scripts/test-limits.ts` (in-process) gets a table over the
     exported `jsonSchemaToZod`: description, `default` surviving the optional
     wrap, enum, nested object.
   - The CR-3 red test asserts against the **current** exported reader, not the
     new module (which does not exist yet): set `TTRPG_AUTO_RECORD=off` and
     assert `autoRecordDefaultFromEnv() === false`; it returns `true` today.
     Re-point the same table at `configBool` once step 1 lands.
   Confirm each new assertion fails (exit 1, assertion message) on the unfixed
   tree before mixing in the fix.
6. **Missing character name** (CR-10): at `src/index.ts:15456`, remove the
   entity-noun fallback. When `name` is absent, return
   `err("MISSING_PARAM", …)` naming the tool and the corrective action, matching
   every host tool's missing-parameter behaviour. This introduces no new naming
   contract, which matters: REQ-042g's body measures 767 of its 800 bytes, so a
   sentence stating an invented-name rule cannot fit without trimming normative
   text. Add a T801 case in `holonovel/scripts/test-workflow.ts` using an inline
   declaration that omits `required` and asserting the refusal.
7. **Sibling-contract check before the spec edit.** Grep every REQ that binds a
   changed variable — REQ-233a, REQ-339/339d/339e, REQ-405, REQ-465, REQ-312,
   REQ-651, REQ-092 — and confirm none disagrees with "any documented off-value
   disables". Record the result in `tasks.md`.
8. **Specification edits** (CR-2, CR-11): correct `spec/04-runtime.md:190-192`
   to document `on`/`true` for the three NPC switches; add one prose line under
   the §7.6 heading stating the accepted boolean spellings — prose, not a table
   row, because T450 recomputes its count from the table and compares it to
   `HOLODECK_BEHAVIORAL.length` (`test-tool-definitions.ts:505-507`). Amend
   `spec/appendices-reference.md:1897` (T423) to delete **only** the
   `supplementary_confidence_warnings` clause, citing the builder-side
   disposition; keep "items carry `[LOW]`" and anchor it at
   `src/index.ts:13285` (REQ-264a). Record the §7.6 behavioural row count before
   and after (31/31), and keep the word "Behavioral" in every edited row.
9. **Documentation edits** (CR-6, CR-7): in `holonovel/README.md` replace
   "every switch is inert by default" with the actual rule, enumerate the six
   default-on switches, and point at §7.6 for the full surface. In
   `holonovel/AGENTS.md` delete the duplicated sentence at `:121`/`:130`, and
   replace the pinned counts with a pointer to the `manage_diagnostics
   (action: health)` output (`spec_health.resource_count` covers resources; the
   template number is deleted rather than re-pinned).
10. **Regenerate and repair.** `npm run assemble`; `npm run validate -- --write-register`
    if it reports drift; `npm run build-order` (fingerprints, world provider,
    starter, G7 if §5.12 moved — it should not); then `npm run check-anchors`
    and, if it reports drift from the `index.ts` line shift, repair with
    `npm run fix-anchors`. Add each repaired anchor file to the commit.
11. **Record dispositions** in `spec/audit/review-register.md`, one entry per
    finding with its `file:line` predicate: CR-1, CR-2, CR-3, CR-5, CR-6, CR-7,
    CR-10 `Resolved`; CR-11 `Resolved` (amended); CR-9 `Closed-P3`; CR-4 and
    CR-8 `Closed-P3` — withdrawn on the evidence above, with no user deferral
    involved.
12. **Run the gates**: `npm run check:fast`, full `npm run check`,
    `npm run test:all`, `npm run check-plan-blast-radius`. Fix at the source; do
    not baseline.
13. **Close** with `npm run session:close` (single commit; it advances the
    pending CalVer before the fast gate). The CHANGELOG entry lists the
    behaviour changes explicitly.

## Files expected

Trigger paths are named first; derived surfaces and anchor libraries follow
because the checker requires them for a spec edit plus an `index.ts` shift.

- `docs/plans/2026-11-29-config-and-schema-surface-remediation/plan.md`
- `docs/plans/2026-11-29-config-and-schema-surface-remediation/tasks.md`
- `docs/plans/2026-11-29-config-and-schema-surface-remediation/aar.md`
- `holonovel/src/core/config.ts`
- `holonovel/src/index.ts`
- `holonovel/src/core/state.ts`
- `holonovel/src/tools/knowledge.ts`
- `holonovel/src/tools/ruleset-surface.ts`
- `holonovel/src/rulesets.ts`
- `holonovel/scripts/test-limits.ts`
- `holonovel/scripts/test-workflow.ts`
- `spec/04-runtime.md`
- `spec/appendices-reference.md`
- `holonovel/README.md`
- `holonovel/AGENTS.md`
- `spec/audit/review-register.md`
- `holonovel.md`
- `spec/build-phase-map.md`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/src/generated/contract-fingerprints.ts`
- `spec/audit/req-coverage.md`
- `holonovel/DECISIONS.md`
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `CHANGELOG.md`

## Files excluded

- `holonovel/package.json`, `holonovel/server.json`, `holonovel/package-lock.json`
  — advanced by `session:close`/`version-bump`, not hand-edited.
- `holonovel/testdata/rulesets/**` — no fixture change; CR-1 is tested against
  the T801 inline package that `test-workflow.ts` already builds.

## Verification

| Step | Command | Expected |
|---|---|---|
| 5 | `npx tsx holonovel/scripts/test-workflow.ts` on the unfixed tree | FAIL: served `name` parameter has no description |
| 5 | table in `holonovel/scripts/test-limits.ts` on the unfixed tree | FAIL: `TTRPG_AUTO_RECORD=off` yields `true` |
| 4,5 | same two harnesses on the fixed tree | PASS |
| 6 | `npx tsx holonovel/scripts/test-workflow.ts` | missing name refused with `[MISSING_PARAM]` and a corrective action |
| 8 | `awk` over §7.6 rows matching the T450 filter | 31 before and after |
| 8 | `npm run validate:sdd` | 0 errors; warning count unchanged |
| 10 | `npm run check-anchors` | current, 0 unresolved |
| 10 | `npm run build-order` | g7 and fingerprint surfaces byte-stable |
| 11 | `npm run check-registers` | entries well-formed, dispositions terminal |
| 12 | `npm run check:fast` | 52 gates, `check:fast: PASS` |
| 12 | `npm run check` | 0 errors |
| 12 | `npm run test:all` | 60/60 |
| 12 | `npm run check-plan-blast-radius` | this plan passes |
| 13 | `git status` after close | clean, one commit |

No new gate is installed, so the error-gate dry-run rule does not apply. No new
harness is added, so `test:all` stays at 60 commands and no gate-table row moves.

## Risks and rollback

- **Boolean normalization changes a live configuration.** Guard: defaults are
  unchanged; the CHANGELOG lists every variable whose accepted values widened
  and the one whose meaning changed (`TTRPG_AUTO_MIGRATE=0`, previously true).
  Rollback: revert the commit.
- **`TTRPG_AUTO_RECORD=off` now disables journaling for anyone who set it and
  saw nothing happen.** Guard: same CHANGELOG disclosure. Likelihood: low.
- **A package-declared default becomes effective server-side on optional
  properties.** Guard: no bundled package declares one (checked); required
  properties are untouched; the semantic is stated in the commit message and
  covered by the unit table. Likelihood: low.
- **Refusing a missing name changes in-process caller behaviour.** A caller that
  relied on the entity-noun fallback now gets a refusal instead of a
  duplicate-named roster entry. Guard: the MCP schema already refuses, so the
  change is confined to façade callers; the CHANGELOG names it. Likelihood: low.
- **The §7.6 edit disturbs the behavioural count.** Guard: prose line, measured
  31/31, "Behavioral" retained in edited rows; the verification row is the
  check.
- **Anchor drift from the `index.ts` line shift.** Guard: `check-anchors` then
  `fix-anchors`; the four library files are already in the blast radius.
- **Rollback cost:** 1 — single commit, no migration, no persisted format change.

## Decisions

1. **One shared reader, not per-site fixes.** *Rejected:* patching the three NPC
   predicates only. Why: the class covers thirteen sites. **Chosen: `configBool`.**
2. **Accept the broader spellings.** *Rejected:* normalize to `true`/`false`
   only, breaking existing `on`/`off` users. Why: widening is backward
   compatible for every working value. **Chosen: accept both families.**
3. **Apply a declared default after the optional wrap, for optional properties
   only.** *Rejected:* presentation-only `.default()` inside the wrap, which
   `ZodOptional` masks; also rejected applying it to required properties, which
   would relax required-ness. **Chosen: applied, optional-only, semantic
   stated.**
4. **Amend only the false clause of T423.** *Rejected:* dropping both runtime
   confidence assertions. Why: `[LOW]` is implemented at `index.ts:13285` under
   REQ-264a, and T423 is its only assertion. **Chosen: narrow amendment.**
5. **Put the served-schema test where the package already boots.** *Rejected:*
   adding fixture plumbing to `test-tool-surface.ts`. Why: `test-workflow.ts`
   already serves an inline package with declared descriptions.
   **Chosen: T801.**
6. **Delete pinned counts instead of gating them.** *Rejected:* a new
   `check-agents-counts` gate. Why: the surface report already measures this; a
   second source is the drift. **Chosen: pointer.**
7. **Record CR-9, do not wrap it.** *Rejected:* a call-handler wrapper to
   reformat SDK validation errors. Why: cosmetic, and it touches the transport
   seam the split just stabilised. **Chosen: `Closed-P3`.**
8. **Refuse a missing name instead of inventing one.** *Rejected:* a numbered
   default, which is the behaviour the cold pass reviewed. Why: REQ-042g's body
   measures 767 of 800 bytes, so the invented-name contract cannot be stated;
   refusal reuses the host's existing missing-parameter contract and needs no
   spec edit. **Chosen: refusal with a corrective action.**
