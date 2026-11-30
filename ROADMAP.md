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

## Artifact refusal corpus (P2)

- Add a negative fixture per artifact kind (ruleset, adventure, Novel, codex), each refused
  with a named error class, and gate it in `check:fast`; extend the existing
  fixture-emitter/conformance harness rather than adding a second refusal harness.
- Follow increment A of `docs/plans/2026-11-30-narrative-simulation-roadmap.md`, including its
  red test, blast radius and §4.2 obligations.

**Trigger:** the refused-fixture gate is green and every positive fixture still admits.

## COF rights, consent and age import (P2)

- Map COF rights, consent and age into inert NPC metadata, surface them on the NPC card, and
  refuse a container whose declared rights contradict its content class; keep imported data
  inert per REQ-444.
- Follow increment B of `docs/plans/2026-11-30-narrative-simulation-roadmap.md`, including its
  red test, blast radius and §4.2 obligations.

**Trigger:** the import fixture round-trips with its rights and age, and a contradictory
container is refused.

## World clock (P2)

- Add a Novel-scoped clock (epoch, named periods, calendar date) with one deterministic advance
  action; make `time_of_day` derived and let countdowns be dated.
- Declare the clock as a §7.7 property group, bump the save format with graceful migration, and
  follow increment C of `docs/plans/2026-11-30-narrative-simulation-roadmap.md` (deep review;
  rehearsed migration).

**Trigger:** the clock survives save, export, clone and checkpoint, and a pre-version save
migrates.

## Extended verb execution (P2)

- Give an admitted package verb an execution contract per effect kind: `navigate` reuses the
  movement writer, `transfer` the put/take writer, `mutate` a property write, with target
  resolution from the declaration's `args`.
- Add the dispatch-time state-claim guard (REQ-196h) and flip the extended tier's `available` to
  true for verbs that execute; add W.5.2 agreement rows and retire the W.5.3 `exception` rows.

**Trigger:** a package needs its declared verbs to run rather than answer `NOT_EXECUTABLE`.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
