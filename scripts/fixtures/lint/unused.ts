#!/usr/bin/env npx tsx
/**
 * unused.ts — deliberate lint fixture. [informational]
 *
 * This file must fail the `lint:ts` rule set. The gate ignores
 * `scripts/fixtures/lint/**`; `test-script-tooling` lints this file explicitly
 * to prove the configuration catches an unused variable. Do not "fix" it.
 */
const neverUsed = 1;
process.exit(0);
