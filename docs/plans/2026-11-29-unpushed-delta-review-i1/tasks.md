# Tasks — I1: specification and drift review

- [ ] Run `spec-review` delta over the seven C1 paths.
- [ ] Score all eight dimensions; assign `F-UD-S<n>` / `SR-<n>` IDs.
- [ ] Run `drift-report` over the changed claims against server code, scripts, and testdata.
- [ ] Record `doc:line → code:line` for every drift claim.
- [ ] Run `npm run validate:sdd`; record errors and warnings.
- [ ] Run `npm run check-req-index`; record the row count.
- [ ] Run `npm run check-anchors`; record the token.
- [ ] Measure REQ-040a, REQ-042g, and REQ-196g bodies with `extractReqBodies`.
- [ ] Confirm no bare `TTRPG_RULESET` remains.
- [ ] Write `review.md` with the report and finding index.
- [ ] Write `aar.md`; end `LOOP OPEN` until I5 disposes the findings.
- [ ] Commit the four review artifacts with a scoped path list.
