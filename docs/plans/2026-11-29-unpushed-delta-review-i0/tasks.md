# Tasks — I0: worklist, baseline, and harness snapshot

- [ ] Pin the review set: `BASE=$(git rev-parse origin/main)`, `TIP=7d9e66a`.
- [ ] Record `git rev-list --count $BASE..$TIP` → expect `30`.
- [ ] Record `git diff --name-only $BASE..$TIP | wc -l` → expect `220`.
- [ ] Write `scope.json` with base, tip, count, and sorted path-list SHA-256.
- [ ] Run `npm run assemble && npm run check:fast` un-piped; expect `check:fast: PASS`.
- [ ] Run `npm run check` un-piped; expect 0 errors; record warnings.
- [ ] Run `/home/fluke/Vikunja/harness` `npm test` and `npm run typecheck`.
- [ ] Create the harness snapshot with `state/`, `node_modules/`, and `.env` excluded.
- [ ] `chmod 600` the snapshot; verify `tar -tzf` has no `tokens.env`, `.env`, or `db`.
- [ ] Record snapshot SHA-256 and size.
- [ ] Generate `worklist.md`: 220 rows, one chunk each.
- [ ] Verify 220/220 with `comm`; no duplicate, no missing path.
- [ ] Run existing-check discovery: `npm run gates -- --list` and the grep set.
- [ ] Record decisions and the user's ruling in the AAR.
- [ ] Rewrite `aar.md` with the measured results; end `LOOP PAUSED` or `LOOP OPEN`.
- [ ] Run `npm run check-loop-artifacts -- --lenient`; expect 0 errors.
- [ ] Commit I0 with `npm run session:close` after the AAR is complete.
