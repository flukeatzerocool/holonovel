# Adjudication — 2026-11-25

The builder's item (6) records for G6, H8, and G2 are absent, so these are **confirmations**, not D6
status changes. Each is recorded from the verifier's evidence plus the operator's code predicate.

## G6 — revert preserves the vendor tier

- Verifier probe (`evidence-g6-g7.json`, populated tier): vendor counts 1, 6, 8, 8, 8, 3 before revert;
  0 after. `manage_synthesis (action: revert)` returns "restored to pre-synthesis baseline".
- Predicate: `holonovel/src/index.ts:14518` sets `state.wisdomManifest = null`; hydration rebuilds it
  only from `novel.synthesis` (`holonovel/src/core/state.ts:1230-1237`).
- Result: **FAIL confirmed.** The pre-run baseline of 0 is a separate seeding observation against §11.4
  (vendor is always present and not subject to reversion).

## H8 — unknown decision ids

- Verifier evidence: `respond_decision({decision: "totally-bogus", option: "yes"})` returned
  `[OK] Novel 'h8-probe' ended.`; a bogus option took the cancel path.
- Predicate: `holonovel/src/index.ts:4462-4464` matches the pending workflow by `kind` and never
  compares the decision id; S22 requires `[NOT_FOUND]` with enumeration.
- Result: **FAIL confirmed.**

## G2 — four root causes, classified

| Cause | Class | Predicate |
|---|---|---|
| W.1 fixture hard-wrap defeats `convert` | Fixture (REQ-277) | The transcript fixture is wrapped; the converter expects unwrapped source. |
| No active entity → `You are nowhere` | Fixture / harness (REQ-277) | The replay did not create or activate an entity before `look`. |
| Closed door does not block passage | Server (REQ-196) | Parser movement resolution does not gate on the door state. |
| Space-containing `room://` URI returns `-32603` | Server (URI handling) | The resource template does not encode spaces. |

## Pins

Node v24.18.0; Linux x86_64; package `holonovel@2026.11.25`; protocol `2025-06-18` (builder pinned
`2024-11-05`, confirmed pin drift); seed `g6g7-seed-20261125` where the verifier used one.
