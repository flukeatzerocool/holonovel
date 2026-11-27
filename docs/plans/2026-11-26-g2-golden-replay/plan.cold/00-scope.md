# Cold-pass scope

- Artifact: `/home/fluke/Holonovel/docs/plans/2026-11-26-g2-golden-replay/plan.md`
- Artifact sha256: `bf4a24ba858fc362aeba11dde04d68334049a89cb61876b07913bb2e426da763`
- Plan-only extract: `plan.cold/00-plan-only.md` sha256 `6b50809c48eb643b2b9a8f5736c5fb1ceb6330a3884afb8999d5644f1ce38c14`
- Gate depth: standard (self pass, then one cold pass; 5 stages; ≤40 reads total)
- Repo root: `/home/fluke/Holonovel`

Targets handed to reviewers:

- `/home/fluke/Holonovel/holonovel/src/world/parser.ts`
- `/home/fluke/Holonovel/holonovel/src/world/model.ts`
- `/home/fluke/Holonovel/holonovel/src/index.ts`
- `/home/fluke/Holonovel/spec/appendices-fixtures.md`
- `/home/fluke/Holonovel/spec/appendices-reference.md`
- `/home/fluke/Holonovel/holonovel/scripts/test-appendix-w.ts` (does not exist yet — expected)
- `/home/fluke/Holonovel/holonovel/package.json`
- `/home/fluke/Holonovel/holonovel/scripts/run-test-suite.ts`
- `/home/fluke/Holonovel/scripts/lib/gate-manifest.ts`
- `/home/fluke/Holonovel/AGENTS.md`
- `/home/fluke/Holonovel/holonovel/DECISIONS.md`
- `/home/fluke/Holonovel/ROADMAP.md`
- `/home/fluke/Holonovel/spec/audit/review-register.md`

Document standards the artifact cites:

- `/home/fluke/Holonovel/spec/05-verification.md`
- `/home/fluke/Holonovel/spec/appendices-reference.md`
- `/home/fluke/Holonovel/spec/01a-constitution.md`
- `/home/fluke/Holonovel/spec/audit/independent-verification-2026-11-25-verifier.md`
- `/home/fluke/Holonovel/docs/plans/2026-11-25-verifier-report/adjudication.md`

Budget: ≤10 read/glob/grep calls per dispatch; ≤40 total.

Assumptions the reviewers must challenge (not conclusions):

- that the four reported root causes are the whole defect set;
- that the transcript can be parsed mechanically from the specification;
- that the resource-address encoding change is client-safe;
- that the change set fits one commit;
- that the done bar is reachable in one session.

## Dispatch log

The artifact was amended between dispatches as findings were resolved. Each stage report
records the hash it actually read.

| # | Stage | Artifact sha256 | Outcome |
|---|---|---|---|
| 1 | zoom out | `bf4a24ba…426da763` | FAILED — 1 Blocker, 15 Major, 9 Nit |
| 2 | comprehension | `6b50809c…` (extract) | passed — faithful; 2 Major clarity, 4 Nit |
| 3 | zoom-out re-audit | `1c2280e5…65e356` | FAILED — 2 carried (R2 construction, token table) |
| 4 | design critic | `ae19d455…6bbeed` | FAILED — 1 Blocker, 3 Major, 6 Nit |
| 5 | structural critic | `ae19d455…6bbeed` | no Blocker; 7 Major, 8 Nit |
| 6 | style critic | `ae19d455…6bbeed` | 1 Major, 12 Nit |
| 7 | re-zoom | `93ac6f7a…a96e629` | FAILED — 1 Blocker, 8 Major, 6 Nit (all text-level remnants) |
| 8 | readiness + repair check | `a34dd63d…18ed889` | (pending) |

Deviation: the skill caps a cold pass at 7 reviewer dispatches and one re-audit per failed
stage. The user's standing instruction for this plan was "run as many reviews as it takes to
get a working plan", so the stage-1 re-audit and a third stage-1 check were folded into the
critics rather than repeated, and the dispatch count is recorded here rather than hidden.
