# Findings — unpushed-delta review (I1–I4)

**Consolidated:** 2026-11-29 · **Source:** I1 spec/drift, I2 server, I3 tooling,
I4 automation/artifacts · **Scope:** `origin/main..7d9e66a`.

Every row carries the predicate that settles it. `Owner` names the increment
that disposes it: `I5` fixes now; `I6`, `I8`, `I9` are the program's process
increments; `record` is a terminal record-and-close.

| ID | Severity | Predicate | Finding | Owner |
|---|---|---|---|---|
| CR-2 | Critical | `index.ts:15502,15509-15513`; `state.ts:3200-3209` | Label-only boon rendered, never persisted | I5 |
| TR-1 | Critical | `session-close.ts:301`; no `version-bump` call | Close writes a dated entry without advancing CalVer | I5 |
| S1 | Major | `spec/02-requirements.md:1113-1123` vs `court-intrigue/model.json:62` | REQ-042g omits `id_prefix` | I5 |
| S2 | Major | `spec:1116-1120`; `index.ts:15498-15500` | Grant shape/merge semantics undefined | I5 |
| S3 | Major | `spec:1116`; `index.ts:15509-15513` | Label-only option outcome unspecified | I5 (with CR-2) |
| S4 | Major | `spec:1506`; `test-context.ts:267`; `state.ts:3191` | `created_by` value unstated; test asserts `"none"` | I5 |
| S5 | Major | `spec:1113-1123` | Malformed declaration refusal unspecified | I5 |
| CR-1 | Major | `index.ts:15502` vs `state.ts:3180` | Active-Novel creation writes the global roster | I5 |
| CR-3 | Major | `index.ts:15498-15500` | Duplicate grant keys overwrite; untested | I5 |
| TR-2 | Major | `test-workflow.ts:477-488` | T801 asserts response, not persisted roster | I5 |
| A-1 | Major | `docs/roadmap-automation.md:63-66` | Runbook still says A2 has not started | I5 |
| TR-3 | Major | `test-context.ts:267` vs `spec:1506` | T800 stricter than REQ-040a | I5 (with S4) |
| A-4 | Major | `aip-planner.md:39-50`; `aip-plan-reviewer.md:94-106` | Anchor libraries absent from Files-expected rules | I6 |
| A-3 | Major | six 2026-11-28 AARs vs board record | AAR performance undercounts planning intervention | I8 |
| A-2 | Major | `docs/roadmap-automation.md:52-53` | Auto-accept path undocumented/unexercised | I9 |
| S6 | Minor | `spec:1112-1113`, `:3320-3321` | Missing blank line before new REQ headers | I5 |
| CR-4 | Minor | `state.ts:28` | Two imports on one line | I5 |
| CR-5 | Minor | `prompt-composition.ts:127,130` | Intent interpolated verbatim into prompt | I5 |
| TR-4 | Minor | `session-close.ts:257-272` | Midnight fallback selects by mtime | I5 |
| A-5 | Minor | 21 `plan.md` files | Pre-existing missing Done-bar line | I5 baseline |
| CR-0 | Critical | `test:all` T493 before `8f9dc1c` | CalVer stale after I0 entry | Resolved `8f9dc1c` |
| S7 | Info | `appendices-fixtures.md:1267-1377` | Historical spec hash in X.3 | record |
| CR-6 | Info | `resource-markdown.ts:93` | Raw values rendered into Markdown | record |
| TR-5 | Info | golden/appendix fixtures | Pinned counts are intentional | record |
| A-6 | Info | `ROADMAP.md` empty; runbook import | Zero-section import is a no-op | record |
| A-7 | Info | AAR invocation audits | Sanctioned substitution repeated per card | record |

## Disposition plan

- **I5 (bounded):** fix CR-2, TR-1, S1, S2, S3, S4, S5, CR-1, CR-3, TR-2,
  TR-3, A-1; apply the minor fixes S6, CR-4, CR-5, TR-4; baseline A-5.
- **I6:** add the anchor libraries to the planner/reviewer rules and the
  mechanical Files-expected check (A-4), resolving the S1/S5 class.
- **I8:** add the stable performance section and the planning-intervention
  count; backfill the ten 2026-11-28 AAR files (A-3).
- **I9:** document and simulate the auto-accept path (A-2).
- **Record-and-close:** S7, CR-6, TR-5, A-6, A-7.
- **Resolved:** CR-0 (`8f9dc1c`).

## Counts

- Open Critical: 2 (CR-2, TR-1)
- Resolved Critical: 1 (CR-0)
- Open Major: 13 (5 spec, 3 server, 3 tooling, 2 automation)
- Minor: 5
- Info: 5

The I5 cap is eight P1 fixes; I6/I8/I9 own three Majors, and TR-3 pairs with
S4, so the I5 set is within the cap.
