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

## Extended parser verb tier (P2)

- Build the ruleset-derived `extended` tier REQ-283b describes (`verbCatalog().extended` is empty
  today) only once every package-declared verb declares `stateClaiming` and carries a typed
  effect, so a claimed package verb cannot reach `dispatchCommand` without a state-claim record
  (REQ-196h).
- Ship the tier with the W.5 completeness check extended to package verbs: one agreement row per
  state-claiming package verb, or a recorded exception with a reason.

**Trigger:** a ruleset package declares parser verbs that must reach the parser, and its surface
exposes a declared `stateClaiming` flag plus an effect per verb.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
