# Cold-pass scope

Prepared: 2026-11-27
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-automation/plan.md
Artifact sha256: 61852a2ae9b82f0cd7932e540aadfd961a2e8fd55e3ed4989b03709a8f584d59
Plan-only extract: /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-automation/plan.cold/00-plan-only.md
Extract sha256: ec2c42783c905d8868967f11dc4d02a3598e3adc2dd5499f18b4380dcd08298d

Version: v4 after the Stage 1 re-audit's Blockers and Majors were corrected.
Stage 3 critics and Stage 5 readiness run against this version. The earlier
stage reports remain supporting evidence.

## Budget

- Stage 1: 10 reads.
- Stage 2: 2 reads (extract, then brief).
- Stage 3: three reviewers, 8 reads each (24 total).
- Stage 5: 8 reads.
- Total cap: 40 reads at standard depth.

## Paths handed out

Existing targets only. The plan's "Files expected" marks new files; they do
not exist yet and are not handed out.

- /home/fluke/Holonovel/ROADMAP.md
- /home/fluke/Holonovel/docs/plans/README.md
- /home/fluke/Holonovel/scripts/check-roadmap.ts
- /home/fluke/Holonovel/scripts/status.ts
- /home/fluke/Holonovel/scripts/lib/loop-artifacts.ts
- /home/fluke/Holonovel/scripts/check-loop-artifacts.ts
- /home/fluke/Holonovel/scripts/lib/gate-manifest.ts
- /home/fluke/Holonovel/scripts/run-gates.ts
- /home/fluke/Holonovel/package.json
- /home/fluke/Holonovel/AGENTS.md
- /home/fluke/Holonovel/.gitignore
- /home/fluke/Holonovel/docs/plans/2026-11-26-g2-golden-replay/plan.md
- /home/fluke/Holonovel/spec/appendices-reference.md
- /home/fluke/Holonovel/spec/appendices-fixtures.md
- /home/fluke/Holonovel/docs/plans/2026-11-26-independent-verification-h8-g6/aar.md

## Standards

- /home/fluke/.config/opencode/skills/plan-review/references/decision-brief.md

## Notes

- The preflight sidecar reports two absolute-path warnings, `/api/session/`
  and `/context`. They are fragments of the session-context API route the plan
  cites, not filesystem paths.
- The new scripts, agents, and runbook are expected to be absent. A missing
  new path is not a stale target.
