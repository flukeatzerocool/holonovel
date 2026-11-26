AAR: SUCCESS — decision identity and synthesis reversion fixed; three remaining verification findings scheduled.

## 1. What was supposed to happen

The user pointed at `ROADMAP.md:15-30` ("Independent verification follow-ups — 2026-11-25")
and asked for a plan, reviewed until complete, then said "execute plan". After reading
the verifier's evidence I asked how to stage four unrelated findings; the user ruled:
fix H8 (decision identity) and G6 (revert erases the Tier-1 vendor tier) now; schedule
G0b (MCP conformance) with full REQ-022b conformance, G2 (golden replay), and H2 (§9(3)
traceability table) with generate-plus-gate.

The plan (`docs/plans/2026-11-26-independent-verification-h8-g6/plan.md`) stated the done
bar: bogus ids and options refused with the workflow intact, the vendor tier surviving
revert and restart, the full 57-command suite and fast gate green, and the three
remaining findings scheduled with the ruled approaches.

## 2. What happened

All phases completed in one increment:

- **H8.** The pending workflow now records the exact emitted prompt and, where the
  workflow enumerates answers, its option set. `respond_decision` requires the stable
  decision name or the emitted prompt (whitespace-insensitive) and a listed option;
  `cancel` and the listed empty string stay available, the latter as an explicit cancel
  on enumerated workflows. Every raise site emits a `Decision:` line.
- **G6.** `manage_synthesis (action: revert)` rebuilds the keyed Tier-1 vendor manifest
  and writes a cleared store so the reverted state survives restart; `exportNovelJSON`
  still presents `synthesis: null`.
- **Scheduling.** `ROADMAP.md` now carries G0b, G2, and H2 with the ruled approaches;
  F-IV-1 and F-IV-3 moved to Resolved in the review register.
- **Verification.** `test:all` 57/57, `check:fast` 47/47, `check-anchors` current,
  `typecheck` clean.

**Loop closure.** plan-review passed → build-review passed → executed → full suite green.
The PDCA loop is closed. No `spec-review` or `spec-improved.` outcome delta was produced;
this is a server increment, not a spec increment (the only spec edit is the T94
Appendix F row).

**Gate outcomes.**

| Gate | Token | Verdict |
|------|-------|---------|
| plan-review | `plan-review passed.` | passed (cold pass first FAILED; three targeted re-reviews) |
| independent-review | `independent-review passed.` | passed |
| drift-report | not run | n/a — no documentation-drift task |
| build-review | `build-review passed.` | passed |
| spec-review | not run | n/a — no spec review requested |
| proofread | not run locally | deferred to CI (`npm run check`) |

## 3. What went right

- The H8 guard's design survived review and execution; the new regression block caught
  two real defects before commit (the advertised option form and the empty-string path).
- Staging kept the increment bounded. The three scheduled findings carry the user's
  choices rather than a vague "follow up".
- The restart assertion on T94 caught the export-projection misidentification that both
  review passes had accepted.
- Baseline and final gates are both green; no pre-existing failure was folded in.

## 4. What went wrong

- **The plan named the wrong seam for the export projection.** `state.ts:3377` is inside
  `novelToJSON`, the on-disk serializer, not the export path. Applying the null mapping
  there erased the reverted marker on save; the T94 restart assertion found it. Fixed by
  keeping the cleared store in `novelToJSON` and mapping to null in `exportNovelJSON`.
- **The advertised option example was wrong.** `kebabOptionValue` strips underscores, so
  `take_stair` advertises as `takestair`, not `take-stair`. The H8 kebab test failed and
  named the valid value; the example and four harness sites were corrected.
- **Anchor drift and generated-artifact staleness surfaced only at the full gate.**
  Editing `index.ts` shifted evidence anchors and the G7 attestation. `fix-anchors` with
  a uniform offset resolved eight anchors, but the shift was not uniform; ten anchors were
  repathed by hand, then `g7-attestation.ts` and `build-phase-map.md` were regenerated.
- **The T94 Appendix F row contradicted REQ-227** ("all synthesis resources empty or
  absent" vs "Tier-1 vendor never removed"). The row was corrected to the
  supplementary/Tier-1 contract.

## 5. Session performance

- **Outcome vs done-bar.** Met: the H8 and G6 defects are closed, the suite and fast gate
  are green, and the three remaining findings are scheduled. The roadmap item stays open
  by design until G0b, G2, and H2 ship.
- **Scope adherence.** No out-of-plan feature work. The in-plan blast radius grew by the
  four holosuite predicate files, `g7-attestation.ts`, and `build-phase-map.md` — all
  build consequences of the `index.ts` edit, now recorded as C-4.
- **Verification quality.** The behavioral tests did the work the reviews could not: the
  restart assertion and the kebab assertion each produced a failing name, not a generic
  red. The gates were run un-piped and the terminal line captured.
- **Rework.** Two failed `test-backfill` runs (restart marker, legacy checksum) and two
  failed `test-narrative`/`test-all` runs (T82 classification, then the T82 tag rewrite).
  Necessary iteration, not thrash; each failure named its cause.
- **Cost.** Approximately 70 tool calls, dominated by harness runs, file edits, and the
  four review dispatches. Exact count is not instrumented; the session log is the
  authority.
- **User intervention.** One intervention: the user supplied "execute plan". The scoping
  questions were answered before drafting, so no mid-build redirection was needed.

## 6. Findings

**Project findings (all fixed in-session; zero action items).**

1. **P0 — export projection was the persistence serializer.** Fixed by splitting
   `novelToJSON` (keeps the marker) from `exportNovelJSON` (maps to null).
2. **P0 — advertised option form mis-derived.** Fixed in the plan example and four
   harness call sites; the guard itself was already correct.
3. **P0 — anchor drift and stale G7 attestation.** Fixed with `fix-anchors` plus manual
   repaths; regenerated the attestation and phase-map hash.
4. **P2 — T94 asserted the opposite of REQ-227.** Corrected the Appendix F row and the
   T94/T324/T82 harness assertions.

No project action items remain. The next plan comes from `ROADMAP.md` (G0b, G2, H2) or a
direct user request.

**Skill findings.** Two appended; see the register.

- `SK-38` (plan-review): a `file:line` seam citation is accepted without checking the
  enclosing function; a plan can name the persistence serializer as the export projection.
- `SK-39` (independent-review): a cold pass inferred a helper's output without executing
  it, so the mandated example was wrong.

**Recurrences, not duplicates.** `SK-22` (the standard re-review cap is too small when a
fix is itself a design) recurred: one cold pass plus three targeted re-reviews were
needed. `SK-29` (the parent persists the cold artifact) recurred: the consolidated review
record is parent-authored from the reviewer's returned bytes.

Skill findings: 2 SK records appended. Run skill-improvement-loop to triage.

## 7. Auto-remediation loop

Not requested; the AAR reports only. Every project finding has a terminal disposition
(fixed in-session), and the residual work is scheduled on the roadmap.

## 8. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes | routed |
| `plan-review` | yes | routed |
| `independent-review` (via plan-review Pass B) | delegated | routed |
| `build-review` | yes | routed |
| `after-action-report` | yes | routed |
| `changelog-before-commit` | yes (late, before the entry) | routed |

Invocation: 6 expected, 6 routed (5 parent loads, 1 delegated), 0 misses.

## Changelog entry

**Title:** Independent verification follow-ups: decision safety and synthesis revert

**Summary:** The responder now validates the pending decision and its options, so a bogus id or option can no longer end or advance a workflow. Synthesis revert rebuilds the Tier-1 Ruleset Wisdom tier and survives a restart. The remaining verification findings are scheduled on the roadmap.

- `respond_decision` requires the pending decision's stable name or emitted prompt; unknown ids return `[NOT_FOUND]` (REQ-042, REQ-104)
- Enumerated workflows validate options; the listed empty string cancels explicitly (REQ-042b, REQ-191)
- `manage_synthesis (action: revert)` rebuilds the vendor Tier-1 tier; the reverted marker survives restart and exports as `synthesis: null` (REQ-103, REQ-227)
- T94/T324/T82 assert supplementary removal and Tier-1 preservation; an H8 regression block covers the guard
- The remaining G0b, G2, and H2 findings are scheduled with the ruled approaches
- `test:all` 57/57; `check:fast` 47/47; anchors and the G7 attestation regenerated

LOOP PAUSED
