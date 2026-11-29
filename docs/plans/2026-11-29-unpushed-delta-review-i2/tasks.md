# Tasks — I2: server code review

- [ ] Run `code-review` in diff mode over the 36 C2 paths.
- [ ] Trace `declaredCreateWorkflow` → `drainDeclaredCreation` → `createRosterEntity`.
- [ ] Check the store (global roster vs active Novel), grants, label-only answers, id allocation, audit, and undo.
- [ ] Run `test:conformance`, `test:output-contracts`, `test:context`, `test:appendix-w`, `test:golden-replay`, `test-workflow`, `test-ruleset-gates`, `test-ruleset-nonovel`, `test:all`.
- [ ] Record the T493 CalVer baseline failure and its fix in `8f9dc1c`.
- [ ] Write `review.md` with findings and probe results.
- [ ] Write `aar.md`; end `LOOP OPEN` until I5 disposes the findings.
- [ ] Commit the four review artifacts with a scoped path list.
