# AAR — Configuration and served-schema remediation

**AAR: PASS** — CR-1, CR-2, CR-3, CR-5, CR-6, CR-7, CR-10 and CR-11 are fixed,
CR-9 is recorded `Closed-P3`, CR-4 and CR-8 are withdrawn with evidence, and the
review register carries every disposition. One commit; no push.

## 1. What was supposed to happen

Fix the eleven findings from the post-push audit, with the configuration surface
as the focus: one boolean convention, guarded numeric readers, package-declared
parameter metadata restored on the served surface, honest documentation, and a
terminal disposition for every finding.

Done bar: the eight fixes and three dispositions above; `check:fast`, full
`check`, and `test:all` green; the description assertion red before the fix and
green after; the plan's own blast-radius check passing.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `holonovel/src/core/config.ts` added (`configBool`/`configInt`/`configNumber`) |
| 2 | Thirteen boolean readers routed; defaults preserved |
| 3 | Ruling cap and both budgets guarded |
| 4 | `jsonSchemaToZod` applies `.describe()` and optional-only `.default()` |
| 5 | T801 served-schema assertion and the converter unit table added |
| 6 | Absent `name` refused with `[MISSING_PARAM]`, never invented |
| 7 | Sibling-contract grep: REQ-339 `=on`, REQ-092 `off`; no contradiction |
| 8 | §7.6 rows corrected, spelling prose added, T423 narrowed, `[LOW]` kept |
| 9 | README states the convention and the six default-on switches; AGENTS.md duplicate and pinned counts removed |
| 10 | `assemble`, G7 regeneration, `build-order`, measured-offset anchor repair |
| 11 | Eleven dispositions written to `spec/audit/review-register.md` |
| 12 | Gates green (see Verification) |
| 13 | This AAR; close with `session:close` |

### Verification

| Check | Result |
|---|---|
| `test-limits.ts` (CFG cases) | PASS — red before the fix: `TTRPG_AUTO_RECORD=off` returned `true` |
| `test-workflow.ts` (T801) | 33 passed, 0 failed |
| §7.6 T450-filter rows | 31 before, 31 after |
| `refresh-predicates --check` | predicates current |
| `build-order` | assemble, G7 regeneration and typecheck pass |
| `check:fast` | PASS |
| `check` | 0 errors |
| `test:all` | 60/60 |
| `check-registers` | PASS |

## 3. What went right

- The plan's own cold pass caught two real defects before any edit: a `[LOW]`
  assertion that was implemented (deleting it would have removed the only
  evidence) and a finding with no register destination.
- Measuring REQ-042g at 767 of its 800 bytes changed the CR-10 fix from an
  invented name to a refusal — smaller, and it reuses the existing
  missing-parameter contract instead of inventing one.
- The derived-surface rules named the anchor libraries up front, so the
  `index.ts` shift was expected rather than improvised.

## 4. What went wrong

- `build-order` failed twice: first on a stale G7 attestation (the spec edit
  moves its whole-spec hash), then on anchor drift. Both were anticipated in the
  plan; neither was discovered as a surprise, but the order was: the plan says
  `build-order` regenerates G7, and in practice `build-order` checks before it
  regenerates, so the generator has to run first.
- The first `refresh-predicates --repath` pass refused 21 anchors as ambiguous.
  The tool's measured hints resolved them; one anchor was repointed by hand
  because the tool saw four candidates and the delta was +1, not the file-wide
  −5.

## 5. Session performance

- **Outcome vs done bar.** Met: eight fixed, three disposed, register written,
  gates green.
- **Scope adherence.** The planned surfaces only; no out-of-plan feature work.
  `spec/02-requirements.md` was deliberately not touched (the refusal needed no
  REQ edit).
- **Verification quality.** Every fix has a harness assertion; the config change
  has both a unit table and a routed-reader integration case.
- **Rework.** One G7 regeneration and two anchor-repair passes.
- **Cost.** One plan increment, one cold pass, two build-order runs, one close.
- **Planning-phase intervention.** The plan-review cold pass rejected the first
  draft with two blockers and five majors and passed the second with one major;
  four post-review amendments were recorded as conditions and applied.
- **User intervention.** One — the "continue" ruling on the brief.

## 6. Findings

No new findings. The predicates this increment created are covered by the
harnesses above; CR-9 is recorded as `Closed-P3` by decision, not by omission.

## Changelog entry

**Title:** Configuration surface and served-schema remediation

**Summary:** One boolean convention, guarded numeric readers, restored
package-declared parameter metadata, and honest configuration documentation.

- Add `core/config.ts`; route thirteen switches through `configBool`
- Accept `off`/`no`/`0` on default-on switches and `true` on the NPC switches
- Apply `.describe()` and optional-only `.default()` in `jsonSchemaToZod`
- Refuse an absent creation name with `[MISSING_PARAM]`
- Correct §7.6, narrow T423 to its real assertion, fix README and AGENTS.md
- Record eleven dispositions in the review register

LOOP PAUSED
