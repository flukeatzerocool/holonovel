# Tasks — G0b MCP conformance

Ordered checklist. Each line carries its single verification command and expected result;
the authority is `plan.md`.

## Preflight

- [ ] **0. Baseline.** `npm run check:fast` → trailing `check:fast: PASS`,
  `49 passed, 0 failed`. Stop on FAIL; do not fold a baseline fix into this increment.

## Red test

- [ ] **1. Conformance harness, red.** Create `holonovel/scripts/test-conformance.ts`
  (T184: capabilities, tools/list uniqueness + outputSchema, `[NOT_FOUND]` result
  semantics, list/template media types, no un-negotiated `ui://`, every read
  Markdown+header, `entity://current` and `audit://novel` headers,
  `run_workflow` intent, badge gating, negotiated Apps client). Boot from the W.1
  fixture; collect all failures. Add `test:conformance` to
  `holonovel/package.json`. `npm --prefix holonovel run test:conformance` → exit 1 with
  ≥8 FAIL lines covering the nine recorded failures (case (a) reports three
  `listChanged` checks; case (f) reports the entity and audit reads).

## Implementation

- [ ] **2. Renderer module.** Add `holonovel/src/core/resource-markdown.ts` with
  `sourceHeader`, `insertSourceHeader`, `jsonToMarkdown` (deterministic, depth-capped).
  `npm --prefix holonovel run typecheck` → exit 0.
- [ ] **3. Capabilities + list surfaces.** `installConformantCapabilities()` before
  connect; media types and `ui://` filtering on `resources/list` and
  `resources/templates/list`; package-declared URIs exempt. `npm --prefix holonovel run
  test:conformance` → cases (a), (d), (e), (l) PASS; (f), (g), (h), (j) FAIL.
- [ ] **4. Conformant reads.** `installConformantResourceRead()`: fixed-URI query
  dispatch, Markdown default + header, `?format=json` passthrough, `?format=html`,
  `[INVALID_INPUT]` for unsupported formats, `ui://`/package exemptions.
  `npm --prefix holonovel run test:conformance` → (f), (g), (h) PASS; (j) FAIL.
- [ ] **5. `run_workflow` intent.** Add `intent` to the prompt schema and
  `composeRunWorkflow`/`renderHostPromptText`; pure `selectToolsForIntent` using
  registry names and categories; fixed health probe intent. Update the four
  `test-output-contracts.ts` call sites. `npm --prefix holonovel run test:conformance`
  → exit 0, `N passed, 0 failed`.
- [ ] **6. Prompt contract regression.** `npm --prefix holonovel run
  test:output-contracts` → 0 failed (T123, T155, T22, T507, T508).

## Harness sweep

- [ ] **7. Machine reads.** Append `?format=json` to every resource URI whose text a
  harness parses as JSON (the files listed in `plan.md`). `npm --prefix holonovel run
  test:all` → `59 commands — 59 passed, 0 failed`. No assertion weakened.

## Gate wiring

- [ ] **8. Gate wiring.** Add the `test:conformance` manifest row, add it to `TESTS`,
  bump 59 → 60 in the manifest and `AGENTS.md`, regenerate the gate table, add the
  resource-format sentence to `holonovel/AGENTS.md`. `npm run check-gate-table` → PASS.
- [ ] **9. Larger suite.** `npm --prefix holonovel run test:all` → `60 commands — 60
  passed, 0 failed`.

## Bookkeeping

- [ ] **10. Roadmap, register, and evidence.** Remove the G0b ROADMAP section; move
  F-IV-2 to Resolved 2026-11-28; add the dated G0b block to `holonovel/DECISIONS.md`
  enumerating each Appendix D row with verdict, pins, and the command summary (REQ-149).
  `npm run check:fast` → `check:fast: PASS`, 50 passed, 0 failed (the new gate adds
  one), no register or roadmap finding.

## Close

- [ ] **11. AAR.** Write `aar.md` with the `## Changelog entry` block and a terminal
  loop token. `npm run check-loop-artifacts` → PASS.
- [ ] **12. Close.** `npm run session:close` (no push) → one dated commit; report its
  SHA.
