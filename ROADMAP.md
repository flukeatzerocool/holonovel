# Roadmap

<!--
  Admission rule: a `## <title>` section is a scheduled work item. It needs an
  action a maintainer can take, 1–3 bullet lines, and a `**Trigger:**` line
  naming what starts the work or what closes it. Priority order, P0 first;
  remove a section when the work ships (it moves to CHANGELOG.md).

  Standing facts are not roadmap items: accepted tradeoffs, by-design
  limitations, and out-of-scope tracks are recorded in `holonovel/DECISIONS.md`,
  and `## Non-goals` is the pointer to them. `npm run check-roadmap` enforces
  this rule; `## Non-goals` is exempt.
-->

## REQ evidence linkage (P2)

- Admit a declared gate kind or give each uncovered REQ a T-named assertion, closing the citations that no script cites.
- Extend the linkage predicate only where a real assertion exists, and keep the baseline dispositions reviewed.

**Trigger:** the next coverage-register refresh that leaves a bucket-C REQ without a named assertion.

## Hardening programme (P1)

- Execute `docs/plans/2026-12-21-infobroker-hardening-programme.md` increment by increment (A–K, L1–L4), each as its own approved plan and single commit.
- Keep the increment records local under `.holonovel-state/plans/` and update the programme record at each close; stop at the first red baseline or failed gate and report it.

**Trigger:** the programme plan is approved; starts with the next fresh session and closes when all fifteen increments land or the programme stops at a recorded stop point.

## Review remediation programme (P1)

- Execute `docs/plans/2026-12-22-review-remediation-programme.md` increment by increment (A–G), each as its own approved plan and single commit.
- Keep increment records local under `.holonovel-state/plans/`, record terminal dispositions in `spec/audit/review-register.md`, and stop at the first red baseline or failed gate and report it.

**Trigger:** the programme plan is approved; starts with the next fresh session and closes when all seven increments land or the programme stops at a recorded stop point.

## Novel play fidelity programme (P1)

- Execute `docs/plans/2026-12-22-novel-play-fidelity-programme.md` increment by increment (A–J), each as its own approved plan and single commit.
- Keep increment records local under `.holonovel-state/plans/`, keep saves, rulesets, and scenario data out of git, and stop at the first red baseline or failed gate and report it.

**Trigger:** the programme plan is approved; starts with the next fresh session and closes when all ten increments land or the programme stops at a recorded stop point.

## Convert/Build remediation programme (P1)

- Execute `docs/plans/2026-12-27-convert-build-remediation-programme.md` increment by increment (A–J), each as its own approved plan and single commit.
- Keep increment records local under `.holonovel-state/plans/`, record terminal dispositions in `spec/audit/review-register.md`, and stop at the first red baseline or failed gate and report it.

**Trigger:** the programme plan is approved; starts with the next fresh session and closes when all ten increments land or the programme stops at a recorded stop point.

## Convert/Build remediation II programme (P1)

- Execute `docs/plans/2026-12-29-convert-build-remediation-ii-programme.md` increment by increment (A–F), each as its own local approved plan and single commit.
- Keep increment records local under `.holonovel-state/plans/`, record terminal dispositions under `CBR2-R1`–`CBR2-R14` in `spec/audit/review-register.md`, keep commercial PDFs and converted passes out of git, and stop at the first red baseline or failed gate and report it.

**Trigger:** the programme plan is approved; starts with the next fresh session and closes when all six increments land or the programme stops at a recorded stop point.

## Web-source blind pilot D (P1)

- Run the D&D 5e blind/holdout pilot from the pinned snapshot in the bubblewrap sandbox per the approved web-source plan increment D (out-of-repo run root, sealed blind report, aggregate summary only).
- Keep all ruleset pages, question text, and question banks out of git and add no numeric cutoff without a measured-default record.

**Trigger:** the web-source implementation commit lands; closes when the pilot's manifest and sealed reports exist out-of-repo with the aggregate summary recorded.

## Torre Nosferatu follow-ups (P1)

- Run the observed human sessions in `holonovel/scripts/playtest/observed.md` (five players, two sittings) and fold the failed-probe log into the authoring brief.
- Fix the parser's substring fallback so an unknown noun stops answering with a carried object (`holonovel/src/world/parser.ts:751-753`; measured 2026-12-12).

**Trigger:** the observed human sessions are run; the parser fallback remains after the 2026-12-13 re-authoring.

## Non-goals

Authoritative list and rationale: `holonovel/DECISIONS.md` § Non-goals.
