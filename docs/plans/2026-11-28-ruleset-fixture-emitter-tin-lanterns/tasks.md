# Tasks — ruleset fixture emitter (Tin Lanterns), `TTRPG_RULESET`, and the narrowed remainder

Ordered checklist for `plan.md`. Each item carries its verification command and expected result.
Do not reorder: steps 2–9 share one concern and steps 10–13 depend on the package landing first.

- [ ] **1. Baseline** — `npm run check:fast 2>&1 | tail -3` → `check:fast: PASS` (50 passed,
  0 failed). Also `npm --prefix holonovel run test:golden-replay` → B 17/8/1, N 21/6/1, PASS.
- [ ] **2. Shared emitter CLI** — add `runEmitterCli` to `scripts/lib/ruleset-build-kit.mjs`;
  rewrite `scripts/ruleset-builds/fixture/build-package.mjs` to call it.
  Verify: `node scripts/ruleset-builds/fixture/build-package.mjs --check && git diff --exit-code -- holonovel/testdata/rulesets/fixture`
  → `PASS: fixture package is current (6 files)`, exit 0.
- [ ] **3. Author parts** — five JSON parts under `holonovel/testdata/rulesets/tin-lanterns/`
  (index: nine entries, `knacks` first in `generation_tables`, GM scope on
  `undermarsh-encounters`; model; three pre-surfaced tools; empty resources/prompts) and
  `scripts/ruleset-builds/tin-lanterns/build-package.mjs`.
  Verify: `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out holonovel/testdata/rulesets/tin-lanterns --no-backup`
  → exit 0, `Wrote 6 files`, no gate refusal.
- [ ] **4. Determinism** — emit twice to `/tmp/tin-a` and `/tmp/tin-b` and `diff -r` → no output.
- [ ] **5. Red test (derived chain)** — tamper the committed `manifest.json`, expect
  `check-fixture-emitter: committed package is stale: manifest.json` and `check=1`; restore and
  expect `PASS: tin-lanterns package is current (6 files)`.
- [ ] **6. Freshness gate generalized** — `scripts/check-fixture-emitter.ts` iterates every
  `scripts/ruleset-builds/*/build-package.mjs`, requires a bijection with
  `holonovel/testdata/rulesets/*`.
  Verify: `npm run check-fixture-emitter` → 2 PASS lines + `PASS: 2 emitted package(s) current`.
- [ ] **7. Boundary and version-bump** — add the prefix to
  `scripts/check-reference-server-cleanliness.ts`, unignore the directory in `.gitignore`, loop the
  emitters in `scripts/version-bump.ts`.
  Verify: `npm run check-reference-server-cleanliness && git check-ignore -q scripts/ruleset-builds/tin-lanterns/build-package.mjs; echo "ignore=$?"`
  → PASS and `ignore=1`.
- [ ] **8. Harness install + mapping** — per-fixture data dir and boot; seed the package before
  boot; `classify(rec, hasPackage)` override after the marker override; `case "ruleset"` mapping
  (`roll` → `resolve_mechanic`, `search` → `manage_ruleset`, both with `slug`); assert non-error
  when `expected` is `null`.
  Verify: `npm --prefix holonovel run test:golden-replay -- --fixture n` → 21/6/1, PASS.
- [ ] **9. Capture and correct B.3** — paste real output for the three `ruleset` records, delete
  their `[ruleset-package] … REQ gap` comments, replace the stale search render, bump B to v3 with
  a changelog naming REQ-032/REQ-277, update the B.3 preamble.
  Verify: `npm --prefix holonovel run test:golden-replay -- --fixture b` → 20/5/1, PASS.
- [ ] **10. Remove `TTRPG_RULESET`** — delete the §7.6 row; rewrite B.1 and N.1 to name
  `build-ruleset <slug>=<dir>` and state the runtime never reads Markdown.
  Verify: `npm run assemble && ! grep -rn "TTRPG_RULESET\b" spec holonovel.md` → exit 0, no output.
- [ ] **11. Tracking close-out** — DECISIONS (covered-package bullet + readiness block with the new
  counts and spec hash), ROADMAP (replace the section with the capability section), review register
  (F-BNX-3 → Resolved; F-BNX-1/2 re-pointed at the new title).
  Verify: `npm run check-roadmap && npm run check-registers && npx tsx scripts/check-traceability.ts`
  → all exit 0.
- [ ] **12. Derived markers** — `npm run refresh-properties && npm run validate -- --write-register
  && npm run check-markers` → `check-markers` exit 0.
- [ ] **13. Close-out gate** — CHANGELOG entry; then
  `npm run assemble && npm run check:fast && npm --prefix holonovel run test:golden-replay`
  → `check:fast: PASS` and `golden replay: PASS` with the Done-bar counts.
- [ ] **Done** — write `aar.md` with a `LOOP PAUSED` / `LOOP OPEN` token and the out-of-scope
  statement (captain-proton, court-intrigue, X.3/X.4).
