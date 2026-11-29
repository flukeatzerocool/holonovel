# Review — I2: server code

**Scope:** 17 `holonovel/src/**` paths and 19 `holonovel/testdata/**` paths in
`origin/main..7d9e66a`.
**Mode:** diff review; no source edit by the review. The CalVer baseline fix
(`8f9dc1c`) is recorded separately.

## Overall assessment

**Status:** one Critical open, two Major, two Minor, one Info. The large
index.ts change is mostly extraction; the new creation path is where the
substantive defects are.

The MCP conformance surface, the command-effect writer, and the four extracted
modules look sound under the probes: `test:all` 60/60, `test:conformance`
12/12, `test:output-contracts` 596/596, and the golden replay counts match the
specification. The declared-creation path is not finished: it writes the roster
entry to the campaign-less store, renders a boon it never persists, and
overwrites duplicate grants without a test for that case.

## Critical findings

1. **CR-2** `holonovel/src/index.ts:15502` and `:15509-15513` — a label-only
   option is rendered as a committed outcome but never stored. The courtier
   boon step has no `grant` (`holonovel/testdata/rulesets/court-intrigue/model.json:98-126`),
   so `tails` appends `Boon: Silver Tongue` to the response, while
   `createRosterEntity` persists only `stats` (`holonovel/src/core/state.ts:3200-3209`).
   The user's boon choice is lost; a later `character sheet` shows stats only.
   Fix: persist non-grant answers on the roster entry (a `traits`/`choices`
   field) and render them from that field, or state that label-only choices are
   narrative-only and stop claiming them in the completion line.

## Major findings

1. **CR-1** `holonovel/src/index.ts:15502` — the active-Novel creation path
   calls `state.createRosterEntity`, whose own comment says it creates "a
   roster entry with no Novel" (`holonovel/src/core/state.ts:3180`). The
   active-Novel path elsewhere uses `state.createEntity(novel, …)` +
   `state.addEntity` (`holonovel/src/index.ts:4337`). The declared creation
   therefore stages the character in the global roster, not the Novel's roster;
   the X.3 transcript then performs an explicit `character import`
   (`spec/appendices-fixtures.md:1291`). This may be the intended staging
   contract, but the REQ says only "Creation requires an active Novel" and does
   not name a global-roster stage. Fix: either write to `novel.roster` when a
   Novel is active, or document and test the global-roster staging and the
   required import.
2. **CR-3** `holonovel/src/index.ts:15498-15500` — grants are merged by
   overwriting each key, then static stats are overlaid. If two steps grant the
   same stat, the later step wins; no test exercises that case. The model
   comment says "merged ... in step order," which is compatible with overwrite,
   but the spec and T801 do not define add vs set. Fix: define the merge
   semantics and add a two-grant test asserting the chosen behavior.

## Minor findings

1. **CR-4** `holonovel/src/core/state.ts:28` — two imports share one line
   (`hydrateSynthesisManifest` / `isEmptySynthesisStore` from `synthesis.js`,
   then a type-only import from `rulesets.js`). This is legal but breaks the
   file's import layout and hides the new type dependency. Fix: split the lines.
2. **CR-5** `holonovel/src/core/prompt-composition.ts:127,130` — the
   `run_workflow` intent is interpolated verbatim into the generated Markdown
   prompt. An intent containing a heading or instruction text can change the
   prompt structure. The intent is user-supplied, so this is not privilege
   escalation, but it is a prompt-shape injection. Fix: normalize/escape the
   intent or quote it as a single line.

## Info

- **CR-6** `holonovel/src/core/resource-markdown.ts:93` — JSON values are
  rendered verbatim into Markdown. A ruleset string containing raw HTML or
  Markdown syntax becomes resource markup. The host is single-user and the
  package content is trusted; record as Info unless a client renders raw HTML.

## Baseline finding (resolved)

- **CR-0** — after I0 added a `2026-11-29` CHANGELOG entry, `test:all` failed
  T493/REQ-107a because the CalVer was still `2026.11.28` (`test:all` 59/1).
  Fixed by `npm run version-bump` and `npm run refresh-properties`; commit
  `8f9dc1c`. `test:all` is 60/60 and `check:fast` 50/50 after the fix.

## Clean patterns

- **MCP conformance** — `test:conformance` 12/12, `test:output-contracts`
  596/596; capabilities, Markdown resources with source headers, `?format=json`,
  and `ui://` negotiation all pass.
- **Command effects** — the writer applies the parser's resolved object
  (`holonovel/src/tools/world-model.ts`), and the focused `test:appendix-w`
  17/17 plus W.5 replay agree. The drop/lock/remove cases are complete in the
  current code; the earlier truncated diff view was not a defect.
- **Campaign-less provenance** — `test:context` 26/26, including T800.
- **Index split** — `test:all` 60/60 and the captured list surfaces are
  byte-identical; the extracted modules are behavior-preserving.
- **TTRPG_RULESET removal** — no bare variable remains; package hydration is
  unaffected.

## Probe results

| Check | Result |
|---|---|
| `test:conformance` | 12 passed, 0 failed |
| `test:output-contracts` | 596 passed, 0 failed |
| `test:context` | 26 passed, 0 failed |
| `test:appendix-w` | 17 passed, 0 failed; 12/12 contracts |
| `test:golden-replay` | B 24/1/1, N 27/0/1, X 18/0/1, PASS |
| `test-workflow` | 28 passed, 0 failed |
| `test-ruleset-gates` | 29 passed, 0 failed |
| `test-ruleset-nonovel` | 11 passed, 0 failed |
| `test:all` (after CalVer fix) | 60 passed, 0 failed |
| `check:fast` (after marker refresh) | 50 passed, 0 failed |

## Finding index

| ID | Severity | Location | Disposition |
|---|---|---|---|
| CR-0 | Critical | CalVer / `test:all` T493 | Resolved `8f9dc1c` |
| CR-1 | Major | `index.ts:15502` vs `state.ts:3180` | Open — I5 |
| CR-2 | Critical | `index.ts:15502,15509-15513` | Open — I5 |
| CR-3 | Major | `index.ts:15498-15500` | Open — I5 |
| CR-4 | Minor | `state.ts:28` | Open — I5 |
| CR-5 | Minor | `prompt-composition.ts:127,130` | Open — I5 |
| CR-6 | Info | `resource-markdown.ts:93` | Record-and-close unless a client renders raw HTML |

`code-review: 1 Critical, 2 Major, 2 Minor, 1 Info.`
`code-review complete.`
