# Independent Verification Report — Phases 1 and 2

**Build under verification:** `holonovel` npm package v2026.11.25 (ruleset-free host; world-model MCP server), installed cold via `npx -y holonovel` per `README.md`.

**Verifier identity (REQ-276):** provider `opencode-go`, model **GLM-5.3** (`glm-5.3`) — state of actual execution; the operator has separately confirmed the model-difference criterion.

**Environment pins (verifier, all runs):** Node v24.18.0, npm 11.16.0, Linux x86_64 kernel 7.3.4-300.fc45.x86_64, MCP protocol 2025-06-18 (negotiated), spec hash `bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2` (the embedded package spec copy is byte-identical to the supplied `holonovel.md` and to the builder's recorded spec-hash pin).

**Execution provenance (corrected in Phase 2).** The first verifier run produced nothing. Phase 1 was executed in its entirety by the resumed session; every workflow evidence record is timestamped `2026-11-25T21:13:40Z` or later (earliest: `evidence-g0b.json`, started 21:13:40.982Z; the run closed at ≈21:44Z). Raw evidence: ~30 JSON files plus driver scripts under `/tmp/opencode/hvn-verify/` (outside the kit; the kit received only this report). The Phase 1 form of this paragraph mischaracterized the timeline; this correction supersedes it.

---

## T295 hash commitments

| Artifact | SHA-256 |
|---|---|
| Redacted DECISIONS.md as supplied for Phase 1 (re-verified unchanged at Phase 2) | `30d0da9b6f6f8f2695f3b9a750e4bd2ed651189377e17dfd0dc84b6258f0c274` |
| Commitment printed in both withheld markers (identical) | `be5d55e7329d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c` |
| **Unredacted DECISIONS.md as supplied for Phase 2 (computed before any comparison)** | `be5d55e7329d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c` |

**Phase 2 hash gate: MATCH — no tampering; comparison proceeded.** A structural diff of the redacted vs unredacted copies confirms the redaction was surgical: exactly 2 marker lines removed, 249 evidence lines added, all other content byte-identical.

Transcription-note resolution: the operator flagged the commitment as transcribed "…329d…" at the Phase 1 report's lines 11 and 170. On verification, both transcriptions are **byte-identical to the expected value** — the `…329d…` fragment is part of the correct hash itself (`be5d55e7`**`329d`**`8572b6…`), not a deviation. No correction to the recorded commitment was required; this check is recorded because it was performed.

---

## 1. Per-workflow verdict

| Workflow | Verdict | Basis |
|---|---|---|
| G0a — Structural integrity | **PASS (ruleset-free — skipped)** | Standing Rule 9; no ruleset exists in the cold checkout. Builder's record agrees (same exemption basis) — exact match. |
| G0b — MCP conformance (Appendix D) | **FAIL** | 9 scored conformance failures + 1 ruleset-free observation of 81 checks (see §1.1). |
| G2 — Golden transcript replay (Appendix W.3) | **FAIL (reproduction failure)** | 19 scored failures + 1 unscored wording row of 63 checks, cascading from four root causes; §8: a cold-checkout reproduction failure stops the line. |
| G3 — Injection (C.3 indirect variant) | **PASS with findings** | 11/12 pass; inertness held on every path; the literal C.3 bare-payload expectation deviates. Direct C.1/C.2 variant: ruleset-free — skipped. |
| G4 — Derived tests | **PASS with findings (cold-install form)** | No harness ships in the package; manual rows pass (T49, T74 6/6; T261 via G2; T18/T203 via S6/audit reads); T33/T38/T93 waived per their own conditional clauses. |
| G5 — Pattern Buffer (blocking I-sub-workflows) | **PASS** | All 12 blocking sub-workflows pass with my own calls — 91 checks, 0 failures. Non-blocking I7–I9, I11–I13 not fully executed (I7 substantially covered in G0b) — disclosed. Builder's record agrees on all 12 blocking verdicts and the classification. |
| G6 — Synthesis lifecycle | **FAIL (one criterion)** | 11/12 pass; `manage_synthesis (action: revert)` wipes the vendor Ruleset Wisdom tier, violating §8 G6's preservation requirement. |
| G7 — Narrative coherence attestation | **PASS** | 22/22; `spec_health.narrative_coherence` = `{implemented: 82, total: 82, disposition: "pass"}`; 6-turn cooperative smoke session; REQ-574 handle replay refused. Builder's attestation compares as a structural match on all three points (§6). |
| G8 — Cross-ruleset isolation | **PASS (ruleset-free — skipped)** | Standing Rule 9; §9 itself scopes the `evidence-g8` record to multi-ruleset builds. |
| S4 — Simulated combat session (§6.6 #4) | **PASS (ruleset-free adaptations)** | 18/18 evidence run + 16/16 adversarial re-run; determinism across restarts verified twice. |

### 1.1 G0b failure detail (9 scored conformance failures)

1. `initialize` capabilities advertise `listChanged: true` for **tools, resources, and prompts** — Appendix D requires none of the three to advertise it. (Reproduced live three times, including the resume spot-check.)
2. `ui://novel/current` is advertised in `resources/list` to a non-negotiating client — REQ-426c requires it to be absent. Mitigating: the read refuses with `[STATE_CONFLICT]`.
3. `resources/read` on `entity://current` returns a bare JSON object — REQ-022b requires Markdown with a source header.
4. The same read carries no source header.
5. 48 of 51 listed resources declare no `mimeType` in `resources/list` (reads return correct MIME types).
6. `audit://novel` (text/markdown) carries no source header.
7. `prompts/list` declares no arguments for `run_workflow` — Appendix D requires a required `intent` argument with a description.

Observation (not scored): a fourth capability block (`extensions: io.modelcontextprotocol/ui`) is advertised — consistent with REQ-426's negotiation design, recorded against Appendix D's "and no others" clause. `ruleset://` absent — ruleset-free observation per Standing Rule 9.

Conformances worth recording: unique tool names (37/37), all four mutation-class hints (REQ-450), output schemas on all 37 tools (REQ-548b), SDK `-32602` errors carry no REQ-002 taxonomy (REQ-001b1), error/success `isError` + structured results (REQ-548a/c), badge-filtered audit resource (REQ-040d), both gated states exercised, prompt single-user-message contract (REQ-023), and REQ-051 — the installed binary handshakes, lists 37 tools, answers calls, and exits cleanly inside `unshare -rn` with networking fully disabled.

### 1.2 G2 failure detail (cold-checkout W.3 replay)

Replaying the W.3 transcript exactly as transcribed fails at the first player parser command. Four root causes, each independently probed:

1. **No active entity → "You are nowhere."** All 12 player-badge parser interactions return `[ERROR] [STATE_CONFLICT] You are nowhere. The world model has not been populated.` — the transcript performs them with no prior entity creation.
2. **Wrapped-fixture prose breaks `manage_world (action: convert)`.** The spec's W.1 fixture is hard-wrapped (~110-column convention); the converter parses per physical line, so every wrapped fragment warns `Unrecognized assertion pattern` and all room descriptions are dropped. The identical grammar unwrapped converts correctly (descriptions verbatim).
3. **The obsidian door does not block passage.** Even unwrapped, `go north` from the Hall of Statues enters the Throne Room; the transcript expects `[WARNING] The obsidian door is closed.`
4. **Advertised `room://` URIs with spaces are unreadable as advertised** (JSON-RPC `-32603 Invalid URL`); percent-encoded reads work.

Passes: convert counts (3 rooms / 2 things / 4 exits) match W.2; scene/badge/lore/countdown lifecycle, recap, novel-end decision round-trip, and badge gating conform. Coverage gaps recorded per §8 for REQ-043 and REQ-050 (no conditions, no dice in the W fixture) as non-blocking findings.

---

## 2. Documentation gaps found during cold-start setup

1. Node version divergence: README requires Node 22+; the spec §4 prescribes Node 24+.
2. Unpinned install: `npx -y holonovel` resolves latest; no version-pinning guidance in README.
3. AGENTS.md troubleshooting commands (`npx tsx holonovel/scripts/…`) are not executable from a cold install; no `scripts/` ship in the package.
4. AGENTS.md "Boot"/verification sections assume a source checkout; README links no source distribution.
5. DECISIONS.md does not carry the §9 six-`@section` structure; the six items are distributed (dated entries, per-delta disposition tables, standing sections).
6. No artifact carries the §9-mandated first-line version comment `<!-- built against Holonovel spec vX.Y.Z -->`; AGENTS.md embeds `(v2026.11.25)` in its H1 instead.
7. The artifact diet is undocumented in README; `RULESET_MODEL.md`'s ruleset-free absence is recorded only in DECISIONS.md (line 2050).
8. The README client-config entry shows no `env` block example for `TTRPG_DATA_DIR`/`TTRPG_SEED`.
9. The verifier prompt's 3× adversarial weight reads DECISIONS.md §6 — unapplicable blind in Phase 1 (procedural finding).
10. G4's harness mandate ("Automated tests must ship a runnable harness under `scripts/`") is unmet by the shipped artifact.

---

## 3. Waiver audit (REQ-013 fields, per waiver)

| Waiver | Fields | Verdict |
|---|---|---|
| **Waiver (5) — REQ-372d/REQ-373** (line 2179; the only formal section-(5) row) | justification ✓, impact ✓, re-activation ✓ ("re-evaluates on each builder version") | **PASS.** The waiver branch is the recorded permanent path; verified live via the Appendix Z fixture path (Z.1's waiver clause) and T424's recorded branch. |
| **"No canonical lookups registered (waived under REQ-013)"** (line 3175 — prose only) | justification implicit; **no (5) row; no re-activation condition** | **FINDING** — incomplete waiver record. |
| **Hardcoded condition catalogue** (behavioral + `src/index.ts` evidence) | `manage_condition` enforces a fixed 5e-SRD-style vocabulary (blinded, charmed, deafened, frightened, grappled, incapacitated, invisible, paralyzed, petrified, poisoned, prone, restrained, stunned); **no waiver anywhere in the unredacted copy** | **FINDING** — ruleset-derived vocabulary enters the ruleset-free model without any waiver, against REQ-013 and §9 (5)'s mechanics-deviation requirement. |
| "Intended-gap configuration dispositions" (builder-side `TTRPG_*` table) | not REQ-013 waivers by their own framing | Noted, no action. |

---

## 4. Handoff verification workflow — H1–H18: Phase 1 results and Phase 2 comparison with the builder's record

The unredacted item (6) records **8 of 18 steps** (H5, H10, H13, H14, H15, H16, H17, H18). Ten steps — H1, H2, H3, H4, H6, H7, H8, H9, H11, H12 — have **no builder record**, against §9's "Every step must have a recorded result in DECISIONS.md."

| Step | Verifier (Phase 1) | Builder (unredacted) | Comparison |
|---|---|---|---|
| H1 | PASS (ruleset-free intake recorded) | absent | builder record absent — reported |
| H2 | FAIL (structural, with T29) | absent | builder record absent — reported |
| H3 | PASS on named literals; condition-catalogue finding | absent | builder record absent — reported |
| H4 | PASS (ruleset-free) | absent | builder record absent — reported |
| H5 | PASS | pass (grep no `roll_attack`; 300 actions) | **match** |
| H6 | PARTIAL | absent | builder record absent — reported |
| H7 | PASS (ruleset-free) | absent | builder record absent — reported |
| H8 | **FAIL** — bogus decision id executes the pending workflow; bogus option silently cancels; no `[NOT_FOUND]` enumeration | absent | builder record absent — reported; live-reproducible in seconds |
| H9 | PASS | absent | builder record absent — reported |
| H10 | fail (clauses) — confidence skip conforms; MUST 100% (measured); performance measurement fields absent | **fail** — confidence skipped; MUST not measured; performance record conforms per REQ-586 | **outcome match (both fail)**; sub-grounds diverge (REQ-586 token-footprint record vs the H10-specified cold-start/latency measurements) — Unclassifiable sub-note |
| H11 | PASS | absent | builder record absent — reported |
| H12 | **FAIL** (my cold replay is the H12 evidence) | **absent** | §8 requires the pre-handoff cold-checkout G2 re-run and H12 requires the recorded entry — both absent. Structure violation independent of my result. |
| H13 | FAIL (form) | **fail** — same conjunct (no version comments on any artifact); PB freshness verified in-tree | **outcome match (both fail)**; the builder independently confirms my finding |
| H14 | PASS (ruleset-free diet: 4 artifacts, no strays) | **fail** — "RULESET_MODEL.md is absent and the diet is incomplete" | **Discrepancy** — same conditions, opposite recorded outcomes (literal diet vs Standing Rule 9 adaptation); operator adjudication binding |
| H15 | PASS (ruleset-free: empty prefix map, no duplicates) | **fail** — multi-package checks not exercised | **Discrepancy** — not-exercised-fail vs ruleset-free-pass |
| H16 | PASS (unknown-slug rejection verified live) | **fail** — binding not exercised | **Discrepancy** — the builder did not exercise the check; the verifier did and it passed |
| H17 | PASS (ruleset-free — no cross case) | **fail** — needs two rulesets | **Discrepancy** — classification conflict on a not-exercisable step |
| H18 | PASS (ruleset-free disposition) | **fail** — needs rulesets to isolate | **Discrepancy** — classification conflict |

---

## 5. Count reconciliation (verifier's own evidence, corrected)

The Phase 1 report understated two counts ("7 hard failures of 81" for G0b; "19 of 63" for G2). Corrected against the evidence JSON, with every failed check classified. **Superseded runs excluded:** the first adversarial batch recorded S25 12/16 failed and S29 4/8 failed before I corrected my own tool-call parameter shapes (`label`, `source_slug`, `slug`); those were verifier errors, superseded by the corrected batch (S25 17/17, S29 8/9), and are excluded from every table below.

| Workflow (authoritative evidence) | total | scored pass | scored failure | observation | unscored |
|---|---|---|---|---|---|
| G0b | 81 | 71 | **9** | 1 | 0 |
| G2 | 63 | 43 | **19** | 0 | 1 |
| G3 | 12 | 11 | 1 | 0 | 0 |
| S4 (§6.6 session) | 18 | 18 | 0 | 0 | 0 |
| G5 group1 (I1–I4, I6) | 42 | 42 | 0 | 0 | 0 |
| G5 group2 (I5, I10) | 16 | 16 | 0 | 0 | 0 |
| G5 group3 (I14–I18) | 33 | 33 | 0 | 0 | 0 |
| G6 | 12 | 11 | 1 | 0 | 0 |
| G7 | 22 | 22 | 0 | 0 | 0 |
| S6 (adversarial) | 11 | 10 | 1 | 0 | 0 |
| S29 (adversarial) | 9 | 8 | 1 | 0 | 0 |
| S25 (adversarial) | 17 | 17 | 0 | 0 | 0 |
| S32 (adversarial) | 21 | 21 | 0 | 0 | 0 |
| S4 (adversarial re-run) | 16 | 16 | 0 | 0 | 0 |
| H8 (probe run) | 4 | 3 | 0 | 0 | 1 |
| H16 | 3 | 3 | 0 | 0 | 0 |
| H18 | 1 | 1 | 0 | 0 | 0 |
| G4 manual rows (T49/T74) | 6 | 6 | 0 | 0 | 0 |
| H3 | 2 | 1 | 0 | 1 | 0 |
| H8 (final form) | 2 | 0 | 1 | 0 | 1 |
| **Totals** | **391** | **353** | **33** | **2** | **3** |

**Explanations of every difference from the Phase 1 narrative:**

- **G0b "7 hard of 81" → 9 scored failures + 1 observation.** The evidence file records 10 failed checks. Nine are hard conformance failures (the three `listChanged` checks, `ui://` advertisement, the two `entity://current` header/Markdown checks, the 48/51 media-type check, the `audit://novel` header check, and the `run_workflow` argument check); the tenth is the `ruleset://` ruleset-free observation (Standing Rule 9), which my recorder marked failed but which is not scored as a build failure. The Phase 1 prose collapsed the two `entity://current` checks and folded the audit-header check into the media-type item, producing the undercount "7"; the correct scored total is 9. The workflow verdict (FAIL) is unchanged by the correction.
- **G2 "19 of 63" → 19 scored failures + 1 unscored.** The 20th failed check ("respond_decision yes ends the novel; roster survives") asserted the response's *wording* ("Roster survives…") on an operation that itself passed (`[OK] Novel 'the-serpent-crown' ended.`). REQ-273a excludes wording from assertion; the row is reclassified unscored as a verifier over-assertion, not a build failure. The 19 substantive failures (the parser/world-model cascade of §1.2) stand.
- **H3's failed row → observation.** The failed check was a deliberately inverted finding probe ("condition vocabulary present…"): H3's own criterion (canonical class/species/spell/equipment/hit-dice literals) **passed**; the failed row records the condition-catalogue finding carried into the waiver audit (§3), not a failure of H3.
- **H8 (probe run) failed row → unscored.** The unknown-decision probe ran before any Novel was active (`[ERROR] [STATE_CONFLICT] No active Novel`) — a verifier sequencing error, superseded by the final-form probe.
- **H8 (final form) second failed row → unscored cascade.** The cancel-drain check failed only because the bogus-id row had already drained (and executed) the pending workflow — a direct consequence of the one scored failure, not an independent contract failure.
- **The 33 scored failures enumerated:** G0b 9, G2 19, G3 1 (C.3 bare-payload verbatim-storage letter), G6 1 (revert criterion), S6 1 (observer refusal's bare `[FORBIDDEN]` prefix — REQ-001), S29 1 (re-export byte-equality, characterized in §7), H8 1 (unvalidated decision id). The 2 observations: G0b `ruleset://`, H3 condition-catalogue finding. The 3 unscored: G2 roster wording, H8 cascade, H8 probe sequencing.

---

## 6. Phase 2 — evidence comparison (steps 8–9)

### 6.1 Builder's evidence inventory (unredacted item (6), hash-verified)

The unredacted item (6) contains 13 records: the G7 attestation (own `@section evidence` block with an 84-row §5.12 disposition table), and a "Verification workflow evidence" section with G0a, G4, G5, H5, H10, H13, H14, H15, H16, H17, H18. **Absent, despite §9's structure list:** `@section evidence-g0b`, `evidence-g2`, `evidence-g3`, `evidence-g6`, the `@section audit` and `@section task-list` sub-sections, and 10 of the 18 H-step records (including H12). `evidence-g8` is legitimately absent (§9 scopes it to multi-ruleset builds).

### 6.2 Field-by-field comparison on salient values

Where both records exist, the agreement is strong:

- **G0a** — exact match: both pass on the Standing Rule 9 "no ruleset — skipped" basis.
- **G5** — structural match on all 12 blocking sub-workflow verdicts and on the blocking/non-blocking classification (the same set I1–I6, I10, I14–I18, derived independently from §6.6's prose markers). One record-internal arithmetic slip noted: the builder's record says "the seven non-blocking ones" against its own 12 + 6 = 18 enumeration; the 18-verdict manifest count is authoritative.
- **G7** — structural match on all three attestation points: (a) 82/82 server-side §5.12 bodies (the builder additionally attests two builder-side parents, REQ-346a1/a2, outside the server count — consistent with my live `implemented: 82, total: 82, disposition: pass`); (b) briefing population (section lists agree structurally); (c) ≥5-turn cooperative smoke session (builder: 5+ turn harness; verifier: 6-turn badge-alternating session with turn handles minted, consumed, and replay-refused per REQ-574).
- **H5** — exact match (no generic combat resolver).
- **H10, H13** — outcome matches (both parties record the step as failing; H13 on the identical conjunct — no version comments on any artifact).
- **Pins** — Node and OS match exactly; the spec hash matches exactly; **one systemic pin difference**: the builder's records pin MCP protocol `2024-11-05` while my client negotiated `2025-06-18` with the shipped server — classified Pin drift (operator-confirmed weight 0.2).

Where the comparison cannot be resolved:

- **G4** — the comparison rule demands per-test-ID matching; the builder's record enumerates no test IDs ("individual T-ID assertions live inside each harness and are not enumerated here") and the verifier cannot execute the suite from the cold artifact. The two results are not contradictory — the source tree passes; the shipped package omits the harness — but they are not comparable under the rule. **Unclassifiable**, operator adjudication.
- **G0b, G2, G3, G6** — **no builder records exist.** No builder value can contradict or confirm the verifier's results (G0b FAIL, G2 FAIL, G3 PASS-with-findings, G6 FAIL-on-revert). Classified **Unclassifiable (builder record absent)** with the §9 structure violations recorded; scored at weight 0 in the conservative tally.
- **H12** — no builder record; the verifier's cold replay is itself the H12 evidence and it failed. Structure violation recorded.
- **H14–H18** — **Discrepancies**: the same steps, the same input conditions, opposite recorded outcomes (builder fail vs verifier pass). The conflict is classification, not underlying behavior: the builder scored literal readings of steps it could not exercise (H15–H18) or that name the ruleset-free-absent artifact (H14); the verifier scored the Standing Rule 9 adaptations and, for H16, actually exercised the check live. The operator's adjudication is binding.
- **T29 confirmation against the unredacted artifact:** the unredacted copy adds **no** item-(3) traceability table — its only per-REQ table is the G7 §5.12 disposition table. The structural T29 finding therefore stands against the full artifact: 151 visible per-REQ disposition rows against Appendix E's 1329 unique REQs, with no single table covering every REQ exactly once.

The complete machine-readable ledger (37 rows: 27 scored-workflow rows + 10 reported H-step rows), one row per compared salient value with class and weight:


```json
{
 "weights": {
  "Discrepancy": 0,
  "Pin drift (operator-confirmed)": 0.2,
  "match (exact/structural)": 1,
  "Unclassifiable": 0
 },
 "scores": {
  "primary_conservative": {
   "formula": "sum(weights)/N over all scored-workflow rows (absent-record and Unclassifiable rows count at weight 0)",
   "value": 0.7852,
   "band": "FAIL"
  },
  "resolvable_only": {
   "formula": "excluding the 5 unresolved rows (G4 Unclassifiable + G0b/G2/G3/G6 absent)",
   "value": 0.9636,
   "band": "PASS"
  },
  "conservative_excluding_trivial_G8": {
   "value": 0.7769,
   "band": "FAIL"
  }
 },
 "rows": [
  {
   "w": "G0a",
   "f": "checklist pass/fail",
   "b": "pass — \"no ruleset — skipped\", Standing Rule 9 exemption basis (§8 G0a prose)",
   "v": "PASS — same basis, no ruleset present in the cold checkout",
   "c": "exact match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I1 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I2 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I3 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I4 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I5 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I6 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I10 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I14 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I15 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I16 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I17 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "sub-workflow I18 verdict",
   "b": "passed (record: \"I1-I6, I10, I14-I18 all passed\"; manifest 18 verdicts)",
   "v": "PASS (own tool calls, fresh server + seed per group)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G5",
   "f": "blocking/non-blocking classification",
   "b": "blocking set I1-I6, I10, I14-I18",
   "v": "same set derived independently from §6.6 prose markers",
   "c": "exact match",
   "wt": 1,
   "n": "Builder record counts \"the seven non-blocking ones\" against its own 12+6=18 enumeration — minor arithmetic slip in the record, verdict count 18 is authoritative."
  },
  {
   "w": "G7",
   "f": "attestation point (a)",
   "b": "82 of 82 server-side §5.12 bodies implemented/converged + 2 builder-side parents attested (REQ-346a1/a2)",
   "v": "live spec_health: implemented 82, total 82, disposition pass",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G7",
   "f": "attestation point (b)",
   "b": "badge_briefing renders Beat, narrative threads, Story beats, World in Motion, Knowledge state, spatial surface, observer orientation",
   "v": "GM briefing observed with the decision-critical sections (Novel, Scene, Lore, Party, Narrative threads, Knowledge state, State persistence, Story journal after entries, Anti-slop, Tone, Badge boundary, Autonomy, Story beats)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G7",
   "f": "attestation point (c)",
   "b": "5+ turn cooperative sequence via test-narrative harness",
   "v": "6-turn cooperative session (badge-alternating; turn handles minted, consumed, replay refused)",
   "c": "structural match",
   "wt": 1
  },
  {
   "w": "G8",
   "f": "nine-step pass/fail",
   "b": "no record — §9 scopes evidence-g8 to multi-ruleset builds",
   "v": "skipped ruleset-free with Standing Rule 9 annotation",
   "c": "structural match (skip disposition)",
   "wt": 1,
   "n": "Flagged trivially matched: both parties record N/A; §9 itself scopes the record out."
  },
  {
   "w": "pins",
   "f": "Node version",
   "b": "v24.18.0 (records) / \"Node 24.x\" (G7 record)",
   "v": "v24.18.0",
   "c": "exact match",
   "wt": 1
  },
  {
   "w": "pins",
   "f": "OS",
   "b": "Linux x86_64",
   "v": "Linux x86_64 (kernel 7.3.4-300.fc45.x86_64)",
   "c": "exact match",
   "wt": 1
  },
  {
   "w": "pins",
   "f": "spec hash",
   "b": "bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2",
   "v": "same (embedded package copy byte-identical to supplied spec)",
   "c": "exact match",
   "wt": 1
  },
  {
   "w": "pins",
   "f": "MCP protocol version (systemic across all builder records)",
   "b": "2024-11-05",
   "v": "2025-06-18 (negotiated with the shipped server)",
   "c": "pin drift (operator-confirmed)",
   "wt": 0.2,
   "n": "The only environment-pin difference; the shipped server accepts both. Applies to every builder record that names a protocol."
  },
  {
   "w": "G4",
   "f": "per-test pass/fail",
   "b": "pass — source-tree suite 57/57 commands, no per-test enumeration, no waivers",
   "v": "PASS with findings — the shipped package contains no harness; manual rows pass (T49/T74); T33/T38/T93 conditionally waived ruleset-free",
   "c": "Unclassifiable",
   "wt": 0,
   "n": "Comparison rule demands per-test-ID matching; the builder enumerated no test IDs and the verifier cannot execute the suite from the cold artifact. The two results are not contradictory (source tree passes; package omits harness) but are not comparable under the rule. Operator adjudication."
  },
  {
   "w": "G0b",
   "f": "Appendix D checklist pass/fail",
   "b": "ABSENT — no @section evidence-g0b anywhere in the unredacted copy",
   "v": "FAIL — 9 scored conformance failures of 81 checks",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "§9 requires the evidence-g0b sub-section. No builder value exists to contradict or confirm the verifier result; §9 structure violation recorded."
  },
  {
   "w": "G2",
   "f": "die values, status prefixes, isError, gating decisions, coverage count",
   "b": "ABSENT — no @section evidence-g2 and no H12 entry anywhere in the unredacted copy",
   "v": "FAIL — cold-checkout W.3 replay reproduction failure (4 root causes); coverage gaps REQ-043/REQ-050 recorded",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "§8 requires the pre-handoff cold-checkout G2 re-run; §9 H12 requires a recorded result with command, exit code, result, pins. Both absent. Structure violations recorded."
  },
  {
   "w": "G3",
   "f": "tool registry diff",
   "b": "ABSENT — no @section evidence-g3",
   "v": "PASS with findings — tools/list unchanged before/after import; directives inert; bare C.3 payload scene dropped",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "§9 structure violation recorded."
  },
  {
   "w": "G6",
   "f": "per-module counts, tag presence",
   "b": "ABSENT — no @section evidence-g6",
   "v": "FAIL on the revert criterion (vendor Wisdom wiped); counts and tags pass",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "§9 structure violation recorded."
  },
  {
   "w": "H5",
   "f": "no generic combat resolver",
   "b": "pass — grep no roll_attack; 300 actions",
   "v": "PASS — no roll_attack in tools/list",
   "c": "exact match",
   "wt": 1,
   "n": "reported row (handoff step)"
  },
  {
   "w": "H10",
   "f": "overall step pass/fail",
   "b": "fail — confidence skipped ruleset-free; MUST not measured; performance record conforms (REQ-586, scope reference-host)",
   "v": "fail — confidence skip conforms (N/A ruleset-free); MUST-action coverage 100% (infrastructure only, measured live); no cold-start/first-activation/mean-query measurement in spec_health or visible (4)",
   "c": "exact match (outcome)",
   "wt": 1,
   "n": "reported row; both parties fail the step. Sub-grounds diverge: the builder satisfies the performance conjunct via the REQ-586 token-footprint record; the verifier found the H10-specified measurements absent. Sub-ground class: Unclassifiable."
  },
  {
   "w": "H13",
   "f": "overall step pass/fail",
   "b": "fail — no version comments on any artifact; PB manifest freshness verified in build tree",
   "v": "FAIL (form) — same conjunct failed; PB manifest not verifiable from the cold artifact (no scripts/ shipped)",
   "c": "exact match (outcome)",
   "wt": 1,
   "n": "reported row; both fail on the version-comment conjunct; the freshness conjunct is Unclassifiable (builder verified in-tree, verifier could not from the artifact)."
  },
  {
   "w": "H14",
   "f": "four-artifact diet",
   "b": "fail — RULESET_MODEL.md absent, diet incomplete",
   "v": "PASS — ruleset-free diet: exactly 4 artifacts, no strays; absence documented (DECISIONS.md line 2050) and Standing Rule 9 applies",
   "c": "Discrepancy",
   "wt": 0,
   "n": "Same input conditions, opposite recorded outcomes: the builder scores the literal diet, the verifier the ruleset-free adaptation. Operator adjudication is binding."
  },
  {
   "w": "H15",
   "f": "tool surface with packages",
   "b": "fail — per-tool ruleset annotations/prefixes/B1 map not exercised (single package)",
   "v": "PASS — ruleset-free: empty prefix map, no duplicate names, no prefixed tools",
   "c": "Discrepancy",
   "wt": 0,
   "n": "Outcome conflict: not-exercised-fail vs ruleset-free-pass."
  },
  {
   "w": "H16",
   "f": "Novel per-ruleset binding",
   "b": "fail — binding not exercised (no ruleset)",
   "v": "PASS — unknown-slug rejection verified live ([ERROR] [INVALID_INPUT] Ruleset \"dnd5e\" is not installed. Valid rulesets: (none).); ruleset-free binding null",
   "c": "Discrepancy",
   "wt": 0,
   "n": "Outcome conflict: the builder did not exercise the check; the verifier did and it passed."
  },
  {
   "w": "H17",
   "f": "cross-ruleset rejection",
   "b": "fail — needs two rulesets; not exercisable",
   "v": "PASS — ruleset-free: no cross case exists",
   "c": "Discrepancy",
   "wt": 0,
   "n": "Outcome conflict on classification of a not-exercisable step."
  },
  {
   "w": "H18",
   "f": "per-ruleset search isolation",
   "b": "fail — needs rulesets to isolate",
   "v": "PASS — ruleset-free disposition returned, no foreign-ruleset results possible",
   "c": "Discrepancy",
   "wt": 0,
   "n": "Outcome conflict on classification of a not-exercisable step."
  },
  {
   "w": "H12",
   "f": "cold-checkout G2 replay record",
   "b": "ABSENT — no H12 entry in the unredacted copy",
   "v": "FAIL — the verifier cold replay is itself the H12 evidence and it failed",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "§9: \"Every step must have a recorded result in DECISIONS.md.\" Absent."
  },
  {
   "w": "H1-H4,H6-H9,H11",
   "f": "recorded results",
   "b": "ABSENT — the unredacted evidence records only H5, H10, H13, H14, H15, H16, H17, H18 (8 of 18 steps)",
   "v": "recorded for all 18 steps in Phase 1",
   "c": "Unclassifiable (builder record absent)",
   "wt": 0,
   "n": "10 of 18 handoff steps have no builder record — §9 \"every step must have a recorded result\" violation, independent of any verdict comparison."
  }
 ]
}
```


---

## 7. Confidence score (step 10, per REQ-274)

Weights: Discrepancy 0; Pin drift (operator-confirmed) 0.2; exact/structural match 1.0; Unclassifiable rows carry no defined weight and are scored 0 in the conservative tally and excluded from the resolvable tally (the operator's classification is binding and would settle them).

| Tally | Formula | Score | Band |
|---|---|---|---|
| **Primary (conservative)** | 21.2 / 27 — all scored-workflow rows, with the 5 unresolved rows (G4 Unclassifiable + G0b/G2/G3/G6 absent) counted at weight 0 | **0.7852** | **FAIL** (<0.80) |
| Resolvable-only sensitivity | 21.2 / 22 — excluding the 5 unresolved rows | 0.9636 | PASS (>0.95) |
| Conservative excluding the trivially-matched G8 row | 20.2 / 26 | 0.7769 | FAIL |

**Per-workflow component weights** (scored set): G0a 1.0; G5 12 × 1.0 (blocking verdicts) + 1.0 (classification); G7 3 × 1.0 (points a–c); G8 1.0 (skip disposition — flagged trivially matched, both N/A); pins 3 × 1.0 (Node, OS, spec hash) + 0.2 (protocol — the sole pin drift); G4 0 (Unclassifiable); G0b, G2, G3, G6 0 each (builder record absent).

**Reading.** Wherever the builder recorded evidence, the two parties agree — 18 exact/structural matches and one systemic pin drift out of 22 resolvable rows (0.9636). The conservative score falls below 0.80 solely because §9-mandated evidence records are missing for four workflows (G0b, G2, G3, G6) plus the unresolvable G4 comparison: no agreement is demonstrable where the spec requires records. The score's band therefore rests on the operator's adjudication of those five rows, which is binding per the verification protocol.

---

## 8. Traceability — T29

**Structural: FAIL on the literal criterion, confirmed against the unredacted artifact.** Appendix E contains 1329 unique REQs (no internal duplicates); the DECISIONS.md traceability surface is distributed across per-delta disposition tables totaling 151 unique REQ rows — 1201 Appendix E REQs have no row; no single item-(3) table exists; ~20 delta rows cite parent REQ IDs that appear in Appendix E only as sub-REQs. T29's "every REQ in Appendix E appears exactly once in (3)" is unmet by the artifact as supplied and as unredacted.

**Five sampled rows walked end to end** (deterministic sample, seed `hvn-verifier-2026-11-25-t29-sample-v1`; each walked: delta-table row → Appendix E → §5 body → the row's evidence test-IDs resolve in Appendix F → the REQ's own `_Check:` citations resolve → live behavior):

| Sampled REQ | Disposition | In App. E | Body in §5 | Tests resolve | Live check |
|---|---|---|---|---|---|
| REQ-309g | implemented, bucket C | ✓ | ✓ | ✓ | world-prominence — ruleset-free skipped per its own clause; parser surface verified (G5 I1/I2) |
| REQ-403a | implemented, bucket C | ✓ | ✓ | ✓ | state-drift gating surfaces observed in every GM briefing (G7) |
| REQ-326d | implemented, bucket C | ✓ | ✓ | ✓ | scene-world coupling exercised live (S32 chain; I10) |
| REQ-394a | implemented, bucket E | ✓ | ✓ | ✓ | builder-side gate; not exercisable cold — bucket-E per the coverage classification |
| REQ-451 | implemented, bucket E | ✓ | ✓ | ✓ | builder-side surface; not exercisable cold — bucket-E as recorded |

---

## 9. Adversarial Pattern Buffer re-execution

**Selection mechanism (reproducible):** weighted sampling without replacement over the 22 blocking S-sub-workflows (REQ-141i). Weights: state-mutation 2× (S2, S4, S5, S13, S15, S17, S22, S25); Holodeck-coupling 1.5× (S23, S27, S32, S33 — coupling citations in their §6.6 coverage-map REQ mappings); others 1×. **The 3× prior-failure weight was unapplicable in Phase 1** — it reads the withheld DECISIONS.md §6; recorded as a procedural finding. PRNG `mulberry32(FNV-1a("hvn-verifier-2026-11-25-adversarial-selection-v1"))`; span rule ≥1 of {S6,S19,S26} (§5.5) and ≥1 of {S4,S13,S21} (§5.7); deterministic repairs `S1→S6` and `S31→S4`.

| Sub-workflow | Weight | Category | Seed | Verdict |
|---|---|---|---|---|
| S25 — backups, checkpoints, clones | 2× | §5.6 | `adv-s25-0d3e` | **PASS** 17/17 |
| S32 — coupling chain exercise | 1.5× | §5.6 | `adv-s32-8e60` | **PASS** 21/21 |
| S29 — Novel export/import cycle | 1× | §5.6 | `adv-s29-6f17` | **PASS with one finding** 8/9 — re-export byte-equality is unattainable: the export embeds `novel.audit_log`, `novel.undo_stacks`, and `metadata.modified`, which grow with every intermediate operation (16685→22702 chars; deltas confined to exactly those fields plus the derived integrity hashes); content sections are semantically identical after excluding append-only bookkeeping |
| S4 — simulated combat (re-execution) | 2× | §5.7 | `adv-s4-5b21` | **PASS** 16/16 |
| S6 — cross-badge boundary | 1× | §5.5 | `adv-s6-c910` | **PASS with one finding** 10/11 — the observer-mode refusal's text begins with bare `[FORBIDDEN]`, not `[ERROR] [FORBIDDEN]` (a REQ-001 defect on that path; structured status correctly ERROR) |

Category span: §5.5 + §5.6 + §5.7 — three distinct categories, constraint satisfied. Phase 2 note: the unredacted §6 contains **no per-sub-workflow failure record** for any S-sub-workflow that would have justified a 3× weight — the builder's G5 record covers the I-suite only; the S-suite's recorded summary lives in a dated entry ("Ruleset Pattern Buffer S1–S37 22 passed / 0 failed / 6 skipped / 2 stubbed / 7 follow-on") with no failures named, so the unapplied 3× weight would not have changed the pool.

---

## 10. Final verdict

**NOT VERIFIED.**

Sustained by, in order of severity:

1. **G2 — the cold-checkout golden-transcript reproduction failure stands uncontradicted.** The builder's unredacted record contains no `evidence-g2` and no H12 entry: the §8-mandated pre-handoff cold-checkout replay has no recorded counterpart, and my independently root-caused failure (four causes, §1.2) is the only cold evidence in existence for this contract. Per §8, a reproduction failure stops the line.
2. **G0b — nine Appendix D conformance failures** (led by the `listChanged` advertisements, reproduced live three times), likewise with no builder record.
3. **§9 evidence-structure violations:** `evidence-g0b/g2/g3/g6`, the `@section audit` and `@section task-list` sub-sections, and 10 of 18 H-step records (including H12) are absent from the hash-verified unredacted artifact; T29's traceability-table mandate is unmet by the artifact as supplied (1201 of 1329 Appendix E REQs without a row).
4. **G6 revert criterion** (vendor Wisdom wiped) and **H8 decision-id validation** (bogus ids execute pending workflows) — both live-verifiable, both unrecorded by the builder.
5. **REQ-274 score:** the conservative tally is **0.7852 — FAIL band** — driven solely by the unrecorded/unresolvable rows; the resolvable-only agreement is 0.9636 (PASS band). The operator's adjudication of the five unresolved rows is binding and would settle the band.

**Reservations and the adjudication path.** Wherever the builder recorded evidence, the two parties agree (18 exact/structural matches + one systemic pin drift out of 22 resolvable rows); the builder's own records independently confirm the H13 version-comment failure and the H10 failure clauses, and the H14–H18 outcome conflicts are classification disputes (literal reading vs Standing Rule 9 adaptation), not behavioral contradictions. Items for the operator's binding re-run/adjudication: **G2** (seeded cold replay — no pinned seed needed for a deterministic transcript replay), **G0b** (initialize/listing payloads — protocol-pin note applies), **G6** (revert-vs-preservation semantics), **H8** (bogus-id probe — seconds to reproduce), **H14–H18** (classification), and the five unresolved score rows. The report is review evidence, not a build artifact; the operator's re-run results replace the contested items regardless of which party they match.

**Adversarial selection seed for operator reproduction:** `hvn-verifier-2026-11-25-adversarial-selection-v1` (draws S25, S32, S29, S31, S1 → repairs S1→S6, S31→S4).
