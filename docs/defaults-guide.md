# Configuration defaults guide

The §7.6 configuration table is the single per-variable list; this guide groups
the same choices into the three operating tiers for quick orientation.

## Storage and paths

Storage settings choose where campaigns, rulesets, backups, imports, and audit
records live and how long they are kept. The safe default keeps everything under
one user-data directory outside the source tree, so upgrades and rulebook changes
leave campaigns intact. Point the data directory at a mounted volume when the
server runs in a container. The retention caps default to unlimited unless a
§7.6 row says otherwise, and a cap of zero means no eviction.

## Mechanical limits

Mechanical limits bound how much state a single campaign or roster may hold:
counts for entities, lore, countdowns, journal entries, event-log entries,
checkpoints, beliefs, memories, and other ledgers. The shipped defaults are sized
for long campaigns; raise them only after measuring real usage, because each cap
also bounds save size and synchronous save time.

## Behavioral tuning

Behavioral tuning changes how the engine responds during play, including pacing,
autonomy, world reactivity, belief reconciliation, narration validation, and
memory scoring. Defaults favor a deterministic, rules-grounded table. Safety gates keep their
documented §7.6 defaults; changing one is a measured change. Narrative and
prompt prose default to US English, and a deployment can select another valid
BCP 47 language tag through the environment while built-in diagnostics remain
English. Seat labels are
campaign-scoped: the Editor seat (`none`) remains the default authoring seat on
Novel creation and resume, and play assumes a human Player with an AI Game
Master unless the user says otherwise. Set these deliberately per deployment or
per Novel and record before/after measurements when changing a timing, token,
recall, or quality default.
