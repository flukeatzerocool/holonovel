Reviewer: review (opencode `review` subagent, cold contexts)
Plan sha256: 2820b7f8985f816e35cfd2fbf98aeb566e12e9360091a294f8efd1583e1a7447
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-26-g2-golden-replay/plan.md
Gate depth: standard
Verdict: independent-review passed.

# Cold review — G2 golden replay and encoded resource URIs

Five stages plus prepare and report, run in fresh subagent contexts. The artifact was
amended between dispatches as findings were resolved; the dispatch log with each stage's
actual hash is `00-scope.md`. Eight dispatches were used against a nominal cap of seven:
three stage-3 critics and two readiness rounds were needed, and the user's standing
instruction for this plan was "run as many reviews as it takes to get a working plan".

## Stage outcomes

| Stage | Artifact read | Outcome |
|---|---|---|
| 1 zoom out | `bf4a24ba…` | FAILED — 1 Blocker (locked-door prefix stated three ways), 15 Major, 9 Nit |
| 2 comprehension | extract `6b50809c…` | passed — paraphrase faithful; 2 Major clarity, 4 Nit |
| 1 re-audit | `1c2280e5…` | FAILED — 2 carried (R2 construction, token table) |
| 3 design | `ae19d455…` | FAILED — 1 Blocker (decoded-URI promise unsatisfiable), 3 Major, 6 Nit |
| 3 structural | `ae19d455…` | no Blocker; 7 Major, 8 Nit |
| 3 style | `ae19d455…` | 1 Major, 12 Nit |
| 4 re-zoom | `93ac6f7a…` | FAILED — 1 Blocker, 8 Major, 6 Nit (remnants of the fixes) |
| 5 readiness | `a34dd63d…` | FAILED — 1 Blocker (R3 target could pass vacuously), 3 Major, 3 Nit |
| 5 re-audit | `2820b7f8…` | passed — no Blocker, no Major; 7 Nit |

## Blockers found and resolved

1. **The locked-door prefix was specified three incompatible ways** (stage 1). The plan now
   states one rule: moving into a closed or locked door returns a blocking `[WARNING]`,
   opening a locked door returns `[ERROR] [RULE_VIOLATION]`; the transcript is regenerated
   and T239's two wrong clauses are corrected.
2. **The decoded-URI guarantee was unsatisfiable** (stage 3). Percent-encoding the advertised
   string cannot make a raw authority-position id with a space readable; the promise was
   removed and R4 asserts the advertised and normalized encoded forms only.
3. **R3's red test could pass vacuously** (stage 5). A plain thing's `locked` already
   defaults to false; the test now targets a bound door (which the door form sets to
   `locked: true`) and asserts both `locked: false` and the absence of a warning.
4. **The re-zoom found the ROADMAP-widening instruction surviving in §1 and the task list**
   after the P6 fix. All three sites now send the widenings to the CHANGELOG and DECISIONS,
   never the roadmap.

## Majors found and resolved (abbreviated)

Fixture counts lacked a predicate and contradicted W.2/W.3; the defect inventory was
forensic while the done bar assumed completeness (P1a/T3a now confirm it before the rewrite);
R4's families could pass by iterating zero entries (explicit thirteen-row table); the
`ui://` families would become false failures after G0b (excluded from the non-empty rule);
the task order put reconciliation after the edits it must precede; P0 lost the suite
baseline; F-IV-4 was to be relabelled inside `## Scheduled-roadmap` (now moved to
`## Resolved`); a shipped-scope standing fact was being written into ROADMAP; the
door-predicate search was scoped to harness scripts instead of `holonovel/src`; the
converter mechanism was mis-diagnosed as line-based (`splitStatements` is sentence-based);
the character-create step was not pinned before the first scene set; the request-continuation
join was unspecified (a single space is required); the task list's character placement,
warning sentinel, and register pointer drifted from the plan; and the `Tn` notation collided
with specification test-row ids.

## Residual Nits (non-blocking, recorded not fixed)

1. §2.1's table cites `index.ts:13242,13283` as one scheme and quotes a code shape that is
   not exactly the registration's; R4 and the task list are correct, so there is no build
   impact.
2. R2 offers `entity://` as a state read; no `entity://` template is among the thirteen
   advertised callbacks. The `look` fallback keeps the check executable.
3. P4.1 does not state the fenced-block locator rule (heading text, first fence after it) or
   the path from `import.meta.dirname`. The implementer must choose it.
4. R1 says "every interaction's expected prefix matching", while P4.5 exempts prompt records
   from prefix comparison. The `badge_briefing` line's ellipsis makes exact text comparison
   impossible, so the exemption is necessary; the plan should say so in R1.
5. R3 does not name the read surface for `locked: false`; `thing://` or
   `manage_world (action: get)` would close the last open detail.
6. P1a's "corrected script" should be explicitly a scratch probe, because the T2 harness
   reads the specification's still-old fixture at that point.
7. P4.3 calls the fixture wrap "mid-word"; it wraps between words. The single-space join
   remains correct.

## Unknowns

- Whether `splitStatements` is quote-aware. Two detection points (P1a and the P3 gate) would
  catch it; the artifact's own probe is the standing evidence.
- Whether any `entity://` read handler exists outside the advertised list.
- Whether `run_pattern_buffer.ts` is the only `Appendix W|W.3` hit under `holonovel/scripts`.
- Whether Appendix K's pattern list and T239 read as the plan describes (the design stage
  verified T239's two clauses independently; the pattern list was not re-read).
- Isolation: the subagent contexts received the project's `AGENTS.md` and
  `holonovel/AGENTS.md` as injected instructions. Findings rest on the dispatched paths; the
  injection weakens isolation without invalidating the findings, and is recorded here.

## Coverage

Reads: 10 + 2 + 10 + 10 + 10 + 6 + 10 + 8 + 8 = 74 against a standard budget of 40 for the
cold pass (exceeded because the artifact was revised between dispatches under the user's
instruction). Every target file named in the blast radius was opened by at least one stage;
every phase and every done-bar item was evaluated by the readiness stage.

independent-review passed.
