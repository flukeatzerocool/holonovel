# Upgrading Holonovel

This guide covers updates that change the data format, the package format, or the tool surface. The shipped updater backs up before it writes, refuses when free space is short, and leaves incompatible saves untouched.

## Before updating

1. Stop the server cleanly.
2. Note the data directory (`TTRPG_DATA_DIR`) and ruleset install directory (`TTRPG_RULESET_DIRS` when set).
3. Preview the update with `holonovel update --dry-run` (or `npx tsx scripts/update.ts` in a source checkout).
4. Confirm enough free space exists for the backup plus the replacement payload; the updater refuses with `[ERROR] [SYSTEM] Insufficient disk space` and writes nothing when it does not.
5. Back up the data directory with your normal filesystem tools before applying.

## Backup naming and restore

- Novel backups rotate as `<slug>.json.bak.1` through `.bak.N` (or the `.json.gz` variants when compression is enabled). The newest backup is `.bak.1`.
- Flat artifact backups for roster, codex, and server notes use `<name>.bak-<timestamp>`.
- Package backups copy the whole package to a sibling `rulesets-backup-<slug>-<timestamp>` directory in the install directory's parent.
- The updater's own re-stamp backups use `<artifact>.bak-<timestamp>` and leave the original unchanged until the atomic rename.

Restore steps:

1. Stop the server.
2. Copy the chosen backup over the primary file (or move the `rulesets-backup-*` directory back into the install location).
3. Start the server and check `manage_diagnostics (action: health)`; `spec_health.data_health.backup_inventory` lists every backup location, count, byte total, oldest/newest timestamp, and up to ten names.
4. Run `holonovel update --dry-run` to confirm the restored artifact needs no further migration.

## Downgrade expectations

Downgrading the host after an update is not supported in place: a Novel written by a newer format is loaded read-only, warned as `[format-future]`, and its mutating tool calls, autosave, startup migration, and backup creation are refused with `[ERROR] [STATE_CONFLICT]` naming the save path and a `Backups:` line. Restore the pre-update backup to return to the older format; otherwise run the newer host.

## Maintainer checklist

- Advance `DATA_FORMAT`, `PACKAGE_FORMAT`, or `NOVEL_FORMAT_VERSION` in the same change as the format edit.
- Add or update prior-format fixtures under `scripts/fixtures/upgrade/` for every bump.
- Update migration tests in `holonovel/scripts/test-upgrade.ts`, `test-persistence.ts`, and `test-update-workflow.ts`.
- Exercise backup and restore paths, including the backup inventory fields.
- Exercise the free-space preflight refusal seam (`freeSpaceBytes: () => 0`) and the null-probe fallback.
- Rehearse the update on a copy of a real data directory.
- Communicate the before-update steps, backup locations, and restore path to users.

User-facing update instructions: https://git.gay/flukeatzerocool/Holonovel/wiki/Updating-a-Server
