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

## Web-source blind pilot D (P1)

- Run the D&D 5e blind/holdout pilot from the pinned snapshot in the bubblewrap sandbox per the approved web-source plan increment D (out-of-repo run root, sealed blind report, aggregate summary only).
- Keep all ruleset pages, question text, and question banks out of git and add no numeric cutoff without a measured-default record.

**Trigger:** the web-source implementation commit lands; closes when the pilot's manifest and sealed reports exist out-of-repo with the aggregate summary recorded.

## Torre Nosferatu follow-ups (P1)

- Run the observed human sessions in `holonovel/scripts/playtest/observed.md` (five players, two sittings) and fold the failed-probe log into the authoring brief.

**Trigger:** the observed human sessions are run.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
