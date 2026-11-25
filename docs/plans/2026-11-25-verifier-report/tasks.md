# Tasks — verifier report, adjudication, and retirement (ROADMAP item 1, increment C)

Dependency order. A task is not done until its accept holds. P0 failures stop under C0; P1–P7
failures stop before the next write.

1. **T1 — Preconditions (P0).** [no dependency]
   Measure: tracked tree clean, HEAD `3ca2ce7`; `check:fast` green; state copy mode 0600 and sha256
   `be5d55e7…`; kit manifest `b2cabf76…`; kit root four entries; `report.md` and
   `report-phase1.md` both `afd3884c…`; verifier session exists with model
   `opencode-go/glm-5.3`; raw evidence 107 entries with 81/10, 63/20, 12/1; registry
   `2026.11.25`; destination paths absent and not ignored; resumability probe answered `ready`;
   `git diff --name-only f38560d..HEAD -- holonovel/src holonovel/scripts holonovel/package.json`
   empty (or the divergence recorded and the published build named as the artifact under test).
   **Accept:** every value in `tasks.md`; any failure stops with nothing written.

2. **T2 — Intake and verifier findings (P1).** [T1]
   Read the Phase 1 report; record D1 (G0b `failed: 10` vs "7", G2 `failed: 20` vs "19"), D2
   (commitment `…329d…` at `:11,:170`), D3 (provenance at `:14`). Recompute the reconciliation
   arithmetic from `evidence-g0b.json` and `evidence-g2.json`. Confirm the identity and REQ-276
   verdict.
   **Accept:** each finding cites report line and evidence file; arithmetic recorded; no repo file
   written outside the increment.

3. **T3 — Phase 2 dispatch (P2).** [T2]
   Resume `ses_deb7aed46ffef6ErM0xfpizqJl` with: the unredacted path; the true commitment and the
   one-digit correction; hash-verify first; count reconciliation before scoring; provenance
   correction; Phase 2 steps 8–10; a D4-grain ledger; only `report.md` may change.
   **Accept:** updated `report.md` hash; sections 5, 6, 9 populated; reconciliation table; ledger;
   score; verdict; the six files other than `report.md` hash unchanged.

4. **T4 — Score and classify (P3).** [T3]
   Recompute `sum(weights)/N`; count `N`; verify subtotals; classify each unmatched row as a
   completeness gap (D7 rule 5); confirm or decline each
   Pin drift; classify every Unclassifiable row.
   **Accept:** the operator's arithmetic reproduces; every row classified; every Pin drift confirmed;
   band applied at `>0.95` / `0.80–0.95` / `<0.80`.

5. **T5 — G6 three-tier re-test (P4).** [T3]
   At `npx -y holonovel@2026.11.25`, fresh data dir: create Novel; create NPC with a description;
   add `[player]` item; record the pre-run vendor baseline; run synthesis; take the pre-revert
   snapshot (vendor >0, player present, internal `[supplementary]` present); revert; assert
   supplementary gone, player present, vendor counts equal the snapshot.
   **Accept:** transcript with pins and seed; three pre-revert assertions and three post-revert
   assertions recorded; baseline-zero recorded as a seeding observation.

6. **T6 — H8 confirmation (P4).** [T3]
   Create Novel; start `manage_novel (action: end)`; call `respond_decision` with a bogus decision id
   and `option: "yes"`, then with the valid decision and a bogus option.
   **Accept:** transcript records whether the Novel ends or `[NOT_FOUND]` with enumeration; the entry
   is labelled a safety confirmation, not a D6 adjudication.

7. **T7 — G2 classification (P4).** [T3]
   Reproduce the four causes once and classify each as fixture (REQ-277) or server.
   **Accept:** four rows in `adjudication.md`, each with predicate and class.

8. **T8 — Record (P5).** [T4, T5, T6, T7]
   Copy the final report byte for byte; write the nine-section record with ledger, adjudications,
   RD1–RD3, §9 status, provenance; derive the verdict by D7.
   **Accept:** V9, V10.

9. **T9 — Close the item (P6).** [T8]
   Retire the roadmap section; rewrite F10; add the follow-up section and `F-IV-*` rows iff the
   verdict is not VERIFIED.
   **Accept:** V11.

10. **T10 — AAR and close (P7).** [T9]
    Run `after-action-report`; write `aar.md` with the block; run `validate` if `DECISIONS.md`
    changed, `check:fast`, dry-run, real close `--single`.
    **Accept:** V12–V15.

## Planned command sequence

1. `npm run check:fast` (baseline, un-piped).
2. `sha256sum "$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md"`.
3. `subagent({ sessionID: "ses_deb7aed46ffef6ErM0xfpizqJl", agent: "general", prompt: <T3 prompt> })`.
4. Re-run the G6/H8/G2 probes under `/tmp/opencode/hvn-verify-c/`.
5. `npm run validate` (only if `DECISIONS.md` changed).
6. `npm run check-roadmap && npm run check-registers:strict`.
7. `npm run check:fast`.
8. `npm run session:close -- --date 2026-11-25 --increment 2026-11-25-verifier-report --single --dry-run`.
9. `npm run session:close -- --date 2026-11-25 --increment 2026-11-25-verifier-report --single`.

## Execution record — P0/P1 (2026-11-25)

- P0(a) HEAD `3ca2ce7`, tracked tree clean, `check:fast` 47/0 PASS.
- P0(b) state copy `be5d55e7327d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c`.
- P0(c) manifest `b2cabf76…`; kit 4 entries / 7 files; both report copies `afd3884c…`.
- P0(d) session `ses_deb7aed46ffef6ErM0xfpizqJl`, model `opencode-go/glm-5.3`.
- P0(e) 107 top-level evidence entries; G0b 81/10, G2 63/20, G6 12/1.
- P0(f) registry `2026.11.25`. P0(g)/(h) audit paths absent and not ignored.
- P0(i) FAILED with `subagent` (`not a child of the current session`); delta D16a approved; CLI probe
  `opencode run --session ... --model opencode-go/glm-5.3` exited 0 and replied `ready`.
- P0(j) empty diff `f38560d..HEAD` over server paths. P0(k) stamp `0fa1acf1…`, cold `70a3f941…`.
- P1 RD1: report says G0b "7 of 81", JSON 81/10; G2 "19 of 63", JSON 63/20.
- P1 RD2: report `:11` and `:170` transcribe `be5d55e7329d…`; true `be5d55e7327d…`.
- P1 RD3: report `:14` says the first run executed Phase 1; evidence timestamps are 21:13Z+.
- P1 identity matches the manifest; report sections 5, 6, 9 defer to Phase 2.
- P1 reports 2779/3454 are the redacted copy's marker lines; manifest 3557 is the unredacted range B.
- P1 V2: range A equal to `f38560d`; range B differs — `freeze-tree drift` (the two post-freeze commits
  refreshed the builder records). The state copy governs; recorded, not a finding.
- P2 dispatched 2026-11-25T22:5xZ via `opencode run --session ... --model opencode-go/glm-5.3`; log at
  `/tmp/opencode/hvn-verify-c/phase2-run.log`.
