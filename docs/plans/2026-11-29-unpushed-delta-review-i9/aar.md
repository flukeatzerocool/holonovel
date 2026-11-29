# AAR — I9: auto-accept policy

**AAR: PASS** — the auto-accept predicate, the manual default, the one-card
pilot, and the rollback are documented; the harness test covers every branch of
`autoAcceptAllowed`; no live board card changed.

## 1. What was supposed to happen

I9 resolved A-2 by documenting the existing auto-accept path and proving its
predicate. It did not flip the import default, create a live card, or change an
existing card.

Done bar: predicate documented, manual default, one-card pilot, rollback,
harness test, `check:fast` 52/52, no live card.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `docs/roadmap-automation.md` now has an Auto-accept policy section |
| 2 | `test/auto-accept.test.ts`: 7 cases across eligible and vetoed labels |
| 3 | Harness `npm test` 149/149; typecheck exit 0 |
| 4 | `check:fast` 52/52; no live board mutation |
| 5 | This AAR; close with `session:close --single` |

### Verification

| Check | Result |
|---|---|
| Harness `npm test` | 149 passed, 0 failed |
| Harness `npm run typecheck` | exit 0 |
| `check:fast` | 52/52 PASS |
| Live board | no card created or changed |

## 3. What went right

- The policy names the exact predicate rather than a vague "eligible card":
  `v-tests`/`v-register`/`v-build`, `blast-low`/`blast-med`, no `cp-`.
- The test covers the veto branches (`v-manual`, missing blast, `cp-`,
  `blast-high`) as well as the eligible ones.
- The pilot and rollback are operator actions, not code changes, so the
  manual default is preserved.

## 4. What went wrong

- The runbook's earlier "Current state" paragraph and the new policy section
  overlap; the policy section is the authoritative detail, and the current-state
  paragraph points to it.
- The 70% unattended target remains unreachable in a batch that imports every
  card `v-manual`; the policy now makes that an explicit operator choice rather
  than an accidental default.

## 5. Session performance

- **Outcome vs done bar.** Met.
- **Scope adherence.** One runbook section and one external harness test; no
  live card.
- **Verification quality.** The test asserts every predicate branch; the
  harness suite is green.
- **Rework.** None.
- **Cost.** One harness run, one typecheck, one fast gate.
- **Planning-phase intervention.** None.
- **User intervention.** None during I9.

## 6. Findings

- A-2 is resolved: the policy is documented and the predicate is tested.
- No live card was created or changed; the manual default remains.

## Changelog entry

**Title:** Auto-accept policy: predicate, manual default, and pilot

**Summary:** The runbook now states the exact auto-accept predicate, keeps the
manual default, and defines a one-card pilot with a label rollback.

- Document the eligible verifier/blast labels and the `cp-` veto
- Document the manual default and the one-card pilot
- Add a seven-case harness test for `autoAcceptAllowed`

LOOP PAUSED
