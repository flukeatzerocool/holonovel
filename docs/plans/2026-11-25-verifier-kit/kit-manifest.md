# Kit manifest — verifier kit, 2026-11-25

Content-addressed record of the directory handed to the independent verifier. Every value below was
measured at freeze time; nothing is inferred.

## Freeze identity

| Field | Value |
|---|---|
| Kit id | `2026-11-25` |
| Kit path (operator machine) | `$HOME/holonovel-verifier-kit-2026-11-25` |
| Base commit | `f38560d` (== `origin/main`, published as `v2026.11.25`) |
| Freeze time | `2026-11-25T20:55Z` |
| `**Spec hash:**` in the handoff copy | `bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2` |
| Registry version at freeze | `2026.11.25` (`npm view holonovel` = tree `package.json`) |
| Execution environment | Node `v24.18.0`, Linux `x86_64`, MCP protocol `2024-11-05` |

## Listings

`ls -A` at the kit root:

```
handoff
holonovel.md
VERIFIER_PROMPT.md
```

`ls -A handoff/`:

```
AGENTS.md
DECISIONS.md
LICENSE.md
README.md
```

Six regular files in total. `RULESET_MODEL.md` is absent — this is a ruleset-free build (Standing
Rule 9), recorded as H14 `fail` in the builder evidence rather than papered over.

## File hashes (sha256)

| File | sha256 |
|---|---|
| `holonovel.md` | `bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2` |
| `VERIFIER_PROMPT.md` | `f34936f2d38ba6023f01da8db33d9dca44bdc5ec2caaf8eee4d2281c694193e0` |
| `handoff/AGENTS.md` | `5b85afe83e00bacb75e2faf173ea89855108ca0891d6650c2fbd4efc3e582e0b` |
| `handoff/DECISIONS.md` (redacted) | `30d0da9b6f6f8f2695f3b9a750e4bd2ed651189377e17dfd0dc84b6258f0c274` |
| `handoff/LICENSE.md` | `f94cf6a24bd8d1ca9ccf7d24979acadd4f58d498c4682f2b35158148d97f0c75` |
| `handoff/README.md` | `c86d710ce00c218246e573cd55f52cf8eb8424abe8dcea8a97d85e2e49eb6cde` |

## Withheld ranges and commitment (REQ-275)

| Field | Value |
|---|---|
| Commitment (sha256 of the full unredacted `DECISIONS.md`) | `be5d55e7327d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c` |
| Unredacted copy | `$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md`, mode `0600` — outside any `holonovel`-named XDG tree, so a verifier auditing state placement does not walk into the answer key |
| Range A | `holonovel/DECISIONS.md:2779-2882` — `#### narrative_coherence (G7)` through the line before the next `^### ` heading; sha256 of removed content `42d44786e57066037f5a6696d8fb81d9a645b7f336aa8ce5156eee0118f57c97` |
| Range B | `holonovel/DECISIONS.md:3557-3701` — `## Verification workflow evidence` through `<!-- evidence:end -->` at EOF; sha256 of removed content `13ae16b55f440368b85bc9f1985723dbf4c75677d90cbf7a016c944be67085e3` |
| Marker | `<!-- withheld: DECISIONS.md item (6) verification evidence; sha256:<commitment> -->`, written once per range |
| Marker arithmetic | 12 `^@section evidence` markers in the file: 1 in range A, 11 in range B, 0 outside; 0 remain in the redacted copy, which carries 2 withheld markers |

## Prompt block

The §10 verifier prompt is supplied verbatim: 84 lines including both fences, extracted from
`holonovel.md:8603-8686` and `spec/07-independent.md:23-106`, identical in both, sha256
`f34936f2d38ba6023f01da8db33d9dca44bdc5ec2caaf8eee4d2281c694193e0`. The anchor line
`**Verifier prompt** (verbatim):` occurs exactly once in each source file.

## Model identities (REQ-276)

| Role | Provider | Model | Identifier |
|---|---|---|---|
| Builder | `opencode-go` (OpenCode Go) | DeepSeek V4.1 Flash 1017 | `opencode-go/deepseek-v4.1-flash` |
| Verifier (operator-selected) | `opencode-go` (OpenCode Go) | GLM-5.3 | `opencode-go/glm-5.3` |

**REQ-276 verdict: compliant via the architecture-family branch.** The verifier shares the builder's
provider but not its architecture family. The basis, stated rather than assumed: DeepSeek V4.1 Flash
and GLM-5.3 come from different developers (DeepSeek, Zhipu AI), have separate training lineages and
no shared weights, and no GLM-5.3 parameter set is a successor of the DeepSeek line — the spec's
test for the prohibited case is "a model from the same provider with a version increment", which
this is not. REQ-276 also makes the operator the assessor ("The operator SHALL verify the
model-difference criterion before beginning Phase 1"), so this sentence is the record the REQ asks
for; had the verdict been same-provider-same-family, the (6) record would have been written in P1
before the freeze. REQ-276 forbids only "a model from the same provider with a
version increment"; a same-provider, same-architecture choice would be a recorded finding in
`DECISIONS.md` (6), and this is not that case. The operator selected the verifier before Phase 1, as
REQ-276 requires. Recorded here and in the AAR so the choice is auditable rather than assumed; the
verifier records its own identity in its evidence per REQ-276.

## §9 status at freeze (D14)

§10 step 1 asks the operator to confirm that the handoff workflow passed. Measured at `f38560d`, it
did not: **4 records pass** (G0a, G4, G5, H5) with the G7 attestation recorded, **7 recorded
workflows are `fail`** (H10, H13, H14, H15, H16, H17, H18), and **15 workflows have no runnable
evidence** (G0b, G2, G3, G6, G8; H1-H4; H6-H9; H11, H12). The operator's decision (2026-11-25,
recorded in the AAR as D14) is to dispatch on the recorded-failure handoff: the item closes on the
record, repairing the handoff is out of scope, and the verifier's independent judgement of exactly
these gaps is the experiment's value. Increment C carries this status into the report so the verdict
cannot be read as a claim that §9 passed.

## Provenance (kit copy ↔ source)

| Copy | Source | Result |
|---|---|---|
| `handoff/AGENTS.md` | `holonovel/AGENTS.md` | sha256 `5b85afe8…` both — identical |
| `handoff/README.md` | `holonovel/README.md` | sha256 `c86d710c…` both — identical |
| `handoff/LICENSE.md` | `holonovel/LICENSE.md` | sha256 `f94cf6a2…` both — identical |
| `holonovel.md` | root `holonovel.md` | sha256 `bcf83c50…` both — identical |
| `handoff/DECISIONS.md` | `holonovel/DECISIONS.md` | equals the redacted transform of the unredacted file; the full-file commitment `be5d55e7…` binds both |
| `VERIFIER_PROMPT.md` | §10 block in `holonovel.md` and `spec/07-independent.md` | three-way identical, `f34936f2…` |

**Over-redaction reconciliation:** `wc -l` unredacted `3701` − redacted `3454` = `247`, which equals
the lines removed (`104` in range A + `145` in range B − `2` marker lines that replace them). A
wider-than-intended range would move this number; the marker count alone would not.

The verifier's report is the one permitted addition to the kit; the handover note says so.

## Structural verification performed before dispatch

| Check | Result |
|---|---|
| V3 marker arithmetic | `12` total, `1` in A + `11` in B, `0` outside |
| V4 commitment vs unredacted copy | equal (`be5d55e7…`) |
| V5 redacted copy | `0` `^@section evidence` markers, `2` withheld markers |
| V6 negative grep | 199 denylist lines (≥20 chars, unique to the removed ranges), `0` hits across `handoff/*` |
| V7 prompt equality | three extractions identical, 84 lines, `f34936f2…` |
| V8 listings | three top-level entries, four handoff files, no other regular file |
| V9 `npm run validate` | `0 error(s)`, 304 warnings (unchanged from baseline) |
