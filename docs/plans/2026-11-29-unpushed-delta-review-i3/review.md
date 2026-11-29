# Review — I3: tooling and package

**Scope:** 38 `holonovel/scripts/**`, 20 `scripts/**`, root `package.json`, and
the seven C6 package/generated paths in `origin/main..7d9e66a`.
**Mode:** diff review; no source edit.

## Overall assessment

**Status:** one Critical, two Major, one Minor, one Info. The harnesses are
generally strong: script discipline and quality are clean, the roadmap export
and requirement index are gated, the mutation lens is 52/52, and the C6
freshness gates pass. The close path is the weak link: it writes a dated
CHANGELOG entry without advancing the CalVer, and the new T801/T800 assertions
stop at the response text instead of the persisted state.

## Critical findings

1. **TR-1** `scripts/session-close.ts:301` writes the dated CHANGELOG entry,
   then stages and commits, but never calls `version-bump` or `build-order`.
   `scripts/version-bump.ts:19-24` is the tool that advances the CalVer, and
   nothing in the close path invokes it. I0 demonstrated the result: a
   `2026-11-29` entry left the root version at `2026.11.28`, and `test:all`
   failed T493/REQ-107a (59/1). The baseline was fixed separately in
   `8f9dc1c`, but the close path will recreate the failure on the next dated
   entry. Fix: run `version-bump` (or the version step of `build-order`) before
   staging, and add a fixture close that asserts the version sync.

## Major findings

1. **TR-2** `holonovel/scripts/test-workflow.ts:477-488` — T801 asserts the
   completion line (`roster://hero_01`, `Boon: Ace Pilot`, stats) but never
   reads the persisted roster entry. That is why CR-2 (label-only boon not
   stored) and CR-3 (duplicate grant overwrite) survive a green T801. Fix:
   after the drain, inspect `roster.json` / `character roster_list` and assert
   the stored stats, the chosen non-grant answer, and a two-step same-stat
   grant.
2. **TR-3** `holonovel/scripts/test-context.ts:267` — T800 asserts
   `created_by === "none"` while REQ-040a says only that the field is carried.
   The test encodes a badge value the requirement does not name, so a
   conformant implementation using `null` fails. Fix: name `"none"` in
   REQ-040a, or relax the test to the contract the REQ actually states.

## Minor findings

1. **TR-4** `scripts/session-close.ts:257-272` — the midnight fallback chooses
   the newest increment by directory mtime. A directory touched by a later
   read or edit can be selected instead of the session's own increment. The
   warning names the choice, so this is recoverable, but the guard is weaker
   than the date match. Fix: prefer an explicit `--increment` in the close
   instructions, or key the fallback on the CHANGELOG date and the session's
   first commit.

## Info

- **TR-5** `holonovel/scripts/test-golden-replay.ts` and
  `holonovel/scripts/test-appendix-w.ts` pin counts and captured outputs. That
  is intentional for a golden fixture; the reviewed counts match the spec
  (B 24/1/1, N 27/0/1, X 18/0/1; W 17/17).

## Clean patterns

- **Script discipline / quality** — 148 scripts, 0 hard findings; the new
  scripts carry role headers and `--help`.
- **Spec tooling** — 140/140 self-tests; the requirement index is 1,331 rows
  current and the empty-roadmap export is covered (26/26).
- **Fixture emitters** — four packages current; the emitter self-test writes
  and re-checks a temp tree.
- **Mutation audit** — 52/52, lens 22/22, all strata clean.
- **C6 freshness** — tool surface, starter, server manifest, package manifest,
  g7, fingerprints, and context audit all pass under `check:fast`.

## Probe results

| Check | Result |
|---|---|
| `test:script-tooling` | 39/39 |
| `test:spec-tooling` | 140/140 |
| `test:roadmap-export` | 26/26 |
| `check-script-discipline` | PASS (2 TS trees + shell entry points) |
| `check-script-quality` | 148 scripts, 0 hard, 0 report-only |
| `check-fixture-emitter` | 4 packages current |
| `test:holosuite-mutation` | 52/52, lens 22/22, CLEAN |
| `test:all` | 60/60 (after `8f9dc1c`) |
| `check:fast` | 50/50 (after the marker refresh) |

## Finding index

| ID | Severity | Location | Disposition |
|---|---|---|---|
| TR-1 | Critical | `scripts/session-close.ts:301` vs `scripts/version-bump.ts:19-24` | Open — I5 |
| TR-2 | Major | `holonovel/scripts/test-workflow.ts:477-488` | Open — I5 |
| TR-3 | Major | `holonovel/scripts/test-context.ts:267` | Open — I5 |
| TR-4 | Minor | `scripts/session-close.ts:257-272` | Open — I5 |
| TR-5 | Info | `test-golden-replay.ts` / `test-appendix-w.ts` | Record-and-close |

`code-review: 1 Critical, 2 Major, 1 Minor, 1 Info.`
`code-review complete.`
