Depth: standard · Changes how the software behaves: yes · Read time: ~11 min

## 1. What you asked for
*Did I get this right?*
One program plan covering the eight recommendations we kept, sequenced into ten increments you can approve or cut one at a time.

## 2. What changes for you
*Is this the change you expected?*
- Campaigns gain a running date and time, and characters can keep daily routines.
- Story lore can react to what is true in the world, not only to words in a scene.
- A game master can ask "what would happen if" and get an answer without changing the save, then accept it explicitly.
- Imported characters keep their stated rights, consent, and age instead of losing them.
- Broken rulesets, adventures, campaigns, and codex packs are rejected by a standing set of deliberately invalid test files.
- Generated adventures can be drafted as alternatives and compared before one is kept.
- Any turn can be explained from one read-only view.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; the checks pass today (52 gates, zero failures); contracts rather than implementations; the specification is the source; no executable code in packages.
1. **Time belongs to the campaign, not the server.** *Rejected:* a server-wide clock. Why: campaigns must stay portable and cloneable. **Recommend: campaign-scoped.**
2. **Routines are authored, not generated.** *Rejected:* the model inventing schedules. Why: determinism and replay. **Recommend: explicit schedule data.**
3. **The what-if mode is game-master only and never commits on its own.** *Rejected:* auto-commit on a high-confidence result. Why: only one path may change a saved campaign. **Recommend: explicit accept.**
4. **Imported rights are carried and checked, not enforced in narration.** *Rejected:* rewriting the safety policy in this program. Why: it would change every table's content rules. **Recommend: metadata plus contradiction refusal.**
5. **Ten increments, one commit each, in the order below, with a stop point after the third.** *Rejected:* one large change. Why: each increment touches different state, and the largest splits into a preview step and a commit step. **Recommend: the sequence as written.**
6. **The two rejected items stay out; the one deferred item is not in this program.** *Rejected:* including gossip propagation or optional feature packs. Why: one conflicts with engine-recorded memory, the other with the decision to keep the full set of tools. **Recommend: out of scope.**

## 4. What could go wrong
*[my homework]*
- **Ten sessions is a long program; you may lose interest before value lands.** You would notice increments four to ten stalling. Guard: a stop point after the third, and each increment ships alone. Likelihood: medium.
- **Added state grows saves and the clone/checkpoint/archive lists.** You would notice older saves missing fields or clones losing data. Guard: every increment declares its state group and updates all three enumerations. Likelihood: medium.
- **The what-if mode becomes a second way to write.** You would notice two paths disagreeing on the same action. Guard: the accept step reuses the single writer, and a red test proves the save hash is unchanged before it. Likelihood: medium.
- **Speaker weighting changes shift recorded playthroughs.** You would notice the golden replay failing. Guard: pin seeds and regenerate the transcript deliberately. Likelihood: medium.
- **Case against doing this at all:** most of it is simulation depth a chat host could supply, and every addition widens the contract. Likelihood: medium — you may prefer to keep the engine narrow.

## 5. What it costs
*[my homework]*
- Ten sessions, one commit each — estimated.
- Full gate per increment, plus the server suite when server paths change — known.
- Fingerprint regeneration in every increment that edits a fingerprinted section — known.
- No new external services and no runtime network — known.
- Rollback is one commit per increment; rollback cost 1 — known.
- Anchor, marker, register and requirement-index refreshes in every increment — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Program scope.** Default: all eight, in the order given, stopping after the third if you are unconvinced.
- **What-if gating.** Default: game master only, explicit accept.
- **Time scope.** Default: campaign-scoped.
- **Cuts.** Default: none. If you want fewer, name the increments to cut; dependencies are in the plan body.

<!-- end decision brief -->

# Narrative simulation deepening — program plan

Depth: standard. Gate route: self pass, then one cold pass. Rollback cost: 1 per
increment.

"Campaign" in the brief means **Novel** in this body. The R-labels from the
comparison report map to increments as follows: R9→A, R8→B, R1a→C, R1b→D,
R2→E, R11→F, R3→G, R4→H, R5→I, R10→J. The eight kept recommendations are R9,
R8, R1, R2, R11, R3, R5, R10; R4 is folded into H.

## 1. Questions

1. Which of the eight kept recommendations can ship independently, and which
   must follow another?
2. What state does each add, and how does that state survive save, clone,
   checkpoint, and archive?
3. Which existing contract does each amend, and which new requirement does it
   need?
4. What is the red test for each increment — the assertion that fails against
   today's tree?
5. Where is the stop point, and what is shipped by then?

## 2. Research and evidence

This is a program plan. Per-increment file-level research belongs to each
increment's own plan; this document fixes order, contracts, red tests and blast
radius so those plans can be written one at a time.

Evidence established, with the predicate each claim rests on:

- **No advancing clock.** `spec/02-requirements.md:2230-2232` defines six clock
  interaction models, including `faction` (one tick per scene transition) and
  `mission` (one tick per resume); all are event-driven. `time_of_day` exists
  only as a scene field at `spec/02-requirements.md:1853`.
- **Lore activation has three paths, none arbitrary.** Trigger keywords
  (`spec/02-requirements.md:2698-2699`); `world_target` interaction, which
  "SHALL take precedence over `triggers`" (`spec/02-requirements.md:2720-2721`);
  and presence gating for `gm_only`/`player_discovered` entries
  (`spec/02-requirements.md:2713-2714`). No predicate over arbitrary declared
  state; no cooldown. This corrects an earlier claim that activation was
  keyword-only.
- **A staging substrate exists.** `spec/02-requirements.md:4337-4363`: proposals
  carry scope, expected prior value and originating ordinal; admission decisions
  and refusals are retained; latent transitions are recorded. Nothing defines a
  hypothetical disposition.
- **Autonomy has its own confirmation surface.**
  `spec/02-requirements.md:2562` (REQ-449) binds `manage_staging (action:
  autonomy)` to a per-turn mutation ceiling and says a human-originated call
  never counts against it. H must reconcile with this.
- **Relationships already carry a numeric field.**
  `spec/02-requirements.md:2215` and `:2221` (REQ-236a/c): `value?` is accepted
  and exercised as `value=3`. Familiarity must be defined against it.
- **Checkpoints exclude the world-model tier.**
  `spec/02-requirements.md:2246-2247` (REQ-241a) excludes "world-model tier,
  combat state, pending workflows, gm_context, metadata". Generated adventures
  carry world-model objects (`spec/02-requirements.md:2124-2128`, REQ-132d/e),
  so checkpoints cannot restore an accepted adventure.
- **Adventure generation is single-shot.**
  `spec/02-requirements.md:2115-2131` (REQ-132a/b/e): transient, replaced by the
  next call, discarded at Novel end.
- **COF import maps the card and memories only.**
  `spec/02-requirements.md:1753-1763` (REQ-075j): media, psyche and files are
  reported, not imported; no export path.
- **Imported content stays inert.** `spec/02-requirements.md:2552` (REQ-444):
  embedded directives never execute and the capability surface never changes
  after import.
- **The error taxonomy is eight categories.**
  `spec/02-requirements.md:93-99` (REQ-002). The word "inconclusive" appears
  nowhere in the requirements (grep: 0 matches), so resolution outcomes must be
  added as their own vocabulary, not by reinterpreting an error class.
- **The full default surface is deliberate.** `holonovel/DECISIONS.md:24-28`
  rejects a compact default; surface economy is per-tool quality, not fewer
  tools.
- **Determinism is contractual.** `docs/engine-contract.md:95-135`: one seeded
  PRNG, canonical state hash, per-event hashes, replay horizons.
- **Baseline.** `npm run check:fast` → 52 passed, 0 failed, PASS
  (2026-11-30). `npm run status`: 55 unpushed commits, one open roadmap item.
- **Preflight.** 12 named targets, 0 missing, 0 untracked; 11 requirement
  matches; git head `414e674`.

## 3. Scope

### In scope

| ID | Increment | From |
|---|---|---|
| A | Artifact refusal corpus | R9 |
| B | COF rights, consent, age import | R8 |
| C | World clock | R1a |
| D | Schedules | R1b |
| E | Lore conditions and cooldown | R2 |
| F | Per-turn trace | R11 |
| G | Hypothetical preview and typed outcomes | R3 (preview half) |
| H | Explicit accept, turn alternates, trace extension | R3 (commit half) + R4 |
| I | Relationship intent and familiarity | R5 |
| J | Adventure candidates and revisions | R10 |

### Out of scope

- Gossip and secondhand propagation (R6) — deferred; an automatic memory write
  conflicts with engine-recorded memory.
- Capability modules with a dependency graph (R7) — rejected; conflicts with the
  full-default-surface decision.
- Separate NPC minds on an actor-scoped view (R12) — rejected; changes the
  single-narrator model. A GM-only perception projection may be reconsidered
  later as a separate plan.
- Any transport, hosting, or multiplayer change.
- Rights enforcement in narration policy; this program carries and checks
  rights, it does not rewrite safety tiers.

## 4. Program shape

| # | Increment | Depends | Adds persisted state | Size |
|---|---|---|---|---|
| A | Artifact refusal corpus | — | none | S |
| B | COF rights, consent, age import | — | NPC metadata | S |
| C | World clock | — | clock group | M |
| D | Schedules | C | schedule group | M |
| E | Lore conditions and cooldown | C (clock predicates); optional, scene predicates work without C | cooldown counters | M |
| F | Per-turn trace | — | none (projection) | S |
| G | Hypothetical preview | A (refusal corpus for invalid proposals); F (observability) | ledger dispositions | M |
| H | Accept, alternates, trace extension | G | none beyond G | M |
| I | Relationship intent and familiarity | optional C (clock-based decay); scene-based decay works without C | familiarity, intent | S/M |
| J | Adventure candidates and revisions | — | transient candidate store | M |

Order is A, B, C, D, E, F, G, H, I, J. C unlocks D and E's clock predicates; F
and A make G observable and refusable. J is independent and may be deferred to
the end without affecting the rest; B sits inside the first three.

### 4.1 Program blast radius

Preflight named 12 concrete targets, all tracked. The table separates concrete
paths from generated or directory surfaces.

| Path or surface | Touched by | Why |
|---|---|---|
| `spec/02-requirements.md` | all | new and amended requirements |
| `spec/01a-constitution.md` | C, D | new nouns in §4 terminology |
| `spec/03-build.md` | A, C, D, E, G, H, I, J | phase hints and build contract |
| `spec/appendices-reference.md` | every increment adding a REQ (B, C, E, F, H, I, J) | Appendix E index and predicate/outcome catalog |
| `spec/appendices-fixtures.md` | A, B, C, D, E, G, H, I, J | fixture blocks and test IDs |
| `spec/build-phase-map.md` | any increment adding a §5 subsection | phase-map consistency |
| `docs/engine-contract.md` | C, G, H | determinism, staging, single-writer clauses |
| `holonovel/DECISIONS.md` | A, C, G, H | non-goals, gate classification, counts |
| `ROADMAP.md` | every increment | schedule on entry, retire on ship |
| `README.md` | C, D | `@spec:` markers if a claim changes |
| `holonovel/AGENTS.md` | any increment changing the tool surface | tool list and counts |
| `holonovel/tool-surface-registry.json` | F, H (new resource/action), G (new parameters) | surface declaration |
| `holonovel/tool-disambiguation.json` | G, H | tool disambiguation |
| `holonovel/src/index.ts` | registration wiring | import and register |
| `holonovel/src/tools/world-crud.ts` | C, D, I | world and relationship actions |
| `holonovel/src/tools/world-model.ts` | C, D, E | world, lore, and clock surfaces |
| `holonovel/src/tools/transport.ts` | F | resource registration |
| `holonovel/src/tools/knowledge.ts` | B, J | import and adventure actions |
| `holonovel/src/core/state.ts` | B, C, D, I, J | persisted state and serialization |
| `holonovel/src/core/prompt-composition.ts` | D, E, I | briefing sections |
| `holonovel/src/world/model.ts` | C, D, E | world, lore, and clock model |
| `holonovel/scripts/` (directory) | all | harness rows |
| Contract fingerprints (generated module) | B, C, D, E, G, H, I, J | `check-fingerprint-sync` on any §5.9/§5.16–17/§6.3/§6.4.2/§7.7/§5.19/Appendix Q edit |
| `spec/audit/req-coverage.md` | all | coverage register |
| `spec/audit/evidence-linkage-baseline.json` | every increment adding REQs | linkage dispositions |
| `spec/audit/script-quality-baseline.json` | increments adding a script | script-quality exceptions |
| `CHANGELOG.md` | all | session close |
| Package version files | publish only | outside this program |

### 4.2 Obligations in every per-increment plan

1. **Sibling-contract grep.** Name the other requirements binding the same
   action and confirm none conflicts. E must check REQ-083a, REQ-083f, REQ-155
   and REQ-328a; G and H must check REQ-484–495 against REQ-002 and REQ-449;
   I must check REQ-236a/c and the cast-selection requirements; J must check
   REQ-132 against REQ-079 and REQ-241a.
2. **File-surface probe.** Enumerate routing and registration citations, the
   storage seam, the tool-schema descriptions, and a test for each, naming the
   files.
3. **REQ shape and index.** Every new or amended body stays inside the
   800-character and eight-sentence limits, passes the Appendix M checklist, and
   gains its Appendix E row and requirement-index entry. Verify the count, not
   only the content.
4. **Harness fidelity.** Say how the harness loads the changed artifact (path,
   override, install root), not only that it passes.
5. **State group declaration.** A new persisted surface is a §7.7 property
   group or a declared non-coupling surface, and it appears in the clone,
   checkpoint, and archive enumerations (REQ-240a/241a/334b).
6. **Existing-check discovery.** Before adding a gate or harness, grep the
   existing scripts for the same finding class and extend rather than duplicate.
7. **New-gate dry run.** A gate that can fail the build is dry-run against the
   current tree, with findings resolved or recorded, before the plan promises
   green.
8. **Generated-surface refresh.** Any edit to a fingerprinted section runs the
   regeneration sequence in `AGENTS.md`: fingerprints, surface budget when the
   footprint moves, `holonovel/AGENTS.md` counts, and the assembled spec.
9. **Done-bar punctuation.** The per-increment plan writes `**Done bar:**` with
   the colon, because `check-loop-artifacts` matches that exact form.

### 4.3 User impact

Every server increment needs a restart. C bumps the save-format version: older
saves migrate with absent fields defaulted and unknown fields preserved. J adds
a transient candidate store that is bounded and discarded at Novel end; it is
not exported. No tool or action is removed. Each increment runs the surface
budget, and D, E, G, H, I and J add parameters or actions that count against it.

## 5. Increment outlines

Each outline states the contract, the red test, and the done bar. A per-increment
plan expands it into file-level tasks; that plan owns its own blast-radius table.

### A — Artifact refusal corpus

**Goal.** A negative fixture per artifact kind (ruleset, adventure, Novel,
codex), each malformed in one way, each refused with a named error class, gated
so a regression fails the build.
**Spec.** New corpus requirement; fixture rows in Appendix W; artifact kinds
enumerated from Appendix K.
**Red test.** Take a malformed package with a correctly computed hash and assert
refusal. If admission already refuses it, the increment becomes test-only and
the plan is amended, not silently widened.
**Verification.** Every negative fixture is refused by slug with its expected
error; every existing positive fixture still admits; dry-run the new gate
against the current tree and record zero findings before promising green.
**Existing-check discovery.** Grep the fixture-emitter and conformance gates
first; extend rather than add a second refusal harness.
**Done bar:** gate wired into `check:fast`, corpus green, no runtime change.

### B — COF rights, consent, age import

**Goal.** Map COF rights, consent, and age into inert NPC metadata, surface
them on the NPC card, and refuse a container whose declared rights contradict
its content class.
**Spec.** Amend REQ-075j; add one mapping requirement with a documented field
list; keep the imported data inert per REQ-444.
**Red test.** Import a small COF fixture carrying a right and an age; today both
are dropped, after the change both are present and a contradictory container is
refused.
**Verification.** Round-trip the fixture; assert the NPC card carries the
fields; assert the import changes no capability and adds no tool.
**Done bar:** import, refusal, and inertness asserted in the harness.

### C — World clock

**Goal.** A Novel-scoped clock: epoch, named periods, calendar date, and one
deterministic advance action. `time_of_day` becomes derived. Countdowns can be
dated; advance is explicit, never wall-clock-derived.
**Spec.** New §5 time family; amend countdown and session wording; declare the
clock as a §7.7 property group.
**Red test.** Two restarts from the same seed and event sequence produce the
same clock position; an advance is idempotent per call; export, import, clone
and checkpoint round-trip the clock.
**Verification.** Save-format version bump with graceful migration; create a
pre-version fixture if none exists; unknown fields preserved; canonical hash
excludes only the existing exclusions.
**Done bar:** clock in the save, in briefing, in export; migration proven on a
pre-version fixture.

### D — Schedules

**Goal.** Authored routines: zones over rooms, groups over entities, segments
with a target zone, turn span, movement policy, obedience draw, and a reason
injected into briefing. Movement reuses the existing movement writer.
**Spec.** New §5 routine family; amend world-model briefing; declare the schedule
group.
**Red test.** Two overlapping segments for one group stay independently
addressable; a later segment does not supersede an earlier one by key; a segment
whose end precedes its start is refused. This is the derived-chain and
validity-window test for the program.
**Verification.** A scheduled move respects containment, locks and closed doors;
a seeded obedience draw reproduces; a cross-day segment lands correctly.
**Done bar:** routines in the save, in briefing, in clone/checkpoint/archive
enumerations.

### E — Lore conditions and cooldown

**Goal.** A closed predicate catalog over declared state (presence, disposition,
flags, clock period, counts) plus a cooldown counter. Keywords remain one
predicate type so existing entries migrate unchanged.
**Spec.** Amend REQ-083 and REQ-155; add the predicate catalog to an appendix as
its own closed catalog. Follow the closed-catalog stance already used for
narrative directives, but do not cite that requirement as the authority for this
one.
**Red test.** A condition-only entry does not fire today; after the change it
fires on state without a text match. A cooldown entry does not re-fire early.
An unknown predicate is refused, not ignored.
**Verification.** Reconcile with the three existing activation paths (REQ-083a,
REQ-083f, REQ-328a) so `world_target` precedence and presence gating survive.
Deterministic evaluation order; two renders of unchanged state identical; no
predicate can read badge-forbidden state.
**Done bar:** schema, evaluator, validator, briefing, and `spec_health` agree;
the catalog is enumerated, not open-ended.

### F — Per-turn trace

**Goal.** A read-only projection for one event ordinal joining event log, audit
log, perception ledger, and context ledger. Extended in H to show staged versus
committed.
**Spec.** New Game-Master-only resource requirement; add it to the resource
enumeration and the surface budget.
**Red test.** No trace exists today; after the change two reads of unchanged
state are byte-identical, and the trace names every tool that ran on the
ordinal.
**Verification.** Badge gating; no mutation; no new tool.
**Done bar:** resource registered, gated, and counted in the surface budget.

### G — Hypothetical preview and typed outcomes

**Goal.** A `hypothetical` admission disposition: proposals are evaluated and
recorded as discarded without touching admitted state; per-step outcomes are
typed, including a first-class "not covered by the ruleset" verdict carried as a
resolution outcome, not as an error category.
**Spec.** Amend REQ-484–495; add an outcome-taxonomy requirement with its own
vocabulary; leave REQ-002's eight error categories untouched.
**Red test.** A hypothetical plan leaves the canonical state hash unchanged; a
rejected hypothetical is retained; a second hypothetical at another ordinal does
not supersede the first; an outcome for an uncovered action reads "not covered"
and not an error prefix.
**Verification.** Evaluation reuses the direct resolver in read mode; no commit
path exists in this increment; audit records the disposition.
**Done bar:** preview, typed outcomes and retention asserted; canonical hash
unchanged.

### H — Explicit accept, turn alternates, trace extension

**Goal.** An explicit accept commits a staged plan through the single writer; a
re-resolved turn is a second consumer of the same staging; the trace shows
staged versus committed for that ordinal.
**Spec.** Define the accept action; amend the autonomy contract to state that a
human accept is human-originated and never counts against the per-turn mutation
ceiling (REQ-449); extend the trace requirement.
**Red test.** An accept produces exactly the state a direct resolution would; a
second accept on the same staged plan refuses; two alternate outcomes are
retrievable before one is committed; the trace for the ordinal shows the staged
proposal and the committed event.
**Verification.** Single-writer proof: the accept path calls the same resolver as
direct play; replay after accept is identical; audit records the accept.
**Stop condition.** If the single-writer proof cannot be made, ship G only and
drop the accept action; do not add a second write path.
**Done bar:** accept, refusal, alternates, and staged-vs-committed trace all
asserted; canonical hash unchanged before accept.

### I — Relationship intent and familiarity

**Goal.** A per-relationship intent string injected into briefing, and a
familiarity scalar that is engine-derived and decays, feeding the `natural`
speaker weighting. Other strategies unchanged.
**Spec.** Amend REQ-236; add a familiarity requirement with an explicit decay
rule; amend speaker selection.
**Design constraint.** REQ-236a already carries `value?`, an authored numeric
relationship strength. Familiarity is a new, engine-derived interaction counter:
`value` stays authored and is never changed by frequency; familiarity is never
authored and never read as strength. State the precedence: familiarity only
weights speaker selection; it does not alter `value`, disposition, or the
relationship type. No migration is needed because familiarity is a new field
with a defined default.
**Red test.** Familiarity decays for a pair across scene transitions without
interaction; updating a second pair does not reset the first; a seeded selection
reproduces; an authored `value` is unchanged by any number of interactions.
**Verification.** Pin the golden transcript seed; regenerate deliberately if the
distribution shifts, and record the delta.
**Done bar:** intent and familiarity persist, survive clone, and reproduce under
a fixed seed; `value` is untouched.

### J — Adventure candidates and revisions

**Goal.** Generate several transient candidates, compare them, accept exactly
one, and keep a bounded revision list of accepted versions for restore.
**Spec.** Amend REQ-132 lifecycle; add an accept action and a candidate bound.
**Design constraint.** Candidates and accepted revisions live in a Novel-scoped
transient store, not in checkpoints: REQ-241a excludes the world-model tier, and
generated adventures carry world-model objects (REQ-132d/e), so a checkpoint
restore would return the Novel without the adventure's rooms and exits. The
store is bounded, discarded at Novel end, and not exported, matching REQ-132a/e.
**Red test.** A second generate replaces the first today; after the change both
candidates are retrievable before acceptance, accept persists exactly one, and
restoring a prior accepted revision returns that revision's world-model objects.
**Verification.** Bounded storage; end-of-Novel discards candidates and
revisions; badge gating unchanged; no export path.
**Done bar:** candidates, accept, restore, discard, and bound all asserted.

## 6. Program done bar

All ten increments are merged, each with its own plan, tasks, and AAR ending
`LOOP PAUSED` and carrying the Session performance section that
`check-aar-performance` requires. `npm run check` is green, the server suite is
green, the golden transcript replays under its pinned seed, and fingerprints,
anchors, markers, registers, and the requirement index are current. The roadmap
entries for the program are retired. No increment leaves a finding without a
terminal disposition.

## 7. Program risks and stop conditions

| Risk | Guard | Stop condition |
|---|---|---|
| State sprawl across ten increments | Every increment declares a property group and updates clone/checkpoint/archive | A group cannot be declared — stop and split |
| Second write path in the accept step | Single-writer proof and canonical-hash test | Proof fails — ship G only |
| Golden transcript drift from clock and familiarity | Pin seed; regenerate deliberately | Drift cannot be explained — stop |
| Transient candidate store unbounded | Fixed bound and Novel-end discard | Bound cannot be stated — drop revisions |
| Tool/resource surface growth | Reuse existing actions; run surface budget per increment | Budget exceeded — redesign before merge |
| Program outlives interest | Stop point after C | No value after C — stop, keep A–C |

## 8. Roadmap and decision-record changes

- Add one `ROADMAP.md` section per increment at P2, each with one to three
  bullets and a `**Trigger:**` naming the prior increment's close. Add only the
  first three entries at approval; add each later entry when its predecessor
  closes, so the roadmap never schedules unstarted work.
- Amend `holonovel/DECISIONS.md` § Non-goals only if an increment changes a
  standing decision; none is expected.
- Retire each roadmap entry when its increment ships, in the same increment.

## 9. Open questions

1. Clock scope: Novel (proposed) or server. Novel is assumed.
2. Whether the trace resource counts against the surface budget as a resource or
   is exempt; assume it counts.
3. Whether familiarity decay keys on scene transitions (proposed) or clock
   periods; scene transitions keep I independent of C.
4. Candidate bound for J: proposed three, plus two accepted revisions.

## 10. Cost

Ten sessions, one commit each. Full gate per increment; server suite when server
paths change. No external services. Rollback cost 1 per increment. The first
three increments (A, B, C) deliver the refusal corpus, rights import, and the
clock for roughly a third of the program.

## 11. Evidence index

| Claim | Predicate |
|---|---|
| Clocks are event-driven, not time-driven | `spec/02-requirements.md:2230-2232` |
| `time_of_day` is scene metadata | `spec/02-requirements.md:1853` |
| Lore has keyword, `world_target` and presence activation | `spec/02-requirements.md:2698-2699`, `:2720-2721`, `:2713-2714` |
| Transition ledger has proposals, admission, retention | `spec/02-requirements.md:4337-4363` |
| Autonomy ceiling treats human calls separately | `spec/02-requirements.md:2562` |
| Relationship `value` already exists | `spec/02-requirements.md:2215`, `:2221` |
| Checkpoints exclude the world-model tier | `spec/02-requirements.md:2246-2247` |
| Adventure generation is single-shot | `spec/02-requirements.md:2115-2131` |
| COF import maps card and memories only | `spec/02-requirements.md:1753-1763` |
| Imported content is inert | `spec/02-requirements.md:2552` |
| Error taxonomy has eight categories | `spec/02-requirements.md:93-99` |
| Full default surface is deliberate | `holonovel/DECISIONS.md:24-28` |
| Determinism contract | `docs/engine-contract.md:95-135` |
| Baseline green | `npm run check:fast`, 2026-11-30 |
