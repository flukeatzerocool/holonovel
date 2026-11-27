# Tasks — H2 generated §9(3) requirement index

Source: `plan.md` (this directory).

## Phase 0 — Preconditions

- [ ] Baseline recorded: `check:fast` PASS 47/47; tree clean; 4 commits ahead.
- [ ] `npm run assemble`.
- [ ] `holonovel/DECISIONS.md` tracked, not ignored.

## Phase 1 — Parsers and pure module

- [ ] `extractAppendixERows` in `scripts/lib/parse-spec.ts` (header/separator skipped;
      malformed/duplicate row raises `ReqIndexDataError` with the row text).
- [ ] `extractAppendixFTestIds` in `scripts/lib/parse-spec.ts` (first column only).
- [ ] `scripts/lib/req-index.ts`: `ReqIndexDataError`, `ReqIndexRow`, `ReqIndexStats`,
      `ReqIndexResult`, `buildReqIndex`, `renderReqIndexRegion`, `replaceReqIndexRegion`,
      `MIN_ROWS`.
- [ ] Self-tests in `scripts/test-spec-tooling.ts`:
      unique ids in Appendix E order; synthetic §5 omission fails; duplicate §5 id fails;
      every cited id resolves; description-cell-only id does not resolve; synthetic `T9999`
      rejected; unmatched `_Check:` form rejected; multiline citations (`REQ-018`,
      `REQ-624`); letter-suffixed id (`REQ-183b`/`T39b`); seven-row golden sample exact;
      marker rule rejects zero markers, one marker, two pairs, reversed order; round-trip
      byte-identical; second replace a no-op; summary counters sum to the row count.
- [ ] `npx tsx scripts/test-spec-tooling.ts` → pass; observed 717/4/608 recorded in the AAR
      (not asserted).

## Phase 2 — Check and wiring

- [ ] `npm run assemble`.
- [ ] `scripts/check-req-index.ts` (`[gate; build tool]`, T29 row/test-resolution + spec §9
      item 3 in header, `--check`/`--write`/`--help`, exit 0/1/2, `MIN_ROWS`).
- [ ] Insert the marker pair at the end of `holonovel/DECISIONS.md` (two adjacent lines).
- [ ] Direct run: exit 1, `region empty or missing`, plus `--write`.
- [ ] `--write` then `--check` clean; diff is the region only; 1,329 rows.
- [ ] `scripts/lib/gate-manifest.ts` entry (fast + full, `protected: true`).
- [ ] `package.json` script `"check-req-index": "npx tsx scripts/check-req-index.ts"`.
- [ ] AGENTS.md gate table regenerated + layer-map line.
- [ ] `check-gate-table`, `check-traceability`, `check-anchors` pass.

## Phase 3 — Bookkeeping

- [ ] ROADMAP.md: H2 bullet removed; G0b/G2 kept with REQ citations.
- [ ] review-register.md: dated `### 2026-11-26 — H2 requirement index` at the top of
      `## Resolved`; F-IV-5 entry with corrected predicate + plan link; Scheduled-roadmap
      row deleted.
- [ ] CHANGELOG.md: dated entry written from the session evidence.

## Phase 4 — Verification and close

- [ ] Negative test: delete one row, check fails naming drift, restore.
- [ ] Negative test: delete one marker, check fails naming marker count, restore.
- [ ] `--help` exits 0; unknown flag exits 1.
- [ ] `npm run assemble && npm run check:fast` → PASS 48/48 (un-piped).
- [ ] `npm run check-registers:strict` → clean.
- [ ] `after-action-report` writes `aar.md`; `npx tsx scripts/check-loop-artifacts.ts` → clean.
- [ ] `npm run session:close -- --single --increment 2026-11-26-h2-traceability`.
