independent-review passed. plan.md — 5 stages, 9 dispatches, 3 re-audits

Reviewer: independent-review (cold subagents; stages 1, 2, 3-design, 3-structural, 3-style, 5, plus three scoped re-audits)
Plan sha256: 9a46f53a4b2ee98e72c434841f0d9586b7ec9e2c9ee95378a448d93049bd75f9
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-30-extended-verb-tier/plan.md
Depth: standard · Independence: fresh
Comprehension: faithful

## What the cold pass changed

The pass was expensive and earned it. Five design decisions moved:

1. **Declared verbs are single-token and must not be tokens the parser already routes.** The
   trigger was a Blocker showing that `DIRECTION_ALIASES` (`n`, `s`, `e`, …) dispatch before the
   switch and are absent from `PARSER_CATALOG`, so a package could declare `n` and *move the
   character*. `switch` has a case with no catalog entry. `DIRECTION_ALIASES` now moves into the
   model and `PARSER_RESERVED_TOKENS` is derived from it, with a T803 row asserting divergence is
   impossible.
2. **The tier's availability records executability, not world support**, and that is now stated in
   the REQ, the model step, and the terms. The earlier `extended_available` field was dropped: it
   could only ever read 0.
3. **`world://kinds` gains a second declaration input.** Filtering the resource wholesale would
   have contradicted the shipped REQ-222f, which requires every hydrated package's declarations
   there.
4. **The package section becomes Game Master only in every case**, closing a live leak: the
   REQ-309b early return fires only on a ruleset-bound Novel, so a Player on a ruleset-free Novel
   sees package verb names today.
5. **W.5.3 defines its own declarer** — a fenced `parser_verbs` block that *is* the fixture — after
   a Blocker showed the rule quantified over declarations no spec artifact made.

## Findings

Blockers found and resolved: 6 (direction-alias execution; unreachable hydration seam; unbounded
W.5 rule; REQ-283d with no declarer; REQ-222e contradiction; T803 asserting `push` is admitted
when the validator refuses it). Majors: 14. Nits: 12. Each is answered in the plan's phases or
terms; no open blocker remains.

Two spec defects inherited from the previous increment were surfaced and are corrected here:
REQ-222d's acceptance criterion admitted `push` (a catalog verb), and `T803` repeated the claim.

## Coverage

Read by at least one stage: `holonovel/src/world/parser.ts`, `world/model.ts`,
`tools/world-model.ts`, `index.ts`, `scripts/test-package-parser-verbs.ts`,
`scripts/test-appendix-w.ts`, `scripts/generate-world-provider.ts`, `spec/02-requirements.md`,
`spec/appendices-fixtures.md`, `spec/appendices-reference.md`.

## Budget

Roughly 45 reads across 9 dispatches against a standard budget of 40. The overrun is the three
scoped re-audits, each of which re-read the artifact and one or two code files to confirm a fix.
Recorded, not hidden.

## Reviewer errors

- One stage counted the dispatch harness's inline fixture as a spec artifact and one counted
  `PARSER_CATALOG` entries against `TESTS`; both were caught by the next pass or by the author's
  verification. No finding rested on them.

## Token

independent-review passed.
