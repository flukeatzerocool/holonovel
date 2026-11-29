# Plan — I6: derived-surface completeness

**Status:** executing · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I6 slice)
**Finding:** A-4 — anchor libraries absent from the Files-expected rules.
**Rollback cost:** 1 (new scripts + prompt/docs edits)

**Done bar:** the checker and its self-test exist, `test:plan-blast-radius` is a
fast/full gate, the dry run over the unpushed plans flags the known omissions
plus this program's own I5 plan, no clean plan is rejected, and the planner and
reviewer prompts require the checker.

## Context

The 2026-11-28 run repeatedly missed derived surfaces: task 30 omitted version
files, task 38 v1 omitted `spec/build-phase-map.md` and the g7 attestation, task
41 omitted the holosuite anchor libraries, and I5 itself omitted the anchors it
edited. The prompts now list generated outputs but not anchors. This increment
turns that checklist into a deterministic checker and wires the self-test into
the gate manifest.

## Steps

1. Add `scripts/lib/derived-surfaces.ts`: parse `## Files expected` / `## Files
   excluded`; require the spec, version, anchor, and starter surfaces for their
   trigger paths.
2. Add `scripts/check-plan-blast-radius.ts`: `--plan`, `--all`, `--since`,
   `--base`, `--json`, `--help`; exit 0/1/2.
3. Add `scripts/test-plan-blast-radius.ts`: 7 cases covering parse, each rule,
   exclusions, no section, and the date filter.
4. Dry-run `npm run check-plan-blast-radius -- --all --since 2026-11-28`:
   expect task 30, task 38 v1, task 41, and this program's I5 plan (true
   positive) — four findings, no clean plan rejected.
5. Wire `test:plan-blast-radius` into `scripts/lib/gate-manifest.ts` and
   `package.json`; regenerate the `AGENTS.md` table; run `check-gate-table`.
6. Update `.opencode/agents/aip-planner.md` and `aip-plan-reviewer.md` with the
   anchor list and the checker command; add the runbook section.
7. Run `check-script-discipline`, `check-script-quality`, the self-test, and
   `check:fast` (51 gates).

## Files expected

- `scripts/lib/derived-surfaces.ts` (new)
- `scripts/check-plan-blast-radius.ts` (new)
- `scripts/test-plan-blast-radius.ts` (new)
- `scripts/lib/gate-manifest.ts`
- `package.json`
- `AGENTS.md`
- `.opencode/agents/aip-planner.md`
- `.opencode/agents/aip-plan-reviewer.md`
- `docs/roadmap-automation.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i6/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i6/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i6/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 3 | `npm run test:plan-blast-radius` | 7/7 |
| 4 | `npm run check-plan-blast-radius -- --all --since 2026-11-28` | 4 findings, no clean plan |
| 5 | `npm run check-gate-table` | PASS |
| 7 | `check-script-discipline` / `check-script-quality` | PASS / 0 hard |
| 7 | `npm run check:fast` | 51/51 PASS |

## Risks and rollback

- **False positives on a clean plan.** Guard: `--since` skips pre-rule plans;
  `## Files excluded` suppresses a documented exception; the dry run classifies
  every finding.
- **The checker is a new gate with no history.** Guard: self-test + dry run;
  the checker itself is prompt-invoked, the self-test is the fast gate.
- **Prompt drift.** Guard: the reviewer prompt names the same command; the
  runbook records it.

## Decisions

1. **Require the generated surfaces only for their trigger paths.** *Rejected:*
   require all surfaces for every plan. Why: byte-identical regenerations are
   legitimate. **Chosen: trigger rules.**
2. **Keep the checker out of the global fast gate.** *Rejected:* run it on every
   commit with no plan. Why: it needs a plan argument; the self-test is the
   gate. **Chosen: prompt invocation + self-test gate.**
3. **Treat the I5 plan finding as a true positive.** *Rejected:* baseline it.
   Why: it omitted anchors it actually edited; the checker proves its value.
   **Chosen: report it in the dry run.**
