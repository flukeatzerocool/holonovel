# AAR — I6: derived-surface completeness

**AAR: PASS** — the Files-expected checker, its seven-case self-test, the fast
gate, and the planner/reviewer rules are in place. The dry run flags the three
known plan omissions plus this program's own I5 plan; no clean plan is rejected.
A-4 is resolved.

## 1. What was supposed to happen

I6 turned the recurring Files-expected gap into a deterministic check: parse a
plan's Files expected, require the generated/derived surfaces each trigger
rewrites, require the four holosuite anchor libraries on an `index.ts` line
shift, wire the self-test into the fast gate, and make the planner/reviewer run
the checker.

Done bar: checker + self-test + gate + prompts; dry run flags the known
omissions and no clean plan; `check:fast` 51/51.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `scripts/lib/derived-surfaces.ts` parses Files expected/excluded and applies spec, version, anchor, and starter rules |
| 2 | `scripts/check-plan-blast-radius.ts` supports `--plan`, `--all`, `--since`, `--base`, `--json`, `--help` |
| 3 | Self-test 7/7: parse, each rule, exclusion, no section, date filter |
| 4 | Dry run over post-2026-11-28 plans: four findings — task 30 (version), task 38 v1 (spec), task 41 (anchors), and I5 (anchors, a true positive) |
| 5 | `test:plan-blast-radius` wired fast/full; AGENTS table regenerated; `check-gate-table` PASS |
| 6 | Planner/reviewer prompts name the anchor libs and the checker; runbook section added |
| 7 | Discipline PASS; quality 150 scripts/0 hard; `check:fast` 51/51 |

### Verification

| Check | Result |
|---|---|
| `test:plan-blast-radius` | 7/7 |
| Dry run `--all --since 2026-11-28` | 4 findings; no clean plan flagged |
| `check-gate-table` | PASS |
| `check-script-discipline` | PASS |
| `check-script-quality` | 150 scripts, 0 hard |
| `check:fast` | 51/51 PASS |

## 3. What went right

- The checker reproduces the three known omissions and catches I5's own anchor
  omission, proving it would have caught the gap before review.
- The rules are trigger-based, so a spec edit does not force a version bump and
  a byte-identical regeneration is not treated as missing.
- `## Files excluded` gives a documented escape for a deliberate exception.
- The self-test is fast and the new gate is 1/51 of `check:fast`.

## 4. What went wrong

- The first parser version captured an empty section because `\s*$` consumed
  the bullet list; the self-test caught it before the dry run.
- The first rule set flagged the tin-lanterns v3 plan for fingerprints and tool
  definitions that were byte-identical; the dry run exposed the false
  positives, and the rule was narrowed to the surfaces that actually rewrite.
- I5's plan omitted the anchor files it edited; the checker now reports that as
  a true positive rather than baselining it.

## 5. Session performance

- **Outcome vs done bar.** Met: 7/7 self-test, 4 classified dry-run findings,
  51/51 fast gate.
- **Scope adherence.** New scripts, manifest/package, AGENTS, two prompts, the
  runbook, and the I6 artifacts.
- **Verification quality.** The self-test exercises each rule and the date
  filter; the dry run is the corpus check.
- **Rework.** One parser fix and one rule narrowing, both caught by the
  self-test/dry run.
- **Cost.** Three script runs plus `check:fast`.
- **Planning-phase intervention.** None.
- **User intervention.** None during I6.

## 6. Findings

- **A-4 resolved** — the anchor libraries and generated surfaces are now
  mechanically checked and named in the planner/reviewer prompts.
- The three known plan omissions are confirmed; I5's own anchor omission is a
  true positive.
- No new project findings.

## Changelog entry

**Title:** Plan blast-radius checker: derived surfaces and anchor rules

**Summary:** A plan that names a trigger path now fails a deterministic check
if it omits the generated surfaces or anchor libraries that trigger rewrites.

- Add the derived-surface rules, the checker CLI, and a seven-case self-test
- Wire `test:plan-blast-radius` into the fast/full manifest
- Require the checker in the planner and reviewer prompts
- Add the runbook section and the AGENTS gate table row

LOOP PAUSED
