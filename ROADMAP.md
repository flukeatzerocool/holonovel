# Roadmap

<!--
  Admission rule: a `## <title>` section is a scheduled work item. It needs an
  action a maintainer can take, 1–3 bullet lines, and a `**Trigger:**` line
  naming what starts the work or what closes it. Priority order, P0 first;
  remove a section when the work ships (it moves to CHANGELOG.md).

  Standing facts are not roadmap items: accepted tradeoffs, by-design
  limitations, and out-of-scope tracks are recorded in `holonovel/DECISIONS.md`,
  and `## Non-goals` is the pointer to them. `npm run check-roadmap` enforces
  this rule; `## Non-goals` is exempt.
-->

## REQ evidence linkage (P2)

- Admit a declared gate kind or give each uncovered REQ a T-named assertion, closing the citations that no script cites.
- Extend the linkage predicate only where a real assertion exists, and keep the baseline dispositions reviewed.

**Trigger:** the next coverage-register refresh that leaves a bucket-C REQ without a named assertion.

## Torre Nosferatu re-authoring (P1)

- Run the observed human sessions in `holonovel/scripts/playtest/observed.md` (five players, two sittings) and fold the failed-probe log into the authoring brief.
- Re-author the tower: seven short floors, at least one authored object per room, and the five survivors simulated as wax-and-key competitors.
- Fix the parser's substring fallback so an unknown noun stops answering with a carried object (`holonovel/src/world/parser.ts:751-753`; measured 2026-12-12).

**Trigger:** the 2026-12-12 baseline increment is committed.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
