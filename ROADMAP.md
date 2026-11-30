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

- Populate `verbCatalog().extended` from the declarations REQ-222d–f admit (`verbCatalog().extended`
  is empty today): add `"extended"` to `ParserTier`, translate each admitted declaration into a
  catalog entry, and classify it per REQ-283a.
- Ship the tier with the W.5 completeness check extended to package verbs: one agreement row per
  state-claiming package verb, or a recorded exception with a reason (REQ-196h).

**Trigger:** the package verb surface (REQ-222d–f) is shipped, so every package-declared verb
already carries `stateClaiming` and a typed effect.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
