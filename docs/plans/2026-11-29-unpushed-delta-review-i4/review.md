# Review — I4: automation and plan artifacts

**Scope:** the 10 C4 paths (four AIP prompts, runbook, root docs) and the 101
C5 paths (95 `docs/plans`, six `spec/audit`). 26 plan/AAR pairs deep-read; the
other 69 plan paths structurally inventoried.
**Mode:** drift + artifact review; no source edit.

## Overall assessment

**Status:** 0 Critical, 4 Major, 1 Minor, 2 Info. The plan/AAR contract is
mechanically sound: 19 increment directories pass `check-loop-artifacts` with 0
errors, nine evidence sidecars validate, and the audit registers are clean. The
automation's operator documentation and self-measurement are behind the run:
the runbook still says the first supervised card has not started, the AARs call
planning-phase replans "no user intervention," and the plan-review prompts
still omit the anchor libraries that caused the recurring Files-expected gap.

## Drift

1. **A-1 Major `stale-doc`** — `docs/roadmap-automation.md:63-66` says "A2 is
   the first supervised card; it waits for your plan approval and your
   acceptance." A2 ran on 2026-11-28: six cards were accepted, nine increments
   shipped, and the board carries the acceptance comments. The runbook's "Next"
   section is a snapshot of the pre-run state.
2. **A-3 Major `stale-doc`** — the 2026-11-28 AARs report "User intervention:
   None" (`docs/plans/2026-11-28-ruleset-creation-workflow-v3/aar.md:106` and
   the index-split AARs), while the board records operator replans at 22:57,
   23:13, and 23:25 on card 41, plus 21:34/21:44 on card 34 and 20:52 on card
   38. The AAR field is scoped to the implementer session, but the card-level
   performance record undercounts planning-phase intervention.

`drift-report DRIFT 2. [automation docs] — claims 9/11`
Classes: stale-doc 2 · code-ahead 0 · both-wrong 0 · unverifiable 2.

## Major findings

1. **A-2** `docs/roadmap-automation.md:52-53` — the runbook says every imported
   card carries `A2-review`, `v-manual`, and `blast-med`, "so no card can
   auto-accept," but never explains how to opt a card into the design's
   `v-tests`/`v-register`/`v-build` auto-accept path (harness README, design
   §17.4). The 2026-11-28 batch was 100% manual, so the 70% unattended target
   was unreachable by construction. The runbook needs an explicit label-policy
   section and a sample `v-build`/`blast-low` card path.
2. **A-3** — see the drift entry. Two 2026-11-28 AARs (`g0b`, `tin-lanterns
   v3`) use `## 5. What went right` and have no session-performance section;
   the rest use `## 5. Session performance`. The I8 plan's stable section
   title fixes the shape, but the performance data still needs the
   planning-phase intervention count.
3. **A-4** `.opencode/agents/aip-planner.md:39-50` and
   `aip-plan-reviewer.md:94-106` enumerate generated outputs (`holonovel.md`,
   `build-phase-map`, g7, fingerprints, starter, tool definitions) but not the
   holosuite anchor libraries. Task 41's plan omitted the anchor files and its
   AAR recorded the class as P3 `Closed-P3`; task 30 and task 38 v1 hit the
   same class. The prompt update in `51da2a9` fixed generated outputs but left
   anchors out. This is the recurring gap I1 (SR-1/SR-5) and I6 target.

## Minor findings

1. **A-5** — `check-loop-artifacts --json` reports 0 errors and 21 warnings,
   all "plan.md has no `**Done bar:**` line" for older increments. The new
   increments have the line; the warning set has no baseline and no owner.
   Record as a baseline, or add the missing Done-bar line to the 21 plans.

## Info

- **A-6** `ROADMAP.md` is empty (only `## Non-goals`). The runbook's import
  step creates one card per section, so the next import is a no-op. The runbook
  should say how to add a scheduled section before importing.
- **A-7** The AAR invocation audits mark `build-review` and
  `independent-review` as "miss — sanctioned AIP substitute"
  (`docs/plans/2026-11-28-index-split-7/aar.md:117-118` and siblings). The
  substitution is real and documented in design §17.4, but repeating the
  disclaimer per card obscures the one central fact; state it once in the AIP
  runbook.

## Clean checks

- **Plan contract** — `check-loop-artifacts --json`: 0 errors, 21 warnings; 19
  changed increment directories, 57 plan/tasks/AAR paths.
- **Evidence sidecars** — nine `evidence.json` files hash/schema-validate.
- **Registers** — `check-registers` PASS (131 grandfathered no-date rows);
  `check-traceability` 1,566 rows, 0 stale; `check-req-index` 1,331 rows;
  `check-anchors` current.
- **C4 docs** — README markers, AGENTS gate table, and CHANGELOG date are
  current after `8f9dc1c`.
- **Auxiliary paths** — 29 `plan.cold`/report/note paths classified; no
  unfiled AAR in a shipped increment.

## Probe results

| Check | Result |
|---|---|
| `check-loop-artifacts --json` | 0 errors, 21 warnings |
| `check-registers` | PASS |
| `check-traceability` | 1,566 rows, 0 stale |
| `check-req-index` | 1,331 rows current |
| `check-anchors` | current |
| `check-roadmap` | 1 section, OK |

## Finding index

| ID | Severity | Location | Disposition |
|---|---|---|---|
| A-1 | Major | `docs/roadmap-automation.md:63-66` | Open — I5 |
| A-2 | Major | `docs/roadmap-automation.md:52-53` | Open — I5 |
| A-3 | Major | six 2026-11-28 AARs; board record | Open — I5 |
| A-4 | Major | `aip-planner.md:39-50`, `aip-plan-reviewer.md:94-106` | Open — I5 |
| A-5 | Minor | 21 increment `plan.md` files | Open — I5 |
| A-6 | Info | `ROADMAP.md` / runbook import | Record-and-close |
| A-7 | Info | AAR invocation audits | Record-and-close |

`code-review: 0 Critical, 4 Major, 1 Minor, 2 Info.`
`code-review complete.`
`drift-report DRIFT 2. [automation docs] — claims 9/11`
