# Configuration defaults guide

The §7.6 configuration table is the single per-variable list; this guide groups
the same choices into the three operating tiers for quick orientation.

## Storage and paths

Storage settings choose where campaigns, rulesets, backups, imports, and audit
records live and how long they are kept. The safe default keeps everything under
one user-data directory outside the source tree, so upgrades and rulebook changes
leave campaigns intact. Point the data directory at a mounted volume when the
server runs in a container, and treat retention caps of zero as unlimited.

## Mechanical limits

Mechanical limits bound how much state a single campaign or roster may hold:
counts for entities, lore, countdowns, journal entries, event-log entries,
checkpoints, beliefs, memories, and other ledgers. The shipped defaults are sized
for long campaigns; raise them only after measuring real usage, because each cap
also bounds save size and synchronous save time.

## Behavioral tuning

Behavioral tuning changes how the engine responds during play, including pacing,
autonomy, world reactivity, belief reconciliation, narration validation, and
memory scoring. Defaults favor a deterministic, rules-grounded table. Set these
deliberately per deployment or per Novel and record before/after measurements
when changing a timing, token, recall, or quality default.
