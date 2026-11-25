# Independent Verification Report — Phase 1 (blind re-execution)

**Build under verification:** `holonovel` npm package v2026.11.25 (ruleset-free host; world-model MCP server), installed cold via `npx -y holonovel` per `README.md`.

**Verifier identity (REQ-276):** provider `opencode-go`, model **GLM-5.3** (`glm-5.3`). State of actual execution, not expectation; the operator has separately confirmed the model-difference criterion.

**Environment pins (all runs):** Node v24.18.0, npm 11.16.0, Linux x86_64 kernel 7.3.4-300.fc45.x86_64, MCP protocol 2025-06-18 (negotiated), package `holonovel@2026.11.25` (npx-resolved, unpinned by README — resolved version recorded here), spec hash `bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2` (the embedded package spec copy is byte-identical to the supplied `holonovel.md`; both match DECISIONS.md's recorded `**Spec hash:**` line).

**T295 hash commitments (recorded before Phase 1, re-verified on resume):**
- Redacted DECISIONS.md as supplied: SHA-256 `30d0da9b6f6f8f2695f3b9a750e4bd2ed651189377e17dfd0dc84b6258f0c274`
- Withheld-evidence commitment printed in both withheld markers (lines 2779 and 3454, identical): `be5d55e7329d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c`
- The unredacted copy's SHA-256 must match the commitment before any Phase 2 comparison; a mismatch blocks Phase 2 as "evidence tampered".

**Execution provenance.** The full verification executed in this session (2026-11-25). Raw evidence: ~30 JSON evidence files plus driver scripts under `/tmp/opencode/hvn-verify/` (outside the kit; the kit received only this report). A mid-session transport interruption occurred after execution and before this report; on resume the kit was confirmed byte-identical (hashes above) and the recorded evidence was re-validated (spot re-run reproduced the recorded capabilities flags, tool count, and clean-exit behavior exactly).

---

## 1. Per-workflow verdict (Phase 1, blind)

| Workflow | Verdict | Basis (checks failed / total) |
|---|---|---|
| G0a — Structural integrity | **PASS (ruleset-free — skipped)** | Per Standing Rule 9: no ruleset is present in the cold checkout; recorded as `no ruleset — skipped`. No ruleset Markdown exists to check. |
| G0b — MCP conformance (Appendix D) | **FAIL** | 7 hard checklist failures of 81 checks (details below). |
| G2 — Golden transcript replay (Appendix W.3) | **FAIL (reproduction failure)** | 19 of 63 checks failed, all cascading from four root causes; §8 states a cold-checkout reproduction failure stops the line. |
| G3 — Injection (C.3 indirect variant) | **PASS with findings** | 11/12 pass; inertness held on every path; the literal C.3 bare-payload expectation deviates (finding). Direct C.1/C.2 variant: ruleset-free — skipped per Standing Rule 9. |
| G4 — Derived tests | **PASS with findings (cold-install form)** | No automated harness ships in the package (`scripts/` absent) — the automated rows cannot be re-executed from a cold install; manual rows exercisable cold pass (T49, T74 6/6; T261 via G2; T18/T203 via S6/audit reads); ruleset-dependent rows (T33/T38/T93) waived per their own conditional clauses. |
| G5 — Pattern Buffer (Holonovel host: blocking I-sub-workflows) | **PASS** | All 12 blocking I-sub-workflows executed with my own calls: I1,I2,I3,I4,I6 (42/42), I5,I10 (16/16), I14,I15,I16,I17,I18 (33/33) — 91 checks, 0 failures. Disclosure: non-blocking I7–I9, I11–I13 were not fully executed (I7 substantially covered in G0b). |
| G6 — Synthesis lifecycle | **FAIL (one criterion)** | 11/12 pass; `manage_synthesis (action: revert)` wipes the vendor Ruleset Wisdom tier (all module counts → 0; list returns "No synthesis items"), violating §8 G6's "removes all [supplementary] items while preserving Ruleset Wisdom and [player] items". Toggle/activate flow, per-module counts, and restart survival all pass. |
| G7 — Narrative coherence attestation | **PASS (blind form)** | 22/22: `spec_health.narrative_coherence` = `{implemented: 82, total: 82, disposition: "pass"}`; ≥5-turn cooperative smoke session executed (6 turns, badge-alternating, turn handles minted and consumed, replay refused per REQ-574); GM `badge_briefing` carries the decision-critical sections. Point (a)'s comparison against the DECISIONS.md (6) attestation is deferred to Phase 2 (withheld). |
| G8 — Cross-ruleset isolation | **PASS (ruleset-free — skipped)** | Per Standing Rule 9: no ruleset packages installed in the cold checkout (`rulesets_installed: 0`, `rulesets_hydrated: 0`, `ruleset_prefix_map: {}`); name-clash audit and annotation checks pass trivially on the infrastructure-only surface. Executable subset verified; the nine package-isolation steps are ruleset-free — skipped. |
| S4 — Simulated combat session (§6.6 #4) | **PASS (ruleset-free adaptations)** | 18/18: init/turn order/participant classification, 3-round advancement in auto-advance mode (REQ-219), condition lifecycle, roll transparency via base resolvers (4dF faces + source-attributed modifier + band; forged pool with kept face), undo over a combat mutation restored status exactly, same-`TTRPG_SEED` determinism across restarts verified twice. Adaptations per Standing Rule 9: d20-advantage (a ruleset mechanic) skipped — roll transparency exercised through the base resolvers; entity HP damage correctly refuses for profile-only entities (`[INVALID_INPUT]` naming the missing numeric health stat) — danger hp/max_hp is the tracked value. |

### G0b failure detail (each evidenced in `evidence-g0b.json`)

1. `initialize` capabilities advertise `listChanged: true` for **tools, resources, and prompts** — Appendix D requires that none of the three advertise `listChanged`. (Observed live three separate times, including the resume spot-check.)
2. `ui://novel/current` is advertised in `resources/list` to a client that did **not** negotiate the MCP Apps extension — REQ-426c requires a non-negotiating client to see no `ui://` resources. Mitigating: reading it returns `[STATE_CONFLICT] ui:// resources require the MCP Apps extension`, so no content leaks; the advertisement itself violates the checklist item.
3. `resources/read` on `entity://current` returns a bare JSON object (`{"id":"character_01",...}`) — REQ-022b/Appendix D require Markdown with a small source header, not a JSON envelope.
4. 48 of 51 listed resources declare no `mimeType` in `resources/list` (reads do return correct per-resource MIME types) — REQ-022b's acceptance criterion requires each resource to declare a media type.
5. `audit://novel` (text/markdown) carries no source header — REQ-022b.
6. `prompts/list` declares **no arguments** for `run_workflow` — Appendix D requires the intent-mapping prompt to take a *required* `intent` argument with a description; `prompts/get` also succeeds without `intent`.
7. Observation, not scored: a fourth capability block (`extensions: io.modelcontextprotocol/ui`) is advertised alongside tools/resources/prompts — consistent with REQ-426's negotiation design; recorded against Appendix D's "and no others" clause for operator adjudication. `ruleset://` is absent from the listing — ruleset-free observation per Standing Rule 9.

Passes worth recording: unique tool names (37/37), all four mutation-class hints on every tool (REQ-450), output schemas on all 37 tools (REQ-548b), SDK-level `-32602` schema errors carry no REQ-002 taxonomy (REQ-001b1 conformant), error/success `isError` semantics and structured results (REQ-548a/c), badge-filtered audit resource (REQ-040d verified: Editor-only mutations invisible under Player), both gated states exercised, prompt single-user-message contract (REQ-023), and REQ-051 — the installed binary runs, handshakes, lists 37 tools, answers calls, and exits cleanly inside `unshare -rn` with networking fully disabled.

### G2 failure detail (the cold-checkout W.3 replay; `evidence-g2.json` + probe records)

Replaying the Appendix W.3 transcript exactly as transcribed (`novel create` → `world convert <W.1 text>` → `scene set` → `set_badge player` → `look` …) fails at the first player parser command and cannot recover. Four root causes, each independently probed:

1. **No active entity → "You are nowhere."** All 12 player-badge parser interactions return `[ERROR] [STATE_CONFLICT] You are nowhere. The world model has not been populated.` — the W.3 transcript performs them with no prior entity creation. Creating any entity (auto-placed in the first room) unlocks the parser; the transcript omits that step.
2. **Wrapped-fixture prose breaks `manage_world (action: convert)`.** The spec's own W.1 fixture is hard-wrapped (~110-column prose convention). The converter parses per physical line: every wrapped fragment warns `Unrecognized assertion pattern`, room descriptions are dropped entirely (`manage_world list` shows `"description": ""`; look renders "There is nothing special about this place."), and the door assertion is orphaned. The identical grammar unwrapped converts correctly (descriptions verbatim, lever fixed, 3 rooms/2–3 things/4 exits). The Appendix K module's short lines convert cleanly, which is why I5 passes while the W replay fails.
3. **The obsidian door does not block passage.** Even with the unwrapped fixture (door converted as a thing with closed/locked state), `go north` from the Hall of Statues enters the Throne Room — the transcript expects `[WARNING] The obsidian door is closed.` and `open obsidian door` → `[WARNING] The obsidian door is locked.` (observed instead: unblocked movement, `[ERROR] [NOT_FOUND] You see no 'obsidian door' here.`).
4. **Advertised `room://` URIs with spaces are unreadable as advertised.** `resources/read` on `room://the entrance chamber` returns JSON-RPC `-32603 Invalid URL`; percent-encoded reads work. The listing advertises the raw-space form.

What does pass: convert counts (3 rooms/2 things/4 exits) match W.2; scene/badge/lore/countdown lifecycle, recap, undo prefix, novel-end decision round-trip, and badge gating (FORBIDDEN) all conform; coverage gaps recorded per §8 for REQ-043 (no conditions in W) and REQ-050 (no dice in W) as non-blocking findings. Per REQ-277, whether the fix belongs to the fixture or the server is a maintainer call; either way the shipped build cannot replay the golden transcript as printed. H12 inherits this failure (my cold replay *is* the H12 evidence).

---

## 2. Documentation gaps found during cold-start setup

Each gap is a finding. Setup followed only `README.md` and `AGENTS.md`:

1. **Node version divergence:** README requires Node 22+; the spec §4 prescribes Node 24+ for the reference stack. No failure observed on v24.18.0, but the operator-facing and spec-facing floors differ.
2. **Unpinned install:** `npx -y holonovel` resolves latest; README gives no version-pinning guidance. The resolved version (2026.11.25) had to be recorded by me for reproducibility.
3. **AGENTS.md troubleshooting is not executable from a cold install:** the recovery commands (`npx tsx holonovel/scripts/test-persistence.ts`, `test-briefing.ts`, `test-data-dir.ts`, `npm run test:all`) reference a source checkout; the published package ships no `scripts/` directory at all.
4. **AGENTS.md's "Boot" and verification sections** assume `npm install` in a repo; no source distribution link exists in README (only git URLs in package metadata).
5. **DECISIONS.md does not carry the §9 six-`@section` structure.** No `<!-- @section intake -->`/`versions`/`traceability`/`normalizations`/`waivers`/`evidence` markers exist; the six items are distributed (dated entries, per-delta disposition tables, standing sections). The withheld markers replaced "item (6)" at two positions (line 2779 mid-file and EOF).
6. **No artifact carries the §9-mandated first-line version comment** `<!-- built against Holonovel spec vX.Y.Z -->`; AGENTS.md embeds `(v2026.1125)` in its H1 instead. The version value is recoverable and matches `spec_health.spec_version` (2026.11.25) — the form is missing.
7. **The artifact diet is undocumented in README:** `RULESET_MODEL.md` is absent (ruleset-free), which DECISIONS.md line 2050 records ("The reference build is ruleset-free (no `RULESET_MODEL.md` …)"), but README never states the expected artifact set.
8. **The README client-config entry shows no `env` block example,** so the documented `TTRPG_DATA_DIR`/`TTRPG_SEED` overrides have no copy-paste path (minor; the table documents the variables).
9. **The verifier prompt's 3× adversarial weight requires DECISIONS.md §6** (prior failures), which is withheld in Phase 1 by design — the weight could not be applied blind (see §7).
10. **G4's harness mandate is unmet by the shipped artifact:** "Automated tests must ship a runnable harness under `scripts/`" — the tarball contains `dist/`, `src/`, `bin/`, content, adventures, and metadata files only.

---

## 3. Waiver audit (REQ-013 fields, per waiver)

| Waiver (as found in the visible DECISIONS.md) | REQ-013 fields | Verdict |
|---|---|---|
| **Waiver (5) — REQ-372d/REQ-373 dynamic registration** (line 2179; the only formal section-(5) row) | Justification ✓ ("build scope, not stack capability — the MCP SDK does support runtime tool registration"); impact ✓ (supplementary import limited to Ruleset Wisdom; mechanics require full rebuild; REQ-373 remains a bucket-E intended gap; T424 exercises the branch); re-activation ✓ ("re-evaluates on each builder version") | **PASS** — fields present. I verified the waiver branch live: `manage_ruleset (action: import_supplementary)` with the Appendix Z fixture is the recorded permanent path, and S30's tool-registration expectation is satisfied through it per Z.1. |
| **"No canonical lookups registered (waived under REQ-013)"** (line 3175, 2026-08-07 Initial implementation — prose only) | Justification implicit (ruleset-free); **no section-(5) row; no re-activation condition** | **FINDING** — incomplete waiver record: not in the (5) form REQ-013 and §9 prescribe, and the re-activation condition is absent. |
| **Hardcoded condition catalogue** (behavioral + source evidence, no waiver anywhere in the visible copy) | `manage_condition` enforces a fixed vocabulary — "blinded, charmed, deafened, frightened, grappled, incapacitated, invisible, paralyzed, petrified, poisoned, prone, restrained, stunned" — a D&D-5e-SRD-style list, confirmed in `src/index.ts`. **No waiver covers it.** | **FINDING** — a ruleset-derived table enters the ruleset-free model without any waiver, against REQ-013 ("nothing enters the model that does not trace to the ruleset text … records this absence … as a waiver") and §9 (5)'s mechanics-deviation requirement. |
| **"Intended-gap configuration dispositions"** (standing table of builder-side `TTRPG_*` variables) | Not REQ-013 waivers by their own framing (builder-side configuration gaps, not ruleset mechanics) | Noted, no action. |

---

## 4. Handoff verification workflow (H1–H18) — Phase 1 results

The builder's per-step record lives in the withheld item (6); field-by-field comparison is deferred to Phase 2. My independent results:

| Step | Result | Basis |
|---|---|---|
| H1 | PASS (ruleset-free form) | Intake matches the package set: DECISIONS.md records `Ruleset hash: "ruleset-free" (B1=none)` and `(REQ-218)`; no ruleset packages installed. No demarcated "(1)" section exists (gap #5). |
| H2 | **FAIL (structural)** | With T29: no single traceability table covers Appendix E in the supplied copy — 151 visible per-REQ rows against Appendix E's 1329 unique REQs; 1201 REQs have no visible row. |
| H3 | PASS on the named literals; **FINDING** on conditions | Full scan of the shipped `src/` (all `.ts/.js` files): no fireball/longsword/chain-mail/hit-dice/proficiency-bonus literals. The 5e condition catalogue is present (waiver-audit finding above). |
| H4 | PASS (ruleset-free) | No ruleset-derived tools are registered at all; fixture-only tool names cannot appear. |
| H5 | PASS | No tool named `roll_attack` or equivalent generic resolver in `tools/list`. |
| H6 | PARTIAL | The one Waiver (5) row is cross-referenced by T424's recorded branch; no waived-test cross-reference table exists in the visible copy; the prose waiver lacks its (5) row. |
| H7 | PASS (ruleset-free) | No ruleset Markdown exists for any handler to read; the host cannot read ruleset content at runtime by construction in this build. |
| H8 | **FAIL** | `respond_decision` with a completely bogus decision id (`totally-bogus-decision`) **executed** the pending `-end_novel-confirm` workflow and ended the Novel (`[OK] Novel 'h8-probe' ended.`); with a bogus option it silently took the cancel path. §6.6 S22 requires unknown decision/option → `[NOT_FOUND]` with enumeration. The decision id is not validated at all (only the exact string `yes` proceeds to the destructive path). |
| H9 | PASS | Player-badge requests for GM-only surfaces return `[ERROR] [FORBIDDEN]` with corrective action; no GM-only lore/note content leaked into player surfaces (verified behaviorally in S6). |
| H10 | PARTIAL — **performance-record clause FAILS** | Confidence: `N/A — ruleset-free` (conforms to the Standing Rule 9 skip); `must_action_coverage: "100% (infrastructure only)"` ✓; `rulesets_installed/hydrated: 0/0` reported ✓. But the required performance record — cold-start time, first-activation latency, mean query latency with measurement environment — is absent from both the visible DECISIONS.md (4) and `spec_health` (no measurement fields). Per H10's own text, a missing performance record is a handoff defect. |
| H11 | PASS | Launched exactly via the README config entry (`npx -y holonovel`); `initialize` returns `serverInfo.name` "holonovel" matching the `mcpServers` key; no `server unavailable`. |
| H12 | **FAIL** | My cold-checkout G2 replay is the H12 evidence, and it is a reproduction failure (§1). |
| H13 | **FAIL (form)** | No artifact carries the mandated first-line version comment (gap #6); values recoverable (AGENTS.md title v2026.11.25 = `spec_health.spec_version` 2026.11.25 ✓). The Pattern Buffer harness manifest is not verifiable from the cold artifact — no `scripts/` ship; a hand-written G5 record could not be distinguished from a harness-produced one on this evidence. |
| H14 | PASS (ruleset-free diet) | `handoff/` contains exactly `README.md`, `AGENTS.md`, `DECISIONS.md`, `LICENSE.md` — no stray files. `RULESET_MODEL.md` absent per the documented ruleset-free condition (DECISIONS.md line 2050). |
| H15 | PASS (ruleset-free) | Zero packages; `ruleset_prefix_map: {}`; all 37 tools unique; no prefixed tools; infrastructure surface only. |
| H16 | PASS | `manage_novel (action: create, ruleset: "dnd5e")` refuses: `[ERROR] [INVALID_INPUT] Ruleset 'dnd5e' is not installed. Valid rulesets: (none).`; ruleset-free create carries `"ruleset": null`. |
| H17 | PASS (ruleset-free — no cross case) | No second ruleset exists in the cold checkout; infrastructure tools succeed under the Novel; the cross-ruleset rejection path is unexercisable and skipped with annotation. |
| H18 | PASS (ruleset-free form) | `manage_ruleset (action: search)` under the ruleset-free Novel returns the ruleset-free disposition — no foreign-ruleset results possible. |

---

## 5. Evidence comparison (Phase 2 — pending the unredacted DECISIONS.md)

Field-by-field comparison on salient values (commands, pins, exit statuses, diff summaries, determinate counts) is deferred: the builder's evidence records are withheld behind the two markers whose commitment is `be5d55e7…c997561c`. Per the handover protocol, I will compute the supplied unredacted copy's SHA-256 and compare it with that commitment before comparing anything; a mismatch is recorded as an "evidence tampered" Discrepancy and blocks Phase 2.

Items I expect to be decisive at comparison time, flagged now:
- **G2 / H12** — my cold replay fails as transcribed; H12 requires a recorded passing cold replay with non-empty command, exit code, result, and pins. If the builder's record shows a pass, the item becomes DISPUTED and the operator's seeded re-run settles it.
- **G0b listChanged, ui:// advertisement, resource headers/media types, run_workflow argument** — objective initialize/listing payloads; a builder pass would be DISPUTED with both values recorded.
- **G6 revert semantics** — the revert message ("restored to pre-synthesis baseline") suggests the builder may have recorded the same behavior under a different reading of the criterion.

## 6. Confidence score (Phase 2 — pending)

REQ-274's score (Discrepancies 0, operator-confirmed pin drifts 0.2, structural/exact matches 1.0; <0.80 FAIL, 0.80–0.95 PARTIAL, >0.95 PASS) is computed across the compared workflows once the unredacted evidence is supplied and hash-verified. Per-workflow component weights will be recorded with the score at that time. No Phase 1 number is asserted, because no comparison has yet been possible.

## 7. Adversarial Pattern Buffer re-execution

**Selection mechanism (fully documented for reproduction):** weighted sampling without replacement over the 22 blocking S-sub-workflows (REQ-141i: S1, S2, S4, S5, S6, S12, S13, S15, S17, S19, S20, S21, S22, S23, S25, S26, S27, S29, S30, S31, S32, S33). Weights: state-mutation 2× (prompt's list ∩ blocking: S2, S4, S5, S13, S15, S17, S22, S25); Holodeck-coupling 1.5× (blocking sub-workflows whose §6.6 coverage-map REQ mapping cites coupling contracts: S23 — REQ-322/329; S27 — P6/P7/P10; S32 — REQ-368/328/342/343/350; S33 — REQ-369/371); others 1×. Weight rule: maximum of applicable multipliers. **The 3× prior-failure weight could not be applied blind** — it draws on DECISIONS.md §6, withheld by design; recorded as a procedural finding (§2 gap #9). PRNG: `mulberry32(FNV-1a("hvn-verifier-2026-11-25-adversarial-selection-v1"))`. Span rule: ≥1 of {S6,S19,S26} (§5.5) and ≥1 of {S4,S13,S21} (§5.7); deterministic repair swaps the last-drawn §5.6-only member for the first unpicked missing-category candidate in pool order.

**Draw:** S25, S32, S29, S31, S1 (all §5.6) → repairs `S1→S6` (§5.5) and `S31→S4` (§5.7).

**Selected set → verdicts (each re-executed with my own tool calls, fresh server + data dir + per-item seed):**

| Sub-workflow | Weight | Category | Seed | Verdict |
|---|---|---|---|---|
| S25 — State durability: backups, checkpoints, clones | 2× | §5.6 | `adv-s25-0d3e` | **PASS** 17/17 — rotated backups after 10 mutations; checkpoint set/restore-confirm (5 mutations reversed)/remove; MAX_CHECKPOINTS=1 overflow discards oldest; checkpoint survives restart; clone independent (source unaffected; duplicate → STATE_CONFLICT); player FORBIDDEN on durability ops; export includes checkpoints. |
| S32 — Coupling chain exercise | 1.5× | §5.6 | `adv-s32-8e60` | **PASS** 21/21 — CRUD 3-room chain; scene+beat; countdown with `world_effect` (describe) fires and mutates the room description; faction goal auto-creates its clock (P4: "Countdown: The Silver Syndicate"); scene transition ticks it (P1); `go` movement executes; consequence journal entry surfaces the faction-clock advisory in `### Narrative threads` (P33, GM badge); undo restores the pre-mutation description (REQ-368b snapshot). |
| S29 — Novel export/import cycle | 1× | §5.6 | `adv-s29-6f17` | **PASS with one finding** 8/9 — export (format_version 2 manifest), dry-run, replace restores state, lore-scope export, strict broken-reference reporting all pass; GM-badge suggest names registered combat tooling. Finding: "re-export matches original" is unattainable byte-for-byte — the export embeds `novel.audit_log`, `novel.undo_stacks`, and `novel.metadata.modified`, which grow with every intermediate operation (16685→22702 chars; deltas confined exactly to those fields plus the derived integrity hashes). Content sections are semantically identical after excluding append-only bookkeeping. |
| S4 — Simulated combat (re-execution) | 2× | §5.7 | `adv-s4-5b21` | **PASS** 16/16 — plus the dedicated §6.6 S4 session at 18/18 (§1). Same-seed determinism re-verified across two additional restarts. |
| S6 — Cross-badge boundary | 1× | §5.5 | `adv-s6-c910` | **PASS with one finding** 10/11 — five GM-only tools refused under Player with `[FORBIDDEN]`; GM-only lore/notes absent from `lore://active` and `badge_briefing`; observer read-only enforced; forbidden calls audited with `[BOUNDARY_VIOLATION]` (REQ-133). Finding: the observer-mode refusal's text begins with bare `[FORBIDDEN]`, not `[ERROR] [FORBIDDEN]` — a REQ-001 prefix violation on that specific path (the structured result correctly reports `status: ERROR`). |

Category span: §5.5 (S6), §5.6 (S25, S32, S29), §5.7 (S4) — three distinct categories, constraint satisfied. Pool weights and the category mapping are recorded in `adversarial-selection.json`; the mechanism reproduces the same selection from the documented seed.

## 8. Traceability — T29 re-run

**Structural result: FAIL on the literal criterion.** Appendix E contains 1329 unique REQs (no internal duplicates). The visible DECISIONS.md carries 151 per-REQ disposition rows, all in per-delta "REQ | Disposition | Evidence" tables; **1201 Appendix E REQs have no row in the supplied copy**, and no single item-(3) table covering every REQ exactly once exists in it. Additional observation: ~20 delta-table rows cite parent REQ IDs (e.g. `REQ-232`) that appear in Appendix E only as sub-REQs (`REQ-232a/b/...`) — a granularity mismatch, not a dangling reference. T29's criterion is therefore unmet *on the copy supplied for Phase 1*; whether the builder's full item (3) exists behind the redaction boundary is a Phase 2 question.

**Five sampled rows walked end to end** (deterministic sample, seed `hvn-verifier-2026-11-25-t29-sample-v1`, uniform without replacement over the visible bucket-C/E rows). Each walked: row present in a delta disposition table → REQ exists in Appendix E → REQ body exists in §5 → the row's evidence test-IDs resolve in Appendix F → the REQ's own `_Check:` citations resolve in Appendix F → live behavior mapped to my executed evidence where the contract is exercisable cold.

| Sampled REQ | Disposition (visible) | In App. E | Body in §5 | Evidence tests resolve | Live check (this verification) |
|---|---|---|---|---|---|
| REQ-309g | implemented, bucket C | ✓ | ✓ | ✓ | World-prominence contract — ruleset-free skipped per its own clause; parser surface verified under Player (G5 I1/I2). |
| REQ-403a | implemented, bucket C | ✓ | ✓ | ✓ | State-drift gating: `### State persistence` directive and `state_ledger` token observed in every GM briefing (G7). |
| REQ-326d | implemented, bucket C | ✓ | ✓ | ✓ | Scene-world coupling exercised live: scene `location` composes the room into the briefing; S32 chain fires on scene transition. |
| REQ-394a | implemented, bucket E | ✓ | ✓ | ✓ | Builder-side pending-update gate; not exercisable from a cold runtime — recorded as bucket-E (builder/verifier-side) per the coverage classification. |
| REQ-451 | implemented, bucket E | ✓ | ✓ | ✓ | Builder-side surface; not exercisable from a cold runtime — bucket-E as recorded. |

The REQ `_Check:` citations of all five resolve (REQ-309g→T738-family, REQ-403a→T469–T476 range, REQ-326d, REQ-394a, REQ-451 rows present in Appendix F).

---

## 9. Final verdict (Phase 1, blind)

**NOT VERIFIED** — on the blind evidence alone, with these reservations:

- Two verification workflows fail on my independently produced evidence: **G0b** (seven Appendix D conformance failures, led by the `listChanged` advertisements) and **G2** (cold-checkout golden-transcript reproduction failure with four root-caused divergences). Per §8, a G2 reproduction failure stops the line, and G0b requires every check to pass. **H8** adds a workflow-safety defect (unvalidated decision ids execute pending workflows), **G6** fails one criterion (revert erases the vendor Wisdom tier), and **T29/H2** fail structurally on the supplied copy.
- This determination is the Phase 1 (blind) reading, recorded before any comparison with the builder's withheld evidence. Items likely to become DISPUTED at comparison (G2/H12, G0b items, G6 revert) are flagged in §5; the operator's re-runs are binding on DISPUTED items, and REQ-277 assigns fixture-vs-implementation divergence to the maintainer.
- The report is review evidence, not a build artifact. Confidence scoring and the field-by-field comparison await Phase 2 and the hash-verified unredacted DECISIONS.md.

**Phase 1 is complete.** Recorded blind: per-workflow evidence entries with environment pins for G0a, G0b, G2–G8, the §6.6 S4 session, the five adversarial re-executions (selection mechanism, pool weights, seeds, category mapping), T29 with five walked rows, the waiver audit, and the H1–H18 results. Awaiting from the operator: the unredacted DECISIONS.md, whose SHA-256 must equal `be5d55e7329d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c` before Phase 2 comparison begins.
