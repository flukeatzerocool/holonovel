# Tasks — Holodeck taxonomy remediation (amended)

Ordered checklist; every item carries the verification command from `plan.md`.


## Phase 0 — Preflight and record seeding

- [ ] 0.1 Record the baseline — verify: `git rev-parse HEAD && git status --short`
- [ ] 0.2 Confirm the approved input — verify: `sha256sum .holonovel-state/plans/2026-12-11-holodeck-taxonomy/plan.md`
- [ ] 0.3 Gauge the replacement bodies — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")); for (const id of ["REQ-369a","REQ-240a","REQ-241a","REQ-334b"]) { const b = r.get(id); console.log(id, b?.body.length, b?.sentences.length); }'`
- [ ] 0.4 Measure the coupling corpus — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; const t = readFileSync("spec/04-runtime.md","utf8"); const s = t.slice(t.indexOf("##### 7.7.1a Active couplings"), t.indexOf("##### 7.7.1b Coupling curation")); const rows = s.split("\n").filter((l) => l.startsWith("|") && !l.includes("Property pair") && !/^\|[\s\-:|]+\|?$/.test(l)).length; const pStart = t.indexOf("**Novel properties.**"); const pEnd = t.indexOf("\nDangers and non-entity", pStart); const props = t.slice(pStart, pEnd).split("\n").filter((l) => l.startsWith("|") && !l.includes("Property") && !/^\|[\s\-:|]+\|?$/.test(l)).length; console.log("coupling", rows, "property", props);'`
- [ ] 0.5 Seed the approved record's tasks and draft AAR — verify: `npx tsx scripts/check-loop-artifacts.ts --lenient`
- [ ] 0.6 Seed this card's draft AAR — verify: `npx tsx scripts/check-aar-performance.ts`
- [ ] 0.7 Confirm the plan's Files expected is complete — verify: `npm run check-plan-blast-radius -- --plan docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`

## Phase 1 — Increment 1: repairs (SR-1, SR-4, SR-10, SR-12, SR-14)

- [ ] 1.1 Restore REQ-369a's missing subject (SR-1) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-369a"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 1.2 Align T420 with §7.7.1b (SR-4) — verify: `grep -c "group-level orphans are permitted because §7.7.1b declares the table curated" spec/appendices-reference.md`
- [ ] 1.3 Remove T421's prose assertion (SR-14) — verify: `grep -c "no longer uses a completeness register" spec/appendices-reference.md || true`
- [ ] 1.4 Replace the archetype example column (SR-5, SR-10) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; const t = readFileSync("spec/04-runtime.md","utf8"); const start = t.indexOf("| Archetype | Definition | Example property groups |"); const end = t.indexOf("\n\n", start); const s = t.slice(start, end); console.log(s.split("\n").filter((l) => /Faction clock|World clock|Knowledge state|Session recap|Anti-slop|Narrative tone|Player signals/.test(l)).length);'`
- [ ] 1.5 Define *Holodeck archetype* (SR-12) — verify: `grep -c "A behavioral class of state surface (§7.7.0) that determines which cross-property interactions the surface participates in; twelve are defined." spec/01a-constitution.md`
- [ ] 1.6 Add the increment 1 CHANGELOG section — verify: `grep -n "^## 2026-12-11 — Holodeck taxonomy repairs" CHANGELOG.md`
- [ ] 1.7 Assemble the spec — verify: `npm run assemble`
- [ ] 1.8 Regenerate the contract fingerprints — verify: `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
- [ ] 1.9 Regenerate the G7 attestation — verify: `npx tsx holonovel/scripts/generate-g7-attestation.ts`
- [ ] 1.10 Restamp the starter Novel — verify: `npm --prefix holonovel run build:starter-novel`
- [ ] 1.11 Advance the version surfaces — verify: `npm run build-order`
- [ ] 1.12 Confirm the post-bump fast gate — verify: `npm run check:fast`
- [ ] 1.13 Confirm the requirement index — verify: `npm run check-req-index -- --check`
- [ ] 1.14 Commit increment 1 — verify: `git log --oneline -1`

## Phase 2 — Increment 2: one classification table (SR-5, SR-6, SR-7, SR-11)

- [ ] 2.1 Add §7.7.0a — verify: `grep -n "7.7.0a Surface registry" spec/04-runtime.md`
- [ ] 2.2 Move the nine class paragraphs under the table — verify: `grep -c "same footing as property groups" spec/04-runtime.md || true`
- [ ] 2.3 Fold the duplicate NPC-mind coupling (SR-7) — verify: `grep -c "NPC Mind → World in Motion" spec/04-runtime.md || true`
- [ ] 2.4 Add the membership predicate (SR-6, SR-7) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-370c"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 2.5a Register REQ-370c in the manifest and index — verify: `npm run check-req-index -- --write`
- [ ] 2.5b Confirm the index has no drift — verify: `npm run check-req-index -- --check`
- [ ] 2.6 Add the Pattern Buffer traceability row — verify: `grep -c "^| REQ-370c | — (validated by npm run validate) | Coupling derivation membership predicate |$" spec/03-build.md`
- [ ] 2.7 Assemble — verify: `npm run assemble`
- [ ] 2.8 Regenerate contract fingerprints — verify: `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
- [ ] 2.9 Regenerate the G7 attestation — verify: `npx tsx holonovel/scripts/generate-g7-attestation.ts`
- [ ] 2.10 Restamp the starter Novel — verify: `npm --prefix holonovel run build:starter-novel`
- [ ] 2.11 Run the build order — verify: `npm run build-order`
- [ ] 2.12 Confirm the fast gate — verify: `npm run check:fast`
- [ ] 2.13 Guard the evidence anchors — verify: `npm run check-anchors`
- [ ] 2.13a Add the increment 2 CHANGELOG section — verify: `grep -n "^## 2026-12-11 — §7.7.0a surface registry" CHANGELOG.md`
- [ ] 2.14 Commit increment 2 — verify: `git log --oneline -1`

## Phase 3 — Increment 3: reconcile lifecycle (SR-2, SR-3, SR-9, SR-13)

- [ ] 3.0 Audit the persistence handlers (assumption check) — verify: `grep -nE 'case "(clone|checkpoint_set|checkpoint_restore|archive)":' holonovel/src/index.ts`
- [ ] 3.1 REQ-240a references the registry (SR-3, SR-13) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-240a"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 3.2 REQ-241a references the registry (SR-2, SR-9, SR-13) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-241a"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 3.3 REQ-334b references the registry (SR-3, SR-13) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-334b"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 3.4 Give `export` a consumer (SR-2, partial coverage) — verify: `npx tsx -e 'import { readFileSync } from "node:fs"; import { extractReqBodiesWithSentences } from "./scripts/lib/parse-spec.ts"; const r = extractReqBodiesWithSentences(readFileSync("spec/02-requirements.md","utf8")).get("REQ-096n"); console.log(r?.body.length, r?.sentences.length);'`
- [ ] 3.5a Register REQ-096n — verify: `npm run check-req-index -- --write`
- [ ] 3.5b Confirm the index has no drift — verify: `npm run check-req-index -- --check`
- [ ] 3.6 Remove the restated lifecycle sentences (SR-13) — verify: `grep -c "preserved with roster baselines and with the Novel for clone" spec/04-runtime.md || true`
- [ ] 3.7 Regenerate the coverage register — verify: `npm run validate -- --write-register`
- [ ] 3.8 Assemble — verify: `npm run assemble`
- [ ] 3.9 Regenerate contract fingerprints — verify: `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; console.log(regenerateContractFingerprints().dataFormat)"`
- [ ] 3.10 Regenerate the G7 attestation — verify: `npx tsx holonovel/scripts/generate-g7-attestation.ts`
- [ ] 3.11 Restamp the starter Novel — verify: `npm --prefix holonovel run build:starter-novel`
- [ ] 3.12 Run the build order — verify: `npm run build-order`
- [ ] 3.13 Confirm the fast gate — verify: `npm run check:fast`
- [ ] 3.14 Confirm the registry references — verify: `grep -c "§7.7.0a surface whose Lifecycle column includes" spec/02-requirements.md`
- [ ] 3.14a Add the increment 3 CHANGELOG section — verify: `grep -n "^## 2026-12-11 — lifecycle reconciliation" CHANGELOG.md`
- [ ] 3.15 Commit increment 3 — verify: `git log --oneline -1`

## Phase 4 — Increment 4: gates, tests, and closure (SR-5, SR-8 enforcement)

- [ ] 4.0 Corpus dry run (before wiring) — verify: `npm run validate`
- [ ] 4.1 Red fixtures first — verify: `npm run test:validators`
- [ ] 4.2 Implement the predicates — verify: `npm run test:validators`
- [ ] 4.3a Install the resolver, keep `ALIASES` as fallback — verify: `npm run check:fast`
- [ ] 4.3b Rename tokens and reword the rule — verify: `grep -cE "Combat state ↔ NPC|Player character \(Roster\) ↔ NPC|Pending Workflow → Undo/redo stacks" spec/04-runtime.md`
- [ ] 4.3c Delete the alias map and wire the checks — verify: `npm run test:validators`
- [ ] 4.3d Confirm the wired check against the tree — verify: `npm run check:fast`
- [ ] 4.4 Record the dispositions (SR-1 … SR-14) — verify: `npm run check-registers`
- [ ] 4.5 Assemble the final tree — verify: `npm run assemble`
- [ ] 4.6 Run the full gate — verify: `npm run check`
- [ ] 4.7 Run the strict implementation audit — verify: `HOLONOVEL_IMPL_STRICT=1 npm run validate`
- [ ] 4.8 Run the build order — verify: `npm run build-order`
- [ ] 4.9a Refresh the requirement index — verify: `npm run check-req-index -- --write`
- [ ] 4.9b Confirm the index has no drift — verify: `npm run check-req-index -- --check`
- [ ] 4.10 Refresh the `@spec:` markers — verify: `npm run refresh-properties`
- [ ] 4.11 Regenerate the coverage register — verify: `npm run validate -- --write-register`
- [ ] 4.12 Run the delta §7.7 review — verify: `grep -c "5/5" docs/plans/2026-12-11-holodeck-taxonomy-amended/delta-review.md`
- [ ] 4.13 Write the final AAR — verify: `npx tsx scripts/check-aar-performance.ts`
- [ ] 4.14 Confirm the loop-artifact contract — verify: `npx tsx scripts/check-loop-artifacts.ts`
- [ ] 4.15 Update the CHANGELOG heading — verify: `head -3 CHANGELOG.md`
- [ ] 4.16 Refresh the ignored package spec copy — verify: `npm run spec-propagate`
- [ ] 4.17 Confirm the plan blast radius — verify: `npm run check-plan-blast-radius -- --plan docs/plans/2026-12-11-holodeck-taxonomy-amended/plan.md`
- [ ] 4.18 Close the increment — verify: `git log --oneline -4`
- [ ] 4.19 Confirm the final fast gate — verify: `npm run check:fast`
