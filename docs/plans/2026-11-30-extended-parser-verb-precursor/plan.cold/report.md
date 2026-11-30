independent-review passed. plan.md — 5 stages, 8 dispatches, 1 re-audit

Reviewer: independent-review (cold subagents; stages 1, 2, 3-design, 3-structural, 3-style, 4, 5, 5-re-audit)
Plan sha256: 36a686d5f87467a95228a547765fef0710119f575c34759db63f61f2ffd4bac5
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-30-extended-parser-verb-precursor/plan.md
Depth: standard · Independence: fresh
Blockers: 9 found and resolved · Majors: 21 found and resolved · Nits: 19 resolved or recorded
Comprehension: faithful

## Findings by stage

Stage 1 (zoom out) — 3 Blockers, 6 Majors, 7 Nits. Blockers: the Decision Brief's
claim-agreement rule was inverted against Phase 1; the hydration-skip path was unreachable as
specified; one three-verb model could not produce the two-admitted outcome because install
refuses the whole payload.

Stage 2 (comprehension) — clarity clear, 198-word paraphrase faithful, done bar present. One
unresolved question: how a refusal at install coexists with a skip at load. Folded into the
stage-1 fix.

Stage 3 design — 1 Blocker, 6 Majors, 2 Nits. Blocker: `hydrate()` recomputes
`computeContentHash` and throws, so a hand-built package is rejected at the package level before
any declaration is inspected. Majors: lazy hydration; `loadFailures` semantics; `ParserTier` has
no `extended`; `ParserCategory` has no `ruleset_custom`; `{2,1}` unreachable in an isolated dir;
the dispatchability row proved nothing; guards sat above the write/parse primitive.

Stage 3 structural — 1 Blocker, 6 Majors, 2 Nits. Blocker: `holosuite-conformance.ts` holds an
`index.ts:14171` anchor above both edit points and was missing from the blast radius.

Stage 3 style — 0 Blockers, 8 Majors, 9 Nits: naming, count arithmetic, done-bar/table mismatch,
ROADMAP absent from the phases.

Stage 4 (re-zoom) — 0 Blockers, 3 Majors, 2 Nits. Two contradictions introduced by the stage-1
fixes: the research line still said 60 suite entries, and Model V was never hydrated in the
asserting process. One spec gap: REQ-283a classifies, not 283b.

Stage 5 (readiness) — 4 Blockers, 6 Majors, 2 Nits: unnamed hydration seam, undefined refusal
type, unspecified hand-built manifest, unstated harness mechanism.

Stage 5 re-audit — all four blockers RESOLVED, no new blockers. Four non-blocking nits, all
applied.

## Reviewer errors, recorded

- Stage 1 and stage 5 both asserted the `TESTS` array holds 62 `test:*` commands. It holds 62
  entries, 60 of them `test:*`; the gate-manifest text says 60. The plan states both numbers
  explicitly and ends at 63 (correcting two entries of pre-existing drift plus the addition).
- Stage 3 design exceeded its read budget (11/10) to ground four findings in `rulesets.ts`; that
  read produced three of the nine Blockers and is the reason the plan no longer places validation
  in the tool handlers.

## Coverage

Artifact read in full by every stage. Target files verified by at least one stage:
`holonovel/src/world/model.ts`, `holonovel/src/index.ts`, `holonovel/src/rulesets.ts`,
`holonovel/src/tools/ruleset-packages.ts`, `holonovel/src/tools/ruleset-surface.ts`,
`holonovel/scripts/run-test-suite.ts`, `holonovel/scripts/lib/holosuite-conformance.ts`,
`scripts/lib/gate-manifest.ts`, `scripts/validate.ts`, `spec/02-requirements.md`.
Unknowns recorded and closed: artifact-registry bypass path, `computeContentHash` export,
`PACKAGE_FORMAT` export, `bind` hydration behaviour, `LINKAGE_CLASSES` taxonomy.

## Budget

~60 reads across 8 dispatches against a standard budget of 40. Over budget; the overrun is
stage 3 design (11) and the stage 5 re-audit (3), both spent confirming primitives the plan had
named but not verified. Recorded rather than hidden.

## Token

independent-review passed.
