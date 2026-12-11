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

## Holodeck taxonomy remediation (P1)

- Execute the approved four-increment plan recorded in
  `.holonovel-state/plans/2026-12-11-holodeck-taxonomy/`: repair the enabling
  requirement, add the §7.7.0a surface registry and membership predicate,
  reconcile clone/checkpoint/archive/export, then wire the three checks.
- Close review findings SR-1–SR-14 and bring the §7.7 review to 8/8 at 5/5.

**Trigger:** the approved plan is scheduled; closes when the fourth increment
lands and the delta review returns 5/5.

## Extended verb execution (P2)

- Give an admitted package verb an execution contract per effect kind: `navigate` reuses the
  movement writer, `transfer` the put/take writer, `mutate` a property write, with target
  resolution from the declaration's `args`.
- Add the dispatch-time state-claim guard (REQ-196h) and flip the extended tier's `available` to
  true for verbs that execute; add W.5.2 agreement rows and retire the W.5.3 `exception` rows.

**Trigger:** a package needs its declared verbs to run rather than answer `NOT_EXECUTABLE`.

## Social-graph relationship coupling (P2)

- Implement REQ-236b's relationship-change marker and the P48 disposition coupling for the
  social graph.
- Extend the graph tests to assert the marker is written on a relationship change and read by
  the disposition path.

**Trigger:** a social-graph increment is scheduled, or a Novel needs relationship-driven
dispositions.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
