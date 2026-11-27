# Tasks — Golden replay (B, N, X)

Ordered work list for `plan.md`. Each row names its phase, the file surface, and
the gate that proves it. No row begins before the previous phase's gate passes.

## P0 — Baseline

- [ ] 1. Run `npm run status` and record the tree state.
- [ ] 2. Run `npm run assemble && npm run check:fast` un-piped; record the
      trailing `PASS`/`FAIL` and the error/warning counts.
- [ ] 3. Run `npm run test:all` and `npm --prefix holonovel run test:appendix-w`; record both
      baselines (the P2 attribution point).
- [ ] 4. Confirm card #31 is in Intake, `harness/state/holonovel/STOP` is
      absent, and `AIP_PROFILE=holonovel npm run dispatch -- --dry-run` is
      clean. A red baseline is fixed first, as its own commit.

## P1 — Shared library and red harness

- [ ] 5. Grep `holonovel/scripts` for `Appendix B|B.3|Appendix N|N.3|Appendix
      X|X.3`; confirm no B/N/X replay harness exists and record the result.
- [ ] 5a. Create `holonovel/scripts/lib/transcript-replay.ts` and move
      `fencedBlockAfter`, the record parser, the leading-run parser,
      `McpStdioClient`, and the prefix/`isError` assertion out of
      `test-appendix-w.ts`.
- [ ] 6. Point `test-appendix-w.ts` at the library; keep its contract table and
      its fixture-specific token map. Gate: `npm --prefix holonovel run test:appendix-w` passes
      with the same contract count.
- [ ] 7. Create `holonovel/scripts/test-golden-replay.ts` with the B/N/X
      fixture table, a clean `TTRPG_DATA_DIR`, a pinned `TTRPG_SEED`, and the
      replay driver. Do not write B.1/N.1 to a temp dir. Issue the novel and
      character setup before replaying from P1.
- [ ] 8. Record the red assertions by name: the B/N `session` records fail at
      `manage_session`; the `[ruleset-package]` and `[ruleset-vocabulary]`
      records have no tool or vocabulary. X prints a disposition line.
      Gate: the harness fails only for the first two reasons.

## P2 — Correct B/N and replay the replayable subset

- [ ] 9. Add the three-class classifier (`replay`, `[ruleset-package]`,
      `[ruleset-vocabulary]`) and the token map from plan §4 P2.
- [ ] 9a. Grep `spec/02-requirements.md` for the target actions
      (`manage_session`, `manage_context`, `manage_diagnostics`,
      `manage_combat`, `manage_condition`) and record the owning REQ for each
      mapped record.
- [ ] 10. Prepend the `novel create` and `character create` setup records to
      B.3/N.3 (the harness already issues them from P1); rewrite later
      references to `character_01`. Teach the harness to apply
      `# --- badge: ... ---` comments as `set_badge` calls
      (`delver`/`Hero` → `player`; `Lantern Keeper`/`Chaotica` → `game_master`).
- [ ] 11. Replay the `replay` records (setup, combat init/advance/end,
      countdown, scene, npc, undo, diagnostics health, recap, and the retargeted
      N gating probe) and paste the emitted responses into B.3/N.3. Rely on the
      pinned `TTRPG_SEED`; drop the ruleset seeds from `advance`.
- [ ] 12. Assert per record: full leading bracket run, `isError` agreement, and
      the emitted structural fields. Assert no prose. Fail on any replayed
      `[NOT_FOUND]`/`[STATE_CONFLICT]`/`[INVALID_INPUT]`.
- [ ] 13. Add the skip markers as `# [class] token — reason; REQ gap` comment
      lines; annotate volatile text with `<...>` placeholders.
- [ ] 14. Print per fixture `replayed <n>`, `[ruleset-package] <n>`,
      `[ruleset-vocabulary] <n>`, and one line per skip with its reason and REQ.
- [ ] 15. Bump B and N to `fixture version 2` and add the changelog comment
      naming REQ-277, REQ-072, and REQ-413/REQ-581.
- [ ] 16. N.2: replace the `session` (Meta, MUST) line with
      `manage_diagnostics (action: health)` / `manage_context (action: recap)`
      and keep the MUST-tool count correct.
- [ ] 17. B.4/N.4 and the B.3/N.3 preambles: the witness tables are the
      builder-side contract for the ruleset moves the replay no longer performs;
      the replayed subset's only dice is the seeded `combat init`. Keep the
      values and add the init draw.
- [ ] 18. Gate: `npm --prefix holonovel run test:golden-replay` green for the replay set;
      `npm --prefix holonovel run test:appendix-w` green.

## P3 — X disposition

- [ ] 19. Make the harness print the X disposition line when `### X.3` is
      absent. Do not add a transcript or an empty heading, and never fail on
      this line.
- [ ] 20. Gate: the X line names the DECISIONS readiness block and the roadmap
      item.

## P4 — Bookkeeping

- [ ] 21. Add `### G2 B/N/X replay readiness and coverage gaps — 2026-11-27`
      to `holonovel/DECISIONS.md`: readiness, not attestation; pins, replayed
      counts, classified gaps, X disposition.
- [ ] 22. Add three `Scheduled-roadmap` rows to
      `spec/audit/review-register.md` (emitters, X.3, `TTRPG_RULESET`), each
      with the predicate from plan §4 P4 and the roadmap item.
- [ ] 23. Replace the roadmap section with "Ruleset fixture emitters, X.3, and
      the `TTRPG_RULESET` consumer" (three bullets, one `**Trigger:**`).
- [ ] 24. Add the CHANGELOG entry; update the suite count in `AGENTS.md` and
      `scripts/lib/gate-manifest.ts`; regenerate the gate table because the
      `test:all` row count changes (no new row).
- [ ] 25. Gate: `npm run check-roadmap` and `npm run check-registers` pass.

## P5 — Gates and anchors

- [ ] 26. `npm run assemble`.
- [ ] 27. `npm run check-anchors`; if stale, `npm run fix-anchors`, regenerate
      the G7 attestation, `npm run assemble`, re-run.
- [ ] 28. `npm run check:fast` un-piped; record `check:fast: PASS`.
- [ ] 29. `npm --prefix holonovel run test:golden-replay`, `npm --prefix holonovel run test:appendix-w`,
      `npm run test:all`.
- [ ] 30. Mutation check: revert the `session recap` → `context` mapping,
      confirm a by-name failure, restore.
- [ ] 31. Run `npm run build-order` if `check-fingerprint-sync` reports drift.

## P6 — Close

- [ ] 32. Write `aar.md`; it ends `LOOP PAUSED` with zero new action items.
- [ ] 33. Run `npm run session:close`; one commit; no push.
- [ ] 34. Record the plan sha256, post the PLAN comment on card #31 after
      approval, and move it to Ready only on your ruling.
