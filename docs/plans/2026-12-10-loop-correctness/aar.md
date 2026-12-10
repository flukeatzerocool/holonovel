# AAR — loop correctness and open-set drain

**Status:** complete — increment A of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 1 (git revert).

## What was supposed to happen

Make the terminal token the last standalone token, add five regression tests,
normalise the 16 non-conforming AARs, give the 14 open increments a terminal
disposition, and report the open count.

## What happened

- The parser now takes the last standalone `LOOP PAUSED` / `LOOP OPEN` line,
  optionally backticked and/or with a trailing period, and falls back to the last
  textual mention with a warning. Five cases cover prose-before-terminal,
  backticked, last-wins, inline fallback, and the false-open shape.
- The dry run over 171 records (170 archive + this increment) found two records
  whose first match differs from the terminal reading: `secret-relationship`
  (prose OPEN, terminal PAUSED) and `i5` (no standalone; last mention PAUSED).
  `i5` is intentionally OPEN, so its normalisation appends `LOOP OPEN`; without
  that, the fallback would have closed it.
- Normalised 16 AARs. The plan said "five consistently PAUSED"; the measured
  count is **six** (full-review-p3b3, 5-21-5-23, audit-condition-vow, req-124,
  trust-core-authorization, trust-core-output). The other ten are OPEN,
  including i5. Recorded as a deviation.
- Nine open increments now carry a `## Loop disposition (2026-12-10)` section
  and `LOOP PAUSED`: loop-cadence, package-build-update, unscoped-surface,
  override-hint, clock-combat, social-graph, assertion-repair,
  release-hardening, seam-drift. Social-graph F1 is scheduled on `ROADMAP.md`;
  release-hardening's skill miss is SK-45. The five I1–I5 increments remain
  `LOOP OPEN` under the programme AAR.
- `loop-audit` and `status` report the open count; `status` now prints
  `open increments: 5` after this increment closes.

## Findings

| Finding | Disposition |
|---|---|
| F1: plan text said five PAUSED AARs; the measured count is six | Resolved: normalised six; recorded here |
| F2: i5's last textual mention is PAUSED although it is intentionally OPEN | Resolved: appended `LOOP OPEN`; the dry run caught it |
| F3: sixteen AARs had no standalone token | Resolved: all 16 normalised; fallback count is 0 |
| F4: nine open increments had no terminal disposition | Resolved: dispositions written; five programme increments remain open |
| F5: release-hardening's skill miss had no SK row | Resolved: SK-45 added (user-level register, uncommitted) |
| F6: social-graph F1 had no roadmap item | Resolved: `ROADMAP.md` section added |

## Verification

- `npm run test:loop-artifacts` → passed (five new cases).
- `npm run typecheck` → passed.
- `npm run check-registers` → PASS.
- `npm run check-roadmap` → OK (3 sections).
- `npx tsx scripts/check-loop-artifacts.ts --lenient` → 0 errors, 24 warnings
  (pre-existing missing Done bar).
- `npx tsx -e 'listIncrements(...)'` → 171 increments, 6 open (the five I1–I5
  plus this increment), 0 fallback.
- `npx tsx scripts/loop-audit.ts --write` → wrote the snapshot.

## Session performance

- **Outcome vs done bar.** Met: the parser, tests, normalisation, dispositions,
  open count, and gates are in place; this AAR is the last step.
- **Scope adherence.** Increment A only; the programme file is the only
  non-increment addition.
- **Verification quality.** Targeted tests, a full dry run over the corpus, and
  the register/roadmap gates. The fast gate runs at close.
- **Rework.** One plan-count correction (five → six) and one normalisation fix
  (`i5`); no code rework.
- **Cost and effort.** One session; one parser edit, five tests, 20 AAR edits,
  two report scripts, one roadmap item.
- **Planning-phase intervention.** The programme cold pass failed once and
  passed on the diff re-review; four non-blocking nits were applied as recorded
  amendments.
- **User intervention.** One: "execute plan."

## Changelog entry

**Title:** Loop token and open-set drain

**Summary:** The loop contract now reads the terminal token as the last
standalone line, so an earlier prose mention can no longer mark a closed
increment open. Sixteen AARs carry a standalone token, nine stale open
increments carry a terminal disposition, and the status report shows the open
count.

- Reads the last standalone `LOOP PAUSED` / `LOOP OPEN` line; a prose mention is
  not terminal, and a missing standalone token warns on the fallback.
- Adds five regression tests, including the false-open shape where prose says
  OPEN and the file ends PAUSED.
- Normalises 16 AARs and closes nine stale OPEN increments with a recorded
  disposition; the five programme increments remain open.
- Schedules the social-graph F1 coupling on `ROADMAP.md` and records the
  changelog-skill miss as SK-45.
- Reports the open count in `status` and `loop-audit`.

LOOP PAUSED
