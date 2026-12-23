# AAR — I5: bounded remediation

**AAR: COMPLETE (remediation)** — the two open Criticals and the bracketed Major
set are fixed, the spec/code/test/runbook surfaces agree, and the remaining
program findings are scheduled to I6/I8/I9. The AAR stays `LOOP OPEN` until
those three increments close them.

## 1. What was supposed to happen

I5 executed the bounded remediation manifest from I4: persist label-only
choices, define the declared-creation details in REQ-042h, name
`created_by (none)`, refuse malformed declarations, close the CalVer gap in
`session-close`, strengthen T801, and update the runbook. The remaining Majors
(A-2 auto-accept, A-3 AAR measurement, A-4 anchor rules) were assigned to I9,
I8, and I6.

## 2. What happened

| Step | Result |
|---|---|
| 1 | REQ-042h added; REQ-040a names `created_by (none)`; REQ-042g/042h/196g headers separated; bodies 767/692/785/799 bytes |
| 2 | Malformed declarations refused (`index.ts:15437-15444`); label-only choices persisted (`:15505-15516`) |
| 3 | T801 now reads `roster.json`; `create_scout` proves later-grant wins, `create_broken` proves refusal; workflow 30/30 |
| 4 | `version-bump --date` added; `session-close` bumps before the fast gate |
| 5 | Intent sanitized; `state.ts` imports split |
| 6 | Runbook updated for the completed batch, auto-accept label path, and `--increment` |
| 7 | Full regeneration: assemble, register, req-index, g7, fingerprints, starter, propagate |
| 8 | `test:all` 60/60; `test:context` 26/26; golden replay PASS; appendix-w 17/17; T801 30/30 |
| 9 | Register rows written; this AAR |

### Verification

| Check | Result |
|---|---|
| `test:all` | 60 passed, 0 failed |
| `test-workflow` | 30 passed, 0 failed |
| `test:context` | 26 passed, 0 failed |
| `test:golden-replay` | PASS (B 24/1/1, N 27/0/1, X 18/0/1) |
| `test:appendix-w` | 17 passed, 0 failed |
| `check:fast` | 50 passed, 0 failed |
| `test:tool-definitions` | 22 passed, 0 failed |
| REQ bodies | 040a 799, 042g 767, 042h 692, 196g 785 bytes |
| `check-registers` | PASS |

## 3. What went right

- The creation path now persists every choice: the boon/faction labels are in
  the roster stats, and T801 reads the persisted entry rather than trusting the
  response text.
- The malformed-declaration guard fails before the first prompt, and T801 covers
  duplicate step ids with a dedicated fixture.
- `version-bump --date` lets the close bump the pending date before the fast
  gate; the T493 recurrence is closed without leaving a dated CHANGELOG entry
  and a stale version in the same commit.
- The spec details moved to REQ-042h, keeping every body under the 800-byte cap.
- The regeneration sequence kept the requirement index, g7, fingerprints,
  starter, and assembled spec current.

## 4. What went wrong

- The first `check:fast` after splitting the `state.ts` import failed three
  anchors by one line; `fix-anchors --offset 1` repaired them.
- The full `check` initially failed because I5 had plan/tasks but no `aar.md`;
  this AAR closes that contract gap.
- The register does not carry A-2/A-3/A-4 because those are scheduled to later
  program increments; they are named here and in `findings.md`, not silently
  dropped.

## 5. Session performance

- **Outcome vs done bar.** The fixed set holds; the three program-scheduled
  Majors are named.
- **Scope adherence.** The edits are the I5 manifest plus generated surfaces;
  no out-of-manifest feature work.
- **Verification quality.** The T801 assertions now read persisted state; the
  version/gate paths were exercised; the focused suites are green.
- **Rework.** One anchor offset repair; one missing-AAR gate failure.
- **Cost.** Full regeneration, `test:all`, and four focused suites.
- **Planning-phase intervention.** None.
- **User intervention.** None during I5.

## 6. Findings

| ID | Status |
|---|---|
| CR-2, S3 | Fixed — label-only choices persisted; T801 reads `roster.json` |
| TR-1 | Fixed — `session-close` bumps the pending CalVer |
| S1, S2, CR-1, CR-3, TR-2 | Fixed — REQ-042h, drain merge, T801 assertions |
| S4, TR-3 | Fixed — REQ-040a names `created_by (none)` |
| S5 | Fixed — malformed-declaration refusal + `create_broken` |
| A-1 | Fixed — runbook current state |
| S6, CR-4, CR-5, TR-4 | Fixed — blank lines, imports, intent sanitization, close note |
| CR-0 | Resolved `8f9dc1c` |
| A-2 | Scheduled — I9 |
| A-3 | Scheduled — I8 |
| A-4 | Scheduled — I6 |
| A-5, A-6, A-7, S7, CR-6, TR-5 | Record-and-close |

`LOOP OPEN` — A-2/A-3/A-4 are scheduled to I9/I8/I6; those increments close
them and the program AAR ends `LOOP PAUSED`.

## Changelog entry

**Title:** Ruleset creation contract, close CalVer, and review remediation

**Summary:** A ruleset-declared creation now persists every choice and cannot
commit a stale CalVer on close.

- Add REQ-042h and the expanded T801 catalogue row
- Persist label-only answers and refuse malformed declarations
- Extend T801 with persisted-state, later-grant, and refusal cases
- Add `version-bump --date` and call it from `session-close`
- Update the automation runbook and the midnight close note
- Full gate and `test:all` 60/60

## Loop disposition (2026-12-10)

Programme-pending: this increment closes when I6/I8/I9 land. The programme AAR owns the terminal disposition.

## Loop disposition (2026-12-22)

Closed: I6, I8, and I9 landed the scheduled process fixes (`A-4`, `A-3`, `A-2` respectively), and I10 closed the programme with terminal dispositions for every finding in its programme AAR and `spec/audit/review-register.md`; no open action remains.

LOOP PAUSED
