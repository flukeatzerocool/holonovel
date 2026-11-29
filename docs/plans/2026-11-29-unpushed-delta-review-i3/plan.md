# Plan — I3: tooling and package review

**Status:** executing · **Date:** 2026-11-29 · **Kind:** review · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I3 slice)
**Rollback cost:** 0 (read-only review; no source edit)

**Done bar:** all 59 C3 paths and the seven C6 package/generated paths are
reviewed, every finding has a `TR-<n>` ID and a `file:line` predicate, the
tooling and freshness gates are recorded, and no source file changes.

## Context

The tooling delta adds the conformance, golden-replay, and appendix-W harnesses;
expands the mutation lens; adds the roadmap parser/export and the requirement
index; generalizes the fixture emitters; and changes `session-close`,
`version-bump`, and the gate manifest. The package/generated paths are checked
through their freshness gates rather than line review.

## Steps

1. `code-review` in diff mode over `holonovel/scripts/**` (38),
   `scripts/**` (20), and the root `package.json` (1).
2. Review the harness assertions for the new features: T801, T800, T799,
   T184, and the golden replay.
3. Trace `session-close` and `version-bump` together; confirm whether a dated
   CHANGELOG entry advances the CalVer.
4. Run `test:script-tooling`, `test:spec-tooling`, `test:roadmap-export`,
   `check-script-discipline`, `check-script-quality`, `check-fixture-emitter`,
   `test:holosuite-mutation`, and `test:all`.
5. Check the seven C6 paths through `check-tool-surface`, `surface-budget`,
   `surface-replay`, `check-context-audit`, `check-tool-definitions-sync`,
   `check-starter-freshness`, `check-server-manifest`,
   `check-package-manifest`, `check-g7-attestation`, and
   `check-fingerprint-sync`.
6. Write `review.md` and `aar.md`; end `LOOP OPEN` until I5 disposes the
   findings.
7. Commit the review artifacts with a scoped path list.

## Files expected

- `docs/plans/2026-11-29-unpushed-delta-review-i3/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i3/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i3/review.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i3/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 1 | code-review report | 66/66 paths; `file:line` per finding |
| 4 | `test:script-tooling` | 39/39 |
| 4 | `test:spec-tooling` | 140/140 |
| 4 | `test:roadmap-export` | 26/26 |
| 4 | `check-script-discipline` | PASS |
| 4 | `check-script-quality` | 148 scripts, 0 hard |
| 4 | `check-fixture-emitter` | 4 packages current |
| 4 | `test:holosuite-mutation` | 52/52, lens 22/22, CLEAN |
| 4 | `test:all` | 60/60 |
| 5 | C6 freshness gates | all PASS |
| 7 | scoped `git commit` | review artifacts only |

## Risks and rollback

- **Reviewing generated files as source.** Guard: C6 through freshness gates
  only. Rollback: none.
- **A green harness hiding a missing assertion.** Guard: read T801/T800/T799
  assertions against the code path, not only the pass count. Rollback: none.
- **Scope creep into the server.** Guard: server defects stay in I2. Rollback:
  none.

## Decisions

1. **Treat generated/package paths as gate-verified, not line-reviewed.**
   *Rejected:* inspect every generated JSON. Why: the freshness gates are the
   contract. **Chosen: gate verification.**
2. **Review the close path as a gate.** *Rejected:* treat `session-close` as
   plumbing. Why: the CalVer regression came from that path. **Chosen: trace
   close + version bump.**
3. **Manual scoped commit.** *Rejected:* `session:close` with `LOOP OPEN`.
   **Chosen: scoped commit, AAR open.**
