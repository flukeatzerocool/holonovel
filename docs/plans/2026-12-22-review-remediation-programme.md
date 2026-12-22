Depth: standard · Changes how the software behaves: yes · Read time: ~8 min

## 1. What you asked for
*Did I get this right?*
You want one plan, split into reviewable increments, that fixes every finding from the December follow-up review and implements the agreed recommendations, including a default US English language setting that a user can change through configuration.

## 2. What changes for you
*Is this the change you expected?*
- Default configuration values are documented and checked consistently, including the three settings whose explicit defaults were missing or not machine-readable, and the language default.
- A user can select the output language in the existing client configuration; US English remains the default and invalid values fall back safely.
- Compressed campaign saves update correctly, and a newer-format save stays protected and readable.
- The deterministic play-quality check actually verifies its examine coverage and skipped-room claim.
- Coverage exemptions cannot be bypassed after a save changes, and the goal-evidence page reports current numbers.
- Temporary directories, the ruleset-directory setting, the single free-space warning, and the advisory audit script behave consistently.
- Shared server state is reachable without circular module dependencies.
- Seat labels remain campaign-scoped: the Editor seat stays the default authoring seat, and play assumes a human player with an AI game master unless the user says otherwise.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: measured-default rule; single configuration table; badge ruling (campaign-scoped seats, Editor default unchanged, human player plus AI game master as the play assumption).
1. **The language option is an existing client-configuration environment option, defaulting to US English, and it governs narrative and prompt language only.** *Rejected:* a new settings file, full translation of built-in diagnostics, and a per-campaign override. Why: the existing environment configuration is the one configuration surface; translating every built-in message is a separate project. **Recommend: environment option, narrative and prompt language only.**
2. **Keep current safety and retention defaults; correct the guide and add the missing explicit defaults instead of changing behavior without measurements.** *Rejected:* flipping safety gates or choosing finite ledger caps now. Why: the measured-default rule requires before/after evidence and a rejected alternative. **Recommend: document current defaults and add explicit defaults only.**
3. **Fix each finding in its own increment, with the entry-point cleanup last.** *Rejected:* one combined remediation commit. Why: each increment gets a red test, a clean rollback, and a recorded review. **Recommend: seven increments in dependency order.**

## 4. What could go wrong
*[my homework]*
- **A language directive changes default prompt output and breaks prompt-length checks.** You would notice failing briefing or prompt tests. Guard: leave default US English output unchanged and test the non-default directive separately. Likelihood: low.
- **Rewriting a compressed save loses its compression or corrupts bytes.** You would notice a failed round-trip test or a save that no longer loads. Guard: magic-byte decode, compression-preserving write, and a gzip reconcile fixture. Likelihood: medium.
- **Adding a requirement shifts generated artifacts and a stale hash fails a gate.** You would notice fingerprint, coverage, requirement-index, or performance-record failures. Guard: name every regeneration command in the language increment and run the full gate. Likelihood: medium.
- **Moving shared server state breaks initialization order.** You would notice startup errors or a failing full server suite. Guard: red cycle guard first, then run the full suite and typecheck. Likelihood: medium.
- **Case against doing this at all:** most of these findings are maintenance or safety-path issues, not new play features; a large programme competes with product work. Guard: stop after any increment; each leaves a green tree. Likelihood: low.

## 5. What it costs
*[my homework]*
- Seven increments, one session and one commit each, plus review — estimated.
- No new dependencies; two increments edit the specification and refresh generated artifacts — known.
- Rollback: one revert per increment; every increment is reversible — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approve the seven-increment scope and order.** Default: execute A–G in order and stop after any increment.

<!-- end decision brief -->

# Review remediation programme — 2026-12-22

**Done bar:** each increment A–G lands as its own commit with a local `plan.md`, `tasks.md`, and `aar.md` ending `LOOP PAUSED`; each increment's named red test was observed failing before its fix and its acceptance commands pass post-edit; the final tree passes `npm run check`, `npm --prefix holonovel run test:all`, `npm run check-gate-table`, `npm run check-registers`, `npm run check-goal-evidence`, and `npm run check-upgrade-compat`; every finding below has a terminal disposition.

**Scope:** the review findings RR-2026-12-22-CR-1 through RR-2026-12-22-CR-10 and the accepted recommendations from the 2026-12-22 review: configuration defaults parity, the language setting, compressed-save reconciliation, play-quality gate integrity, branch-baseline and goal-evidence accuracy, cleanup, and entry-point cycle removal.

**Out of scope:** a user settings file, full localization of built-in diagnostics and tool descriptions, per-campaign language overrides, changing safety or retention defaults, new gameplay mechanics, and rewriting historical plans.

## Preflight evidence

All Holonovel premises are `repo` evidence read on 2026-12-22 unless marked `user`.

- **Baseline.** `npm run check:fast` passes 70/70; `npm run check-upgrade-compat` passes with 24 informational default changes; `npm run check-goal-evidence` passes. `npm run status` reports 17 unpushed commits, the last pipeline stopped at `verify_deploy` on 2026-12-13, and five open increments dated 2026-11-29. Before increment A, re-run `npm run status` and `npm run check:fast`; if red, stop and fix the baseline as its own separate commit before starting A.
- **RR-2026-12-22-CR-1.** `scripts/lib/config-defaults.ts:77-83` recognizes only simple `configInt`/`configBool`/`configNumber` literals and `??` fallbacks; `:121` is dead because `match[0]` starts with `(`; `:155` picks the alphabetically first code default instead of reporting conflicts. `holonovel/src/core/limits.ts:14-19` defines a local `envInt` and `:22-33` uses it; `holonovel/src/core/server-helpers.ts:1160` calls `normalizeProfile(process.env.TTRPG_SURFACE_PROFILE)`; `holonovel/src/core/state.ts:935-938` chooses the badge default with an `if`; `holonovel/src/tools/combat-states.ts:1898` nests `configInt` calls. `spec/04-runtime.md:152` and `:169` lack explicit defaults for `TTRPG_MAX_SNAPSHOT_DEPTH` and `TTRPG_MAX_BRIEFING_TOKENS`; `TTRPG_BADGE` at `:136` states the default in prose but `parseSpecDefault` (`scripts/lib/config-defaults.ts:110-127`) cannot parse it.
- **RR-2026-12-22-CR-2.** `holonovel/scripts/playtest-quality.ts:287-288` copies `examine_count` and `skipped_rooms` from the walk fixture; `:291` discards `--json`; `scripts/lib/play-quality.ts:114-165` compares only the eight metrics. The deterministic walk has 29 examine commands and one skipped room (`scripts/fixtures/quality/deterministic-walk.json`).
- **RR-2026-12-22-CR-3.** `holonovel/src/core/state.ts:213-220` includes `.json` files but parses them as raw UTF-8; `:278` and `:319` also call `JSON.parse(fs.readFileSync(..., "utf-8"))`; `:298` writes plain text. Compressed Novels are stored at `<slug>.json` with gzip bytes (`:3295-3297`), so reconciliation cannot classify, refuse, or preserve them. `scripts/migrate-user-data.ts` has the same raw parse and plain write.
- **RR-2026-12-22-CR-4.** `docs/goal-evidence.md:10` says “65-command server suite” while `AGENTS.md:415` and `scripts/lib/gate-manifest.ts:402` say 66 commands; `docs/goal-evidence.md:14` says “30658 full-surface tokens” while `holonovel/tool-definitions.json` and `spec/audit/performance-record.json` record 31823. `scripts/check-goal-evidence.ts:278-280` accepts existing repo paths as evidence and `:346` checks only that Signal is non-empty.
- **RR-2026-12-22-CR-5.** `scripts/validate.ts:2564-2568` defaults the base ref to `HEAD`; `.githooks/pre-push` runs the suite without setting a base; `.github/workflows/ci.yml:12` sets `origin/main`, which equals `HEAD` on a push to `main`. A modified REQ with an existing baseline entry can therefore escape the branch-tag requirement after commit.
- **RR-2026-12-22-CR-6.** `holonovel/scripts/test-upgrade.ts:44`, `test-empty-results.ts:137`, `lib/responsiveness.ts:271`, and `playtest-quality.ts:189` create unregistered temp roots; `scripts/test-validate-readme.ts:75` writes unregistered temp files from a root script. `scripts/clean-tmp.ts` reaps only `TEMP_PREFIXES` from `scripts/lib/temp.ts`.
- **RR-2026-12-22-CR-7.** `holonovel/src/core/state.ts:383` splits `TTRPG_RULESET_DIRS` on `path.delimiter`; `holonovel/src/index.ts:113`, `holonovel/src/cli/update.ts:89`, and `spec/04-runtime.md:156` treat it as one path.
- **RR-2026-12-22-CR-8.** `holonovel/src/core/state.ts:267-270` writes the null-probe warning inside the per-call helper; `:337` and `holonovel/src/rulesets.ts:247-249` call it inside loops.
- **RR-2026-12-22-CR-9.** `holonovel/src/core/server-helpers.ts:3-4`, `holonovel/src/tools/combat-states.ts:5`, and `holonovel/src/tools/diagnostics.ts:4` import live bindings from `../index.js`; `holonovel/src/tools/combat-states.ts:6` imports from `./diagnostics.js` while diagnostics imports from combat-states; `holonovel/src/core/server-helpers.ts:6` imports runtime helpers from `combat-states.ts` while `holonovel/src/tools/combat-states.ts:4` imports from server-helpers. `holonovel/src/index.ts:2839-2854` exports setter hooks for the mutable bindings.
- **RR-2026-12-22-CR-10.** `holonovel/scripts/audit-session-logs.ts:1` uses a Node shebang while importing `.js` specifiers that resolve only under `tsx`; direct execution fails with `ERR_MODULE_NOT_FOUND`.
- **Language evidence.** No language or locale setting exists in `spec/04-runtime.md` or `holonovel/src`. Prompt assembly is in `holonovel/src/core/prompt-composition.ts` and `holonovel/src/core/server-helpers.ts`; `spec_health` is built in `holonovel/src/tools/diagnostics.ts:2458`. The existing configuration surface is the `TTRPG_*` environment table in `spec/04-runtime.md:128-233`; `scripts/validate.ts` checks config-surface parity and §7.6 coupling annotations.
- **Path and count verification.** `wc -l holonovel/src/index.ts` reports 2,853; the split modules report 2,939–2,998 lines; `holonovel/scripts/run-test-suite.ts` lists 66 commands; `holonovel/tool-definitions.json` reports 37 tools and 31,823 full-surface tokens. New paths are marked `new` below.

## Source review and finding map

The source review is the 2026-12-22 session review captured in this section; its finding IDs are qualified as `RR-2026-12-22-CR-N` to avoid collision with historical `spec/audit/review-register.md` entries. The accepted recommendations are the decisions in the Decision Brief above.

| Finding | Summary | Closing increment |
|---|---|---|
| `RR-2026-12-22-CR-1` | Defaults parity audit blind spots and missing explicit defaults | A |
| `RR-2026-12-22-CR-2` | Play-quality gate does not verify examine coverage | D |
| `RR-2026-12-22-CR-3` | Compressed Novels fail reconciliation and future-format refusal | C |
| `RR-2026-12-22-CR-4` | Goal-evidence figures are stale and unpinned | E |
| `RR-2026-12-22-CR-5` | Branch-coverage baseline can be bypassed after commit | E |
| `RR-2026-12-22-CR-6` | Temp-root discipline incomplete in new harnesses | F |
| `RR-2026-12-22-CR-7` | `TTRPG_RULESET_DIRS` path semantics inconsistent | F |
| `RR-2026-12-22-CR-8` | Free-space null-probe warning repeats per artifact | F |
| `RR-2026-12-22-CR-9` | Circular imports and `any` context seam | G |
| `RR-2026-12-22-CR-10` | Advisory audit script shebang does not match tsx usage | F |
| Language recommendation | Default US English setting with user override | B |
| Defaults-guide and badge recommendation | Correct guide wording; keep Editor default and campaign-scoped seats | A |

## Files expected

- `.githooks/pre-push`
- `AGENTS.md`
- `CHANGELOG.md`
- `docs/defaults-guide.md`
- `docs/goal-evidence.md`
- `holonovel/AGENTS.md`
- `holonovel/DECISIONS.md`
- `holonovel/package.json`
- `holonovel.md`
- `holonovel/scripts/audit-session-logs.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-differential.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `holonovel/scripts/lib/responsiveness.ts`
- `holonovel/scripts/lib/temp.ts` (new)
- `holonovel/scripts/playtest-quality.ts`
- `holonovel/scripts/run-test-suite.ts`
- `holonovel/scripts/test-empty-results.ts`
- `holonovel/scripts/test-language.ts` (new)
- `holonovel/scripts/test-surface-guards.ts`
- `holonovel/scripts/test-update-workflow.ts`
- `holonovel/scripts/test-upgrade.ts`
- `holonovel/src/cli/update.ts`
- `holonovel/src/core/config.ts`
- `holonovel/src/core/host-state.ts` (new)
- `holonovel/src/core/limits.ts`
- `holonovel/src/core/prompt-composition.ts`
- `holonovel/src/core/server-helpers.ts`
- `holonovel/src/core/shared-helpers.ts` (new)
- `holonovel/src/core/state.ts`
- `holonovel/src/generated/contract-fingerprints.ts`
- `holonovel/src/index.ts`
- `holonovel/src/rulesets.ts`
- `holonovel/src/tools/combat-states.ts`
- `holonovel/src/tools/context.ts`
- `holonovel/src/tools/diagnostics.ts`
- `holonovel/tool-definitions.json`
- `scripts/check-goal-evidence.ts`
- `scripts/check-play-quality.ts`
- `scripts/lib/clause-coverage.ts`
- `scripts/lib/config-defaults.ts`
- `scripts/lib/gate-manifest.ts`
- `scripts/lib/play-quality.ts`
- `scripts/lib/temp.ts`
- `scripts/migrate-user-data.ts`
- `scripts/test-clean-tmp.ts`
- `scripts/test-goal-evidence.ts`
- `scripts/test-play-quality.ts`
- `scripts/test-req-checks.ts`
- `scripts/test-validate-readme.ts`
- `scripts/validate.ts`
- `spec/02-requirements.md`
- `spec/04-runtime.md`
- `spec/appendices-reference.md`
- `spec/audit/branch-coverage-baseline.json`
- `spec/audit/config-default-exemptions.json`
- `spec/audit/performance-record.json`
- `spec/audit/play-quality-baseline.json`
- `spec/audit/req-coverage.md`
- `spec/audit/review-register.md`

## Blast radius

| File | Increment(s) | Action | Rollback |
|---|---|---|---|
| `.githooks/pre-push` | E | Edit base ref export | 1 |
| `AGENTS.md` | B | Regenerate gate table | 1 |
| `CHANGELOG.md` | A–G | Append dated entry per increment | 1 |
| `docs/defaults-guide.md` | A, B | Correct caps wording, badge and safety notes, add language note | 1 |
| `docs/goal-evidence.md` | E | Update command/token figures and pin claims | 1 |
| `holonovel/AGENTS.md` | G | Update layer map for host-state module | 1 |
| `holonovel/DECISIONS.md` | B | Regenerate requirement index | 1 |
| `holonovel/package.json` | B | Add `test:language` script | 1 |
| `holonovel.md` | A, B | Assemble from `spec/` | 1 |
| `holonovel/holonovel.md` | A, B | Generated untracked spec copy; not committed | 1 |
| `holonovel/scripts/audit-session-logs.ts` | F | Fix shebang | 1 |
| `holonovel/scripts/lib/holosuite-adversarial.ts` | G | Refresh anchors if line shifts | 1 |
| `holonovel/scripts/lib/holosuite-conformance.ts` | G | Refresh anchors if line shifts | 1 |
| `holonovel/scripts/lib/holosuite-differential.ts` | G | Refresh anchors if line shifts | 1 |
| `holonovel/scripts/lib/holosuite-invariants.ts` | G | Refresh anchors if line shifts | 1 |
| `holonovel/scripts/lib/holosuite-novel.ts` | G | Refresh anchors if line shifts | 1 |
| `holonovel/scripts/lib/responsiveness.ts` | F | Use registered temp helper | 1 |
| `holonovel/scripts/lib/temp.ts` | F | New local temp helper | 1 |
| `holonovel/scripts/playtest-quality.ts` | D, F | Derive examine coverage; use temp helper | 1 |
| `holonovel/scripts/run-test-suite.ts` | B | Add `test:language` | 1 |
| `holonovel/scripts/test-empty-results.ts` | F | Use temp helper | 1 |
| `holonovel/scripts/test-language.ts` | B | New T819 harness | 1 |
| `holonovel/scripts/test-surface-guards.ts` | G | Add static cycle guard | 1 |
| `holonovel/scripts/test-update-workflow.ts` | C, F | Gzip update and warning-once coverage | 1 |
| `holonovel/scripts/test-upgrade.ts` | C, F | Gzip reconcile and temp-helper coverage | 1 |
| `holonovel/src/cli/update.ts` | F | Single free-space warning across tiers | 1 |
| `holonovel/src/core/config.ts` | A, B | Add string/enum/locale readers | 1 |
| `holonovel/src/core/host-state.ts` | G | New shared host-state module | 1 |
| `holonovel/src/core/limits.ts` | A | Use `configInt` | 1 |
| `holonovel/src/core/prompt-composition.ts` | B | Optional language context/directive | 1 |
| `holonovel/src/core/server-helpers.ts` | A, B, G | Enum reader; language rendering; host-state imports | 1 |
| `holonovel/src/core/shared-helpers.ts` | G | New shared helper module for cross-module functions | 1 |
| `holonovel/src/core/state.ts` | A, C, F | Enum badge; gzip reconcile; single ruleset path; warning seam | 1 |
| `holonovel/src/generated/contract-fingerprints.ts` | B, G | Regenerated; expected byte-identical | 1 |
| `holonovel/src/index.ts` | G | Import/re-export host state | 1 |
| `holonovel/src/rulesets.ts` | F | Single warning seam for package upgrades | 1 |
| `holonovel/src/tools/combat-states.ts` | G | Import host state; move state-drift helper | 1 |
| `holonovel/src/tools/context.ts` | G | Tighten port/context types where touched | 1 |
| `holonovel/src/tools/diagnostics.ts` | B, G | Report language; import host state | 1 |
| `holonovel/tool-definitions.json` | B, G | Regenerated; expected byte-identical | 1 |
| `scripts/check-goal-evidence.ts` | E | Pin suite/token claims | 1 |
| `scripts/check-play-quality.ts` | D | Drop removed driver flag | 1 |
| `scripts/lib/clause-coverage.ts` | E | Body-hash invalidation | 1 |
| `scripts/lib/config-defaults.ts` | A, B | Expanded scanner, conflict findings, locale reader | 1 |
| `scripts/lib/gate-manifest.ts` | B | Update `test:all` command count | 1 |
| `scripts/lib/play-quality.ts` | D | Compare examine count/skipped rooms | 1 |
| `scripts/lib/temp.ts` | F | Register holonovel temp prefixes | 1 |
| `scripts/migrate-user-data.ts` | C, F | Gzip decode/preserve; warning seam | 1 |
| `scripts/test-clean-tmp.ts` | F | Assert prefix alignment | 1 |
| `scripts/test-goal-evidence.ts` | E | Add stale-number fixtures | 1 |
| `scripts/test-play-quality.ts` | D | Add coverage-tamper fixtures | 1 |
| `scripts/clean-tmp.ts` | F | Read-only reference; no expected diff | — |
| `scripts/fixtures/quality/deterministic-walk.json` | D | Read-only walk fixture; no expected diff | — |
| `scripts/fixtures/upgrade/novel-v3-gzip.json` | C | Read-only gzip fixture; no expected diff | — |
| `scripts/push-pipeline.sh` | — | Read-only publication command; no expected diff | — |
| `scripts/test-req-checks.ts` | A, B, E | Add audit/reader/branch fixtures | 1 |
| `scripts/test-validate-readme.ts` | F | Use registered temp root | 1 |
| `scripts/validate.ts` | E | Body-hash baseline handling | 1 |
| `spec/02-requirements.md` | B | Add REQ-669 and section-map entry | 1 |
| `spec/04-runtime.md` | A, B | Explicit defaults and `TTRPG_LANGUAGE` row | 1 |
| `spec/appendices-reference.md` | B | Appendix E row and T819 | 1 |
| `spec/audit/branch-coverage-baseline.json` | E | Add body hashes via writer | 1 |
| `spec/audit/config-default-exemptions.json` | A | Record dynamic-default exemptions | 1 |
| `spec/audit/performance-record.json` | A, B | Refresh via benchmark | 1 |
| `spec/audit/play-quality-baseline.json` | D | Add skipped-room/examine data | 1 |
| `spec/audit/req-coverage.md` | B | Regenerate coverage register | 1 |
| `spec/audit/review-register.md` | Close | Add dated `Resolved` rows for RR-2026-12-22 findings | 1 |

## Increments

### A — Configuration defaults parity and documentation

**Goal:** §7.6 explicit defaults match code for every recognized reader; the defaults audit catches the reader shapes that previously escaped it; the defaults guide states the actual cap, safety, and badge defaults.

**Files:** `scripts/lib/config-defaults.ts`, `scripts/test-req-checks.ts`, `holonovel/src/core/config.ts`, `holonovel/src/core/limits.ts`, `holonovel/src/core/server-helpers.ts`, `holonovel/src/core/state.ts`, `spec/04-runtime.md`, `docs/defaults-guide.md`, `spec/audit/config-default-exemptions.json`, `holonovel.md`, `spec/audit/performance-record.json`, `CHANGELOG.md`.

**Existing-check discovery:** extend `auditDefaults` and its existing fixtures in `scripts/test-req-checks.ts`; no second defaults checker. `checkConfigSurfaceParity` and `checkConfigCouplingAnnotations` in `scripts/validate.ts` remain the config-surface authorities.

**Red test:** add fixtures to `scripts/test-req-checks.ts` for an `envInt`-style reader, a nested `configInt` call, a conflicting pair of code defaults, and the dead parenthetical-default condition; add a live expectation that `TTRPG_MAX_SNAPSHOT_DEPTH`, `TTRPG_MAX_BRIEFING_TOKENS`, and `TTRPG_BADGE` carry explicit §7.6 defaults. Run `npm run test:validators` and record the failures against the current tree.

**Steps (red first):**
1. Add `configString(name, dflt)` and `configEnum(name, allowed, dflt)` to `holonovel/src/core/config.ts` with the same absent/empty and one-time warning convention as `configBool`/`configInt`.
2. Replace `envInt` in `holonovel/src/core/limits.ts` with `configInt`; replace the `normalizeProfile(process.env.TTRPG_SURFACE_PROFILE)` call in `server-helpers.ts` with `configEnum` over `full|standard|small`; replace the `if` chain in `initialBadgeFromEnv` with `configEnum` over `player|game_master|observer|none` defaulting to `none`.
3. Extend `scripts/lib/config-defaults.ts` to recognize `configString`, `configEnum`, and nested `config*` calls with balanced parentheses; report `conflicting_code_defaults` when one variable yields different defaults; report an unparsed default for a variable whose §7.6 row has an explicit default unless `spec/audit/config-default-exemptions.json` carries a non-empty reason; remove the dead line-121 condition.
4. Add explicit defaults in `spec/04-runtime.md`: `TTRPG_BADGE` default `none`; `TTRPG_MAX_SNAPSHOT_DEPTH` default 10 (minimum 10); `TTRPG_MAX_BRIEFING_TOKENS` default 16000 with the legacy `TTRPG_PROMPT_BUDGET` fallback. Record the three non-literal/legacy exemptions (`TTRPG_AUTONOMY`, `TTRPG_STARTER_NOVEL`, `TTRPG_PROMPT_BUDGET`) with reasons in `spec/audit/config-default-exemptions.json`.
5. Update `docs/defaults-guide.md`: state that the retention caps default to unlimited unless a row says otherwise; state that safety gates keep their documented defaults; record the badge ruling (campaign-scoped seats, Editor default, human Player plus AI Game Master assumption). Respect `auditDefaultsGuide` in `scripts/check-goal-evidence.ts:287-301`: keep the three exact headings, use prose only, add no markdown tables, and name no `TTRPG_` variable in a list item.
6. Run `npm run assemble`, refresh `spec/audit/performance-record.json` with `npm run benchmark-host -- --update --date <session-date> --reason "explicit §7.6 defaults and audit expansion"`, then `npm run check-performance-record`, `npm run check-goal-evidence`, `npm run build-order`, and `npm run check:fast`.

**Acceptance (post-edit):** `npm run test:validators`, `npm run assemble`, `npm run check-performance-record`, `npm run check-goal-evidence`, `npm run build-order`, and `npm run check:fast` pass; `git diff --exit-code holonovel/src/generated/contract-fingerprints.ts` shows no unexpected change (or the regenerated value is committed). **Rollback:** 1. **Size:** M.

### B — Language setting (REQ-669 / T819)

**Goal:** `TTRPG_LANGUAGE` defaults to `en-US`, accepts a validated BCP 47 user override from the existing environment configuration, reports the active language in `spec_health`, and appends a language directive to narrative and prompt surfaces only when the language is not the default; built-in tool text, parser keywords, and diagnostics remain English.

**Files:** `spec/04-runtime.md`, `spec/02-requirements.md`, `spec/appendices-reference.md`, `holonovel/DECISIONS.md`, `spec/audit/req-coverage.md`, `spec/audit/performance-record.json`, `holonovel.md`, `holonovel/src/core/config.ts`, `holonovel/src/core/server-helpers.ts`, `holonovel/src/core/prompt-composition.ts`, `holonovel/src/tools/diagnostics.ts`, `holonovel/scripts/test-language.ts` (new), `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`, `scripts/lib/config-defaults.ts`, `scripts/test-req-checks.ts`, `scripts/lib/gate-manifest.ts`, `AGENTS.md`, `docs/defaults-guide.md`, `holonovel/src/generated/contract-fingerprints.ts`, `holonovel/tool-definitions.json`, `CHANGELOG.md`.

**Existing-check discovery:** extend `configLocale` recognition in `config-defaults.ts` and its `test:validators` fixtures; extend `checkConfigSurfaceParity` and `checkConfigCouplingAnnotations` by declaring the row non-behavioral; use `checkAppendixFAssertions` to require the new T819 harness to reference `TTRPG_LANGUAGE`; extend `check-goal-evidence` only if the new script name is referenced. No new config checker or prompt renderer is added.

**Sibling-contract check:** grep `spec/` for `language`, `locale`, and `en-US`; confirm no existing requirement owns output language. Check REQ-020, REQ-023a, REQ-063a–c, REQ-078a–d, REQ-089, REQ-304a–c, and REQ-412a prompt contracts for conflicting wording; the new requirement is additive and default-US-English behavior is byte-identical.

**File-surface probe:** no new tool, action, parameter, or output schema is added; the only output change is the `spec_health.language` field. Confirm `manage_diagnostics (action: health)` is the existing registration path in `holonovel/src/tools/diagnostics.ts`, prompt rendering is in `server-helpers.ts`/`prompt-composition.ts`, and the harness covers each surface.

**Red test:** add `holonovel/scripts/test-language.ts` with cases: default `spec_health.language === "en-US"`; `TTRPG_LANGUAGE=fr-FR` reports `fr-FR` and adds the directive to `badge_briefing`/`narrate`/`intro` while default output has no added directive; an invalid value falls back to `en-US` with one stderr warning; built-in error text stays English. Run `npx tsx holonovel/scripts/test-language.ts` before implementation and record the failures.

**Steps (red first):**
1. Add `configLocale(name, dflt)` to `holonovel/src/core/config.ts` using `Intl.getCanonicalLocales`/BCP 47 validation; absent or empty returns the default without warning; invalid returns the default and warns once through `warnOnce`.
2. Add the §7.6 row `TTRPG_LANGUAGE` with default `en-US`, the BCP 47/fallback rule, and the `Presentation — non-behavioral` annotation; update `docs/defaults-guide.md` with one prose sentence about the language setting, keeping the three exact headings and naming no `TTRPG_` variable in a list item (`auditDefaultsGuide`, `scripts/check-goal-evidence.ts:287-301`). Because the row is presentation non-behavioral, it is not added to `HOLODECK_BEHAVIORAL` or a §7.7.1a coupling row; `buildHolodeckConfig` remains unchanged.
3. Add REQ-669 to `spec/02-requirements.md` §5.3 with one paragraph and `_Check:_ T819`; add 669 to the §5.3 section-map row; add the Appendix E row and T819 to `spec/appendices-reference.md`; keep the REQ body free of `WHEN`/`or` branch keywords so no branch baseline entry is required.
4. Add optional `language?: string` to the prompt-composition contexts and a small pure directive helper; have `renderIntroPrompt`, `renderSessionZeroPrompt`, `renderNovelSetupPrompt`, `renderRunWorkflowPrompt`, `renderNarratePrompt`, and `composeBadgeBriefing` pass `activeLanguage()` and append the directive before prompt budgeting only when the language differs from `en-US`.
5. Add `language: activeLanguage()` to `buildSpecHealth()` in `holonovel/src/tools/diagnostics.ts`; export `activeLanguage` from `server-helpers.ts`.
6. Extend `scripts/lib/config-defaults.ts` to recognize `configLocale` and add a `test:validators` fixture; add `test:language` to `holonovel/package.json` and `holonovel/scripts/run-test-suite.ts`; update the `test:all` command count in `scripts/lib/gate-manifest.ts` from 66 to 67 and regenerate the `AGENTS.md` gate table with `npm run gates -- --list --format=md`.
7. Regenerate artifacts in order: `npm run assemble`; `npm run validate -- --write-register`; `npm run check-req-index -- --write`; `npm run benchmark-host -- --update --date <session-date> --reason "language setting REQ-669"`; `npm run check-performance-record`; `npm run check-tool-definitions-sync`; `npm run check-fingerprint-sync`; `npm run check-gate-table`; `npm run build-order`.

**Acceptance (post-edit):** `npx tsx holonovel/scripts/test-language.ts`, `npm --prefix holonovel run test:all`, `npm run test:validators`, `npm run check-req-index`, `npm run check-goal-evidence`, `npm run check-gate-table`, `npm run check-performance-record`, `npm run check-tool-definitions-sync`, `npm run check-fingerprint-sync`, `npm run build-order`, and `npm run check:fast` pass. **Rollback:** 1. **Size:** L.

### C — Compressed Novel reconciliation and future-format handling

**Goal:** compressed Novels are classified, migrated, refused when newer-format, and rewritten without losing gzip compression; the same decode/encode path is shared by startup reconciliation and the migration CLI.

**Files:** `holonovel/src/core/state.ts`, `scripts/migrate-user-data.ts`, `holonovel/scripts/test-upgrade.ts`, `holonovel/scripts/test-update-workflow.ts`, `CHANGELOG.md`.

**Existing-check discovery:** extend the existing `holonovel/scripts/test-upgrade.ts` fixture suite (it already has `novel-v3-gzip.json` and reconciliation tests) and `test-update-workflow.ts`; do not add a second upgrade harness.

**Red test:** add to `holonovel/scripts/test-upgrade.ts`: (a) a gzip-compressed stale v3 Novel is updated by `reconcileUserData({ apply: true })`, the outcome is `updated`, the rewritten file still begins with gzip magic bytes, and `StateManager.resumeNovel` reads the migrated data; (b) a gzip-compressed future-format Novel is deferred with `[STATE_CONFLICT]`, names the save path and backups, and leaves bytes unchanged; (c) a mixed plain/compressed backup inventory remains correct. Run `npm --prefix holonovel run test:upgrade` and record the failures.

**Steps (red first):**
1. Add exported helpers in `holonovel/src/core/state.ts` for magic-byte gzip decode and compression-preserving encode, and use them in `findPersistedArtifacts`, `reconcileUserData`'s future-format check, and `prepareRestampedArtifact`/`writeRestampedArtifact`; preserve the source compression flag on write.
2. Update `scripts/migrate-user-data.ts` to use the same decode/encode helpers and preserve compression; keep the preflight refusal path and bytes-unchanged behavior.
3. Extend `holonovel/scripts/test-upgrade.ts` and `holonovel/scripts/test-update-workflow.ts` with the red cases; confirm future-format gzip returns the REQ-092g refusal text.
4. Run `npm --prefix holonovel run test:upgrade`, `npm --prefix holonovel run test:update-workflow`, `npm --prefix holonovel run test:persistence`, and `npm run check:fast`.

**Acceptance (post-edit):** `npm --prefix holonovel run test:upgrade`, `npm --prefix holonovel run test:update-workflow`, `npm --prefix holonovel run test:persistence`, and `npm run check:fast` pass. **Rollback:** 1. **Size:** M.

### D — Play-quality gate integrity

**Goal:** the deterministic play-quality gate derives examine coverage from the actual transcript, validates the skipped-room claim, compares both against the committed baseline, and stops advertising an ignored flag.

**Files:** `holonovel/scripts/playtest-quality.ts`, `scripts/lib/play-quality.ts`, `scripts/check-play-quality.ts`, `scripts/test-play-quality.ts`, `spec/audit/play-quality-baseline.json`, `CHANGELOG.md`.

**Existing-check discovery:** extend `scripts/lib/play-quality.ts` and `scripts/test-play-quality.ts`; no second play-quality checker. Keep `check-play-quality` as the single gate entry point.

**Red test:** add to `scripts/test-play-quality.ts`: a fixture with a mismatched `examine_count` must fail; a baseline with a different `examine_count` must fail naming that field; a skipped room that was actually examined must fail; running `holonovel/scripts/playtest-quality.ts --json` exits 1 with an unknown-argument message after the flag is removed (before the change it exits 0 and ignores the flag). Run `npm run test:play-quality` and record the failures.

**Steps (red first):**
1. In `holonovel/scripts/playtest-quality.ts`, derive `examine_count` from the transcript's examine commands, validate that the fixture's declared count matches, validate every `skipped_rooms` entry is a room in the artifact and was not examined, and emit the derived values.
2. Remove the unused `--json` flag from the driver usage/parser and from the `check-play-quality.ts` spawn arguments.
3. Extend `scripts/lib/play-quality.ts` to compare `examine_count` (exact) and `skipped_rooms` (sorted exact set) against the baseline; extend `PlayQualityBaseline` with `skipped_rooms`; regenerate `spec/audit/play-quality-baseline.json` with `npm run check-play-quality -- --write-baseline --reason "derive examine coverage and skipped rooms"`.
4. Add the red fixtures to `scripts/test-play-quality.ts`; run `npm run test:play-quality`, `npm run check-play-quality`, and `npm run check:fast`.

**Acceptance (post-edit):** `npm run test:play-quality`, `npm run check-play-quality`, and `npm run check:fast` pass; the regenerated baseline records the derived examine count and skipped rooms. **Rollback:** 1. **Size:** M.

### E — Branch-baseline hardening and goal-evidence accuracy

**Goal:** a changed REQ body invalidates its branch-coverage exemption regardless of base ref; the pre-push hook uses the upstream base; the goal-evidence gate pins the command and token figures it reports.

**Files:** `scripts/lib/clause-coverage.ts`, `scripts/validate.ts`, `scripts/test-req-checks.ts`, `.githooks/pre-push`, `spec/audit/branch-coverage-baseline.json`, `docs/goal-evidence.md`, `scripts/check-goal-evidence.ts`, `scripts/test-goal-evidence.ts`, `CHANGELOG.md`.

**Existing-check discovery:** extend `scripts/lib/clause-coverage.ts`, `scripts/validate.ts`, and their `test-req-checks.ts` fixtures; extend `check-goal-evidence.ts` and `test-goal-evidence.ts`; no duplicate branch or claim checker.

**Red test:** add fixtures to `scripts/test-req-checks.ts`: an unchanged REQ with a matching baseline entry passes; a REQ whose body hash differs from its baseline entry fails even when the base ref equals `HEAD`; a legacy entry without a hash fails until rewritten. Add `scripts/test-goal-evidence.ts` fixtures where the Signal cell says 65 commands or 30658 tokens and the gate fails. Run `npm run test:validators` and `npm run test:goal-evidence` and record the failures.

**Steps (red first):**
1. Add a normalized body hash to `BranchBaselineEntry`; make `auditBranchCoverage` fail when the stored hash differs from the current body hash even if `changed` is false; make `buildBranchBaseline` write the hash for unchanged entries.
2. Regenerate `spec/audit/branch-coverage-baseline.json` with `npm run validate -- --write-branch-baseline --reason "body-hash invalidation"`.
3. In `.githooks/pre-push`, export `HOLONOVEL_VALIDATE_BASE=origin/main` when `origin/main` resolves, otherwise keep the existing default; keep CI's `origin/main` setting and rely on the body hash for push-to-main.
4. In `scripts/check-goal-evidence.ts`, derive the server-suite command count from `holonovel/scripts/run-test-suite.ts` and the full-surface token count from `holonovel/tool-definitions.json`, then assert any `N-command server suite` and `N full-surface tokens` claims in the goal Signal cells match; update `docs/goal-evidence.md` to 67 commands and the current token count (31,823 unless the tool surface changes).
5. Add the red fixtures; run `npm run test:validators`, `npm run test:goal-evidence`, `npm run validate`, `npm run check-goal-evidence`, and `npm run check:fast`.

**Acceptance (post-edit):** `npm run test:validators`, `npm run test:goal-evidence`, `npm run validate`, `npm run check-goal-evidence`, `npm run check:fast` pass; the branch baseline contains body hashes for every entry. **Rollback:** 1. **Size:** M.

### F — Cleanup: temp roots, ruleset path, single warning, advisory shebang

**Goal:** root and new holonovel harness temp roots are registered and reapable; `TTRPG_RULESET_DIRS` is treated as one path everywhere; a null free-space probe warns once per update run; the local advisory audit script runs as documented.

**Files:** `scripts/lib/temp.ts`, `scripts/test-clean-tmp.ts`, `scripts/test-validate-readme.ts`, `holonovel/scripts/lib/temp.ts` (new), `holonovel/scripts/test-upgrade.ts`, `holonovel/scripts/test-empty-results.ts`, `holonovel/scripts/lib/responsiveness.ts`, `holonovel/scripts/playtest-quality.ts`, `holonovel/src/core/state.ts`, `holonovel/src/rulesets.ts`, `holonovel/src/cli/update.ts`, `scripts/migrate-user-data.ts`, `holonovel/scripts/test-update-workflow.ts`, `holonovel/scripts/audit-session-logs.ts`, `CHANGELOG.md`.

**Existing-check discovery:** extend `scripts/lib/temp.ts` and `scripts/test-clean-tmp.ts`; extend `test-upgrade.ts` for the inventory path and warning-once assertions; extend `test-update-workflow.ts` for the CLI warning; no second temp or preflight checker.

**Red test:** add to `scripts/test-clean-tmp.ts`: every prefix in `holonovel/scripts/lib/temp.ts` is registered in root `TEMP_PREFIXES`; `scripts/test-validate-readme.ts` cleans its fixture root through the registered helper. Add to `holonovel/scripts/test-upgrade.ts`: a ruleset directory path containing the platform delimiter is treated as one path; a null free-space probe over multiple artifacts emits exactly one warning. Add to `test-update-workflow.ts`: a null probe over data and package tiers emits one warning. Run `npm run test:clean-tmp`, `npm run test:validate-readme`, and `npm --prefix holonovel run test:upgrade` and record the failures.

**Steps (red first):**
1. Add a local `holonovel/scripts/lib/temp.ts` exporting `mkTempRoot`/`withTempRoot` with the specific prefixes used by the new harnesses; add those prefixes to root `scripts/lib/temp.ts`; add the alignment assertion to `scripts/test-clean-tmp.ts`.
2. Migrate `holonovel/scripts/test-upgrade.ts`, `test-empty-results.ts`, `lib/responsiveness.ts`, and `playtest-quality.ts` to the local helper; migrate `scripts/test-validate-readme.ts` to `withTempRoot`/`mkTempRoot`.
3. In `holonovel/src/core/state.ts`, make `backupInventory` use `rulesetDirsEnv` as a single path (fallback `<dataDir>/rulesets`); add the delimiter-path test.
4. Move the null-probe warning to a once-per-run seam: change `preflightFreeSpace(freeSpaceBytes, path, requiredBytes, onUnavailable?: () => void)` so a null/raising probe calls `onUnavailable` when supplied and otherwise writes the default warning; add `onSpaceProbeUnavailable?: () => void` to the `reconcileUserData` and `upgradeInstalledPackage` option objects; in `holonovel/src/cli/update.ts` create one `let spaceWarningEmitted = false` callback shared by both the data and package loops; in `scripts/migrate-user-data.ts` create one callback shared across its artifact loop. Add the warning-once tests.
5. Change `holonovel/scripts/audit-session-logs.ts` shebang to `#!/usr/bin/env npx tsx` and verify `--help` runs directly.
6. Run `npm run test:clean-tmp`, `npm run test:validate-readme`, `npm --prefix holonovel run test:upgrade`, `npm --prefix holonovel run test:update-workflow`, `npm --prefix holonovel run test:persistence`, and `npm run check:fast`.

**Acceptance (post-edit):** the commands in step 6 pass; `npm run test:script-tooling` still passes. **Rollback:** 1. **Size:** M.

### G — Entry-point cycle removal and context seam

**Goal:** no module under `holonovel/src/core` or `holonovel/src/tools` imports `../index.js`, and no static import cycle remains among `holonovel/src/index.ts`, `src/core`, and `src/tools`; shared state moves to a dedicated host-state module with typed setters and shared helpers move to a shared-helpers module; behavior and tool surface are unchanged.

**Files:** `holonovel/src/core/host-state.ts` (new), `holonovel/src/core/shared-helpers.ts` (new), `holonovel/src/index.ts`, `holonovel/src/core/server-helpers.ts`, `holonovel/src/tools/combat-states.ts`, `holonovel/src/tools/diagnostics.ts`, `holonovel/src/tools/context.ts`, `holonovel/scripts/test-surface-guards.ts`, `holonovel/scripts/lib/holosuite-adversarial.ts`, `holonovel/scripts/lib/holosuite-conformance.ts`, `holonovel/scripts/lib/holosuite-differential.ts`, `holonovel/scripts/lib/holosuite-invariants.ts`, `holonovel/scripts/lib/holosuite-novel.ts`, `holonovel/AGENTS.md`, `holonovel/tool-definitions.json`, `holonovel/src/generated/contract-fingerprints.ts`, `CHANGELOG.md`.

**Existing-check discovery:** extend `holonovel/scripts/test-surface-guards.ts` with a static import-cycle assertion; `npm run check-anchors` and `npm run fix-anchors` already own predicate repair; `npm run test:all` and `npm run typecheck` own behavior preservation. No second cycle checker.

**Red test:** add a static check to `holonovel/scripts/test-surface-guards.ts` that builds the import graph for `holonovel/src/index.ts`, `src/core/*.ts`, and `src/tools/*.ts` and fails on any cycle (including `../index.js` imports and the current combat-states/diagnostics and server-helpers/combat-states cycles); run `npm --prefix holonovel run test:surface-guards` and record the failures on the current tree.

**Steps (red first):**
1. Create `holonovel/src/core/host-state.ts` holding the constants and live mutable state currently exported from `index.ts` for module consumption: path/spec constants, `state`, `server`, `rulesets`, `eventHub`, maps/sets, caches/counters, and the tool surfaces created after registration (`rulesetSurface`, `worldModelTools`, `worldCrudTools`, `knowledgeTools`) with typed setter functions; keep the public `index.ts` exports via re-export. `host-state.ts` imports only core modules and types, never `index.ts` or tool modules.
2. Create `holonovel/src/core/shared-helpers.ts` for the functions currently imported in both directions: move `stateDriftBeatLines` and `stateDriftBlockMessage` out of `diagnostics.ts`; move the helper functions listed in `holonovel/src/core/server-helpers.ts:6` (the runtime imports from `combat-states.ts`) and the helper functions listed in `holonovel/src/tools/combat-states.ts:4` (the runtime imports from `server-helpers.ts`) into `shared-helpers.ts`; keep each exported name and signature unchanged and update both importers. Move the `GuardRefusal` type to `shared-helpers.ts`.
3. Change `index.ts` to import the host-state bindings and call the setters at the existing initialization points; replace `../index.js` imports in `server-helpers.ts`, `combat-states.ts`, and `diagnostics.ts` with `../core/host-state.js`; replace the cross-module imports with `../core/shared-helpers.js`. Tighten these `ToolContext` fields in `holonovel/src/tools/context.ts` from `(...args: any[]) => any` to explicit signatures: `knowledgeTools`, `worldModelTools`, `server`, `toolRegistry`, `getDetailLevel`, `setDetailLevel`, `getPlayerRegister`, `setPlayerRegister`, `getWorldReactivityOverride`, `setWorldReactivityOverride`, `stateDriftBeatLines`, `stateDriftBlockMessage`, `composeBadgeBriefing`, `artifactRegistry`, and `effectiveWisdomItems`.
4. Update `holonovel/AGENTS.md` layer map for `host-state.ts` and `shared-helpers.ts`; run `npm run check-anchors` and `npm run fix-anchors` if anchors shift; confirm `holonovel/tool-definitions.json` and `holonovel/src/generated/contract-fingerprints.ts` are unchanged after regeneration.
5. Run `npm --prefix holonovel run test:surface-guards`, `npm --prefix holonovel run test:tool-definitions`, `npm --prefix holonovel run test:all`, `npm run check:anchors`, `npm run check:fast`, and `npm run check-fingerprint-sync`.

**Acceptance (post-edit):** the static cycle guard passes, `npm --prefix holonovel run test:all` passes, `tool-definitions.json` is byte-identical, and `npm run check:fast` passes. **Rollback:** 1. **Size:** L.

## Verification and close

1. Run each increment in order A–G; do not start an increment while the prior increment's acceptance commands are red.
2. The programme plan lives under `.holonovel-state/programmes/`, outside the `plans/` store, so `check-loop-artifacts` does not treat it as an increment. Each increment gets its own local record under `.holonovel-state/plans/2026-12-22-<increment-slug>/` with `plan.md`, `tasks.md`, and `aar.md` ending `LOOP PAUSED`; author the record before the strict full check and close with `npm run session:close -- --single` so each increment is one commit.
3. On the final tree, run `npm run check` (full), `npm --prefix holonovel run test:all`, `npm run check-gate-table`, `npm run check-registers`, `npm run check-goal-evidence`, `npm run check-upgrade-compat`, and `npm run test:package-smoke` before publishing.
4. Before final close, append a dated `Resolved` entry to `spec/audit/review-register.md` mapping each `RR-2026-12-22-CR-N` finding to its closing increment and commit (plus any `Scheduled-roadmap` rows); the final AAR references those register rows rather than restating recommendations. Run `npm run check-registers`.
5. Publication remains separate: `npm run status` currently reports 17 unpushed commits and a pipeline stopped at `verify_deploy`; run `./scripts/push-pipeline.sh` only after the final tree is green and the user asks to push.
