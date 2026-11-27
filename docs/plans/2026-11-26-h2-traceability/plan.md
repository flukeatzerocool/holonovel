Depth: standard · Changes how the software behaves: yes · Read time: ~5 min

## 1. What you asked for
*Did I get this right?*
You asked to work the next verification follow-up, and chose the missing requirement-to-test
index in the server's decision record — not the per-build handoff shell. The index is
generated, not maintained by hand, and a check keeps it current.

## 2. What changes for you
*Is this the change you expected?*
- The server's decision record gains one complete index of the specification: one row for
  every requirement in the specification's list, in list order. The record's older per-delta
  tables stay as historical dispositions; the new section becomes the single complete index.
- Each row names the tests the specification cites for that requirement. Where it cites a
  workflow or an appendix instead, the row says so; where it cites nothing at all, the row
  shows a dash. The index reports the specification's citations, not the record's evidence
  inventory — it no longer implies coverage the specification never claims.
- The build gains one blocking check: adding, renaming, or removing a requirement, changing
  any requirement's citations, or leaving the index half-regenerated fails the fast suite
  and prints the command that fixes it. The check cannot be retired by a green streak.
- The roadmap item for this finding is removed and the review-register finding is closed;
  the two behavioural findings stay scheduled.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; the baseline is green (47 passed,
0 failed); the remainder of the verification follow-ups stays scheduled.
1. **The index is generated, never hand-edited.** *Rejected:* a maintained table. Why: a
   table this size drifts on the first specification edit, and the record's scattered
   surface is that failure. **Recommend: a generator plus a check that fails when the index
   is stale.**
2. **Evidence is what the specification cites, and nothing more.** *Rejected:* borrowing a
   parent or neighbour's tests so every row looks covered. Why: it would claim coverage the
   specification does not assert; 608 requirements cite nothing and the index says so, while
   four name a workflow or appendix and are shown as they stand. **Recommend: the honest
   split.**
3. **The index lives in the decision record itself.** *Rejected:* a separate file or a
   bundled appendix. Why: the handoff contract names that record's third section as the
   home, and the roadmap ruling names that file. **Recommend: one new section.**
4. **The check blocks the fast suite and is protected from retirement.** *Rejected:* a
   report-only warning. Why: the failure mode is silent staleness. **Recommend: blocking
   and protected.**
5. **One commit.** *Rejected:* a concern-split series. Why: the check cannot pass until the
   generated region exists, and `session:close` groups by path — so its default split would
   land the tooling in one commit and the region in another, leaving the first red. This is
   the repository's genuine-atomicity exception. A hand-ordered two-commit split adds no
   safety. **Recommend: one atomic commit.**

## 4. What could go wrong
*[my homework]*
- **The index looks like a coverage claim it cannot support.** You would notice 608 rows
  reading "no citation". Guard: the generated summary states the split, and no row ever
  invents a test. Likelihood: high — it is the honest reading.
- **A specification edit leaves the index stale.** You would notice the fast suite failing
  and printing the regeneration command. Guard: the check compares bytes and prints the
  command on every mismatch. Likelihood: low.
- **The new rows confuse the check that scans decision tables.** You would notice warnings
  about deferred items. Guard: that check reads only rows whose third column begins
  "Deferred" or "Waived"; the new third column is a date. Verified before drafting.
  Likelihood: low.
- **The index itself is built from a stale assembly.** You would notice a requirement added
  to the sources but absent from the index. Guard: assembling the specification is a named
  precondition, as for every spec check; the plan runs it before the check and in the done
  bar. Likelihood: low.
- **Case against doing this at all:** the independent verification still fails on the two
  behavioural findings, so this closes the structural gap without changing the verdict.
  Likelihood: certain — and that is what staging means.

## 5. What it costs
*[my homework]*
- One new check script, one pure helper module, one parser extension, self-tests, one
  generated section, one gate-manifest entry, one package script, the regenerated
  orientation gate table, and three bookkeeping edits (roadmap, register, changelog) — one
  session, estimated.
- The fast suite grows from 47 to 48 checks; the new check rebuilds 1,329 rows in
  milliseconds, estimated.
- No new dependency, no migration, no server runtime change, no published artifact (the
  decision record is not in the published package).
- Rollback: one revert of the commit; the decision record returns to its current state.

## 6. What I need from you
*[my homework, yours to overrule]*
- **The dash convention.** Default: a requirement that cites nothing says "—" and the
  generated summary counts it, rather than borrowing a neighbour's tests.
- **Where the section sits.** Default: at the end of the record, so no existing line
  reference into the file moves.

<!-- end decision brief -->

# H2 — generated §9(3) requirement index

**Status:** plan, awaiting ruling
**Date:** 2026-11-26
**Roadmap:** `ROADMAP.md:27-29` — "Independent verification follow-ups — 2026-11-25 (P1)", item H2
**Resolves:** F-IV-5 (H2), review register `spec/audit/review-register.md:3126-3128`
**Leaves scheduled:** G0b (F-IV-2), G2 (F-IV-4)

## 1. Questions

The user chose H2 as this session's increment out of the three findings scheduled by
`docs/plans/2026-11-26-independent-verification-h8-g6/`. The recorded ruling on
`ROADMAP.md:27-29` is: generate the §9(3) table from Appendix E plus each REQ's `_Check:`
citations into `holonovel/DECISIONS.md`, with a freshness gate.

The verifier reports 151 visible per-REQ rows in the supplied artifact and states that
1,201 of 1,329 Appendix E REQs have no row
(`spec/audit/independent-verification-2026-11-25-verifier.md:184,553`). **Those two counts are
not a partition:** 1,329 − 151 = 1,178, and the verifier's 151 is a row count across several
per-delta tables whose ids repeat, not a count of unique requirements. Appendix E itself is
unique (1,329 ids, verified below); only the verifier's artifact table is not. This plan
therefore treats the Appendix E total as the target and does not restate the verifier's
coverage arithmetic as its own.

### 1a. Artifact identity

The target is `holonovel/DECISIONS.md`, the server's maintained decision record — the
repository's durable decisions surface. It is **not** a per-build handoff artifact and never
claimed to be: it has no §9 first-line version comment and carries only the evidence
sub-sections of §9's six.

Spec §9(3) supplies the table's contract — one row per Appendix E requirement, exactly once
(`spec/06-artifacts.md:11-19`) — and that is all this increment adopts. The handoff shell
rules (first-line `<!-- built against … -->`, the six `@section` headings, the per-build
emission path) describe artifacts the builder emits per ruleset; they are the verifier's
separate documentation gap (`independent-verification-2026-11-25-verifier.md:64`), not this
roadmap item. Plan §3 records that boundary so the closure of H2 is not read as full §9
conformance.

Consumers of this file, corrected: `check-roadmap` reads the `## Non-goals` section;
`check-traceability` reads `| REQ-` rows filtered on the third column; `check-adventure-index`
splices only its own marker block; `spec-update-record` **writes** the spec-hash line and
dated entries; `session-close` reads it only for the dated-entry summary warning;
`check-anchors` reads it **positionally** to resolve `file:line` anchors. No check reads the
file as a single normative document.

Baseline condition, out of scope: `spec-update-record --check` already exits 1 on this tree
because the previous increment's spec delta is unpublished — the stored hash is `bcf83c50…`,
the assembled spec is `8a0449c2…`. Syncing that record is the publish pipeline's step 5b and
is not this session's work; the plan therefore does not run that check.

## 2. Evidence

Baseline (this session): `npm run check:fast` → **PASS**, 47 passed / 0 failed; `npm run
status` → 4 commits ahead of `origin/main`; working tree clean.

Measured 2026-11-26 with the shared parser (`extractReqBodies`, `extractReqHeaders`) plus a
one-off probe; the build re-derives every number and the artifact hardcodes none.

| Fact | Count | How measured |
|---|---|---|
| Appendix E rows / unique ids | 1,329 / 1,329 | rows matching `\| REQ-… \| title \| date \|` |
| §5 REQ headers | 1,329 | `extractReqHeaders` |
| Appendix E ids with no §5 body, or body with no row | 0 / 0 | set difference, both directions |
| Bodies whose `_Check:` names a test id | 717 | first `_Check:`/`*Check:*` → first period; `\bT\d+[a-z]?\b` |
| Bodies whose `_Check:` names no test id | 4 | `G2; Appendix D`, `S22`, `Appendix D`, `Appendix D; G4` |
| Bodies with no `_Check:` clause | 608 | remainder; 717 + 4 + 608 = 1,329 |
| Appendix F test ids | 778 | `\| T<id> \|` rows; the grammar includes letter suffixes (`T39b`, `T74a`, `T84e`) |
| Distinct ids named by `_Check:` | 751 | all 751 resolve in Appendix F; 0 unresolved |
| Bodies naming a test id outside the `_Check:` clause | 1 | `REQ-162b` names `T89` in prose; not index evidence |
| Part-REQs with an unsuffixed parent that is cited | 0 of 608 | strip the part suffix, look up the parent body, test for `_Check:` |
| Requirement ids added by inverting Appendix F's Covers column | 13 | unique ids in that column minus ids already cited |
| Rows in the spec's §5 coverage-map tables | 37 | rows matching `\| REQ-… \| evidence \|` |

Existing-check discovery (required before adding a check): `scripts/check-traceability.ts`
parses `| REQ-` rows in `holonovel/DECISIONS.md` but filters to rows whose third column begins
`Deferred` or `Waived` and cross-references backticked tool/resource symbols; it does not
check requirement coverage or test resolution. `scripts/validate.ts` errors when an Appendix
E row has no §5 header (`orphan REQ`, `validate.ts:357-359`) but not the reverse, and its
`parseManifest` reads the same appendix. `scripts/refresh-predicates.ts --check` resolves
evidence anchors; end placement means it sees no shift. `check-adventure-index` splices a
marker-scoped block. No existing check covers the missing direction or the index itself.

Sibling contracts: T29 (`spec/appendices-reference.md:1471`) defines the row, test-resolution,
and waived-test cross-reference clauses. This check implements the first two; the waived-test
cross-reference belongs to H6 and stays out of scope. T184
(`spec/appendices-reference.md:1698`) is the live MCP conformance gate, unrelated. REQ-274 is
the verifier scoring rule and supplies the gate token only; no REQ body governs the table's
shape beyond spec §9(3).

## 3. Scope

### In scope

1. **Shared parsers** (`scripts/lib/parse-spec.ts`):
   - `ReqIndexDataError` is defined **in this module** and re-exported by
     `scripts/lib/req-index.ts`, so the base parser never imports its consumer.
   - `extractAppendixERows(text: string): { id: string; title: string; date: string }[]` in
     document order. Skips the header and separator rows; a malformed or duplicate row
     throws `ReqIndexDataError` carrying the row text. The duplicate check is two lines
     inside the row loop, not a named helper — `findDuplicateReqIds` is text-shaped (it
     calls `extractReqHeaders`), so it cannot inspect table rows; if `check-script-quality`
     C2 flags the inline check anyway, the reviewed baseline entry names that difference.
   - `extractAppendixFTestIds(text: string): Set<string>` reads the **first table column
     only**. A test id named inside a description cell does not resolve; the self-test pins
     that distinction.
2. **Pure requirement-index module** (`scripts/lib/req-index.ts`):
   - Shapes:
     ```ts
     export { ReqIndexDataError } from "./parse-spec.js";
     export interface ReqIndexRow { id: string; title: string; date: string; evidence: string }
     export interface ReqIndexStats { total: number; test: number; nonTest: number; none: number }
     export interface ReqIndexResult { rows: ReqIndexRow[]; stats: ReqIndexStats; findings: string[] }
     export function buildReqIndex(spec: string): ReqIndexResult
     export function renderReqIndexRegion(rows: ReqIndexRow[]): string
     export function replaceReqIndexRegion(doc: string, region: string): string
     export const MIN_ROWS = 1000
     ```
   - `buildReqIndex` performs **one** pass over `spec`: it parses Appendix E, Appendix F,
     and the §5 REQ headers, cross-checks the two id sets (a symmetric difference names the
     ids), rejects duplicate §5 ids via the existing `findDuplicateReqIds`, requires every
     body containing `_Check:`/`*Check:*` to match the extraction rule, resolves every cited
     `T<id>` against the Appendix F set, and attaches evidence per plan §5.3. Header
     extraction runs once and its id list feeds both the cross-check and the duplicate check;
     if `findDuplicateReqIds`' internal re-derivation trips `check-script-quality` C3, the
     reviewed baseline entry records that reuse. Data findings are returned in `findings`; a
     malformed Appendix E row raises `ReqIndexDataError`. Resolution lives here, not in the
     entry point, so no parser runs per row.
   - `renderReqIndexRegion(rows)` derives the stats from `rows` via the same exported
     `deriveStats(rows)` helper `buildReqIndex` uses (one predicate, no second classification
     site) and returns the complete generated span, markers included: a `---` separator,
     `## Traceability`, the `@section` marker, the explanatory paragraph, the summary line,
     the table, and both markers.
   - `replaceReqIndexRegion` replaces the matched marker-to-marker span **inclusive** with
     `region` (so the result carries exactly one pair) and returns the new document. The file
     must contain exactly one start marker and exactly one end marker, in that order; every
     other count or order raises `ReqIndexDataError`.
3. **Check/emitter** (`scripts/check-req-index.ts`): role `[gate; build tool]`, `--check`
   (default), `--write`, `--help`. `--write` validates first, then mutates. Reuses the shared
   parsers and `scripts/lib/args.ts`. Error mapping is stated in plan §5.2.
4. **Check wiring**: one `gate-manifest.ts` entry (fast + full, `protected: true`), one
   `package.json` script, the regenerated AGENTS.md gate-table row, and one layer-map line.
5. **Generated artifact**: the region above, appended at the end of the record; the region is
   the only thing `--write` touches.
6. **Bookkeeping**: roadmap removes the H2 bullet (G0b and G2 stay, with their REQ citations);
   review register resolves F-IV-5; CHANGELOG entry; increment artifacts.

### Out of scope (recorded, not dropped)

- **The §9 handoff shell.** The first-line version comment and sections (1), (2), (4), and
  (5) remain absent from this record; section (6) is present as the evidence blocks. That is
  the verifier's documentation gap, recorded here so the closure of H2 is not read as full §9
  conformance.
- **The record's older per-delta tables stay.** They are historical dispositions; the new
  section is the single complete index. "Exactly once" is scoped to inside
  `@section traceability`, which is how H2/T29 reads it. A reader who scans the whole file
  will find a requirement cited in both an old table and the index; that is expected.
- **Evidence from Appendix F's Covers column (13 requirement ids) and the spec's §5
  coverage-map rows (37 rows)** is not merged into the Evidence column (plan §5.3).
- **Scoping the shared parser to §5** is not done: `extractReqBodies` is document-wide, so a
  future bold REQ exemplar elsewhere is a loud finding (duplicate or extra id), not a silent
  overwrite. Changing the shared parser would change `validate`.
- G0b and G2 stay scheduled.

## 4. Blast radius

| File | Change | Size |
|---|---|---|
| `scripts/lib/parse-spec.ts` | Two exported table parsers with malformed/duplicate guards | S |
| `scripts/lib/req-index.ts` | New pure module: row build, §5↔E cross-check, duplicate check, render, replace | M |
| `scripts/check-req-index.ts` | New check/emitter entry point | M |
| `scripts/test-spec-tooling.ts` | Invariant self-tests plus a seven-row golden sample | S |
| `scripts/lib/gate-manifest.ts` | One entry, fast + full, `protected: true` | S |
| `package.json` | One script | S |
| `AGENTS.md` | Regenerated gate-table row; one layer-map line | S |
| `holonovel/DECISIONS.md` | Generated region (~1,340 lines) appended at the end; nothing else | M |
| `ROADMAP.md` | Remove the H2 bullet; keep G0b/G2 and the trigger | S |
| `spec/audit/review-register.md` | Move F-IV-5 to Resolved with the corrected predicate, fix, plan link | S |
| `CHANGELOG.md` | Date-stamped entry written before the close | S |
| `docs/plans/2026-11-26-h2-traceability/plan.md`, `tasks.md`, `aar.md` | This plan, task list, AAR | S |

Rollback cost: **1** (reversible edit, one commit).

Verification-only (run, no edit expected): `scripts/check-traceability.ts`,
`scripts/validate.ts`, `npm run check-anchors`, `npm run check-registers:strict`,
`scripts/check-loop-artifacts.ts`. `validate` reads `holonovel/DECISIONS.md` only inside its
`## Intended-gap configuration dispositions` section (matched `| \`TTRPG_…\` |` rows), and the
generated index is appended after every `##` heading, so it cannot enter that section.

## 5. Design

### 5.0 Why the end of the file

Inserting ~1,340 lines anywhere before existing content shifts every `file:line` reference
into `holonovel/DECISIONS.md`. The repository carries 142 such references (measured:
`grep -rn "DECISIONS\.md:[0-9]"`, excluding `node_modules` and `.holonovel-state`), including
anchors in `spec/audit/review-register.md` that `check-anchors` resolves. Appending at the
end shifts none of them; no `fix-anchors --offset` step is needed and `check-anchors` is
expected to pass unchanged.

Rejected alternative: placing the section before `## Non-goals`. It reads better against
spec §9's numbering, but spec §9's numbering is not enforced and the record already lacks
sections (1), (2), (4), and (5); the cost would be a uniform shift of every existing anchor,
an unbudgeted `fix-anchors` diff, and a larger rollback surface. End placement also keeps
`spec-update-record`'s fallback anchor (the first `##` heading, `## Non-goals`) clear of the
generated region if the dated-entry heading ever disappears.

### 5.1 Generated region

Everything between the markers is generated, including the heading, the `@section` marker,
and the separator, so a hand edit anywhere in the region is drift:

```markdown
<!-- req-index:start — generated by `npm run check-req-index -- --write`; do not edit -->

---

## Traceability

<!-- @section traceability -->

Every requirement in Appendix E appears exactly once below, in appendix order. Evidence is
the requirement's own `_Check:` citation, reported with whitespace collapsed; `—` means the
specification cites nothing. This index reports the specification's citations, not this
record's evidence inventory. Checked by `npm run check-req-index` against T29's row and
test-resolution clauses (spec §9 item 3); T29's waived-test cross-reference is H6's scope.

1,329 requirements; 717 name a test id, 4 name a non-test surface, 608 name nothing.

| REQ | Title | Appendix E date | Evidence |
| --- | --- | --- | --- |
| REQ-101a | Assumption audit trail (Part a) | 2026-08-11 | — |
| … | | | |

<!-- req-index:end -->
```

Canonical column definitions, referenced everywhere:
- **Title** — the Appendix E title cell verbatim.
- **Appendix E date** — Appendix E's third cell verbatim: a CalVer date-stamp recording when
  that requirement last changed. It is not the artifact version (the shipped server uses
  CalVer `v2026.11.25`, `REQ-107a`), and the column name says so.
- **Evidence** — the requirement's own `_Check:`/`*Check:*` citation per plan §5.3, or `—`.

Rules:
- Rows follow Appendix E document order (stable).
- `|` in a title or citation is escaped as `\|`; runs of whitespace collapse to one space.
- The summary line is inside the markers, so its counts are freshness-gated.
- No timestamp, hash, or environment value: the region is byte-deterministic.
- The dash is U+2014.
- The `@section traceability` marker is the literal line spec §9 requires for item (3)
  (`spec/06-artifacts.md:14`: `<!-- @section traceability -->`). The record's earlier markers
  are bare lines (`@section evidence`); the HTML-comment form is used here because the spec
  states it literally. No current validator constrains the marker form.
- Exactly one start marker and exactly one end marker, in that order, must exist. A file with
  zero markers, one marker, more than one pair, or the pair reversed is a finding, so a
  half-deleted pair cannot be repaired into a duplicate region.

### 5.2 Check behaviour

Precondition: the check reads the assembled `holonovel.md`. `npm run assemble` is the
documented precondition for every spec check (`AGENTS.md`), and the plan runs it in Phase 2
and again in the done bar. `spec/` sources are not parsed directly; that would duplicate the
assembly contract.

Markers: `START_MARKER = "<!-- req-index:start"` and `END_MARKER = "<!-- req-index:end"`.
A line is a marker when its trimmed text starts with that constant; the trailing prose in the
generated line is therefore allowed. Exactly one of each, start before end, must exist.

`--check` (default), with reads wrapped separately so a read failure maps to exit 1 before
the mapped `try`:
1. Read `holonovel.md` and `holonovel/DECISIONS.md`; a missing or unreadable input prints
   `missing input: <path>` and exits 1.
2. `buildReqIndex(spec)` runs once.
3. If it returns findings (row count below `MIN_ROWS = 1000`, duplicate §5 id, §5↔Appendix E
   symmetric difference, unmatched `_Check:` clause, unresolvable test id, or a
   well-formedness assertion from plan §5.3), print each finding and exit 1.
4. Require the marker pair. Counts are **per kind**; step 4 is the sole message authority
   (`replaceReqIndexRegion`'s throw is a defensive unit-test path, not user-visible). The
   messages are literal:
   - zero start and zero end: `req-index markers not found` + `insert exactly one … pair`
   - one kind present, the other absent: `req-index marker pair incomplete (start <n>, end <m>)`
   - either kind more than once: `req-index marker pair duplicated (start <n>, end <m>)`
   - one of each but end first: `req-index markers out of order`
   Each prints `restore exactly one <!-- req-index:start --> / <!-- req-index:end --> pair`
   (the not-found case says `insert`) and exits 1.
5. Compare **whole documents**: compute
   `expected = replaceReqIndexRegion(actual, renderReqIndexRegion(rows))` and compare it to
   `actual` byte-for-byte. This is the same helper `--write` uses, so the check and the writer
   cannot disagree about the span. A difference prints the first differing line and
   `npm run check-req-index -- --write`, then exits 1.

`--write` runs steps 1–4 first and refuses to mutate when any fails; it then writes
`replaceReqIndexRegion(actual, renderReqIndexRegion(rows))`. It never inserts a region when
the markers are absent or partial — the first generation is a hand-inserted marker pair,
committed with the implementation. A second run changes nothing.

Error mapping: `ReqIndexDataError` (caught at the entry point) prints its message and exits
1; any other thrown value is an unexpected exception, printed to stderr, exit 2. Exit codes:
0 pass/write, 1 finding, drift, or missing input, 2 unexpected exception.

### 5.3 Evidence column

Extraction rule: find the first `_Check:_` or `*Check:*` in the REQ's heading-terminated body
(the shared `extractReqBodies`, so a later section's check clause cannot leak in), take
everything to the first `.` including across line breaks, collapse whitespace, and keep it
as written (whitespace collapsed, pipes escaped at render). Test ids are `\bT\d+[a-z]?\b` —
the suffix matters (`REQ-183b` cites `T39b`, `REQ-089e`/`f` cite `T74a`, `REQ-394a` cites
`T84e`).

Classification predicate for the summary counters: `test` iff the citation matches
`/\bT\d+[a-z]?\b/`; else `nonTest` iff the citation is non-empty; else `none`. This makes
`REQ-018` (`T15; Discovery checkpoint`) a `test` row and `REQ-001` (`G2; Appendix D`) a
`nonTest` row.

Three sources were considered for the column:

1. **Own `_Check:` only** (chosen). 721 rows carry a citation; 608 carry `—`. Honest and
   trivially verifiable.
2. **Plus Appendix F's inverted Covers column** (rejected). Adds 13 requirement ids and pulls
   in tests whose primary subject is another requirement; the index would look more complete
   without being more traceable.
3. **Plus the spec's §5 coverage-map rows** (rejected this increment). Adds 37 builder-side
   evidence cells, but mixes a second normative surface into a column the roadmap ruling
   scoped to `_Check:`. Recorded as a possible follow-up.

The 4 citations that name no test id (`G2; Appendix D`, `S22`, `Appendix D`,
`Appendix D; G4`) are emitted verbatim; the resolution check applies only to `T<id>` tokens.
`REQ-162b` names `T89` in prose outside its check clause; prose mentions are not evidence.

Well-formedness assertions, beyond the golden sample: every citation is non-empty, at most
120 characters, and contains at least one letter; every `T` token matches the id grammar;
every body containing `_Check:`/`*Check:*` matched a clause (totality); and a citation that
contains a sentence-period is impossible by construction — the rule stops at the first `.`
— so a truncated cell cannot be distinguished from a complete one by inspection. **Residual
risk, recorded:** a systematic misread outside the sample is not detectable by a
self-generating check; the sample and the totality rule are the independent anchors, and the
residual is accepted rather than papered over.

### 5.4 Why not extend `check-traceability.ts`

Its finding class is Deferred/Waived row staleness against registered tools; its row parser
deliberately reads only three columns. Extending it would couple two unrelated contracts and
make the existing check's output carry 1,330 unrelated rows. The new check shares the spec
parser instead — the repository's stated pattern.

## 6. Phases and tasks

### Phase 0 — Preconditions

- [ ] Confirm `npm run check:fast` is green (done: 47 passed / 0 failed).
- [ ] `npm run assemble` so every later read of `holonovel.md` is current.
- [ ] Create `docs/plans/2026-11-26-h2-traceability/tasks.md`.
- [ ] `git check-ignore holonovel/DECISIONS.md` → not ignored; `git ls-files` → tracked.

### Phase 1 — Parsers and pure module

- [ ] Add `extractAppendixERows` and `extractAppendixFTestIds` to `scripts/lib/parse-spec.ts`.
- [ ] Add `scripts/lib/req-index.ts` with `buildReqIndex`, `renderReqIndexRegion`,
      `replaceReqIndexRegion`, `MIN_ROWS`, and the marker constants.
- [ ] Self-tests in `scripts/test-spec-tooling.ts` (invariants plus a golden sample):
      ids unique and in Appendix E order; the §5↔Appendix E check passes on the real spec and
      fails on a synthetic omission; duplicate §5 ids fail; every cited id resolves; a
      synthetic `T9999` is rejected and named; an unmatched `_Check:` form is rejected and
      named; an id named only in an Appendix F description cell does not resolve (first-column
      rule); multiline citations (`REQ-018`, `REQ-624`) and letter-suffixed ids
      (`REQ-183b`/`T39b`) resolve; the seven-row golden sample below matches exact
      Title/date/Evidence values; the marker rule rejects zero markers, one marker, two
      pairs, and reversed order; render → replace round-trips byte-identically; a second
      replace is a no-op; the summary counts sum to the row count. When a sampled row is
      edited in the spec, the sample is updated in the same change.

      Golden sample (transcribed from Appendix E and each body's `_Check:`):

      | REQ | Title | Appendix E date | Evidence |
      | --- | --- | --- | --- |
      | REQ-101a | Assumption audit trail (Part a) | 2026-08-11 | — |
      | REQ-001 | Response contract | 2026-08-11 | G2; Appendix D |
      | REQ-018 | Extraction evidence | 2026-08-11 | T15; Discovery checkpoint |
      | REQ-024a | Tool documentation (Part a) | 2026-08-11 | T3, T35 |
      | REQ-183b | Live-index-derived error enumerations (Part b) | 2026-08-11 | T39b |
      | REQ-089e | Novel setup authoring phase | 2026-10-12 | T74a |
      | REQ-624 | Subjective memory recording | 2026-11-08 | T743, T744, T753 |
- [ ] Run `npx tsx scripts/test-spec-tooling.ts`; the four summary counters must sum to the
      row count (an invariant). The observed 717/4/608 should match plan §2 as a one-time
      check recorded in the AAR; the test does not assert those constants, so a future REQ
      addition cannot fail an unrelated self-test.

### Phase 2 — Check and wiring

- [ ] `npm run assemble` (the assembled spec is the check's input).
- [ ] Add `scripts/check-req-index.ts` (role `[gate; build tool]`, header citing T29 and spec
      §9 item 3, `--help`, unknown-flag rejection, exit 0/1/2, `import.meta.dirname` paths).
- [ ] Insert the marker pair at the end of `holonovel/DECISIONS.md` (hand edit, once): two
      adjacent lines, `<!-- req-index:start … -->` then `<!-- req-index:end -->`.
- [ ] Run `npx tsx scripts/check-req-index.ts`: expected exit 1, the first differing line, and
      the `--write` command (the error-check dry run, before wiring).
- [ ] Run `npx tsx scripts/check-req-index.ts --write`, then `--check` → clean. Inspect
      `git diff --stat` and the first/last rows; confirm 1,329 rows and no unrelated
      `DECISIONS.md` edit.
- [ ] Add the `gate-manifest.ts` entry exactly as:
      `{ name: "check-req-index", description: "DECISIONS.md requirement index covers every Appendix E REQ exactly once (T29; spec §9 item 3)", fast: npm("check-req-index"), full: npm("check-req-index"), protected: true }`
      and the `package.json` script
      `"check-req-index": "npx tsx scripts/check-req-index.ts"`.
- [ ] Regenerate the AGENTS.md gate table with `npm run gates -- --list --format=md` and
      splice between the markers; add the new script to the layer map.
- [ ] Run `npx tsx scripts/check-req-index.ts` and confirm PASS after wiring.
- [ ] Run `npx tsx scripts/check-gate-table.ts`, `npx tsx scripts/check-traceability.ts`, and
      `npm run check-anchors`; confirm 0 warnings, 0 stale entries, and no anchor change.

### Phase 3 — Bookkeeping

- [ ] `ROADMAP.md`: delete the H2 bullet; keep G0b, G2, their REQ citations
      (`REQ-022b`, `REQ-426c`, `REQ-015`, `REQ-277`, `REQ-196`, `REQ-199`), and the trigger.
- [ ] `spec/audit/review-register.md`: add a dated `### 2026-11-26 — H2 requirement index`
      heading immediately after the `## Resolved` heading and before its first `###` (the
      section is newest-first at its head) with the F-IV-5 entry: corrected predicate
      (Appendix E holds 1,329 unique REQs; the record's 151 rows were a non-unique row count,
      not a partition), the fix, and the plan link. Delete the F-IV-5 row from
      `## Scheduled-roadmap`.
- [ ] `CHANGELOG.md`: date-stamped entry written from the session's evidence (the AAR cites
      it; it is not rendered from the AAR).

### Phase 4 — Verification and close

- [ ] Negative test: delete one row inside the region, run `npm run check-req-index` (fails,
      names the drift), restore the file.
- [ ] Negative test: delete one marker, run the check (fails, names the marker count).
- [ ] `npm run assemble && npm run check:fast` un-piped → **PASS**, 48 passed / 0 failed;
      capture the terminal `check:fast: PASS` line.
- [ ] `npm run check-registers:strict` → clean.
- [ ] Run `after-action-report` to write `aar.md`; then `npx tsx
      scripts/check-loop-artifacts.ts` → clean (re-run if the AAR changes after the check).
- [ ] `npm run session:close -- --single --increment 2026-11-26-h2-traceability` (two
      increments share this date; the check and its artifact must land together), subject
      derived from the CHANGELOG.

## 7. Verification and done bar

**Done bar:** inside `@section traceability`, `holonovel/DECISIONS.md` contains one row for
every one of the 1,329 Appendix E requirements exactly once; every cited test id resolves
against Appendix F's first column; the §5 and Appendix E id sets agree; the fast suite is
green with the new check wired in and protected; the roadmap and register reflect the
closure; and the increment is one commit.

1. `npm run check-req-index` exits 0 on the committed tree; `--write` then produces no diff.
2. The generated summary counts sum to the row count; no requirement id appears twice inside
   the region. The two negative tests in Phase 4 fail with a named cause and are restored.
3. A synthetic `_Check:` citation of a nonexistent test id fails the check (unit test); an id
   named only in an Appendix F description cell does not resolve; a synthetic §5 requirement
   missing from Appendix E fails it too; a duplicate §5 id fails it.
4. `--help` exits 0 and prints usage; an unknown flag exits 1 with a diagnostic.
5. `npm run assemble && npm run check:fast` → **PASS**, 48 passed / 0 failed;
   `npm run check-registers:strict` clean; `npm run check-traceability` clean;
   `npm run check-anchors` clean.
6. `ROADMAP.md` carries G0b and G2 only in the verification section; the review register lists
   F-IV-5 as Resolved and keeps F-IV-2/F-IV-4 scheduled.
7. One commit.

## 8. Risks and rollback

| Risk | Likelihood | Guard | Rollback |
|---|---|---|---|
| Parser mis-reads a wrapped Appendix E row | Low | Malformed-row error, `MIN_ROWS`, order check, golden sample | Fix the parser; no artifact change |
| Title or citation contains a pipe | Low | Escape on render; round-trip test | Fix the escaper |
| A half-deleted marker pair duplicates the region | Low | Exactly-one-pair rule; `--write` refuses to insert | Restore the pair; regenerate |
| `check-traceability` misreads new rows | Low | Third column is a date; run it in Phase 2 | Relocate or reword; no code change |
| A stale assembly hides a spec edit | Low | `npm run assemble` is a named precondition and a done-bar step | Assemble and re-run |
| Anchor drift in `DECISIONS.md` | Low | End placement shifts nothing; `check-anchors` is run | Move the region if a future edit shifts anchors |
| The 608-dash split is read as incomplete | High | Generated prose states the split and its scope | None needed; it is the honest reading |
| A systematic misread outside the golden sample | Low | Totality rule, id grammar, §5↔E equality, sample; residual recorded in plan §5.3 | Fix the parser and regenerate |
| Fast-suite count 47→48 | Certain | Update the AAR; no prose count is maintained elsewhere | n/a |

One commit, one revert. No published artifact (the decision record is not in the package's
file list), no schema migration, no external state.

## 9. Open questions

None blocking. Defaulted and awaiting the ruling: the `—` convention (plan §3, §5.3) and end
placement (plan §5.0).

## 10. Evidence

Preflight sidecar: `plan.evidence.json` beside the stamped artifact, generated by the plan
gate; it records target existence/tracking, the cited REQ, and `git HEAD`.
