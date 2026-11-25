# Cold-pass scope — 2026-11-25-verifier-report

- Artifact: `docs/plans/2026-11-25-verifier-report/plan.md`
- Artifact sha256: `0775949f43bfdc645c0eefc6e61887f3ec571dac927f3192f762c59b304f1c67`
- Plan-only extract: `docs/plans/2026-11-25-verifier-report/plan.cold/00-plan-only.md`
- Extract sha256: `03cf1e115c39ef4650e562a9980a8632cb1fea301b5097a705b9cc2b49d84c5a`
- Depth: standard · Budget: ≤40 reads total; ≤10 per dispatch
- Dispatches: stage 1 (1), stage 2 (1), stage 3 (3), stage 5 (1); stage 4 only if edits follow stage 3
- Target files handed out (read-only): `ROADMAP.md`, `spec/audit/review-register.md`,
  `spec/07-independent.md`, `spec/02-requirements.md`, `spec/05-verification.md`,
  `spec/08-synthesis.md`, `docs/plans/2026-11-25-verifier-kit/report-phase1.md`,
  `docs/plans/2026-11-25-verifier-kit/phase1-operator-notes.md`,
  `docs/plans/2026-11-25-verifier-kit/kit-manifest.md`,
  `docs/plans/2026-11-18-roadmap-plan-set-2/item-1c-report-adjudication.md`
- Standards cited: `spec/07-independent.md` (the §10 prompt and report format),
  `spec/02-requirements.md` REQ-273/274/275/276, `spec/05-verification.md` §8.

Stage 1 ran against the binding bytes and its findings were applied; stage 2 comprehension was
faithful. Stage 3 (three critics), stage 4 (re-zoom of the stage-1 fixes), and stage 5 (readiness) run
against the frozen hashes above. The earlier pre-freeze dispatches are voided.

Stage 3 findings were applied; stage 4 re-zooms the changed sections and stage 5 is the readiness
pass, both against the hash above.

Stage 5 returned NOT GO with two blockers; both were fixed and the readiness stage was re-audited
on the hash above. Stage 4 ran on the pre-fix bytes; its findings were folded into the same fixes.
