# Cold-pass scope — AIP program plan (v5)

Prepared: 2026-11-27
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-aip/plan.md
Artifact sha256: c302b2bfca96a0b44b75e8a98ebe0f8d56652be797d6fbdfb9c9f36d1a287285
Plan-only extract: /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-aip/plan.cold/00-plan-only.md
Extract sha256: 237d2408deeac62489d8420b87f5be937bd3627a7a141b0db10f8cbd772ed660

Version: v8. Stage 1 and Stage 2 ran on the superseded A1 draft and the v4
program plan; Stage 2 was re-audited to a faithful paraphrase; Stage 3 ran
three critic lenses; Stage 4 re-zoomed the fixes; Stage 5 is the readiness
gate. The executable scope is A1a → A1b → A1c, with A2 as its own increment
after the user's approval. Plan length is 150 lines, the repository bound. The tasks file was rewritten to close the Stage 5 readiness findings; a targeted readiness re-audit is the last check.

## Budget

- Stage 2 re-audit: 2 reads.
- Stage 3: three reviewers, 8 reads each (24 total).
- Stage 5: 6 reads.
- Total for this continuation: 32.

## Paths handed out

Holonovel:
- /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-aip/plan.md
- /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-aip/tasks.md
- /home/fluke/Holonovel/ROADMAP.md
- /home/fluke/Holonovel/docs/plans/README.md
- /home/fluke/Holonovel/scripts/check-roadmap.ts
- /home/fluke/Holonovel/scripts/lib/gate-manifest.ts
- /home/fluke/Holonovel/package.json
- /home/fluke/Holonovel/AGENTS.md
- /home/fluke/Holonovel/.gitignore

AIP harness (read-only; outside the Holonovel repo):
- /home/fluke/Vikunja/harness/README.md
- /home/fluke/Vikunja/harness/src/config.ts
- /home/fluke/Vikunja/harness/src/artifact.ts
- /home/fluke/Vikunja/harness/src/preflight.ts
- /home/fluke/Vikunja/harness/src/dispatch.ts
- /home/fluke/Vikunja/harness/src/provision-bots.ts
- /home/fluke/Vikunja/harness/src/vikunja.ts
- /home/fluke/Vikunja/harness/src/verify-registry.ts
- /home/fluke/Vikunja/design/agent-increment-pipeline.md

Standards:
- /home/fluke/.config/opencode/skills/plan-review/references/decision-brief.md

## Notes

- Reviewers must not read `plan.cold/` or any prior review report; the cold
  pass must reach its own conclusions.
- `/home/fluke/Vikunja` is not a git repository; the plan now records files
  instead of a commit.
- The Holonovel baseline is green: `npm run check:fast` → `check:fast: PASS`
  (48 passed, 0 failed). The harness baseline is 77 passing tests.
- Docker is unavailable to this user; podman works and the Vikunja images are
  present. The plan depends on podman.
