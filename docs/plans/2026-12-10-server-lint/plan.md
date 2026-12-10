# Server lint phase 2

**Done bar:** `lint:ts` covers `holonovel/src/core` and
`holonovel/src/tools` (excluding `index.ts`); the 19 findings are fixed;
`test:script-tooling` and `check:fast` pass.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 1.

## Scope

Increment E of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Extend
the lint gate to the server core and tools, excluding the large entry point.

## Files

- `biome.json` — server core/tools includes.
- `package.json` — `lint:ts` paths.
- `holonovel/src/core/{character-creation,identity,semantic,state,synthesis,tdqs}.ts`
- `holonovel/src/tools/{knowledge,ruleset-surface,world-model}.ts`
- `scripts/lib/gate-manifest.ts`, `AGENTS.md` — description and table.
- `CHANGELOG.md` — dated entry.

## Steps

1. Extend the includes and the script.
2. Classify and fix the 19 findings.
3. Regenerate the table; close the AAR; run the fast gate.

## Red test

The fixture from increment B still fails the rule set by name; the extended
include passes with no new false positive.

## Acceptance

`npm run lint:ts` is green over 187 files; `check:fast` passes.
