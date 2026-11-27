# Stage 1 — Zoom out

Reviewer: review (fresh context)
Plan sha256: ecf9ac58d174e903798a78f0540ab238c51b9f4fb1fd1368fc0ef52d8fe94b4b
Reads: 12 of 10 (over budget by 2; the overrun was the G2 citation check and the
increment-contract check. The reviewer stopped after those and listed the
unsettled items.)

## Findings

### Blocker

**B1. [Blocker][design] "Section removed" is simultaneously the pass and the fail condition.** Verify requires "the roadmap section is gone or explicitly deferred" (plan.md:235-236); Safety says "a missing removal fails the run" (plan.md:298-299); and the supersession red test "removes or replaces the section mid-claim and asserts the refusal" (plan.md:253-254). ROADMAP.md:36 says the item "closes when… dispositioned". One "re-read the section, verify the section hash" predicate (plan.md:222-224) cannot treat the same observed state (absent) as both refusal and success. The document never states the ordering (pre-build vs post-build check) or a marker distinguishing builder removal from a user edit.

**B2. [Blocker][design] The fake-worker path cannot both complete the state machine and implement nothing.** plan.md:385-386 says the fake run "completes the state machine… exits 0"; plan.md:391 asserts `@{u}` unchanged "before and after the fake run" (implying a real close); Close runs `npm run session:close` (plan.md:238), which commits (docs/plans/README.md:55-57). Acceptance requires "no first roadmap item is implemented" (plan.md:399-400). If Close is real, the test creates a commit and must delete a real ROADMAP section (plan.md:298-299) on the main tree; only `--dry-run` is promised not to mutate (plan.md:382-384). If Close is stubbed, the riskiest phase is untested and "completes the state machine" is false.

**B3. [Blocker][clarity] The queue schema contradicts the queue's semantics.** plan.md:164-171 is a single JSON object; plan.md:240 clears "the queue entry"; but plan.md:302 says "even if the queue has more", plan.md:320 tests "a duplicate promotion", and plan.md:40 (brief) rules a two-item order. A single object makes duplicate detection and "more than one queued" impossible. One of the two models is wrong.

### Major

**M1. [Major][clarity] Item identity cannot match any roadmap heading.** The table (plan.md:81-85) says "MCP conformance follow-up (G0b)"; ROADMAP.md:15 is `## MCP conformance follow-up (G0b) — 2026-11-25 (P1)`. plan.md:380 promotes "Golden fixture replay (B, N, X)" against a heading ending in "`(P2)`" (ROADMAP.md:27). `roadmap-promote` "validate[s] an item title" (plan.md:149) with no normalization rule (strip date? strip trailing `(Pn)`? prefix match?), and the section hash (plan.md:252) is taken over an undefined canonical form.

**M2. [Major][design] Priority is not derivable for one item.** plan.md:84 assigns "Deterministic lens breadth | P2"; ROADMAP.md:52 carries no priority marker, and ROADMAP.md:6-7's "priority order, P0 first" is contradicted by the file's actual P1, P2, P1, unmarked, P2 order. `Section` in check-roadmap.ts:52-58 carries no priority field. plan.md:378 nonetheless asserts `roadmap-next` prints "the expected priorities" for all five.

**M3. [Major][clarity] `plan-gate check` and "stamp at the policy depth" are undefined.** plan.md:229-230 and plan.md:406 make this the central guard ("It does not bypass a gate… drives the existing one", plan.md:69-70). No listed evidence names a `plan-gate` CLI (absent from package.json:6-101), no stamp artifact/location is given, and the autonomy table's "light / standard + cold review" (plan.md:261-266) has no stated path into the planner or runner.

**M4. [Major][clarity] The `opencode run` invocation has no prompt.** plan.md:226-227 writes `opencode run --agent roadmap-planner --auto --format json` "with the item, the loop contract, and the artifact paths" — but no message argument appears, and the planner is allowed to see nothing else (plan.md:227-228). The prompt contract, which determines plan quality, must be invented.

**M5. [Major][design] The worker's close contract omits what close requires.** Step 8 runs `session:close` (plan.md:238); docs/plans/README.md:61-79 requires the AAR to carry a `## Changelog entry` block and renders CHANGELOG.md. The builder is only told to "write the AAR" (plan.md:153-154, 233) and the Files table (plan.md:352-368) has no CHANGELOG.md. A compliant builder produces an AAR that cannot yield a dated heading for `session:close` to derive the subject from.

**M6. [Major][clarity] Claim lifetime contradicts preflight.** plan.md:243-245: "The next run refuses until the claim is cleared or the tree is clean." plan.md:220 refuses on "active claim". Either a clean retry proceeds over a live claim (defeating it) or a failed run deadlocks until manual state editing. One sentence is wrong.

**M7. [Major][design] "Park" and "resume" have no mechanism.** plan.md:230 "parks the item", plan.md:24 "everything else parks for you", plan.md:155 promises the runbook covers "resume" — but no phase defines a parked state distinct from failure, the retained claim is itself the blocker (plan.md:220), and `--clear-lock` (plan.md:216) only addresses the lock. Human approval has no return path.

**M8. [Major][clarity] `readiness` has no source.** plan.md:149 prints "candidates, priority, trigger, and readiness"; plan.md:137 and :256 put trigger heuristics out of scope; no schema (plan.md:162-216) stores readiness. Two triggers are not machine-detectable at all (ROADMAP.md:79-80 "100 reads of one file in a week"; ROADMAP.md:62-64 a `computeLenses` change).

**M9. [Major][clarity] `--max-tokens` is reserved and enforced at once.** plan.md:138: "Token-cap enforcement… out of scope… the flag is reserved". plan.md:288: "`--max-tokens` is parsed and defaults to 0 (off)" — "off" only has meaning if non-zero enforces. plan.md:414 lists the "reserved `--max-tokens`" as the cost guard, which a reserved flag cannot be.

**M10. [Major][design] The first real run is the first integration test, unattended.** The real adapter is tested only against "a fake `opencode` executable on PATH" (plan.md:328-330); the next increment is the first real run (plan.md:425-429). That leaves prompt plumbing, stamping, real `session:close`, diff scope over a real builder diff, and builder-side section removal untested until the least observable run. Neither P5 nor the Risks table (plan.md:404-415) names a supervised smoke.

**M11. [Major][clarity] The G0b "Met" verdict is circular on the plan's own citation.** plan.md:81 dates it "verification ran 2026-11-25/26", citing the AAR at plan.md:87-88 — but that AAR shows the verification *scheduled* G0b (aar.md:8-10) and that the item "stays open by design until G0b, G2, and H2 ship" (aar.md:80-81). Counting the event that created the item as "the next independent verification" satisfies the trigger at birth. The replay "Met" is defensible: G2 landed 2026-11-27, after the item was scheduled (ROADMAP.md:36).

### Nit

- **N1. [Nit][clarity]** `Pn` overloaded: phases P0–P9 (plan.md:304-348) and priorities P0–P3 (plan.md:261-266); plan.md:268 "the first P2 run" is ambiguous, and plan.md:38 "execute P1–P8" omits the P0/P9 bookends of a ten-phase plan.
- **N2. [Nit][clarity]** `--clear-lock` "with the reason recorded in the ledger" (plan.md:216) has no field in the ledger schema (plan.md:190-209).
- **N3. [Nit][clarity]** "Tests cover every refusal" (plan.md:324) vs the enumerated list (plan.md:389-390), which omits the lock.
- **N4. [Nit][clarity]** Done bar (plan.md:395-400) omits the systemd examples and AGENTS.md table regeneration that Scope (plan.md:126) and Files (plan.md:365-366) require.
- **N5. [Nit][design]** Scope delivers "systemd unit examples" (plan.md:126, 343) while §2/§5 describe a running scheduled job and "a timer" (plan.md:7, 31). No step installs it.
- **N6. [Nit][design]** "About one day" (plan.md:31) for six new scripts, two agents, a runbook, units and self-tests across ten phases — no per-phase estimate.
- **N7. [Nit][clarity]** Evidence (plan.md:51-56) omits `package.json`, `scripts/lib/gate-manifest.ts`, and `scripts/run-gates.ts`, yet P8 edits the manifest and asserts the table regenerates.
- **N8. [Nit][clarity]** plan.md:407 calls it "the runner's `HEAD`/`@{u}` assertion", but the runner commits (plan.md:238), so HEAD must move; only commit count/subject is invariant.

### Claims that do hold

Five roadmap items and 4 of 5 titles/priorities match ROADMAP.md:15-84; the parser to extract is real (check-roadmap.ts:64-111, including comments, fences, Non-goals); the `--lenient` AAR claim is exact (gate-manifest.ts:324-329, check-loop-artifacts.ts:9-17); `.holonovel-state/` is ignored (.gitignore:7); `gate-manifest.ts` is the correct edit target (gate-manifest.ts:391-400); the G2 citation is exact (§9 at lines 564-577).

## Unknowns

- HEAD `2e8dc0d`, "7 unpushed commits", and "stopped at `verify_deploy`" (plan.md:51-53): `shell` was denied in this stage; status.ts:62-99 proves the report shape, not the values.
- Whether a runnable `plan-gate` CLI exists at all (absent from package.json; a harness-level stamp tool exists in this environment, but the artifact never names the interface).
- Whether `--auto` is a real `opencode run` flag and whether `GET /api/session/{id}/context` exists with the stated fields (plan.md:279-281).
- Whether `.opencode/agents/` is the correct project-agent location.
- `/home/fluke/Vikunja` and AIP claims — outside the repo, not read.
- `decision-brief.md` format compliance — not read.
- `describePublishRun` phase naming (`publish-state.ts` not handed to me).

## Disposition

Design and clarity Blockers at Stage 1. The artifact needs a v3 that resolves
B1–B3, the Major findings, and the Nits before Stage 3.
