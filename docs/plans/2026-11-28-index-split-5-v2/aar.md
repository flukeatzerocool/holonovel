# AAR — index.ts split, stage 5

**AAR: SUCCESS** — the MCP request-handler surface (358 lines: the badge-filtered `tools/list`,
the `prompts/*` patches, the conformant resource wrappers, and the capability override) left
`index.ts` for `src/tools/transport.ts` behind a 19-member ports seam, with no behavioural change:
`test:all` 60/60, byte-identical captures of all three list surfaces, and the surface trio unchanged
at 30,265 tokens.

## 1. What was supposed to happen

ROADMAP item `## Split \`index.ts\` (P2)`, stage 5, executed from
`docs/plans/2026-11-28-index-split-5-v2/plan.md` (sha256 `e243cbce…`): extract
`index.ts:15931-16288` into `src/tools/transport.ts` behind `createTransportSurface(server, ports)`,
keep `main()`, the autostart guard, and the error envelope in the entry point, repair the evidence
anchors by one measured `−5` declaration, update the docs, and close as one commit.

Done bar (plan §Done-bar): the module holds the 13 moved declarations with exactly six body lines
changed; `index.ts` is ≤ 16,120 lines; `typecheck` exits 0; `check:fast` 50/50 and `test:all` 60/60;
the three served surfaces are byte-identical; `check-context-audit` stays 177/186/192; `check-anchors`
is current; the docs record the stage; the AAR closes with the terminal token; one commit contains only
the planned paths.

## 2. What happened

| Step | Result |
|---|---|
| P0 | Baseline green: 0 modified tracked paths, `index.ts` 16,454 lines, `check:fast` 50/50 / PASS |
| P1 | The measurement printed exactly `358 35 0`; the 35 names matched the plan's classification (13 moved, 2 prose-only, `server`, 19 ports) with no thirty-sixth; captures wrote 37 tools / 6 prompts / 46 resources |
| P2 | `src/tools/transport.ts` built from the slice with exactly the six table substitutions; the five import edits, the 16-line ports literal, and the `mcpSurface.` rewiring applied; `typecheck` exit 0; the hunk list matched the plan verbatim (`-12 -19 -24 -32,2 -36,3 -94,0 -15933,356 -16293 -16295,5 -16302`); `index.ts` 16,454 → 16,107 lines, module 449 lines |
| P3 | Before/after captures diffed empty (37/6/46); `check-context-audit` 177 observed keys / 186 call sites / 192 rows PASS; `check-tool-surface` 300 actions / 30,265 tokens; `surface-budget` and `surface-replay` unchanged, exit 0 |
| P4 | `refresh-predicates --offset -5 --path holonovel/src/index.ts` reported `18 drift(s), 0 unresolved` (adversarial 5, conformance 5, invariants 4, novel 4); `check-anchors` → `predicates current` |
| P5 | `test:all` 60 passed, 0 failed (183.7 s) |
| P6 | `check-roadmap` OK (2 sections), `check-registers` PASS, `spec-propagate` OK, `check:fast` 50/50 / PASS |
| P7 | This AAR written |
| P8 | Strict close with the refused revision and the two foreign increments moved aside |

Deviations from plan: none in behaviour or file set. One measured value differs within the plan's
stated allowance: the new module is **449** lines, not the validated recipe's 450 (a formatting
difference in the drafted head). `index.ts` landed at exactly the measured **16,107**, and the
before/after captures are byte-identical, so the one-line difference is inert. Plan bytes were not
amended.

### Gate outcomes

| Gate | Token | Verdict |
|---|---|---|
| plan-review | `VERDICT pass findings=0` | passed (revision v2) |
| independent-review | — | not run (no retirement or destructive surface) |
| build-review | — | not run; the harness verifier and this baseline are the sanctioned substitute (design §17.4) |
| drift-report | — | not run (no drift question asked) |
| spec-review | — | not run (no spec file change) |
| proofread | — | not run (no prose deliverable outside the plan) |

## 3. What went right

- **The 35-name sweep was exact.** The `comm -12` measurement over the slice returned the plan's 35
  names and nothing else, so the ports object was complete on the first attempt and `typecheck`
  passed first time.
- **The hunk list was the move's proof.** The post-edit `git diff -U0` hunk set matched the plan
  character for character, which confirmed the import net `−5` before any anchor was touched.
- **The anchors were repaired by measurement, not prediction.** The tool rewrote exactly the 18
  literals the plan expects, `index.ts:12` stayed untouched, and `check-anchors` came back current on
  the first pass.
- **The served surface was captured, not assumed.** No gate asserts `tools/list` order; the
  throwaway client's three before/after captures diffed empty.
- **The context-audit finding from the stage-4 review was re-checked, not inherited.** The slice has
  zero `requireNovel()` and zero `server.registerTool(` calls (P1 printed `0`), so the gate's source
  list stayed correct and the counts stayed 177/186/192.

## 4. What went wrong

Nothing failed in this run. Two observations:

- **The plan's measured 450 for the new module did not reproduce; it is 449.** The plan itself
  allows a formatting choice in the drafted head, and the entry-point count landed exactly, so this
  is a recorded measurement difference, not a defect.
- **The stage-4 `AGENTS.md`/`ROADMAP.md` line counts were stale before this stage.** Both said
  16,349 while the ruleset-creation commit had grown the file to 16,454. This increment wrote the
  measured 16,107 in both, closing the drift with the stage that caused the next real change.

## 5. Session performance

- **Outcome vs done bar.** Met: module extracted with six documented substitutions, `index.ts` 16,107
  (≤ 16,120), identical captures, surface trio unchanged, `check:fast` 50/50, `test:all` 60/60,
  anchors current, docs current, one commit of planned paths only.
- **Scope adherence.** The plan named one new module, the entry point, the four anchor libraries,
  three docs, the changelog, and the plan artifacts; nothing else was touched.
  `check-context-audit.ts` was deliberately not edited, and the gate proves the omission correct.
- **Verification quality.** The strong checks were the exact hunk set, the three identical captures,
  and the measured anchor repair. No weak check was relied on.
- **Rework.** None: `typecheck` passed first time, the anchor pass was clean first time, and the
  harness ran once (60/60) after the anchors because this plan orders P4 before P5.
- **Cost.** One `check:fast` baseline, one `test:all` (183.7 s), one anchor pass, one `check:fast`
  after the docs, plus the close's own gates.
- **User intervention.** None during execution.

- **Planning-phase intervention.** 1 — one operator replan at 00:00 UTC.

## 6. Findings

**Project action items: zero.** Triage:

- **P3 — record-and-close.** The plan's 450-line estimate for the new module measured 449. The
  entry-point arithmetic is unaffected and the allowance covers it; no action.
- **P3 — record-and-close.** `AGENTS.md` and `ROADMAP.md` carried the pre-existing stale 16,349.
  Both now carry the measured 16,107; the next stage re-measures them.

**Process failure: none.**

**Skill findings: none new.**

## 7. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes (routing rule carried) | routed |
| `build-review` | no | miss — the harness verifier and baseline are the sanctioned AIP substitute (design §17.4) |
| `after-action-report` | yes | routed |
| `changelog-before-commit` | yes (AAR changelog block) | routed |

Invocation: 4 expected, 3 loaded, 1 sanctioned miss.

## 8. Increment hygiene

The refused revision `docs/plans/2026-11-28-index-split-5/` and the two foreign untracked increments
`2026-11-28-ruleset-creation-workflow/` and `2026-11-28-ruleset-creation-workflow-v2/` were moved to
`/tmp/opencode/` for the duration of the strict close. The two foreign increments were restored
afterwards and are left in place and untracked; the refused revision was not restored because it is
this card's superseded plan and has no AAR by design.

## Changelog entry

**Title:** index.ts split, stage 5: the MCP request-handler surface leaves the entry point

**Summary:** The MCP request-handler wrappers — the badge-filtered `tools/list`, the `prompts/list` and `prompts/get` patches, the conformant resource wrappers, and the Appendix D capability override — move out of `index.ts` into `src/tools/transport.ts`, behind `createTransportSurface(server, ports)`. `index.ts` drops from 16,454 to 16,107 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/transport.ts` (new): the 358-line request-handler surface with exactly six body lines changed (the two measurement caches cross as a setter and an invalidator; the active Novel as an accessor), behind `createTransportSurface(server, ports)`
- `holonovel/src/index.ts`: a 19-member `TransportPorts` literal and the factory call; `main()` keeps its install order and asks the returned surface for each step, and the autostart guard and error envelope stay
- The import block drops the five request schemas, `insertSourceHeader`/`jsonToMarkdown`, `hiddenActionAliases`, and the five badge-gate symbols only the moved slice used; `CallToolRequestSchema` stays so its anchor still resolves
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows — the slice has zero registrations, so the gate's source list is unchanged
- 18 evidence anchors repaired by one measured `−5` declaration, with the `index.ts:12` anchor untouched; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, the measured 16,107, and the ruleset surface as the remaining target
- `test:all` 60/60; `check:fast` green

LOOP PAUSED
