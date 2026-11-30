# Cold pass scope — extended parser verb precursor

- Artifact: `docs/plans/2026-11-30-extended-parser-verb-precursor/plan.md`
- Artifact sha256: `53ef6be2ede178a627c71522ab22eceedc4b74fd297844e343867c57d3443f68`
- Plan-only extract: `plan.cold/00-plan-only.md`, sha256 `e106aaf20b99c1531efd3c1af91c49fac93730a6f3722093f7ff17efc11ccfad`
- Repository root: `/home/fluke/Holonovel`
- Depth: standard. Budget: ≤10 reads per dispatch, ≤40 total.
- Stages dispatched: 1 (zoom out), 2 (comprehension), 3 (design/structural/style critics),
  4 (re-zoom), 5 (readiness, plus one re-audit).
  `spec/02-requirements.md`, `spec/appendices-reference.md`, `spec/audit/req-coverage.md`,
  `spec/build-phase-map.md`, `holonovel.md`, `holonovel/src/world/model.ts`,
  `holonovel/src/tools/ruleset-surface.ts`, `holonovel/src/tools/ruleset-packages.ts`,
  `holonovel/src/index.ts`, `holonovel/src/generated/g7-attestation.ts`,
  `holonovel/scripts/test-package-parser-verbs.ts`, `holonovel/package.json`,
  `holonovel/scripts/run-test-suite.ts`, `scripts/lib/gate-manifest.ts`, `AGENTS.md`,
  `DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md`.
- Cited standards: `spec/02-requirements.md` (REQ-196g/h, REQ-222a-c, REQ-283a-c),
  `spec/appendices-fixtures.md` (W.5, W.8).
- Assumptions the reviewer must challenge: that no deployed package declares `parser_verbs`;
  that `install` accepts the model payload directly; that the `extended` tier can stay empty
  while declarations exist; that a new harness changes the `test:all` count in the gate manifest.
