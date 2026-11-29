# AAR — G0b MCP conformance

AAR: PASS — every Done-bar item holds; the increment is verified, the registers are
current, and the loop is paused with zero new action items.

## 1. What was supposed to happen

`docs/plans/2026-11-28-g0b-mcp-conformance/` proposed one increment against the nine scored
G0b failures of the 2026-11-25 independent verification: a runnable `test:conformance`
harness over the Appendix W.1 fixture, a Markdown resource renderer, a conformant capability
set, typed list/template entries, `ui://` hidden until negotiation, `run_workflow`'s required
`intent` argument, the machine-reader sweep to `?format=json`, the gate wiring (59 → 60), and
the roadmap/register/evidence bookkeeping. The done bar required the harness green, the suite
at 60, `check:fast` at 50 gates, typecheck clean, every recorded failure gone by predicate,
and `LOOP PAUSED`.

## 2. What happened

Every plan step ran, with four forced additions recorded in §4.

- Step 0: `npm run check:fast` un-piped → `check:fast: PASS`, 49 passed, 0 failed.
- Step 1: `test:conformance` red — 4 passed, 8 failed, covering the nine recorded failures
  (case (a) reports the three `listChanged` checks; case (f) reports the entity/audit reads).
- Steps 2–5: renderer, capability/list surfaces, conformant reads, and the intent prompt.
  The harness went 8/4 → 10/2 → 12/0 across those steps.
- Step 6: `test:output-contracts` 596 passed, 0 failed after the JSON readers moved to the
  catalog selector.
- Step 7: `test:all` 59 commands, 59 passed, 0 failed.
- Step 8: `test:conformance` wired into `check:fast`, `check` (full), and `test:all`;
  `check-gate-table` PASS.
- Step 9: `test:all` 60 commands, 60 passed, 0 failed.
- Step 10: ROADMAP section retired, F-IV-2 Resolved, the G0b evidence block added with one
  row per Appendix D check, CHANGELOG entry written; `check:fast` 50 passed, 0 failed.
- Step 11: this AAR; `check-loop-artifacts` PASS.
- Step 12: one scoped dated commit; no push (the dispatcher owns the transition).

**Gate outcomes.**

| Gate | Token / result | Verdict |
|------|----------------|---------|
| `check:fast` (baseline) | 49 passed, 0 failed; `check:fast: PASS` | passed |
| `test:conformance` | 12 passed, 0 failed | passed |
| `test:output-contracts` | 596 passed, 0 failed | passed |
| `test:all` | 60 commands, 60 passed, 0 failed | passed |
| `check:fast` (final) | 50 passed, 0 failed; `check:fast: PASS` | passed |
| `npm --prefix holonovel run typecheck` | exit 0, no diagnostics | passed |
| `check-gate-table` | PASS, no table drift | passed |
| `check-loop-artifacts` | PASS | passed |

## 3. Done-bar

| Done-bar item | Result |
|---|---|
| `test:conformance` exits 0 with every T184 case PASS against the W.1 fixture | 12/12 PASS |
| `test:all` is 60 commands, 0 failed | 60/60 |
| `check:fast` PASS with the new gate (50 gates) | 50/50 |
| `typecheck` 0 errors | exit 0 |
| The nine failures gone by predicate | no `listChanged`; no un-negotiated `ui://`; every read Markdown+header; every list entry typed; `run_workflow` requires `intent` |
| ROADMAP retired, F-IV-2 Resolved, G0b evidence block enumerates Appendix D | done; `check-roadmap`/`check-registers` PASS |
| `aar.md` ends with a terminal token and the close commits | `LOOP PAUSED`; commit reviewed before staging |

## 4. Deviations forced by plan gaps

1. **Internal SDK path.** The plan named `(server as any).server._registeredResources`; the
   registry lives on the `McpServer` instance (`(server as any)._registeredResources`) in the
   installed SDK. Corrected at the call site.
2. **Query dispatch rule.** The plan said templates keep their own `?format=` handling. Three
   templates (`npc-single`, `lore-single`, `codex-single`) read the selector; every other
   template receives the query-free URI and the wrapper applies the catalog. Without this,
   `graph://novel/political?format=json` and `faction://<id>?format=json` lost their key.
3. **Holosuite anchor repath.** `holonovel/src/index.ts` grew; 19 recorded predicates in
   `holonovel/scripts/lib/holosuite-*.ts` were repathed to the new lines (the repair the
   repo's `fix-anchors` command performs, and `session:close` runs it anyway).
4. **CalVer bump.** The base tree already carried a 2026-11-28 CHANGELOG entry with a
   2026-11-27 version, so `test:tool-definitions` (T493/REQ-107a) failed at base; the version
   surfaces were advanced to 2026.11.28 with `npm run version-bump`.
5. **Generated surfaces.** The CHANGELOG entry and version bump required
   `holonovel/tool-definitions.json`, the coverage register, the README `@spec:` date, and the
   evidence-linkage baseline to be regenerated (the removed REQ-149/T184 finding is now
   covered by `evidence-g0b`).
6. **REQ-015 disposition.** The intent prompt now cites REQ-015 in server source; the
   intended-gap whitelist gained the matching disposition rather than dropping the citation.
7. **Manual commit instead of `session:close`.** The workspace carried unrelated pre-existing
   edits (`.opencode/agents/*`) and untracked plan directories; `session:close` stages with
   `git add -A` and would sweep them into this increment. The commit was scoped to this
   plan's files. No push.

## 5. What went right

- The red harness was the specification: each implementation step moved a named case from
  red to green, and the final run is 12/12.
- `?format=json` kept every machine reader byte-identical; no assertion was relaxed. Two
  Markdown-text readers (the world-map parser and the tool-output ledger) skip the source
  header line rather than reword the assertion.
- The package media-type exemption stayed small (`packageResourceMedia`), and the three
  format-aware templates are named in one set.

## Session performance

- **Planning-phase intervention.** 0 — the implementer had no operator replan; the plan-gate bypass is recorded in §4.

## 6. What went wrong

- The plan's file list omitted the anchor files and the CalVer bump; both surfaced only when
  `test:all` ran. The anchors are mechanical; the version drift was pre-existing.
- A first sweep appended `?format=json` to every resource read; the failing tests showed
  which resources already returned JSON by default. The final rule is the wrapper's, not the
  caller's.

## 7. Findings

No new action items. The two plan gaps are fixed in-session (§4.3, §4.4); the
version-drift class was a baseline condition this increment corrected under REQ-107a.

## 8. Changelog entry

```markdown
## 2026-11-28 — MCP conformance: REQ-022b resources, capabilities, and run_workflow intent

Every Appendix D check now runs as a gate against the Appendix W.1 fixture, and the nine
scored G0b failures from the 2026-11-25 independent verification are closed.

- Add `test:conformance` to the fast and full gate manifest and to `test:all`
  (59 → 60 commands)
- Advertise exactly the implemented capability blocks; no `listChanged`, no `subscribe`
- Return Markdown with a source header from every non-`ui://` read; keep the structured
  payload behind `?format=json`; hide `ui://` until negotiated
- Declare a title and media type on every resource and template entry
- Require `run_workflow`'s `intent` and derive the selected tools from the live registry
- Retire the ROADMAP G0b section, resolve F-IV-2, record the G0b evidence block
- Bump the CalVer to 2026.11.28
```

LOOP PAUSED
