# Holodeck taxonomy remediation — amended plan

**Done bar:** every finding SR-1 through SR-14 has a `Resolved` row in
`spec/audit/review-register.md`; a delta `spec-review` of §7.7 returns 8/8
dimensions at 5/5 with zero Critical, Major, or Minor findings; `npm run check`
and `HOLONOVEL_IMPL_STRICT=1 npm run validate` exit 0; `npm run build-order`
reports no drift; `docs/plans/2026-12-11-holodeck-taxonomy-amended/aar.md` ends
`LOOP PAUSED`; four commits land, one per increment.

**Scope:** specification text, its validator, and the generated artifacts those
two produce. No tool-surface change. The CalVer advances once, 2026.12.10 →
2026.12.11, because `build-order` always runs its version-bump step (step 5,
`scripts/build-order.ts:251-254`) and the increments add dated CHANGELOG
sections (REQ-107a). The version surfaces are listed in Files expected and land
in the increment 1 commit, which is the first increment to run `build-order`.
Two requirements (REQ-241a, REQ-334b) are rewritten to state persistence the
plan must first confirm against the server (Increment 3, step 3.0); if the
server does not carry a surface, the registry is corrected rather than the
requirement.

**Baseline:** HEAD `12019df2ca0a48924db8184451d2f071ebfb04f9` (2026-12-10 —
Increment retention). The working tree carries one pre-seeded change from the
dispatcher: `ROADMAP.md` gains the `Holodeck taxonomy remediation (P1)` section.
That section stays in place; it is retired only when the operator accepts the
card. The 14 findings come from the 2026-12-11 review of
`spec/04-runtime.md:247-691` and `spec/02-requirements.md:3880-3938`; every
finding's predicate was confirmed against the named file, not against a gate
message.

**Provenance:** this artifact amends the approved source plan at
`.holonovel-state/plans/2026-12-11-holodeck-taxonomy/plan.md` (sha256
`8c9c10e11430a55a5be79c57ea90f8fe8fdc1ebacc79f55531884d16fb1ae2c4`). The
previous card artifact passed plan review but execution stopped at
`npm run build-order`: the plan's Files expected omitted
`holonovel/content/torre-nosferatu.json`, which `check-starter-freshness`
requires once §7.7 moves DATA_FORMAT (REQ-566). This artifact also names the
version surfaces `build-order` rewrites and the ignored package spec copy
`holonovel/holonovel.md`. It repeats every replacement body and measured length
so it is reviewable under its own hash.

## Context

The §7.7 Holodeck taxonomy is the specification's statement of which Novel state
surfaces exist, which archetypes classify them, and which lifecycle operations
carry them. Today the same surface is described in four places — the property
table, the §7.7.0 class paragraphs, the §7.7.1a coupling rows, and the REQ
bodies — and those places disagree. The 2026-12-11 review recorded 14 findings
(SR-1 … SR-14): a REQ body with no grammatical subject, a class contract that
contradicts the checkpoint requirement, a social cast missing from the clone and
archive enumerations, a gate that promises group-level coverage it does not
perform, an unparsed example column naming surfaces that resolve to nothing, a
non-property NPC mind surface with a duplicate coupling row, a normative alias
map that exists only in code, an absolute inclusion clause contradicted by
checkpoints, TOC-invisible class contracts, an undefined term that collides with
the ECS sense of "archetype", lifecycle duties restated in prose, and a test
that asserts a property of spec prose instead of behaviour.

The approved remediation is four increments: repair the enabling requirement and
the five text defects; add the §7.7.0a surface registry and the REQ-370c
membership predicate; reconcile clone, checkpoint, archive, and export against
the registry; then wire the three checks and close the register. The previous
card artifact was refused at execution because its Files expected did not name
the starter artifact that `build-order` rewrites. This plan fixes that omission
and is otherwise the approved plan.

## What changes

For the reader of the specification, the taxonomy gains one classification table
(§7.7.0a) that states, once per surface, its kind, its archetypes, and its
lifecycle. The four operation requirements stop restating the lifecycle and
refer to that table. The coupling table's tokens resolve to the property table
or the registry, and no token depends on an in-code alias map. The archetype
example column names only surfaces that exist. The build gains three checks —
unresolved archetype examples, unresolved coupling tokens, unresolved registry
lifecycle — that redden on the next drift instead of a reviewer finding it
months later. The review register records a terminal disposition for each of the
14 findings, and a delta §7.7 review returns 8/8 at 5/5.

## Files expected

The artifacts below are every path this plan writes, regenerates, or commits.
The local increment record is a working paper; it is seeded and updated in
place and is not deleted.

Specification sources:

- `spec/04-runtime.md`
- `spec/02-requirements.md`
- `spec/appendices-reference.md`
- `spec/03-build.md`
- `spec/01a-constitution.md`

Assembled and generated spec surfaces:

- `holonovel.md`
- `spec/build-phase-map.md`
- `spec/audit/req-coverage.md`
- `spec/audit/evidence-linkage-baseline.json`
- `spec/audit/conformance-baseline.json`
- `holonovel/src/generated/contract-fingerprints.ts`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/holonovel.md`
- `holonovel/tool-definitions.json`
- `holonovel/DECISIONS.md`
- `README.md`

Version surfaces and fixture packages written by the increment 1 build-order:

- `package.json`
- `holonovel/package.json`
- `holonovel/package-lock.json`
- `holonovel/server.json`
- `holonovel/AGENTS.md`
- `holonovel/src/index.ts`
- `holonovel/testdata/rulesets/fixture/manifest.json`
- `holonovel/testdata/rulesets/tin-lanterns/manifest.json`
- `holonovel/testdata/rulesets/captain-proton/manifest.json`
- `holonovel/testdata/rulesets/court-intrigue/manifest.json`

Starter artifact restamped when DATA_FORMAT moves (REQ-566):

- `holonovel/content/torre-nosferatu.json`

Validator and self-tests:

- `scripts/validate.ts`
- `scripts/lib/req-checks.ts`
- `scripts/test-req-checks.ts`

Registers and release record:

- `spec/audit/review-register.md`
- `CHANGELOG.md`
- `ROADMAP.md`

Local increment record (seeded, updated, never deleted):

- `.holonovel-state/plans/2026-12-11-holodeck-taxonomy/tasks.md`
- `.holonovel-state/plans/2026-12-11-holodeck-taxonomy/aar.md`

This card's artifacts:

- `docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`
- `docs/plans/2026-12-11-holodeck-taxonomy-amended/tasks.md`
- `docs/plans/2026-12-11-holodeck-taxonomy-amended/evidence.json`
- `docs/plans/2026-12-11-holodeck-taxonomy-amended/aar.md`
- `docs/plans/2026-12-11-holodeck-taxonomy-amended/delta-review.md`

## Files excluded

- `holonovel/src/core/state.ts` and `holonovel/src/tools/**` — read-only. No
  runtime redesign. Increment 3 audits the clone, checkpoint, and archive
  handlers; a server defect stops the increment and re-plans.
- `holonovel/scripts/lib/holosuite-*.ts` — the version bump rewrites one literal
  on one line of `holonovel/src/index.ts` and does not shift a line, so no
  evidence anchor moves; `check-anchors` still runs as a cheap guard.
- `.holonovel-state/plans/2026-12-11-holodeck-taxonomy/plan.md` — the approved
  input stays byte-identical; this plan adds `tasks.md` and `aar.md` beside it.
- `holonovel/content/torre-nosferatu.source.json` — the starter build reads it
  and writes only the packaged artifact.

## Steps

Every step carries one verification command and the result it must print. A
command that prints a different value is a failed step, not a variant.
Blockquote markers (`>`) in this plan are quoting devices; insert the quoted
text into the specification without the leading `>` characters. Code spans in
the quoted text are part of the body.

### Phase 0 — Preflight and record seeding

#### Step 0.1 — Record the baseline
Record `HEAD`, the dirty path, and the gate baseline. Do not edit a tracked file
before step 1.1.

**Verify:** `git rev-parse HEAD && git status --short` — expected:
`12019df2ca0a48924db8184451d2f071ebfb04f9`, then ` M ROADMAP.md`, then
`?? docs/plans/2026-12-11-holodeck-taxonomy-amended/`.

#### Step 0.2 — Confirm the approved input
The approved source plan is the input, not a disposable copy; its hash is the
provenance this artifact cites.

**Verify:** `sha256sum .holonovel-state/plans/2026-12-11-holodeck-taxonomy/plan.md`
— expected: `8c9c10e11430a55a5be79c57ea90f8fe8fdc1ebacc79f55531884d16fb1ae2c4`.

#### Step 0.3 — Gauge the replacement bodies
Measure the six bodies with the same parser the validator uses. The numbers
below were measured against the exact strings in the changes; steps 2.4 and 3.4
measure the two new bodies after insertion with the same parser:

| REQ | Full body | Normative slice | Normative sentences |
|---|---|---|---|
| REQ-369a | 444 | 444 | 3 |
| REQ-370c | 590 | 490 | 3 |
| REQ-240a | 539 | 539 | 4 |
| REQ-241a | 735 | 735 | 5 |
| REQ-334b | 730 | 730 | 5 |
| REQ-096n | 306 | 193 | 1 |

The validator's limits are 800 characters and 8 sentences (Appendix M). Every
value is under both limits.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")); for (const id of ["REQ-369a","REQ-240a","REQ-241a","REQ-334b"]) { const b = r.get(id); console.log(id, b?.body.length, b?.sentences.length); }'`
— expected, before the edits: the current lengths are printed (REQ-369a is
409/2 today); after steps 1.1, 3.1, 3.2, and 3.3 the same command prints
`REQ-369a 444 3`, `REQ-240a 539 4`, `REQ-241a 735 5`, `REQ-334b 730 5`.

#### Step 0.4 — Measure the coupling corpus
The coupling table has 102 rows today and must have 102 after the NPC-mind fold
and the P50 split. The property table has 42 groups.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; const t = readFileSync("spec/04-runtime.md","utf8"); const s = t.slice(t.indexOf("##### 7.7.1a Active couplings"), t.indexOf("##### 7.7.1b Coupling curation")); const rows = s.split("\n").filter((l) => l.startsWith("|") && !l.includes("Property pair") && !/^\|[\s\-:|]+\|?$/.test(l)).length; const pStart = t.indexOf("**Novel properties.**"); const pEnd = t.indexOf("\nDangers and non-entity", pStart); const props = t.slice(pStart, pEnd).split("\n").filter((l) => l.startsWith("|") && !l.includes("Property") && !/^\|[\s\-:|]+\|?$/.test(l)).length; console.log("coupling", rows, "property", props);'`
— expected: `coupling 102 property 42`.

#### Step 0.5 — Seed the approved record's tasks and draft AAR
`check-loop-artifacts` reads both the local store and the tracked archive; the
approved local record currently lacks `tasks.md` and `aar.md`, and the full
`npm run check` inside `build-order` treats that as an error. Seed a task
pointer and a draft AAR that carries the required performance section and ends
`LOOP OPEN`; step 4.13 replaces the draft with the final report.

**Verify:** `npx tsx scripts/check-loop-artifacts.ts --lenient` — expected:
exit 0 with no `ERROR` line for `2026-12-11-holodeck-taxonomy` (the lenient run
warns about this card's AAR, which step 0.6 seeds).

#### Step 0.6 — Seed this card's draft AAR
The same full-check rule applies to this increment's own directory. Seed
`aar.md` with a `## Session performance` section, a planning-phase-intervention
line, and `LOOP OPEN`; step 4.13 rewrites it.

**Verify:** `npx tsx scripts/check-aar-performance.ts` — expected:
`aar performance: PASS (since 2026-11-29)`.

#### Step 0.7 — Confirm the plan's Files expected is complete
Before any implementation, run the derived-surface gate against this plan. It
must find every generated surface the steps touch.

**Verify:** `npm run check-plan-blast-radius -- --plan docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`
— expected: `plan blast radius: PASS (1 plan(s))`.

### Phase 1 — Increment 1: repairs (SR-1, SR-4, SR-10, SR-12, SR-14)

All five are text corrections with no dependency on the structural work. SR-1 is
a blocking defect in the taxonomy's enabling requirement. This increment also
carries the CalVer bump and the first derived-chain regeneration.

#### Step 1.1 — Restore REQ-369a's missing subject (SR-1)
Replace the REQ-369a body in `spec/02-requirements.md` with this exact text (444
characters, 3 sentences):

> Every Novel property group defined in §7.7 SHALL be assigned one or more
> archetypes — Temporal, Entity-bearing, Scene-anchored, Knowledge-carrying,
> Narrative-memory, Spatial, Relational, Decision, Guidance, Session, Ruleset
> Wisdom, or Mechanical — as defined in §7.7.0. Every cross-property coupling in
> §7.7.1 SHALL trace to one or more coupling pattern rules (P1–P61, §7.7.0). A
> coupling that does not trace to a pattern rule is a spec defect.

The `_Check:_` citation stays on REQ-369b per the Part-a/Part-b convention.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-369a"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `444 3`.

#### Step 1.2 — Align T420 with §7.7.1b (SR-4)
In `spec/appendices-reference.md`, replace T420's final coverage sentence:

- Current: `Assert every property group's archetypes are used by ≥1 coupling row (no orphaned archetype assignments).`
- New: `Assert every archetype in the twelve-archetype vocabulary is used by ≥1 coupling row; group-level orphans are permitted because §7.7.1b declares the table curated.`

§7.7.1b says a group with zero coupling rows is not a defect, and
`scripts/validate.ts:1241-1243` says the same.

**Verify:** `grep -c "group-level orphans are permitted because §7.7.1b declares the table curated" spec/appendices-reference.md`
— expected: `1` (the command exits 0 because the count is positive).

#### Step 1.3 — Remove T421's prose assertion (SR-14)
In the T421 row, delete the sentence
`Assert §7.7.1b no longer uses a completeness register — replaced by derivation contract.`
T421 must assert behaviour, not the state of spec prose.

**Verify:** `grep -c "no longer uses a completeness register" spec/appendices-reference.md || true`
— expected: `0` (the `|| true` keeps the expected-zero result from failing the
step on grep's exit 1).

#### Step 1.4 — Replace the archetype example column (SR-5, SR-10)
In `spec/04-runtime.md`, replace the whole third column of the archetype table
(currently lines 418–431), not only the drifted names. Use these cells exactly;
the backticks below delimit the plan table and are not part of the spec cell:

| Archetype | Example property groups |
|---|---|
| Temporal | `Countdown, Clock, Pacing Signal, Agent Tasks` |
| Entity-bearing | `NPC, Faction, Player character (Roster)` |
| Scene-anchored | `Scene, Adventure Scene Waypoint, Story Beats` |
| Knowledge-carrying | `Lore, Secret, Campaign Memory, Background, Evidence, Belief State, Knowledge Corpus` |
| Narrative-memory | `Story Journal, Event Log, Transition Ledger, Perception Ledger, Subjective Memory` |
| Spatial | `World, Causal State` |
| Relational | `Relationship` |
| Decision | `Vow, Pending Workflow` |
| Guidance | `Server Notes` |
| Session | `GM Context, Notes, Badge state, Voice Feedback, Narrative Directive, Player Signal` |
| Ruleset Wisdom | `Synthesis` |
| Mechanical | `Mechanics` |

`Player character (Roster)`, `Badge state`, and `Player Signal` are registry
rows (Increment 2); every other name is a §7.7 property-table row. `Faction
clock`, `World clock`, `Knowledge state`, `Session recap`, `Choices`,
`Anti-slop`, `Narrative tone`, and `Player signals` are removed.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; const t = readFileSync("spec/04-runtime.md","utf8"); const start = t.indexOf("| Archetype | Definition | Example property groups |"); const end = t.indexOf("\n\n", start); const s = t.slice(start, end); console.log(s.split("\n").filter((l) => /Faction clock|World clock|Knowledge state|Session recap|Anti-slop|Narrative tone|Player signals/.test(l)).length);'`
— expected: `0` (the table block, not the whole file; the coupling rows still
use "Faction clocks" as prose and are not in scope).

#### Step 1.5 — Define *Holodeck archetype* (SR-12)
Add this row to the two-column terminology table in `spec/01a-constitution.md`:

> | Holodeck archetype | A behavioral class of state surface (§7.7.0) that determines which cross-property interactions the surface participates in; twelve are defined. Not the data-oriented-design sense of the word (a unique combination of component types). |

**Verify:** `grep -c "A behavioral class of state surface (§7.7.0) that determines which cross-property interactions the surface participates in; twelve are defined." spec/01a-constitution.md`
— expected: `1`.

#### Step 1.6 — Add the increment 1 CHANGELOG section
Prepend `## 2026-12-11 — Holodeck taxonomy repairs (SR-1, SR-4, SR-10, SR-12, SR-14)`
with bullets naming the five repairs and the CalVer advance. `version-bump`
targets the latest dated heading, so this section is what advances the CalVer.

**Verify:** `grep -n "^## 2026-12-11 — Holodeck taxonomy repairs" CHANGELOG.md`
— expected: one matching line before the `2026-12-10` heading.

#### Step 1.7 — Assemble the spec
`npm run assemble` rewrites `holonovel.md` and `spec/build-phase-map.md`.

**Verify:** `npm run assemble` — expected: exit 0 and `Assembled holonovel.md`
(or the assembler's equivalent success line).

#### Step 1.8 — Regenerate the contract fingerprints
A §7.7 edit moves DATA_FORMAT, so the committed fingerprint file is stale until
this runs. It prints the new `data_format` prefix.

**Verify:** `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
— expected: exit 0 and a 64-character hex `data_format`.

#### Step 1.9 — Regenerate the G7 attestation
The attestation is bound to the spec hash and goes stale on every spec edit.

**Verify:** `npx tsx holonovel/scripts/generate-g7-attestation.ts` — expected:
exit 0 and the script's `wrote holonovel/src/generated/g7-attestation.ts` line.

#### Step 1.10 — Restamp the starter Novel
The starter artifact embeds DATA_FORMAT (REQ-566). `check-starter-freshness` is
a fast gate, so a skipped rebuild reddens `check:fast` in this increment.

**Verify:** `npm --prefix holonovel run build:starter-novel` — expected: exit 0
and the `wrote holonovel/content/torre-nosferatu.json` line.

#### Step 1.11 — Advance the version surfaces
`build-order` runs the full check, the version bump, the marker refresh, and the
version check. It advances the CalVer to 2026.12.11 and re-emits the four
fixture packages.

**Verify:** `npm run build-order` — expected: exit 0 and `All version references
bumped to 2026.12.11.`

#### Step 1.12 — Confirm the post-bump fast gate
This is the first green gate on the post-bump tree; the derived chain is already
current, so it is a pure confirmation.

**Verify:** `npm run check:fast` — expected: the trailing `check:fast: PASS`.
Capture the un-piped exit code; a piped `tail` discards it.

#### Step 1.13 — Confirm the requirement index
The new CHANGELOG section and the REQ edits must not drift the §9(3) index.

**Verify:** `npm run check-req-index -- --check` — expected: exit 0, no drift.

#### Step 1.14 — Commit increment 1
Stage the increment with `git add -A` and commit it as one commit with the dated
subject. `ROADMAP.md` is pre-seeded by the dispatcher; it rides along unchanged.

**Verify:** `git log --oneline -1` — expected: `2026-12-11 — Holodeck taxonomy
repairs (SR-1, SR-4, SR-10, SR-12, SR-14)`.

### Phase 2 — Increment 2: one classification table (SR-5, SR-6, SR-7, SR-11)

The registry is the artifact the later increments and the new checks depend on.
`ALIASES` stays live in this increment; the rows adopt the new names only in
Increment 4, when the resolver is swapped.

#### Step 2.1 — Add §7.7.0a
In `spec/04-runtime.md`, insert the heading and table immediately before
`#### 7.7.1 Cross-property coupling` (after the P61 row), so the archetype table
and P1–P61 stay direct children of §7.7.0. Markdown has no closing marker;
placing the `#####` earlier would absorb them.

Add this sentence after the 12-archetype paragraph in §7.7.0:

> Surfaces outside the property table, and property groups whose lifecycle
> departs from the default, are classified in §7.7.0a.

Insert this block:

> A coupling row names story state or one of the surfaces below. The property
> table above classifies story state; this registry classifies every surface a
> coupling row may name that is not a property group, and every property group
> whose lifecycle departs from the uniform default. A coupling-row token that
> resolves to neither table is a spec defect. The four rows marked
> `property-group exception` repeat their archetype from the property table on
> purpose: they exist to carry a lifecycle that differs from the default.

Insert this heading at the `#####` level (five hashes, then the title):

```text
##### 7.7.0a Surface registry
```

| Surface | Kind | Archetypes | Lifecycle |
|---|---|---|---|
| Content sources (ruleset, supplementary ruleset, adventure module) | content source | `[content source]` | none |
| Subjective Memory | property-group exception | Narrative-memory | clone, archive, export |
| World | property-group exception | Spatial | clone, archive, export |
| GM Context | property-group exception | Session | clone, archive, export |
| Pending Workflow | property-group exception | Decision | clone, archive, export |
| Combat state | sub-surface of entity | Entity-bearing | clone, archive, export |
| NPC Mind | sub-surface of NPC | Entity-bearing | clone, archive, export |
| Vehicle | sub-surface of World | Spatial | clone, archive, export |
| Undo/redo stacks | tool state | Session | clone, archive |
| Badge state | Novel state | Session | clone, archive, export |
| Host base capabilities | state surface | — | clone, archive, export |
| Character identity | state surface, two tiers | — | clone, checkpoint, archive, export |
| Social cast | state surface | — | clone, archive, export |
| Player character (Roster) | roster reference | Entity-bearing | reference |
| Pacing Window | config | Temporal | none |
| NPC Autonomy | config | Entity-bearing | none |
| Constraint Overrides | artifact component | Decision | none |
| Player Signal | tool action | Session | none |
| run_command (action: suggest) | tool action | Ruleset Wisdom | none |
| run_command (action: resolve) | tool action | Decision | none |
| Semantic index | derived | — | rebuilt |
| Knowledge graph | derived | — | rebuilt |
| Briefing consistency | derived | — | rebuilt |

**Verify:** `grep -n "7.7.0a Surface registry" spec/04-runtime.md` — expected:
one `#####` line whose number is smaller than the `#### 7.7.1` line number.

#### Step 2.2 — Move the nine class paragraphs under the table
Keep their substance and delete only their lifecycle sentences:
- Delete `Base-capability state is Novel-tier state on the same footing as
  property groups: copy, snapshot, archive, and interchange operations (REQ-240,
  REQ-241, REQ-334, REQ-096) SHALL include it wherever they include
  property-group state.` (the self-containment sentence stays).
- Delete the identical "same footing" sentence in the NPC-mind, social-cast,
  subjective-memory, and character-identity paragraphs.
- Keep, unchanged: the content-source `[none]` rule, the base-capability
  enumeration, the NPC-mind field list, the social-cast fields and mutation
  tool, the subjective-memory checkpoint rationale, and the character-identity
  facet catalogue and renderer order.
- The registry is now a real heading, so the TOC and the section index carry it
  (SR-11).

**Verify:** `grep -c "same footing as property groups" spec/04-runtime.md || true`
— expected: `0`.

#### Step 2.3 — Fold the duplicate NPC-mind coupling (SR-7)
In §7.7.1a, delete the row `NPC Mind → World in Motion | P30 | …`. Extend the
`NPC → World in Motion | P30` row with
`; when TTRPG_NPC_MIND=on and the NPC carries a populated mind.directive, the suggestion also offers an auto-apply option`
and change its REQ cell to `REQ-339, REQ-233a, REQ-339d, REQ-075f` (rehoming the
deleted row's citations). Keep `Narrative Directive → NPC Mind | P45`, which now
resolves through the registry.

**Verify:** `grep -c "NPC Mind → World in Motion" spec/04-runtime.md || true` —
expected: `0`.

#### Step 2.4 — Add the membership predicate (SR-6, SR-7)
Add `REQ-370c — Coupling derivation (Part c)` to `spec/02-requirements.md`
immediately after REQ-370b. Body (590 characters full, 490/3 normative):

> A state surface is a Novel property group when it is story content whose
> mutations can affect another property group and which mutates through its own
> tool actions; otherwise it is a registry surface in §7.7.0a. A surface that
> gains cross-property effects SHALL be promoted to the property table or
> declared a sub-surface of the group it depends on. A persisted surface SHALL
> appear in the property table, in §7.7.0a, or in both when its lifecycle
> departs from its property group's default. *Acceptance criterion:* a surface
> present in neither table fails `npm run validate`. _Check:_ T420.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-370c"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `490 3` (the normative slice; the full body is 590).

#### Step 2.5a — Register REQ-370c in the manifest and index
Add `REQ-370c` to the Appendix E index and regenerate the `DECISIONS.md` §9(3)
requirement index. `REQ-370c` collapses to base `REQ-370` in the coverage audit,
so no new base row appears and `INTENDED_GAP_REQS` is untouched.

**Verify:** `npm run check-req-index -- --write` — expected: exit 0.

#### Step 2.5b — Confirm the index has no drift
**Verify:** `npm run check-req-index -- --check` — expected: exit 0 and no
drift line.

#### Step 2.6 — Add the Pattern Buffer traceability row
Add the row text `| REQ-370c | — (validated by npm run validate) | Coupling derivation membership predicate |`
(without the surrounding backticks) to the REQ Pattern Buffer coverage map in
`spec/03-build.md`, immediately after the `REQ-370` row. This is a
traceability row, not a runtime behavior claim;
`scripts/lib/subworkflow.ts` parses the §6.6 table, and the dash form is the
same form REQ-370 already uses.

**Verify:** `grep -c "^| REQ-370c | — (validated by npm run validate) | Coupling derivation membership predicate |$" spec/03-build.md`
— expected: `1`.

#### Step 2.7 — Assemble
**Verify:** `npm run assemble` — expected: exit 0.

#### Step 2.8 — Regenerate contract fingerprints
**Verify:** `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
— expected: exit 0 and a 64-character hex value (it changes again because §7.7
moved).

#### Step 2.9 — Regenerate the G7 attestation
**Verify:** `npx tsx holonovel/scripts/generate-g7-attestation.ts` — expected:
exit 0.

#### Step 2.10 — Restamp the starter Novel
**Verify:** `npm --prefix holonovel run build:starter-novel` — expected: exit 0.

#### Step 2.11 — Run the build order
The version is already 2026.12.11, so step 5 is a no-op; the full check still
runs because the spec changed.

**Verify:** `npm run build-order` — expected: exit 0 and `All version references
bumped to 2026.12.11.` (already current).

#### Step 2.12 — Confirm the fast gate
**Verify:** `npm run check:fast` — expected: `check:fast: PASS`. `ALIASES` is
untouched, so every existing coupling token still resolves; the new registry
rows are not yet referenced by any coupling token.

#### Step 2.13 — Guard the evidence anchors
**Verify:** `npm run check-anchors` — expected: exit 0, no-op.

#### Step 2.13a — Add the increment 2 CHANGELOG section
Prepend `## 2026-12-11 — §7.7.0a surface registry and membership predicate
(SR-5…SR-7, SR-11)` above the increment 1 section. The CalVer does not move
again; the dated heading repeats the same day.

**Verify:** `grep -n "^## 2026-12-11 — §7.7.0a surface registry" CHANGELOG.md`
— expected: one matching line above the increment 1 heading.

#### Step 2.14 — Commit increment 2
**Verify:** `git log --oneline -1` — expected: `2026-12-11 — §7.7.0a surface
registry and membership predicate (SR-5…SR-7, SR-11)`.

### Phase 3 — Increment 3: reconcile lifecycle (SR-2, SR-3, SR-9, SR-13)

The registry now declares each surface's lifecycle once; the operation
requirements consume that declaration.

#### Step 3.0 — Audit the persistence handlers (assumption check)
Read the clone, checkpoint, and archive handlers in `holonovel/src/index.ts` and
the state model in `holonovel/src/core/state.ts`. For each registry row whose
Lifecycle cell names clone, checkpoint, or archive, confirm the server carries
it. A surface the server does not carry is corrected in the registry cell and
recorded in the review register; a surface the server carries but the registry
omits is added. No requirement is rewritten to assert behaviour the audit does
not confirm. A server defect stops the increment and re-plans (server work is
out of scope).

**Verify:** `grep -nE 'case "(clone|checkpoint_set|checkpoint_restore|archive)":' holonovel/src/index.ts`
— expected: four matching lines (archive, clone, checkpoint_set,
checkpoint_restore), one per audited handler.

#### Step 3.1 — REQ-240a references the registry (SR-3, SR-13)
Body (539 characters, 4 sentences):

> The server SHALL provide a `manage_archive (action: clone, source_slug, new_name, trim_audit_sessions?)` tool (callable with the Editor badge or Game Master badge). The tool creates an independent copy of the source Novel as a new Novel in the Novel store. Every §7.7 property group, and every §7.7.0a surface whose Lifecycle column includes clone, SHALL be copied, together with the audit log, undo snapshots, checkpoints (if present, REQ-241), and metadata. Roster references are preserved — cloned entities point to the same roster IDs.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-240a"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `539 4`.

#### Step 3.2 — REQ-241a references the registry (SR-2, SR-9, SR-13)
Body (735 characters, 5 sentences) — property groups the registry excludes are
removed from the checkpoint, and metadata stays outside:

> `manage_archive (action: checkpoint_set, label)` saves a named snapshot. The snapshot includes every §7.7 property group and every §7.7.0a surface whose Lifecycle column includes checkpoint, except the property groups the registry excludes. Metadata remains outside the snapshot. `manage_archive (action: checkpoint_list)` returns labels, timestamps, capture ordinals, and state hashes. The `manage_archive (action: checkpoint_restore, label)` reverts the Novel to the checkpoint state — emits a `[NEED_INPUT]` decision with `yes` and `cancel` (`yes` restores the snapshot and records a `[checkpoint-restored]` audit entry; `cancel` leaves state unchanged). The `manage_archive (action: checkpoint_remove, label)` removes a checkpoint.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-241a"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `735 5`.

#### Step 3.3 — REQ-334b references the registry (SR-3, SR-13)
Body (730 characters, 5 sentences) — the path sentence is kept, the enumeration
is replaced, and metadata is preserved:

> Archive is distinct from trash (REQ-117): archived Novels are long-term reference files, never auto-deleted. `manage_novel (action: list)` SHALL accept an optional `filter` parameter with values `active` (default, excludes archived and trashed), `archived` (archived-only), or `all`. The `manage_archive (action: unarchive, slug)` tool SHALL restore an archived Novel to active status at `<DATA_DIR>/novels/<slug>.json` with full state preserved. The restore covers every §7.7 property group, and every §7.7.0a surface whose Lifecycle column includes archive, together with metadata. Player badge returns `[FORBIDDEN]`. Archived Novels SHALL surface in `spec_health` under an `archived_novels` key with slug and archive timestamp.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-334b"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `730 5`.

#### Step 3.4 — Give `export` a consumer (SR-2, partial coverage)
Add `REQ-096n — Novel interchange (Part n)` to `spec/02-requirements.md` after
REQ-096m. Body (306 characters full, 193/1 normative) — the player-scope
sentence is dropped because REQ-096k already specifies it:

> `manage_archive (action: export, format: json, scope: full)` SHALL carry every §7.7 property group and every §7.7.0a surface whose Lifecycle column includes export, together with the audit log. *Acceptance criterion:* a full export matches the Appendix Q schema and round-trips without loss. _Check:_ T100.

**Verify:** `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-096n"); console.log(r?.body.length, r?.sentences.length);'`
— expected: `193 1` (the normative slice; the full body is 306).

#### Step 3.5a — Register REQ-096n
Add `REQ-096n` to the Appendix E index and regenerate the `DECISIONS.md` §9(3)
index. `REQ-096n` collapses to base `REQ-096`, which is already cited in server
source, so no new base row appears and `INTENDED_GAP_REQS` is untouched. T100
exercises the full export round-trip; sharing with REQ-096 is expected.

**Verify:** `npm run check-req-index -- --write` — expected: exit 0.

#### Step 3.5b — Confirm the index has no drift
**Verify:** `npm run check-req-index -- --check` — expected: exit 0 and no
drift line.

#### Step 3.6 — Remove the restated lifecycle sentences (SR-13)
In `spec/04-runtime.md` §7.7.0a notes, make two exact replacements:
1. **Character identity:** replace `preserved with roster baselines and with the
   Novel for clone, checkpoint, and archive (REQ-240a, REQ-241a, REQ-334b)` with
   `preserved with roster baselines and with the Novel wherever the registry's
   Lifecycle column includes the operation`.
2. **Subjective memory:** replace the whole note
   `Checkpoint snapshots exclude the store so a restore cannot remove a record appended after capture (REQ-627); a consolidation fold in the compression ladder travels with clone, checkpoint, and archive and is preserved across undo and restore.`
   with
   `Checkpoint snapshots exclude the store because a restore must not remove a record appended after capture (REQ-627); the compression ladder's consolidation fold travels with the Novel and survives undo and restore.`

The consolidation fact is kept; the operation list is not. The identity
catalogue and the `[none]` rule stay.

**Verify:** `grep -c "preserved with roster baselines and with the Novel for clone" spec/04-runtime.md || true`
— expected: `0`.

#### Step 3.7 — Regenerate the coverage register
The rewritten REQs may move a coverage bucket.

**Verify:** `npm run validate -- --write-register` — expected: exit 0 and the
register rewritten. Record the diff for REQ-240/241/334/096 in the AAR.

#### Step 3.8 — Assemble
**Verify:** `npm run assemble` — expected: exit 0.

#### Step 3.9 — Regenerate contract fingerprints
**Verify:** `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
— expected: exit 0 and a 64-character hex value.

#### Step 3.10 — Regenerate the G7 attestation
**Verify:** `npx tsx holonovel/scripts/generate-g7-attestation.ts` — expected:
exit 0.

#### Step 3.11 — Restamp the starter Novel
If DATA_FORMAT did not move, this is an idempotent identical-bytes write. Run it
unconditionally so the increment never depends on guessing which sections
changed.

**Verify:** `npm --prefix holonovel run build:starter-novel` — expected: exit 0.

#### Step 3.12 — Run the build order
**Verify:** `npm run build-order` — expected: exit 0 and the current CalVer.

#### Step 3.13 — Confirm the fast gate
**Verify:** `npm run check:fast` — expected: `check:fast: PASS`.

#### Step 3.14 — Confirm the registry references
**Verify:** `grep -c "§7.7.0a surface whose Lifecycle column includes" spec/02-requirements.md`
— expected: `4` (clone, checkpoint, archive, export).

#### Step 3.14a — Add the increment 3 CHANGELOG section
Prepend `## 2026-12-11 — lifecycle reconciliation for clone, checkpoint,
archive, export (SR-2, SR-3, SR-9, SR-13)` above the increment 2 section.

**Verify:** `grep -n "^## 2026-12-11 — lifecycle reconciliation" CHANGELOG.md`
— expected: one matching line above the increment 2 heading.

#### Step 3.15 — Commit increment 3
**Verify:** `git log --oneline -1` — expected: `2026-12-11 — lifecycle
reconciliation for clone, checkpoint, archive, export (SR-2, SR-3, SR-9,
SR-13)`.

### Phase 4 — Increment 4: gates, tests, and closure (SR-5, SR-8 enforcement)

#### Step 4.0 — Corpus dry run (before wiring)
Write the three predicates as report-only functions and run them over the
current tree. Expected findings: zero. Classify any finding as a true defect or
a benign over-capture; a check whose false positives outnumber true findings
stays report-only and is recorded as a deferred decision.

**Verify:** `npm run validate` — expected: exit 0, and the dry-run output shows
zero findings for the three new predicates.

#### Step 4.1 — Red fixtures first
**Derived-chain red test.** Add the fixtures as data tables in
`scripts/test-req-checks.ts` (input strings and expected issue substrings) and
add the three predicates to `scripts/lib/req-checks.ts` as exported stubs that
return a sentinel `not implemented` issue, so the file compiles. The sentinel
failures are the expected red; T816 fails both of its fixtures.

1. An example cell naming `Faction clock` — T814 fails.
2. A coupling row whose token is `Surface` — T815 fails.
3. A registry row for `Combat state` with lifecycle `clone`, and a requirements
   text without `Lifecycle column includes clone` — T816 fails.
4. A registry row for `Social cast` with lifecycle `archive`, and a requirements
   text without `Lifecycle column includes archive` — T816 fails independently.

Fixtures 3 and 4 are the derived-chain red test: they use different surfaces and
different operation tokens, so a predicate keyed on the surface name or on one
operation makes one of them pass. The check must fail both before the real body
lands. A validity window is not used by this plan.

**Verify:** `npm run test:validators` — expected: four `FAIL` lines — T814,
T815, and two T816 cases (`Combat state`/`clone` and `Social cast`/`archive`) —
and the rest `PASS`.

#### Step 4.2 — Implement the predicates
In `scripts/lib/req-checks.ts`, replace each stub with its body:
- `unresolvedArchetypeExamples(...)` — T814. The example column is unparsed
  today (`scripts/validate.ts:1054-1266` reads the property, coupling, and
  pattern tables only), so this is a new check, not a duplicate.
- `unresolvedCouplingTokens(...)` — T815. Extends the existing resolution at
  `scripts/validate.ts:1222-1227`; the change is the resolution source
  (registry instead of `ALIASES`), not a second check. Rows whose property-pair
  column carries `[non-property]` are skipped, inheriting the §7.7.1b exemption.
- `unresolvedRegistryLifecycle(...)` — T816. It asserts (i) every lifecycle
  token is in the stated vocabulary, (ii) every row carries at least one token,
  (iii) each of the four operation requirements contains the literal reference
  `§7.7.0a surface whose Lifecycle column includes <op>`, and (iv) no operation
  token in the table lacks its requirement reference. It is a reference-coverage
  check, not a name-coverage check.
- `parseSurfaceRegistry(text)` — returns a `Map` from surface name to
  `{ kind, archetypes, lifecycle[] }` parsed from the §7.7.0a table. It is the
  resolver's new data source.

Lifecycle vocabulary: `clone`, `checkpoint`, `archive`, `export`, `reference`,
`none`, `rebuilt`. Every row carries at least one token. `reference` means the
Novel holds an identifier, not a copy; `none` means the surface is not carried;
`rebuilt` means the surface is derived anew and never persisted. Rows carrying
`clone`, `checkpoint`, `archive`, or `export` are the only rows T816 maps onto
the four operation requirements.

**Verify:** `npm run test:validators` — expected: exit 0, all `PASS`, including
the positive fixtures for a registry row whose literal is present.

#### Step 4.3a — Install the resolver, keep `ALIASES` as fallback
Rewrite `resolveArchetypes` (`scripts/validate.ts:1117-1123`) to consult
`parseSurfaceRegistry` after the property table; when neither table matches,
fall back to `ALIASES`, and when that misses return null. The null path keeps
its existing message and exit behaviour (`ERROR: Coupling row … has an
unresolvable property token`, `:1225`), so no builder can "fix" it into a silent
pass. Both call sites (`:1222`, `:1248`) now see registry surfaces.

**Verify:** `npm run check:fast` — expected: `check:fast: PASS`.

#### Step 4.3b — Rename tokens and reword the rule
In §7.7.1a rename the three coupling tokens:
- `Combat ↔ NPC` → `Combat state ↔ NPC`;
- `Entity ↔ NPC` → `Player character (Roster) ↔ NPC`;
- `Pending Workflow → Undo/Redo/Badge` → `Pending Workflow → Undo/redo stacks`
  plus `Pending Workflow → Badge state` (two rows, same P50 and REQs).

Reword §7.7.1b to "or to a surface the §7.7.0a registry declares", reword the
T420/T421 rows to name the registry instead of the alias map, and rewrite the
Appendix M line at `spec/appendices-reference.md:2861` to "declared a registry
surface in §7.7.0a with kind, archetypes, and lifecycle (REQ-370c)".

**Verify:** `grep -cE "Combat state ↔ NPC|Player character \(Roster\) ↔ NPC|Pending Workflow → Undo/redo stacks" spec/04-runtime.md`
— expected: `3`.

#### Step 4.3c — Delete the alias map and wire the checks
Delete `ALIASES` (`scripts/validate.ts:1059-1073`); remove the `ALIASES`
fallback arm added in 4.3a; replace the `:1197` argument to
`unresolvedPatternRuleTokens` with a `Record<string, string[]>` derived from the
parsed registry:
`Object.fromEntries([...registry].map(([s, r]) => [s, r.archetypes]))`.
Wire the three predicates into `checkCouplingCompleteness`; add T814–T816 rows
to `spec/appendices-reference.md`; add the `_Check:_` citations (REQ-369b gains
T814, REQ-370a gains T815, REQ-370c's T420 becomes `T420, T816`). Each
self-test name carries its T-ID prefix so `gatherExercisedIds` records it.

**Verify:** `npm run test:validators` — expected: exit 0, every fixture `PASS`,
and the T814–T816 names appear in the output.

#### Step 4.3d — Confirm the wired check against the tree
**Verify:** `npm run check:fast` — expected: `check:fast: PASS`.

#### Step 4.4 — Record the dispositions (SR-1 … SR-14)
Add a dated section under `## Resolved` in `spec/audit/review-register.md` with
one `Resolved` row per finding, each citing its predicate and the change that
closed it. Use the resolution table below; the predicate column is the
`file:line` condition the finding rests on.

| ID | Predicate | Closed by |
|---|---|---|
| SR-1 | `spec/02-requirements.md:3882` body starts `(§7.7) SHALL be assigned` with no subject | Step 1.1 |
| SR-2 | `spec/04-runtime.md:361-374` "same footing as property groups" contradicts REQ-241a's checkpoint exclusions | Steps 2.2, 3.2 |
| SR-3 | `spec/04-runtime.md:568-582` clone/archive enumerations omit the social cast | Steps 3.1, 3.3 |
| SR-4 | `spec/appendices-reference.md:1908` T420 promises group-level coverage §7.7.1b does not require | Step 1.2 |
| SR-5 | `spec/04-runtime.md:418-431` example cells name surfaces that resolve to nothing and are unparsed by `scripts/validate.ts:1054-1266` | Steps 1.4, 4.2 |
| SR-6 | `spec/04-runtime.md:361` conflates registry membership with persistence | Steps 2.1, 2.4, 3.2 |
| SR-7 | `spec/04-runtime.md:576` NPC Mind row duplicates NPC → World in Motion P30 | Steps 2.1, 2.3 |
| SR-8 | `scripts/validate.ts:1059-1073` alias map is normative in code only | Steps 4.3b, 4.3c |
| SR-9 | `spec/04-runtime.md:367-374` blanket inclusion clause is contradicted by checkpoints | Steps 2.2, 3.2 |
| SR-10 | `spec/04-runtime.md:418-431` example-column naming drift (plural, case) | Step 1.4 |
| SR-11 | `spec/04-runtime.md:361-374` class contracts are TOC-invisible run-in paragraphs | Step 2.1 |
| SR-12 | `spec/01a-constitution.md` terminology table has no *Holodeck archetype* entry | Step 1.5 |
| SR-13 | `spec/04-runtime.md:361-374` lifecycle duties restated in prose and REQs | Steps 2.2, 3.1–3.6 |
| SR-14 | `spec/appendices-reference.md:1909` T421 asserts a property of spec prose | Step 1.3 |

**Verify:** `npm run check-registers` — expected: exit 0, no finding without a
terminal disposition.

#### Step 4.5 — Assemble the final tree
**Verify:** `npm run assemble` — expected: exit 0.

#### Step 4.6 — Run the full gate
**Verify:** `npm run check` — expected: exit 0 and the trailing summary line
with zero errors.

#### Step 4.7 — Run the strict implementation audit
The local `check` does not export `HOLONOVEL_IMPL_STRICT`, so this is a separate
command.

**Verify:** `HOLONOVEL_IMPL_STRICT=1 npm run validate` — expected: exit 0.

#### Step 4.8 — Run the build order
**Verify:** `npm run build-order` — expected: exit 0, no fingerprint or
propagation drift, and `All version references bumped to 2026.12.11.`

#### Step 4.9a — Refresh the requirement index
**Verify:** `npm run check-req-index -- --write` — expected: exit 0.

#### Step 4.9b — Confirm the index has no drift
**Verify:** `npm run check-req-index -- --check` — expected: exit 0.

#### Step 4.10 — Refresh the `@spec:` markers
**Verify:** `npm run refresh-properties` — expected: exit 0.

#### Step 4.11 — Regenerate the coverage register
**Verify:** `npm run validate -- --write-register` — expected: exit 0.

#### Step 4.12 — Run the delta §7.7 review
Run the `spec-review` skill on `spec/04-runtime.md` §7.7 (the delta against the
baseline at `12019df`). Record the verdict verbatim in
`docs/plans/2026-12-11-holodeck-taxonomy-amended/delta-review.md` and quote its
eight dimension scores in `aar.md`. The review verdict is the artifact;
`check:fast` is only the mechanical gate beside it. The bar is 8/8 at 5/5 with
zero Critical, Major, or Minor findings; Info-level findings are permitted and
listed in the AAR.

**Verify:** `grep -c "5/5" docs/plans/2026-12-11-holodeck-taxonomy-amended/delta-review.md`
— expected: `8` (one per dimension).

#### Step 4.13 — Write the final AAR
Write `docs/plans/2026-12-11-holodeck-taxonomy-amended/aar.md` with the
`## Session performance` section, the planning-phase-intervention line, the
four commit subjects, the eight review scores, and the terminal `LOOP PAUSED`.
Include the `## Changelog entry` block with the title
`taxonomy gate hardening and closure (T814–T816)` so the close's rendered
heading matches step 4.15. Replace the draft `aar.md` in the approved record
with the same report so both stores satisfy the gate.

**Verify:** `npx tsx scripts/check-aar-performance.ts` — expected:
`aar performance: PASS (since 2026-11-29)`.

#### Step 4.14 — Confirm the loop-artifact contract
**Verify:** `npx tsx scripts/check-loop-artifacts.ts` — expected: exit 0, no
`ERROR` line.

#### Step 4.15 — Update the CHANGELOG heading
Ensure the top `CHANGELOG.md` heading is a dated `2026-12-11` section for
increment 4 and that its title matches the AAR block. `session:close` derives
the commit subject from this heading.

**Verify:** `head -3 CHANGELOG.md` — expected: the first non-blank line is
`## 2026-12-11 — …`.

#### Step 4.16 — Refresh the ignored package spec copy
`spec-propagate` mirrors `holonovel.md` into `holonovel/holonovel.md`; the
copy is ignored but a reverted edit must not leave it stale.

**Verify:** `npm run spec-propagate` — expected: exit 0 and
`Spec propagated to server.`

#### Step 4.17 — Confirm the plan blast radius
**Verify:** `npm run check-plan-blast-radius -- --plan docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`
— expected: `plan blast radius: PASS (1 plan(s))`.

#### Step 4.18 — Close the increment
Run `npm run session:close -- --increment 2026-12-11-holodeck-taxonomy-amended`
and commit the fourth increment. The close refuses an AAR that ends `LOOP OPEN`;
step 4.13 has already made it `LOOP PAUSED`.

**Verify:** `git log --oneline -4` — expected: four `2026-12-11 — …` commits,
newest first, including `2026-12-11 — taxonomy gate hardening and closure
(T814–T816)`.

#### Step 4.19 — Confirm the final fast gate
**Verify:** `npm run check:fast` — expected: `check:fast: PASS`.

## Derived-chain red test

This plan has one derived chain (registry surface → lifecycle token → operation
requirement) and one artifact chain (spec edit → assembled spec → contract
fingerprints → G7 attestation → starter restamp). Before implementation, step
4.1 must show the lifecycle predicate red on two different objects:

- Fixture 3: surface `Combat state`, operation `clone`.
- Fixture 4: surface `Social cast`, operation `archive`.

Both must fail independently. A predicate keyed on the surface name, on a single
operation token, or on one requirement literal makes one fixture pass; that is
the red the test exists to catch. The artifact chain has no validity window; its
freshness is enforced by `check-fingerprint-sync`, `check-g7-attestation`, and
`check-starter-freshness`, all in `check:fast`.

## Done-bar

- SR-1 … SR-14: one `Resolved` row each in `spec/audit/review-register.md`,
  each citing its predicate.
- Delta review of §7.7: 8/8 dimensions at 5/5; zero Critical/Major/Minor; Info
  items listed in the AAR.
- `npm run check` and `HOLONOVEL_IMPL_STRICT=1 npm run validate` exit 0;
  `npm run build-order` clean; `npm run check:fast` PASS.
- `aar.md` ends `LOOP PAUSED`; four commits, one per increment.
- `git status --short` shows only the expected ignored artifacts; no orphan edit
  outside Files expected.

## Risks and case-against

| Risk | Mitigation |
|---|---|
| A new predicate over-fires on the corpus | Step 4.0 dry run with true/benign classification before wiring; report-only if the rate is poor. |
| `##### 7.7.0a` absorbs the archetype table | The heading is placed immediately before `#### 7.7.1`; step 2.1 verification confirms the heading order. |
| Deleting `ALIASES` breaks the build | Deletion is deferred to 4.3c, after the registry parser is reviewed; increments 2–3 keep the map live. |
| A rewritten REQ exceeds 800 characters | Steps 1.1, 2.4, 3.1–3.4 measure the normative slice with the validator's own parser; every value is quoted above and under the limit. |
| Registry claims persistence the server lacks | Step 3.0 audit; the registry is corrected to observed behaviour, never the reverse. A server defect stops the increment. |
| The plan omits a generated surface and the orphan check refuses the write | Files expected names the starter, the version surfaces, the ignored package spec copy, the fingerprint, G7, tool-definitions, coverage, and marker outputs; step 0.7 and step 4.17 gate the list. |
| Coverage bucket changes | `validate --write-register` diff recorded in the AAR. |
| The CalVer bump lands in the wrong commit | Increment 1 adds the first dated CHANGELOG section and runs `build-order`, so the bump lands in commit 1; `version-check` fails any disagreement. |
| A reverted edit leaves the ignored package copy edited | `npm run assemble` and `npm run spec-propagate` write both copies; step 4.16 closes the gap. |
| The local approved record reddens the full check | Step 0.5 seeds `tasks.md` and a draft AAR before the first `build-order` runs. |

**Case against doing this at all:** the current taxonomy works; this is a
documentation refactor whose value is future reviewability and a smaller defect
surface, not user-visible behaviour. The counter is that the review already
demonstrated four independent contradictions between the tables and the
requirements, and two of them (SR-2, SR-3) misstate what clone and archive
carry. The cost is four bounded sessions and no migration.

**Rollback:** each commit is reversible with `git revert`; no data migration and
no published artifact. The gate wiring in increment 4 reverts independently of
the text changes. If increment 3's audit finds a server defect, stop at that
increment, revert its uncommitted edits with `git restore`, and re-plan; the
three text increments remain valid.

## Decisions

1. **Amend by a new plan directory, not by editing the stamped plan.** The
   approved input at `.holonovel-state/plans/2026-12-11-holodeck-taxonomy/plan.md`
   stays byte-identical; this artifact records the additions. Proposed answer:
   keep the approved input immutable. Reversible: delete this directory and
   re-plan.
2. **One registry table replaces the scattered prose carve-outs.** Rejected:
   keeping the nine paragraphs and adding a glossary. The same surface is
   described four ways today, and that is what produced the contradictions.
   Proposed answer: one table. Reversible in one commit by restoring the prose
   from `12019df`.
3. **The character's private mind state is a sub-surface, not a peer.** Rejected:
   promoting it to a state group. It cannot exist without the character it
   belongs to, and it already duplicates a coupling. Proposed answer:
   sub-surface. Reversible in the registry and the coupling row.
4. **"Archetype" keeps its name, with a definition added.** Rejected: renaming it
   across the document. The rename touches every coupling row and buys nothing a
   definition does not. Proposed answer: define, do not rename. Reversible: a
   later rename is a separate change.
5. **The new checks block the build after a clean dry run.** Rejected: shipping
   them report-only. The dry run in step 4.0 is the evidence they are safe.
   Proposed answer: block. Reversible: downgrade a predicate to report-only in a
   one-line change.
6. **Four commits, one per increment.** Rejected: one large commit. Each
   increment leaves the tree green, and a failed increment can be reverted
   without losing the text repairs. Proposed answer: four commits. Reversible:
   squash on acceptance if the operator prefers one.
