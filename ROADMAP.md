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

## Web-source blind pilot D (P1)

- Run the D&D 5e blind/holdout pilot from the pinned snapshot in the bubblewrap sandbox per the approved web-source plan increment D (out-of-repo run root, sealed blind report, aggregate summary only).
- Keep all ruleset pages, question text, and question banks out of git and add no numeric cutoff without a measured-default record.

**Trigger:** the web-source implementation commit lands; closes when the pilot's manifest and sealed reports exist out-of-repo with the aggregate summary recorded.

## Torre Nosferatu follow-ups (P1)

- Run the observed human sessions in `holonovel/scripts/playtest/observed.md` (five players, two sittings) and fold the failed-probe log into the authoring brief.
- Fix the parser's substring fallback so an unknown noun stops answering with a carried object (`holonovel/src/world/parser.ts:751-753`; measured 2026-12-12).

**Trigger:** the observed human sessions are run; the parser fallback remains after the 2026-12-13 re-authoring.

## Upstream monitoring and dependency currency (P1)

- Execute the approved plan `.holonovel-state/plans/2026-12-29-upstream-monitoring/plan.md` as one atomic increment commit: pin register and schema gate, weekly advisory, Dependabot config, audit remediation and CI scope, lockfile bookkeeping, and COF upstream review.
- Keep the increment record local, stop and report at the first red gate, and record the post-merge Dependabot verification prerequisite in the AAR.

**Trigger:** the plan is approved; starts with the next fresh session and closes when the single increment commit lands and the COF review is recorded (or reported open with any follow-up scheduled).

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
