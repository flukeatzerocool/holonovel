# Plan — Artifact refusal corpus (program increment A)

Depth: standard · Session: one · Commit: one · Rollback cost: 1 · Baseline:
`npm run check:fast` 52 passed / 0 failed at HEAD `da3923d` (measured
2026-11-30).

## Context

What is true today:

- `manage_artifact (action: install)` admits four kinds — Novel pack, adventure
  module, ruleset package, codex pack — and already refuses malformed inputs
  (`holonovel/src/index.ts:11036` kind enum, `:11073` install switch).
- The refusal predicates exist, but only as inline cases in one harness:
  `holonovel/scripts/test-artifact-registry.ts` (31 cases today; refusal cases
  at `:148`, `:154`, `:420`, `:428`, `:436`, `:443`). There is no committed
  corpus, no per-kind pairing, and no fast gate.
- `check-fixture-emitter` (`scripts/check-fixture-emitter.ts`) proves emitter ↔
  package bijection and byte freshness; it never boots the server, so it cannot
  observe admission. `test:conformance` runs in `check:fast` but asserts the
  Appendix D checklist against W.1, not admission. Making
  `test:artifact-registry` fast is the only way to gate refusal in
  `check:fast` without a second refusal harness.
- The error taxonomy is `REQ-002` (`spec/02-requirements.md:93`); artifact
  admission is `REQ-620`/`REQ-621`/`REQ-621a` (`:2578`, `:2580`, `:2587`);
  adventure provenance refuses a signature without a hash (`REQ-617`,
  `:2572`).
- `ROADMAP.md:15` schedules this increment and `docs/plans/2026-11-30-narrative-simulation-roadmap.md`
  defines it as increment A (goal, red test, blast radius, §4.2 obligations).
- The ruleset package triple is otherwise forbidden outside
  `holonovel/testdata/rulesets/` (`scripts/check-reference-server-cleanliness.ts:38`),
  so a committed malformed package needs a narrow allowlist entry.
- The coverage audit buckets a new REQ as C only when the server source cites
  it and an exercised test resolves (`scripts/validate.ts:2191`). REQ-662 needs
  one truthful citation comment beside the registry scan; the alternative (the
  intended-gap whitelist) would label an exercised contract a gap.

Red test, as increment A specifies: a malformed package with a correctly
computed hash must be refused. Measured against HEAD, the Novel fixture
(`BAD_SLUG`, server-computed `payload_hash` = `2eb3578a…c567`) returns
`[ERROR] [INVALID_INPUT] Novel slug 'BAD_SLUG' must match ^[a-z0-9]…`.
Admission already refuses it, so **this increment is test-only**: it adds no
server-runtime behavior. The gate's non-vacuity is proven by a mutation step
(step 4), not by a failing tree today. There is no derived chain and no
validity window, so no supersession test is owed.

## What changes

A committed refusal corpus becomes part of the checked tree, and the fact that
malformed artifacts are refused stops being folklore:

- One malformed fixture and one conformant twin per admitted kind, under
  `holonovel/testdata/refusals/`. Each pair differs only in the malformation.
- The rows live in the specification (`Appendix W.9`), so the fixture, the
  expected class, and the gate cannot drift (the REQ-277 pattern already used
  by W.1/W.3).
- A new normative requirement, REQ-662, and test T808.
- `test:artifact-registry` becomes a `check:fast` gate. A fixture that stops
  being refused, or a conformant twin that stops admitting, fails the build.
- The corpus covers the closed kind set exactly once; a fifth kind without a
  corpus row fails the harness (compile-time exhaustiveness plus the kind-set
  assertion).
- No behavior change: admission behavior, the tool surface, and the save format
  are unchanged; the only server-source edit is a comment citing REQ-662 beside
  the kind declaration the corpus covers.

Program obligations (§4.2 of the roadmap):

1. **Sibling-contract grep.** REQ-620/621 require hash and provenance
   verification and name `[STATE_CONFLICT]` for a mismatch; REQ-002 allows
   `[INVALID_INPUT]` for malformed input. The corpus's `INVALID_INPUT` rows are
   malformed declarations, not hash mismatches, so they do not conflict with
   REQ-621. REQ-617 already refuses a signature without a `content_hash`, which
   is the adventure row. No clause requires a different class.
2. **File-surface probe.** Routing is the `kind` enum at
   `holonovel/src/index.ts:11036`; the storage seam is the inbox and the four
   kind directories (`index.ts:10986` registry sources); tests are the nine new
   `T808` cases below.
3. **REQ shape and index.** REQ-662's body is **772 characters** (measured
   against the 800 limit) in 6 sentences; it gains an Appendix E row, an
   Appendix F T808 row, the §5 map entry, and the DECISIONS §9(3) index row.
4. **Harness fidelity.** The harness boots `holonovel/src/index.ts` through
   `npx tsx` with `TTRPG_DATA_DIR` pointed at a fresh temp root, reads `### W.9`
   from `spec/appendices-fixtures.md` at `join(import.meta.dirname, "..", "..", "spec", …)`,
   and copies fixtures from the repo root (`join(import.meta.dirname, "..", "..")`).
5. **State group.** None added.
6. **Existing-check discovery.** Documented in Context; extend
   `test-artifact-registry`, do not add `test-refusal-corpus.ts`.
7. **New-gate dry run.** All four malformed fixtures and all four conformant
   twins were installed against HEAD in a scratch data directory; the eight
   outcomes are quoted in step 3 and were reproduced twice. The gate itself
   cannot fail today because it does not exist yet; the mutation step proves it
   fails when a refusal disappears.
8. **Generated-surface refresh.** `assemble`, `spec-propagate`, the coverage
   register, the requirement index, and the G7 attestation are named steps.
9. **Done-bar punctuation.** `**Done bar:**` is written with the colon.

## Files expected

Specification and its generated surfaces:

- `spec/02-requirements.md`
- `spec/03-build.md`
- `spec/appendices-reference.md`
- `spec/appendices-fixtures.md`
- `holonovel.md`
- `spec/build-phase-map.md`
- `spec/audit/req-coverage.md`
- `spec/audit/evidence-linkage-baseline.json`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/DECISIONS.md`
- `holonovel/src/core/artifact-registry.ts`

Gate wiring and documentation:

- `scripts/lib/gate-manifest.ts`
- `scripts/check-reference-server-cleanliness.ts`
- `AGENTS.md`
- `ROADMAP.md`
- `CHANGELOG.md`

Harness:

- `holonovel/scripts/test-artifact-registry.ts`

Corpus fixtures:

- `holonovel/testdata/refusals/novel-malformed-slug.json`
- `holonovel/testdata/refusals/novel-conformant.json`
- `holonovel/testdata/refusals/codex-malformed-schema.json`
- `holonovel/testdata/refusals/codex-conformant.json`
- `holonovel/testdata/refusals/adventure-malformed-signature.md`
- `holonovel/testdata/refusals/adventure-conformant.md`
- `holonovel/testdata/refusals/ruleset-malformed-slug/manifest.json`
- `holonovel/testdata/refusals/ruleset-malformed-slug/index.json`
- `holonovel/testdata/refusals/ruleset-malformed-slug/model.json`
- `holonovel/testdata/refusals/ruleset-malformed-slug/tools.json`
- `holonovel/testdata/refusals/ruleset-malformed-slug/resources.json`
- `holonovel/testdata/refusals/ruleset-malformed-slug/prompts.json`
- `holonovel/testdata/refusals/ruleset-conformant/manifest.json`
- `holonovel/testdata/refusals/ruleset-conformant/index.json`
- `holonovel/testdata/refusals/ruleset-conformant/model.json`
- `holonovel/testdata/refusals/ruleset-conformant/tools.json`
- `holonovel/testdata/refusals/ruleset-conformant/resources.json`
- `holonovel/testdata/refusals/ruleset-conformant/prompts.json`

Generated artifacts (rewritten by a step; expected byte-identical or ignored):

- `holonovel/tool-definitions.json`
- `holonovel/holonovel.md`

Increment artifacts (committed by the close step):

- `docs/plans/2026-11-30-artifact-refusal-corpus/plan.md`
- `docs/plans/2026-11-30-artifact-refusal-corpus/tasks.md`
- `docs/plans/2026-11-30-artifact-refusal-corpus/evidence.json`
- `docs/plans/2026-11-30-artifact-refusal-corpus/aar.md`

`holonovel/tool-definitions.json` is regenerated by `build-order` step 1c when
`holonovel/scripts/` changes; the bytes are expected to be identical (no tool
or schema change). `holonovel/holonovel.md` is the ignored package copy that
`npm run spec-propagate` refreshes; it is not tracked and not committed.

## Fixture payloads (exact)

Write these bytes; the hash values were computed with the server's own
`canonicalJson`/`computeContentHash` and re-verified by installing each pair
against HEAD.

`holonovel/testdata/refusals/novel-malformed-slug.json`:

```json
{
  "novel": { "slug": "BAD_SLUG", "name": "Refusal Corpus Novel" },
  "integrity": { "payload_hash": "2eb3578a92a98766f24813097f00aab1c23df10f3a3c0566b9a2a28f9b47c567" }
}
```

`holonovel/testdata/refusals/novel-conformant.json`:

```json
{
  "novel": { "slug": "refusal-corpus-novel", "name": "Refusal Corpus Novel" },
  "integrity": { "payload_hash": "b36738fa5013a37dfdaf5ade57ca029b0a5283100fe3a064203cad738dc06178" }
}
```

`holonovel/testdata/refusals/codex-malformed-schema.json`:

```json
{
  "schema": "holonovel.codex/2",
  "entries": [{ "id": "entry-a", "kind": "npc", "name": "Entry A" }],
  "content_hash": "e88cb63fbd0dcf5d501749a5e285313cd3b86ddb62b0b9f5fbab7563af43bf9f"
}
```

`holonovel/testdata/refusals/codex-conformant.json`:

```json
{
  "schema": "holonovel.codex/1",
  "entries": [{ "id": "entry-a", "kind": "npc", "name": "Entry A" }],
  "content_hash": "e88cb63fbd0dcf5d501749a5e285313cd3b86ddb62b0b9f5fbab7563af43bf9f"
}
```

`holonovel/testdata/refusals/adventure-malformed-signature.md`:

```markdown
---
creator: Refusal Corpus
signature: 0000000000000000000000000000000000000000000000000000000000000000
---
# Refusal Corpus Signal

## Overview
A module used to prove the refusal corpus.
```

`holonovel/testdata/refusals/adventure-conformant.md`:

```markdown
---
creator: Refusal Corpus
content_hash: a75d0a0cf8c3ae22c39a13eb41d5fb9d0d0cd0ce2e15a0fa2017881a16a4f418
---
# Refusal Corpus Signal

## Overview
A module used to prove the refusal corpus.
```

Both ruleset directories share the same five payload files and the same
`content_hash`; only the manifest slug differs.

`index.json`: `[]` · `model.json`: `{}` · `tools.json`: `[]` ·
`resources.json`: `[]`

`prompts.json`:

```json
[
  { "name": "refusal-prompt", "text": "Refusal corpus prompt." }
]
```

`manifest.json` (malformed directory):

```json
{
  "slug": "../refusal-rules",
  "name": "Refusal Rules",
  "host_version": "0.0.0",
  "package_format": "a16b1e40d83995d9cc94048cd8c6960c92f4e4c9496d0d50dd6c639a3746d2d8",
  "content_hash": "5eade42ea9f4387873956f6616f6c38d1cd5cba09e11007766439c727c2910e6",
  "built_at": "2026-11-30T00:00:00Z",
  "counts": {}
}
```

`manifest.json` (conformant directory): the same object with
`"slug": "refusal-rules"`.

## Steps

1. **Add the contract to the specification.** In `spec/02-requirements.md`:
   insert REQ-662 immediately after REQ-621a (before `### 5.8`), as one line
   with no leading `>`:

   ```text
   **REQ-662 — Artifact refusal corpus.** A committed corpus SHALL hold one malformed fixture and one conformant twin for each admitted artifact kind. Each corpus row SHALL declare an Appendix O.2 error category, the identity the response must echo, and a reason token it must contain. `manage_artifact (action: install)` SHALL refuse every malformed fixture with its declared category and reason without writing, and SHALL admit every conformant twin. A blocking gate SHALL exercise the corpus, so a fixture that stops being refused fails the build. A new artifact kind SHALL add a corpus row. *Acceptance criterion:* every malformed fixture is refused with its declared category and reason by its identity, every conformant twin is admitted, and the corpus covers every admitted kind exactly once. _Check:_ T808.
   ```

   Add `662` to the §5.7 row of the §5 section map at `spec/02-requirements.md:15`.
   In `spec/03-build.md`, add `| REQ-662 | S30 | Artifact refusal corpus |`
   after the REQ-621 row (line 1546). In `spec/appendices-reference.md`, add
   `| REQ-662 | Artifact refusal corpus | 2026-11-30 |` after REQ-621d
   (line 1409), and add the T808 row after T807 (line 2008):

   ```text
   | T808 | Automated | Artifact refusal corpus: a malformed ruleset package, adventure module, Novel pack, and codex pack are each refused with the declared Appendix O.2 category and reason while leaving the kind catalog unchanged, and a conformant twin of each admits; the corpus covers every admitted kind exactly once. | REQ-662 |
   ```

   In `spec/appendices-fixtures.md`, add `### W.9 Artifact refusal corpus`
   before the `---` that precedes Appendix X, with this prose (wrapped), a
   blank line, this fenced `json` block, and a blank line after it:

   ```text
   The committed corpus behind REQ-662. Each row pairs a malformed fixture with
   a conformant twin that differs only in the malformation (for a Novel pack,
   the slug and the payload hash it determines). `kind` is an admitted artifact
   kind (REQ-620); `error_class` is the Appendix O.2 category the refusal must
   carry; `names` is a string the refusal must echo; `reason` is a message
   substring that must appear. The gate
   (`holonovel/scripts/test-artifact-registry.ts`) copies each fixture into the
   exchange inbox, installs it, and asserts the class, the name, the reason,
   that the kind catalog did not grow, and that the conformant twin admits. A
   pair's shared payload hash is proven correct by the twin's admission, so a
   malformed refusal cannot come from a hash mismatch.
   ```

   ```json
   {
     "corpus": [
       { "kind": "ruleset", "malformed": "holonovel/testdata/refusals/ruleset-malformed-slug", "conformant": "holonovel/testdata/refusals/ruleset-conformant", "error_class": "INVALID_INPUT", "names": "../refusal-rules", "reason": "must match ^[a-z0-9]" },
       { "kind": "adventure", "malformed": "holonovel/testdata/refusals/adventure-malformed-signature.md", "conformant": "holonovel/testdata/refusals/adventure-conformant.md", "error_class": "STATE_CONFLICT", "names": "adventure-malformed-signature.md", "reason": "a signature requires a content_hash" },
       { "kind": "novel", "malformed": "holonovel/testdata/refusals/novel-malformed-slug.json", "conformant": "holonovel/testdata/refusals/novel-conformant.json", "error_class": "INVALID_INPUT", "names": "BAD_SLUG", "reason": "must match ^[a-z0-9]" },
       { "kind": "codex", "malformed": "holonovel/testdata/refusals/codex-malformed-schema.json", "conformant": "holonovel/testdata/refusals/codex-conformant.json", "error_class": "INVALID_INPUT", "names": "codex-malformed-schema.json", "reason": "does not carry schema 'holonovel.codex/1'" }
     ]
   }
   ```

   Verify: `npm run lint` (after `npm run assemble`) → exit 0 on the assembled
   spec. The coverage audit is not meaningful yet: REQ-662 has no exercised test
   until step 2 adds the `T808` cases, so the register is regenerated in step 6.

2. **Extend the artifact harness.** In `holonovel/scripts/test-artifact-registry.ts`:

   - Update the header comment from two isolated servers to three and name the
     refusal corpus (REQ-662/T808), so the declared role matches the code.
   - Add the missing imports: `readdirSync`, `statSync` (`node:fs`), `basename`
     (`node:path`; `cpSync`, `mkdtempSync`, `writeFileSync`, and `existsSync`
     are already imported), `fencedBlockAfter` from `./lib/transcript-replay.js`,
     and `type ArtifactKind` from `../src/core/artifact-registry.js`.
   - Add `SPEC_PATH`, `REPO_ROOT`, `CORPUS_ROOT`, and a third isolated root
     `ROOT_C`; `mkdirSync(join(ROOT_C, "inbox"), { recursive: true })` before
     the first copy, boot server `c`, and kill it with the others. Do **not**
     call `set_badge` on `c`: with no active Novel the badge is `none` (Editor),
     which `requireGM` admits — it refuses only `player` and `observer`
     (`holonovel/src/core/state.ts:1246-1249`), so the install paths run. A
     `set_badge` call before a Novel exists fails `STATE_CONFLICT` and would
     only add a misleading error line.
   - Parse `### W.9` once into `CORPUS`; the coverage case asserts
     `CORPUS.length === 4`.
   - Add a compile-time kind check so a fifth `ArtifactKind` cannot compile
     without a row:

     ```ts
     const CORPUS_KINDS = ["novel", "adventure", "ruleset", "codex"] as const satisfies readonly ArtifactKind[];
     type UncoveredKind = Exclude<ArtifactKind, (typeof CORPUS_KINDS)[number]>;
     const kindCoverage: UncoveredKind extends never ? true : never = true;
     void kindCoverage;
     ```

   - Add a `copyIntoInbox` helper: resolve the repo-relative path from
     `REPO_ROOT`, copy it (recursively for a directory) to `ROOT_C/inbox/<basename>`,
     and return the basename as the `source` argument.
   - Add nine cases with literal `T808` labels (so the coverage audit resolves
     the test ID), in this order and with these exact names: `T808/REQ-662: the corpus covers every artifact kind`,
     `T808/REQ-662: a malformed ruleset package is refused`,
     `T808/REQ-662: the conformant ruleset package admits`,
     `T808/REQ-662: a malformed adventure module is refused`,
     `T808/REQ-662: the conformant adventure module admits`,
     `T808/REQ-662: a malformed Novel pack is refused`,
     `T808/REQ-662: the conformant Novel pack admits`,
     `T808/REQ-662: a malformed codex pack is refused`,
     `T808/REQ-662: the conformant codex pack admits`.
     The coverage case
     asserts the kind set equals `CORPUS_KINDS`, every `malformed`/`conformant`
     path exists, and `readdirSync(CORPUS_ROOT).sort()` equals the set of
     top-level fixture names referenced by the rows. Each malformed case reads
     its row, records `(await registry(c, { kind })).artifacts.length`, installs
     the fixture, and asserts `out.includes("[ERROR] [" + row.error_class + "]")`,
     `out.includes(row.names)`, `out.includes(row.reason)`, and an unchanged
     kind count. Each conformant case installs the twin and asserts `[OK]`; the
     ruleset case also asserts the registry lists `refusal-rules`.
   - Within each kind, run the malformed case before its conformant twin, so
     the count assertion runs against the pre-install state.
   - Add the coverage citation in `holonovel/src/core/artifact-registry.ts`,
     above `export type ArtifactKind`: a two-line comment stating that the
     refusal corpus at `holonovel/scripts/test-artifact-registry.ts` asserts
     admission refusal for each kind this module scans, citing REQ-662. This is
     the source citation the coverage audit needs for bucket C; it does not
     change behavior or line-sensitive anchors (no anchor names this file).

   Add the gate to `scripts/lib/gate-manifest.ts` after the `test:conformance`
   entry (line 285):

   ```ts
   {
     name: "test:artifact-registry",
     description: "Artifact admission, registry, and the refusal corpus",
     fast: ["npm", "--prefix", "holonovel", "run", "test:artifact-registry"],
     full: ["npm", "--prefix", "holonovel", "run", "test:artifact-registry"],
   },
   ```

   Regenerate the AGENTS.md table by replacing the block between
   `<!-- gate-manifest:start` and `<!-- gate-manifest:end -->` with the output of
   `npm run gates -- --list --format=md`.

   Verify: `npm run check-gate-table` → `PASS: AGENTS.md gate table matches the gate manifest`.
   The harness is expected to be red until step 3 (the fixtures do not exist).

3. **Write the corpus fixtures.** Write the eighteen files from "Fixture
   payloads (exact)" above. Verify:
   `npm --prefix holonovel run test:artifact-registry` → `40 passed, 0 failed`
   (31 cases today + 9 added); the four refusal lines carry `[ERROR] [INVALID_INPUT]` /
   `[ERROR] [STATE_CONFLICT]` and the four admission lines carry `[OK]`.

4. **Mutation red test.** Prove the gate is not vacuous:

   ```sh
   cp holonovel/testdata/refusals/novel-malformed-slug.json /tmp/opencode/novel-malformed-slug.json.bak
   cp holonovel/testdata/refusals/novel-conformant.json holonovel/testdata/refusals/novel-malformed-slug.json
   ```

   Verify: `npm --prefix holonovel run test:artifact-registry` → non-zero with
   `FAIL T808/REQ-662: a malformed Novel pack is refused` (the installed pack
   admits). Then restore
   (`cp /tmp/opencode/novel-malformed-slug.json.bak holonovel/testdata/refusals/novel-malformed-slug.json`)
   and re-run the same command → `40 passed, 0 failed`.

5. **Allow the malformed packages past the cleanliness gate.** In
   `scripts/check-reference-server-cleanliness.ts:38`, extend
   `SANCTIONED_PACKAGE_PREFIXES` with `"holonovel/testdata/refusals/ruleset-"`
   and add a comment that these are deliberately malformed corpus packages, not
   emitted ones. Stage the fixtures first (`git add holonovel/testdata/refusals`)
   so `git ls-files` sees them. Verify:
   `npm run check-reference-server-cleanliness` → exit 0 with no `tracked ruleset package` violation.

6. **Regenerate the coverage register.** Run
   `npm run validate -- --write-register`. Verify: `npm run validate:fast` →
   `0 error(s)`, `PASS: Coverage register is current`, the coverage summary
   reports `total REQs: 612` with buckets A and B at 0 and bucket C one higher
   than the baseline (494 → 495), and REQ-662 appears as bucket C with T808.

7. **Regenerate the requirement index.** Run
   `npm run check-req-index -- --write`. Verify: `npm run check-req-index` →
   `PASS` with REQ-662 present exactly once.

8. **Regenerate the G7 attestation.** Run
   `npx tsx holonovel/scripts/generate-g7-attestation.ts` (it rewrites
   `holonovel/src/generated/g7-attestation.ts` with the new spec hash). Verify:
   `npm run check-g7-attestation` → `PASS`.

9. **Refresh the package spec copy.** Run `npm run spec-propagate`. Verify:
   `npm run check-spec-copy` → `PASS` (the ignored `holonovel/holonovel.md`
   matches the assembled spec).

10. **Retire the roadmap entry.** Delete the `## Artifact refusal corpus (P2)`
    section from `ROADMAP.md`. Verify: `npm run check-roadmap` → `PASS`.

11. **Write the AAR before the full gate.** Create
    `docs/plans/2026-11-30-artifact-refusal-corpus/aar.md` with the outcome,
    `## Session performance` (token/session shape and gate cost) and a
    `Planning-phase intervention` line (check-aar-performance requires both for
    AARs dated 2026-11-29 or later), the `## Changelog entry` block
    session-close consumes, and the `LOOP PAUSED` token. Verify:
    `npm run check-aar-performance` → `aar performance: PASS (since 2026-11-29)`.

12. **Run the full build order.** Run `npm run build-order` (it re-runs
    `npm run check`, regenerates fingerprints, tool definitions, propagates the
    spec, and bumps versions idempotently). Verify: the run prints
    `Build order complete.` and the embedded check reports `0 error(s)`; then
    append the printed gate summary to the AAR.

13. **Close the session.** Run
    `npm run session:close -- --increment 2026-11-30-artifact-refusal-corpus`.
    Verify: exit 0, one commit created whose subject is
    `2026-11-30 — <AAR title>`, and `git status --short` is empty.

## Done-bar

**Done bar:** `npm run check:fast` prints `53 passed, 0 failed` and
`check:fast: PASS` on the committed tree; `npm --prefix holonovel run test:artifact-registry`
prints `40 passed, 0 failed` including nine `T808` cases; the mutation step in
step 4 reddens the harness and the restored fixture greens it; REQ-662 is
present in Appendix E, Appendix F (T808), the §5 map, and DECISIONS §9(3); the
coverage register reports REQ-662 as bucket C with T808; ROADMAP.md no longer
carries the section; and the increment is one commit with a green
`session:close`.

## Risks and case-against

- **Fixture hashes are hand-embedded and could go stale** if `canonicalJson` or
  `codexPackHash` changes. The corpus gate then fails naming the fixture, which
  is the intended signal; the fix is to recompute the two Novel payload hashes
  and the codex hash with the same server helpers. Likelihood: low.
- **The cleanliness allowlist widens a governance gate.** Guard: the prefix is
  the narrow `holonovel/testdata/refusals/ruleset-`; no other path is
  sanctioned. Likelihood: low.
- **A second fast gate slows local iteration** by the harness's measured 2.6 s.
  Likelihood: certain, cost bounded.
- **Test-only increments invite a false sense of coverage.** The corpus proves
  refusal for four one-field malformations; admission still accepts a
  structurally invalid adventure that carries a correct provenance hash (no
  structural validator exists at install). That gap is out of scope for
  increment A's done bar and is recorded as an observation, not a hidden
  widening. Likelihood: medium.
- **Case against doing this at all:** the harness already refuses each kind in
  inline cases, so the corpus mostly reorganizes existing coverage. The value
  is that the fixtures and their expected classes are now spec-backed, one pair
  per kind is complete, and the refusal contract is enforced in `check:fast`
  rather than only in `test:all`. If that value is not worth a fast gate, the
  alternative is to keep the inline cases and mark this card `Closed-P3`.
- **Rollback:** `git revert <close-sha>`; the increment changes no persisted
  state, no save format, no tool surface, and no server source outside the
  harness.

## Decisions

1. **Extend `test-artifact-registry.ts` and promote it to `check:fast`.**
   *Rejected:* a new `test-refusal-corpus.ts` (a second refusal harness) and
   *rejected:* extending `check-fixture-emitter` (it never boots a server).
   Why: the harness owns the refusal predicates and all four kinds today.
   **Reversible:** remove the manifest entry and the corpus section.
2. **The corpus rows live in Appendix W.9, not in a separate JSON manifest.**
   *Rejected:* a `corpus.json` beside the fixtures. Why: the fixture and its
   expected class would drift from the published spec, the failure REQ-277
   exists to prevent. **Reversible:** move the block to a JSON file and have
   the harness read it.
3. **One malformation per kind: unsafe ruleset slug, adventure signature without
   a hash, uppercase Novel slug, wrong codex schema.** *Rejected:* structural
   validation of adventure headings and Novel fields. Why: admission has no
   such validators; adding them is a runtime change, and increment A's done bar
   forbids one. **Reversible:** swap any row's fixture for a stricter one.
4. **"Named error class" means the Appendix O.2 category plus an echoed
   identity and a message reason token.** *Rejected:* inventing a second
   machine-readable refusal code. Why: REQ-002 is the canonical catalog and the
   messages already echo the slug or source stem. **Reversible:** add a
   structured `category` assertion to the harness if a code is later normed.
5. **A narrow cleanliness allowlist covers the malformed packages.**
   *Rejected:* materializing the ruleset package at test time from a JSON
   descriptor. Why: the corpus should be inspectable files, and the allowlist
   expresses the reason in one line. **Reversible:** drop the entry with the
   fixture directory.
6. **Kinds come from REQ-620's closed set, not Appendix K.** The roadmap says
   "artifact kinds enumerated from Appendix K", but Appendix K defines only the
   adventure module format; the closed kind set is REQ-620's. The plan follows
   REQ-620 and uses Appendix K for the adventure body. **Reversible:** none
   needed; this is a documentation correction, recorded here.
7. **No server-runtime behavior change.** The only non-test edits are the spec,
   the gate manifest, the cleanliness allowlist, the REQ-662 citation comment,
   and documentation. **Reversible:** all of them individually.
