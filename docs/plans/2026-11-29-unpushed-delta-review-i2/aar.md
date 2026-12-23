# AAR — I2: server code review

**AAR: COMPLETE (review only)** — 36/36 C2 paths reviewed, one Critical and two
Major code findings open for I5, one Critical baseline finding resolved in
`8f9dc1c`, and all focused probes green after the fix. The AAR stays
`LOOP OPEN` until I5 disposes the open findings.

## 1. What was supposed to happen

I2 was the server-code slice of the unpushed-delta review: review the 17
`holonovel/src/**` and 19 `holonovel/testdata/**` paths in diff mode, trace the
declared-creation path and the command-effect writer, run the focused probes,
and record every finding with a `file:line` predicate. No fix was in scope
except a red baseline.

Done bar: 36/36 paths, every finding with a predicate, probes recorded, and the
review itself making no source edit.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `code-review` over 36 paths; 1 Critical, 2 Major, 2 Minor, 1 Info |
| 2 | Creation path traced: `declaredCreateWorkflow` → `drainDeclaredCreation` → `createRosterEntity`; store, grants, labels, and id allocation checked |
| 3 | Focused probes: conformance 12/12, output contracts 596/596, context 26/26, appendix-w 17/17, golden replay B 24/1/1 N 27/0/1 X 18/0/1, workflow 28/28, ruleset gates 29/29, non-Novel 11/11 |
| 3 | First `test:all` run: 59/1 — T493/REQ-107a, root version `2026.11.28` predates the I0 `2026-11-29` CHANGELOG entry |
| 4 | Fixed with `npm run version-bump` + `npm run refresh-properties`; commit `8f9dc1c`; `test:all` 60/60 and `check:fast` 50/50 |
| 5 | `review.md` written with CR-0…CR-6 |
| 6 | This AAR; `LOOP OPEN` until I5 |

### Verification

| Check | Result |
|---|---|
| `test:conformance` | 12/12 |
| `test:output-contracts` | 596/596 |
| `test:context` | 26/26 |
| `test:appendix-w` | 17/17; 12/12 contracts |
| `test:golden-replay` | B 24/1/1, N 27/0/1, X 18/0/1, PASS |
| `test-workflow` | 28/28 |
| `test-ruleset-gates` | 29/29 |
| `test-ruleset-nonovel` | 11/11 |
| `test:all` | 60/60 after `8f9dc1c` |
| `check:fast` | 50/50 after the marker refresh |

## 3. What went right

- The review found the creation path's store mismatch and the unpersisted boon
  by tracing the new code rather than trusting the green T801 output.
- The command-effect writer is sound: the current drop/lock/remove/sit cases
  are complete, and the W.5 replay still passes.
- The MCP conformance surface is clean: capabilities, Markdown resources,
  `?format=json`, and `ui://` negotiation all pass their dedicated harness.
- The index split is behavior-preserving under `test:all` and the captured
  list surfaces.
- The CalVer regression was caught by the first `test:all` run and fixed as its
  own commit, not folded into the review commit.

## 4. What went wrong

- I0's `session:close` wrote a dated `2026-11-29` CHANGELOG entry without
  advancing the CalVer; `test:all` went 59/1 on T493. The baseline is now green,
  but I0's AAR claim of a green full gate was true only before its own commit.
- T801 proves the happy path and the cancel path, but it does not inspect the
  roster entry for label-only answers or a multi-grant merge; that is why CR-2
  and CR-3 survived.
- The active-Novel store mismatch is invisible to the response because the
  fixture imports the roster entry immediately afterward; the test never
  asserts which store holds it.
- `state.ts` has a two-import line and `prompt-composition.ts` interpolates the
  intent verbatim; both are small but real maintainability/robustness issues.

## 5. Session performance

- **Outcome vs done bar.** All items hold after the baseline fix.
- **Scope adherence.** The review wrote only the four I2 artifacts; the CalVer
  fix was a separate baseline commit.
- **Verification quality.** Every finding cites a `file:line`; the probes are
  un-piped and recorded.
- **Rework.** One baseline fix (`8f9dc1c`) caused by I0's dated entry.
- **Cost.** Nine focused suite runs plus `test:all` twice; the review trace was
  concentrated on the creation path and the effect writer.
- **Planning-phase intervention.** None.
- **User intervention.** None during I2.

## 6. Findings

| ID | Severity | Summary | Disposition |
|---|---|---|---|
| CR-0 | Critical | CalVer stale after the I0 `2026-11-29` entry; `test:all` T493 | Resolved `8f9dc1c` |
| CR-1 | Major | Active-Novel declared creation writes the global roster, not the Novel roster | Open — I5 |
| CR-2 | Critical | Label-only boon choice rendered but not persisted | Open — I5 |
| CR-3 | Major | Duplicate grant keys overwrite; merge semantics untested | Open — I5 |
| CR-4 | Minor | Two imports on one line in `state.ts` | Open — I5 |
| CR-5 | Minor | `run_workflow` intent interpolated verbatim into the prompt | Open — I5 |
| CR-6 | Info | Resource JSON rendered verbatim into Markdown | Record-and-close unless a client renders raw HTML |

`LOOP OPEN` — I5 owns the dispositions; I4 consolidates these into
`findings.md`.

## Loop disposition (2026-12-10)

Programme-pending: this increment closes with I5. The programme AAR owns the terminal disposition.

## Loop disposition (2026-12-22)

Closed: the programme closeout landed in I10, and the findings this review handed to I5 were fixed or disposed by I5 and the scheduled process increments I6, I8, and I9. All findings have terminal dispositions in I10's programme AAR and `spec/audit/review-register.md`; no open action remains.

LOOP PAUSED
