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

## Social-graph relationship coupling (P2)

- Implement REQ-236b's relationship-change marker and the P48 disposition coupling for the
  social graph.
- Extend the graph tests to assert the marker is written on a relationship change and read by
  the disposition path.

**Trigger:** a social-graph increment is scheduled, or a Novel needs relationship-driven
dispositions.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
