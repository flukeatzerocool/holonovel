# Stage 3 — structural critic

Reviewer: review (fresh context)
Reads: 5 of 6

## Findings

1. **[Blocker][design]** The supersession AAR was named but no step wrote it.
   *Disposition:* T4 writes `docs/plans/2026-11-27-roadmap-automation/aar.md`;
   the A1a file list names it.
2. **[Blocker][clarity]** The commit series was stated two incompatible ways;
   A2 would dispatch on a dirty tree. *Disposition:* the program closes after
   A1c with two commits; A2 is its own increment on a clean tree; A2's replay
   carries its own AAR and commit.
3. **[Blocker][design]** A1c's drift proofs and rollback needed a card-delete
   capability the client refuses. *Disposition:* live sync proves the clean
   case; drift cases are fake-client unit tests; rollback deletes in the UI.
4. **[Major][design]** The A1b snapshot omitted `profiles/`. *Disposition:*
   snapshot existing files; rollback also deletes `profiles/`.
5. **[Major][design]** A1b/A1c rollback overlapped. *Disposition:* an A1c
   snapshot is taken before its edits.
6. **[Major][design]** A1b scheduled itself on the roadmap and never removed
   the section. *Disposition:* T8 removes it after verification.
7. **[Major][design]** `holonovel.json` forward-referenced a registry that did
   not exist. *Disposition:* validation checks shape only, no stat.
8. **[Major][design]** `holonovel.json` had three owners and could break a
   test. *Disposition:* tests build temp profiles; the real file is shape-only.
9. **[Major][clarity]** "Deferred-by-user" is not an AAR terminal token.
   *Disposition:* a withheld A2 stays scheduled on the roadmap; the program AAR
   covers A1a–A1c and ends LOOP PAUSED.
10. **[Major][design]** The runbook was authored before its tools and split
    across repos. *Disposition:* the runbook owns operator steps and grows per
    phase; `harness/README.md` owns internals.
11. **[Major][clarity]** T13 mixed repositories and introduced `npm run
    comment` without a cwd. *Disposition:* every command names its repo;
    `comment` is the harness script.
12. **[Major][design]** The ignore rule for `.holonovel-state/` was untested.
    *Disposition:* T0 asserts `git check-ignore`.
13. **[Major][design]** The program increment had no `aar.md` during earlier
    gates. *Disposition:* the fast gate is lenient; T18 writes it before the
    strict close.
14. **[Nit]** Rollback cost had no scale. *Disposition:* 0 add, 1 reversible
    edit, 2 destructive.
15. **[Nit]** The class-label fallback and the gate-count assertion were
    missing. *Disposition:* default `core`; T4 asserts 49 gates.

## Unknowns

- `check-loop-artifacts` discovery (verified lenient by the parent).
- `harness/state/tokens.env` contents.
- Whether `npm run comment` exists (it does: `src/comment.ts`).
