# AAR — I3: tooling and package review

**AAR: COMPLETE (review only)** — 66/66 C3/C6 paths reviewed, one Critical and
two Major findings open for I5, and every tooling/freshness gate green. The
AAR stays `LOOP OPEN` until I5 disposes the findings.

## 1. What was supposed to happen

I3 reviewed the tooling and package/generated delta: the new conformance,
golden-replay, appendix-W, and mutation harnesses; the roadmap parser/export and
requirement index; the generalized fixture emitters; and the close/version
path. The C6 package paths are gate-verified, not line-reviewed.

Done bar: 66/66 paths, a `file:line` predicate per finding, gates recorded, no
source edit.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `code-review` over 59 C3 paths and 7 C6 paths; 1 Critical, 2 Major, 1 Minor, 1 Info |
| 2 | T801/T800/T799/T184 assertions read against their code paths |
| 3 | `session-close` traced against `version-bump`; the close never advances the CalVer |
| 4 | Tooling and mutation suites green: 39/39, 140/140, 26/26, 148 scripts 0 hard, 4 packages current, 52/52 mutation |
| 5 | C6 freshness gates green under `check:fast` |
| 6 | `review.md` and this AAR; `LOOP OPEN` until I5 |

### Verification

| Check | Result |
|---|---|
| `test:script-tooling` | 39/39 |
| `test:spec-tooling` | 140/140 |
| `test:roadmap-export` | 26/26 |
| `check-script-discipline` | PASS |
| `check-script-quality` | 148 scripts, 0 hard |
| `check-fixture-emitter` | 4 packages current |
| `test:holosuite-mutation` | 52/52, lens 22/22, CLEAN |
| `test:all` | 60/60 |
| `check:fast` | 50/50 |

## 3. What went right

- The close-path trace found the root cause of CR-0: `session-close` writes a
  dated CHANGELOG entry without invoking the version tool. The baseline fix
  addressed the symptom; TR-1 names the recurrence.
- The harness review found assertion gaps that green suites hide: T801 never
  inspects the persisted roster, and T800 asserts a value the REQ does not name.
- Script discipline/quality, the roadmap export, the requirement index, the
  fixture emitters, and the mutation audit all pass their own gates.
- C6 is clean: tool surface, starter, server manifest, package manifest, g7,
  fingerprints, and context audit are current.

## 4. What went wrong

- The close path can leave a tree that passes `check:fast` but fails full
  `check` on T493; the fast/full split means the failure is discovered late.
- T801 proves the response, not the state; it does not exercise duplicate
  grants or label-only persistence.
- T800 is stricter than REQ-040a: it asserts `"none"` where the requirement
  says only that `created_by` is carried.
- The midnight fallback selects by mtime; it warns, but the choice is not
  deterministic under unrelated edits.

## 5. Session performance

- **Outcome vs done bar.** All items hold.
- **Scope adherence.** Only the four I3 artifacts were written; no source edit.
- **Verification quality.** Every finding cites a `file:line`; the tooling
  gates are un-piped and recorded.
- **Rework.** None in I3; the prior CalVer baseline fix is carried as CR-0.
- **Cost.** Eight tooling/mutation runs plus the C6 gates.
- **Planning-phase intervention.** None.
- **User intervention.** None during I3.

## 6. Findings

| ID | Severity | Summary | Disposition |
|---|---|---|---|
| TR-1 | Critical | `session-close` writes a dated CHANGELOG entry without advancing CalVer | Open — I5 |
| TR-2 | Major | T801 asserts the response, not the persisted roster | Open — I5 |
| TR-3 | Major | T800 asserts `created_by === "none"` beyond REQ-040a | Open — I5 |
| TR-4 | Minor | Midnight fallback selects by directory mtime | Open — I5 |
| TR-5 | Info | Golden fixtures pin counts and captured output | Record-and-close |

`LOOP OPEN` — I5 owns the dispositions; I4 consolidates these into
`findings.md`.

## Loop disposition (2026-12-10)

Programme-pending: this increment closes with I5. The programme AAR owns the terminal disposition.

## Loop disposition (2026-12-22)

Closed: the programme closeout landed in I10, and the findings this review handed to I5 were fixed or disposed by I5 and the scheduled process increments I6, I8, and I9. All findings have terminal dispositions in I10's programme AAR and `spec/audit/review-register.md`; no open action remains.

LOOP PAUSED
