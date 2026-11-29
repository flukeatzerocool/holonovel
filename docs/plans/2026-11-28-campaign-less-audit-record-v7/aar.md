# AAR — Campaign-less store audit carve-out

AAR: COMPLETE — every plan step ran in order, every step verification passed, and the
increment lands as one scoped commit. The only ugliness is environmental: five superseded,
untracked plan directories remain beside this one and are deliberately excluded.

## 1. What was supposed to happen

`docs/plans/2026-11-28-campaign-less-audit-record-v7/` proposed the carve-out closure for
AIP task 32: state in REQ-040a that a roster or Codex mutation made with no active Novel is
not recorded in `audit://novel` and carries its own provenance, lock that statement with T800
in `holonovel/scripts/test-context.ts`, correct the `manage_codex` description to name the
only audited branch (`import`), retire the ROADMAP item, resolve F-CTX-1, record the
standing non-goal, and refresh the three spec-derived generated artifacts. The done bar
required 26/26 context cases, 0 validator errors, green tool-surface gates, a resolved
non-goal with a REQ citation, a current register and index, a current assembled tree, and
`check:fast: PASS`.

## 2. What happened

- **Step 0 (baseline).** `npm run check:fast` → `49 passed, 0 failed`, `check:fast: PASS`,
  exit 0.
- **Step 1 (T800).** Added `readdirSync` to the `node:fs` import and a T800 case after the
  T794 refusal case. `npm --prefix holonovel run test:context` → `26 cases — 26 passed,
  0 failed`, with `ok T800/REQ-040a: campaign-less stores carry provenance and no Novel
  audit log`. The case asserts roster `created_at` parses and `created_by === "none"`,
  Codex `imported_at`/`codex_modified_at` parse, and `dataDir/novels` is absent or empty.
- **Step 2 (spec + assemble).** Appended the pinned sentence to REQ-040a and the T800 row
  after T799; `npm run assemble` wrote `holonovel.md` (SHA-256 `03998b2b…`, 14,555 lines)
  and updated the `build-phase-map.md` content hash to `2fcc9928…`. Body length check:
  no 800-character finding.
- **Step 3 (register).** `npm run validate -- --write-register` → `Register written`,
  `0 error(s), 315 warning(s)`, exit 0; 46 linkage rows baselined, 0 unbaselined.
- **Step 4 (validate).** `npm run validate:sdd` → `0 error(s), 315 warning(s)`. REQ-040a
  produced only the passive-voice and multi-conjunction warnings; no body-length or
  missing-`_Check:` finding.
- **Step 5 (description).** Replaced `survive restarts, and mutations are audited.` with
  `survive restarts; imports into an active Novel are audited.` — description now 986 bytes
  (under the 1,000-byte budget). Regenerated `tool-definitions.json`;
  `check-tool-definitions-sync` → in sync (37 tools).
- **Step 6 (budgets).** Measured `full 30265`, `standard 26278`, `small 1180` and wrote them
  to `holonovel/DECISIONS.md`; `surface-budget -- --write` then `surface-budget` →
  `PASS — full 30265 tokens; standard 26278/27239; small 1180/3027`.
- **Step 7 (replay).** `surface-replay` → exit 0, 46 intents, no defect line; artifact left
  untouched.
- **Step 8 (ROADMAP + non-goal).** Removed the `## Campaign-less audit record (P1)` section
  and added the `Non-Novel store audit chain` bullet to `holonovel/DECISIONS.md`;
  `check-roadmap` → OK, 6 sections.
- **Step 9 (register).** Removed the F-CTX-1 heading and bullet from `## Scheduled-roadmap`
  and appended the dated resolved entry; `check-registers -- --strict` → PASS.
- **Step 10 (index).** `check-req-index -- --write` → 1,330 rows; `check-req-index` → rows
  current. The REQ-040a row now cites `T8, T800`.
- **Step 11 (G7).** Regenerated the attestation; `check-g7-attestation` → current (84
  §5.12 bodies, 31/31 attested parents).
- **Step 12 (fingerprints).** Ran the exported `regenerateContractFingerprints`;
  `check-fingerprint-sync` → `Fingerprints in sync.`
- **Step 13 (starter).** `build:starter-novel` wrote `content/torre-nosferatu.json`;
  `check-starter-freshness` → PASS.
- **Step 14 (idempotence).** `npm run assemble` → same spec hash `03998b2b…`,
  `build-phase-map` hash `current`.
- **Step 15 (close).** Added the CHANGELOG block and this AAR;
  `check-loop-artifacts -- --lenient` → 0 errors (superseded untracked plan directories
  warn only).
- **Step 16 (card gate).** `npm run check:fast` → see the gate table below.

**Gate outcomes.**

| Gate | Token | Verdict |
|------|-------|---------|
| `check:fast` (baseline) | `check:fast: PASS` | 49/49 |
| `test:context` | 26 cases — 26 passed | passed (T800) |
| `validate:sdd` | 0 errors | passed |
| `check-tool-definitions-sync` | in sync | passed |
| `surface-budget` | PASS | full 30265, standard 26278/27239, small 1180/3027 |
| `surface-replay` | exit 0 | passed, 46 intents |
| `check-roadmap` | OK | passed, 6 sections |
| `check-registers -- --strict` | PASS | passed |
| `check-req-index` | 1330 rows current | passed |
| `check-g7-attestation` | current | passed |
| `check-fingerprint-sync` | in sync | passed |
| `check-starter-freshness` | PASS | passed |
| `check-loop-artifacts -- --lenient` | 0 errors | passed |
| `check:fast` (final) | `check:fast: PASS` | 49/49 |

## 3. What went right

- The behavior lock came first. T800 proved the provenance fields and the absent Novel
  directory on the pre-edit tree, so the REQ sentence describes code that already behaves
  that way rather than asserting a future.
- The plan's ordering held: assemble → write register → validate → write index → re-assemble.
  No freshness check failed, and the Step 14 re-assembly was byte-identical.
- The description correction is narrowly true: it names `import`, the only audited
  `manage_codex` branch, instead of the v5 overclaim.
- The carve-out is scoped to the campaign-less path, so `roster_remove` with an active Novel
  still audits (`holonovel/src/index.ts:5582`) and no sentence contradicts the code.
- The scope held: no new tool, no new persisted state group, no save-format change. The
  server-side audit ring remains a recorded non-goal rather than an unplanned build.

## 4. What went wrong

- **Proofread-warning count drifted.** `validate --write-register` reported `proofread
  register records 293 warnings; live run produced 302` (warning, not error). The added
  sentence contributes passive-voice and multi-conjunction findings; the plan allowed
  warnings, and the register structure gate passes. No action this increment.
- **Superseded untracked plan directories.** `docs/plans/2026-11-28-campaign-less-audit-
  record-v2/` through `-v6/` have no `aar.md`; the strict `check-loop-artifacts` (full gate
  and push pipeline) flags them. They are outside this increment and excluded from the
  commit; the card gate is the lenient fast mode.
- **Pre-existing untracked/modified harness files.** `.opencode/agents/aip-plan-reviewer.md`
  and `.opencode/agents/aip-verifier.md` were already modified at claim time and are not part
  of this increment; the commit is path-scoped rather than `git add -A`.

## 5. Session performance

- **Outcome vs done bar.** All eight done-bar items are met: 26/26 context cases, 0
  validator errors, green surface gates, the non-goal and register resolutions, current
  generated artifacts, one scoped commit, and `check:fast: PASS`.
- **Scope adherence.** Changed files are exactly the plan's expected set (plus the two
  optional baselines left untouched). No out-of-plan edit.
- **Verification quality.** Every step ran its own gate; the final gate re-ran the whole fast
  suite. T800 asserts persisted state and the absent directory, not prose.
- **Rework.** None in the implementation. The only repeats were the read-only re-runs
  (`validate:sdd` filtered by grep, `assemble` idempotence).
- **Cost and effort.** One implementer session; two full `check:fast` runs plus the focused
  gates; the spec delta is one sentence, one appendix row, one description clause, and the
  derived artifacts.
- **User intervention.** None mid-execution; the card carried the approved plan.

- **Planning-phase intervention.** 1 — one operator replan at 17:34 UTC.

## 6. Findings

| ID | Finding | Disposition |
|----|---------|-------------|
| F-CTX-1 | A roster-only or codex-only creation left no audit record and no normative carve-out. | Resolved in increment — REQ-040a names the carve-out and T800 locks it (`spec/audit/review-register.md`). |
| F1 | The proofread-warning count is 9 above the recorded baseline after the spec sentence. | Closed-P3 — warnings are informational, the register structure gate passes, and the sentence is pinned by the plan. |
| F2 | Superseded plan directories v2–v6 have no AAR and would redden the strict loop-artifact gate. | Deferred-by-user — operator removes them before publication; excluded from this commit. |

No new project action items.

## 7. Auto-remediation loop

Not requested; report only.

## 8. Invocation audit

Loaded: none. This session ran under the AIP implementer card protocol rather than a chat
skill invocation; the card bound it to the approved plan artifact and the harness comment
contract.

Expected shape: approved plan → execute steps → STEP comments → HANDOFF → Verify.

## Changelog entry

**Title:** Campaign-less store audit carve-out

**Summary:** A roster or Codex mutation made with no active Novel is now a named carve-out
from the Novel audit chain instead of an undocumented gap. `audit()` appends only through the
active Novel, so the two campaign-less creates already record their own provenance; REQ-040a
now states that scope, and a live harness case locks it.

- Add the REQ-040a carve-out: a roster or Codex mutation with no active Novel is not recorded
  in `audit://novel`, and the entry carries `created_at`/`created_by` (roster) or
  `imported_at`/`codex_modified_at` (Codex)
- Add T800 to `test:context`, asserting both campaign-less creates persist provenance and
  leave no `novels/` directory
- Correct the `manage_codex` description: imports into an active Novel are audited, not every
  mutation
- Record the standing non-goal in `holonovel/DECISIONS.md` and retire the ROADMAP
  "Campaign-less audit record" item
- Resolve review finding F-CTX-1; refresh the coverage register, requirement index, surface
  budgets, G7 attestation, contract fingerprints, and starter Novel
- `test:context` 26/26; `check:fast` PASS

LOOP PAUSED
