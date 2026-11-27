# Stage 2 — Comprehension

Reviewer: review (fresh context)
Plan sha256: ecf9ac58d174e903798a78f0540ab238c51b9f4fb1fd1368fc0ef52d8fe94b4b
Reads: 2 of 2

## Stage 2 paraphrase

1. **What and why.** A one-increment "roadmap runner": it advances `ROADMAP.md` items without a human typing plan/execute per item, while preserving the plan gate, the AAR, the one-increment rule, and push-on-demand. The loop is already gated; the missing piece is the startup boundary.
2. **Ordered steps.** P0 green baseline; P1 shared roadmap parser with priority/bullet/trigger/hash; P2 state module (queue, claim, ledger, lock, STOP, atomic writes, schema version); P3 `roadmap-next`/`roadmap-promote`; P4 runner state machine with fake worker and dry-run; P5 real `opencode run` adapter; P6 planner/builder agents; P7 telemetry, `roadmap-stats`, morning report; P8 gate-manifest row, package scripts, runbook, systemd examples; P9 verify and close with the AAR.
3. **Done.** All components in place; `test:roadmap` and `check:fast` pass; dry-run and fake-worker emit expected reports; a supersession test refuses a changed item; no real model run, no push, no roadmap item implemented; verified by self-tests, gates, and the named CLI checks.
4. **Not determinable.** Where the morning report is written or its format; the exact `plan-gate check` behavior; whether ten phases fit one session; timer installation beyond examples.

**Stage 2 assessment: faithful-with-gaps.** The done-bar is stated and reproduced; no garbling or artifact contradiction. The gaps are points 4.

## Comparison findings (brief vs plan)

- **[Blocker] [clarity]** The approval surface contradicts itself on what is being approved. §2 (plan.md:7) says "a scheduled job picks up the next item … executes it … commits locally," while §6 (plan.md:38) says "the first real roadmap run is the next increment, not this one," and the done bar (plan.md:399–400) forbids "no real model run … no first roadmap item." A reader approving §2 gets machinery only.
- **[Major] [clarity]** §4 (plan.md:24) says "only low-risk items auto-approve; everything else parks for you," but the plan's autonomy table (plan.md:264) auto-executes P1 when the cold pass finds no majors. The brief understates autonomy.
- **[Major] [clarity]** §6 (plan.md:38) approves "P1–P8 in this session"; the plan runs P0–P9 (plan.md:306, 345). The baseline phase P0 and verification/close P9 fall outside the approved range.
- **[Major] [clarity]** §5 (plan.md:31) says "About one day to build and test." The plan carries no effort estimate, and its ten phases add six scripts, two agents, a runbook, systemd units, and a full self-test suite. The sizing is unsupported by the artifact.
- **[Major] [clarity]** §2 (plan.md:9) promises "one morning report with time and token data," but no plan line names its path, format, or writer (only plan.md:241 "write the morning report" and plan.md:285 "one-line summary"). Verification has no check for it.
- **[Major] [clarity]** §1 (plan.md:4) records the question as "editor extension or the task board." The plan answers with a Vikunja board and a "guard plugin" (plan.md:73–75, 134); no editor extension is addressed anywhere.
- **[Nit] [clarity]** Steps in the plan absent from §2: P1 parser extraction and `check-roadmap` behavior preservation (plan.md:309–312); P2 lock/STOP/schema version (plan.md:314–316); P3 `--json`/`--dry-run` and duplicate-promotion handling (plan.md:318–320); P4 `WorkerLauncher` and `--fake-worker` (plan.md:322–326); P5 the `opencode run` adapter (plan.md:328–330); P6 the two agents by name (plan.md:332–335); P7 `roadmap-stats` (plan.md:337–339); P8 gate-manifest wiring and AGENTS table regeneration (plan.md:341–343); P9 this increment's own AAR and close (plan.md:345–348).
- **[Nit] [clarity]** Jargon in §1–3: `G2` and "harness" (plan.md:19), "weekly replenishment only" and "one work item in flight" (plan.md:13), "one-line ready queue" (plan.md:16), "stage-2 option" (plan.md:18), "calibration run" (plan.md:19). No command syntax or file paths appear in §1–3.
- **[Nit] [clarity]** §4's last entry (plan.md:28) breaks the required shape: "Case against doing this at all: … Likelihood: medium." omits the `You would notice … Guard: …` clauses the other four entries carry (plan.md:24–27).
- **[Nit] [clarity]** Header (plan.md:1) declares "Changes how the software behaves: no," while the plan adds `test:roadmap` to the gate manifest and regenerates the AGENTS gate table (plan.md:341–343, 365–366) — a change to the repository's gate surface.
- **[Nit] [clarity]** Plan-internal, visible from the extract: plan.md:105 says "Four of the five roadmap items are conditional," but the trigger table (plan.md:81–85) shows all five triggers as conditional events, three unmet. It does not affect the brief's §3 item-2 claim but weakens the extract's coherence.

## Unknowns

- Whether the Decision Brief standard permits a `Read time:` header field, the `**Recommend:**` closing line on each §3 decision, or the missing done-bar/acceptance section; the standard was outside the 2-read budget, so only the shape quoted in the dispatch was applied.
- Whether "Changes how the software behaves" means published-server behavior only; if so the header Nit dissolves.
- Whether the done bar fits one session: the plan gives no session or token estimate, and it sits against the plan's own 100k-token restart bound (plan.md:102–104). Not established either way.
- The extract's fidelity boundary: two reads show the extract body matches artifact lines 44–440 line-for-line, but the marker at plan.md:42 cannot be confirmed as the only content the prepare step dropped.
- `.holonovel-state` gitignore status (plan.md:159), `plan-gate check` semantics, and whether `AGENTS.md` table regeneration is mechanical are all asserted, unverified.
- Context note: project `AGENTS.md` and user instructions were injected into this session. Nothing in the findings rests on them, but isolation is weaker than the skill's contract assumes.

## Disposition

Clarity Blocker at Stage 2. Stop before Stage 3; correct the artifact and re-run Stage 2.
