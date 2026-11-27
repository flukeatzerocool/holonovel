# Cold pass report

Reviewer: review
Plan sha256: 61852a2ae9b82f0cd7932e540aadfd961a2e8fd55e3ed4989b03709a8f584d59

independent-review FAILED. plan.md — 5 blockers

The design and structural critics returned five blockers and thirteen
majors. The style critic returned zero blockers, eight majors, and twelve nits;
its findings reinforce the verdict rather than change it. The stage reports are
`01-zoom-out.md`, `02-comprehension.md`, `03-design.md`,
`03-structural.md`, and `03-style.md`.

## Blockers

1. **Declared files cannot cover a real close, and the scope check cannot see
   new files.** The example block creates only `plan.md` and `tasks.md`, but a
   real close also changes `ROADMAP.md`, writes `aar.md`, and renders
   `CHANGELOG.md`. `git diff --name-only` without `HEAD` also misses untracked
   files, so the scope guard is a no-op for the files the runner creates.
   Evidence: design 1–2, structural F2.

2. **A crashed run leaves an active claim the documented recovery cannot
   clear, and the claim/lock order has a lost-update race.** SIGKILL leaves
   `status: "active"` with a dead PID; `--clear-claim` is scoped to parked
   claims; preflight refuses while an active claim exists. Writing the claim
   before taking the flock lets two runs overwrite each other. Evidence:
   design 3 and 7, structural F1 context.

3. **The deferred section state is not representable under `check-roadmap`.**
   A section reduced to a `**Deferred:**` line fails the admission rule (1–3
   bullets and a `**Trigger:**`), still counts as open in `status`, and is
   still promotable by `roadmap-next`. The fixture's fake gate hides this.
   Evidence: design 4, structural F4.

4. **The fixture cannot exercise the preflight baseline or the `@{u}`
   assertion it claims to test.** A temp repo has no `package.json` and no
   upstream; resume skips preflight and never compares `HEAD` to
   `claim.headSha`. Evidence: design 8–9.

5. **`status.ts` cannot share the parser without an unlisted root seam and a
   new count.** `status.ts` counts open items inline; `check-roadmap` exposes
   `sections` (including `Non-goals`), not open items. The done-bar item cannot
   be met by an import swap, and the likely test would exercise the parser, not
   `status.ts`. Evidence: structural F1.

## Majors

- The generated plan directory lacks the `<YYYY-MM-DD>-` prefix required by
  `loop-artifacts`; the slug strips the date and priority that make the heading
  unique, so two dates can collide. A resume past midnight has no date rule.
  Evidence: design 5–6.
- The worker removes its own queue entry, and verify proves the heading is
  gone, not that the trigger's closure condition is met. Evidence: design 10.
- For spec-touching items the declared-files set is unknowable at plan time
  (fingerprints, README markers, coverage register, version surfaces). Evidence:
  design 11.
- A mid-run `--replace` promotion is silently clobbered at record. Evidence:
  design 12.
- The plan gate is an unpinned out-of-repo dependency with no version check and
  no independent `plan_sha256` assertion. Evidence: design 13.
- `tasks.md` has no authoring phase; Phase 7 "ensures" it after the work.
  Evidence: structural F3.
- The report writer and `package.json` scripts have multiple owners. Evidence:
  structural F5.
- The section hash uses the parser's truncated body, so content under a `###`
  subheading is not hashed. Evidence: structural F6.
- The context-bound fallback blocks the close that scheduling the remainder
  requires. Evidence: structural F7.
- Increment 2 rewrites `roadmap-run` with no obligation to keep
  `test:roadmap` green. Evidence: structural F8.
- Flow step 7's `@{u}` assertion fails in a fixture with no upstream. Evidence:
  structural F9.
- `test:roadmap` in fast mode runs a committing fixture behind the runner's own
  preflight. Evidence: structural F10.
- The brief's "Changes how the software behaves: no" is contestable once
  `status.ts` adopts a new counting algorithm and a gate row lands. Evidence:
  design 17.

## What this means

These are not wording defects. They are the hard parts of a dispatcher:
declared scope, crash recovery, claim ownership, deferred state, fixture
fidelity, and close integration. The AIP harness already implements most of
them: single-owner claims, leases, STOP, verifier independence, artifact
bundles, and plan/evidence hashes. The custom runner is re-solving that problem
with a smaller test budget.

## Recommendation

Pivot the live path to the AIP/Vikunja harness and keep only the Holonovel
adapter layer: a roadmap-to-card importer, a card-to-ROADMAP sync check, and
the Holonovel worker prompts. Or, if the board is still unwanted, cut the
custom core to the parser, queue, and dry-run only, and let AIP own the
execution state machine.

The current plan is not stampable as written. No execution should start from
it.
