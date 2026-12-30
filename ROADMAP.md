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

## Web-source pilot D remediation (P0)

- Execute the approved six-increment #117 remediation plan (converter integrity, full-heading indexing/T360, source-anchor citations, snapshot staging, evaluation-manifest validation, and diagnostics/table modeling), then run corrected out-of-repo pilot D2.

**Trigger:** the approved remediation plan begins execution; retire this section when all six increments and corrected pilot D2 close.

## Torre Nosferatu follow-ups (P1)

- Run the observed human sessions in `holonovel/scripts/playtest/observed.md` (five players, two sittings) and fold the failed-probe log into the authoring brief.

**Trigger:** the observed human sessions are run.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
