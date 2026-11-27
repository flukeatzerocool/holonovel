# Tasks — AIP/Vikunja program

Dependency order. Each task names its predicate and the command that proves
it. The program closes after A1c (T18); A2 is its own increment after the
user's approval and acceptance.

## Vocabulary

- Buckets, in lifecycle order: `Intake`, `Grounded`, `Planned`, `Ready`,
  `Agent`, `Verify`, `Acceptance`, `Done`, `Blocked`.
- An **active card** is a card whose key does not start `probe-` and whose
  bucket is not `Done` (or whose `done` flag is false).
- **Done** means the bucket is `Done` or the task's `done` flag is true.
- `v-manual` is a card **label**; its registry entry is `manual-review`; the
  human is the actor; it maps to no bot id. `v-tests` is a label/entry for
  later agent-verified cards and is unused by the pilot.
- `defaultProjects` is the dispatch selection; `phaseProjects` is the
  relation/task allowlist.

## T0 — Baseline (no dependencies)

- [ ] `npm run check:fast` in `/home/fluke/Holonovel`; capture
      `check:fast: PASS` and count the `PASS ` lines (48 at baseline).
- [ ] `npm test` in `/home/fluke/Vikunja/harness` → 77 pass, 0 fail;
      `npm run typecheck` → exit 0.
- [ ] `git -C /home/fluke/Holonovel status --short` shows only the two
      untracked plan dirs.
- [ ] `scripts/lib/roadmap.ts`, `scripts/roadmap-export.ts`, and
      `scripts/test-roadmap-export.ts` do not exist.
- [ ] `git check-ignore -q .holonovel-state/roadmap-export.json`.
- [ ] `docs/plans/2026-11-27-roadmap-automation/` holds `plan.md` and
      `tasks.md`; `aar.md` is present or T4 writes it (presence-vs-produce).
- Predicate: both baselines green; the fast gate's `check-loop-artifacts
  --lenient` tolerates this increment's missing AAR (the strict close at T18
  writes it).

## A1a — Roadmap export

### T1 — Shared parser (T0)

- [ ] Add `scripts/lib/roadmap.ts` with these exported types and signatures:

      type Priority = "P0" | "P1" | "P2" | "P3";
      interface GateBullet { line: number; text: string }
      interface GateSection { title: string; line: number; body: string[];
        bullets: GateBullet[]; triggers: number[]; sha256: string }
      interface RawSection { title: string; line: number; lines: string[] }
      interface RoadmapSection { title: string; key: string; priority: Priority;
        prioritySource: "suffix" | "default"; trigger: string;
        bullets: string[]; sha256: string; line: number }
      function splitRoadmap(text: string): RawSection[]
      function gateSections(text: string): GateSection[]
      function parseRoadmap(text: string): { sections: RoadmapSection[];
        nonGoals: RoadmapSection | null }

- [ ] `splitRoadmap` retains **every** raw line (including HTML comments and
      fenced blocks) from a `##` heading to the line before the next `##`, and
      ignores a `##` inside a comment or fence.
- [ ] `gateSections` reproduces the current gate view: `###` ends the section's
      scanned content; comment/fence lines are skipped; top-level `- ` lines
      plus `^\s{2,}\S` continuations form bullets; `**Trigger:**` lines are
      recorded. It is called on both `ROADMAP.md` and `DECISIONS.md`.
- [ ] `parseRoadmap` derives `key` = `title.replace(/\s*\((P[0-3])\)\s*$/, "")`,
      `priority` = the suffix or `P2`, `prioritySource` = `suffix` or `default`.
      `bullets` uses the same `gateSections` scan (so a bullet after `###` is
      excluded), while the hash includes it.
- [ ] `trigger` = the `**Trigger:**` remainder plus continuation lines until a
      blank line, a `-` bullet, or a heading; joined with single spaces.
- [ ] `sha256` = SHA-256 hex of `raw.lines.join("\n")` with trailing blank
      lines removed and one `\n` appended (LF only).
- [ ] `nonGoals` is a full `RoadmapSection` (hash included, `trigger: ""`) but
      is not in `sections`. `gateSections` carries the same `sha256`, so the
      parity test compares `(line, title, sha256)`.
- [ ] `scripts/check-roadmap.ts` imports `gateSections` and `GateSection`;
      its local `Section` interface is removed; `evaluate` takes
      `GateSection[]`; both files are parsed through `gateSections`; output and
      exit codes are unchanged.
- Predicate: `npm run typecheck` passes and `npm run check-roadmap` prints the
      same `OK … (6 section(s))` as baseline. The parser counts are proved by
      T3, not by a T1 one-liner.

### T2 — Export CLI (T1)

- [ ] Add `scripts/roadmap-export.ts`: shebang `#!/usr/bin/env npx tsx`, a
      `[build tool]` header (stdout without `--out` is the dry run), the 0/1/2
      contract, `--help`, `--out <path>`.
- [ ] Emit `{"schema":1,"sections":[…]}` with keys in this order: `title`,
      `key`, `priority`, `prioritySource`, `trigger`, `bullets`, `sha256`;
      `JSON.stringify(value, null, 2) + "\n"`, file order.
- [ ] `--out` creates parent directories and writes the same bytes as stdout.
      Unknown flag → exit 1 with usage; read failure → exit 2; write failure →
      exit 1.
- [ ] Add to `package.json`:
      `"roadmap:export": "npx tsx scripts/roadmap-export.ts"` and
      `"test:roadmap-export": "npx tsx scripts/test-roadmap-export.ts"`.
- Predicate: `npm run roadmap:export` prints 5 sections; two runs are
      byte-identical; `--out /tmp/opencode/x.json` matches stdout.

### T3 — Tests (T1, T2)

- [ ] Add `scripts/test-roadmap-export.ts` (shebang, `[gate]`, 0/1/2) covering,
      by function:
  - `parseRoadmap`: a five-section fixture, `Non-goals` exclusion, the `(P1)`
    suffix, the unmarked default, the wrapped G0b trigger, and a `###`
    subheading (post-`###` bullets excluded, hash includes them).
  - `parseRoadmap` hashes: a date edit, a body edit, a subheading edit, an
    in-section comment edit, and a fence edit each change the hash; a comment
    above the first section does not.
  - `parseRoadmap` parity: the `(line, title, sha256)` set from
    `gateSections` equals `[...sections, nonGoals]` on the real `ROADMAP.md`;
    the live count is read from the parser, never hardcoded.
  - CLI: two runs are byte-identical; `--out` equals stdout; `--help` exit 0;
    an unknown flag exit 1.
  - Import: an in-section comment and a fence are excluded from gate bullets
    but included in the hash; a `###` terminates the gate scan.
- Predicate: `npm run test:roadmap-export` exits 0.

### T4 — Gate, docs, counts, schedule (T3)

- [ ] Add to `scripts/lib/gate-manifest.ts`:
      `{ name: "test:roadmap-export", description: "Self-tests for the roadmap parser, export, and byte-stable hash", fast: npm("test:roadmap-export"), full: npm("test:roadmap-export") }`.
      No `run-gates.ts` edit; it reads the manifest.
- [ ] Regenerate the AGENTS table: `npm run gates -- --list --format=md`,
      replace the block between the markers; `npm run check-gate-table`.
- [ ] Add `scripts/lib/roadmap.ts`, `scripts/roadmap-export.ts`, and
      `scripts/test-roadmap-export.ts` to the AGENTS layer map.
- [ ] Create `docs/roadmap-automation.md` with the export section only; the
      A1c task appends the board section. The runbook owns operator steps;
      `harness/README.md` owns harness internals.
- [ ] If `docs/plans/2026-11-27-roadmap-automation/aar.md` is missing, write it
      with the supersession record and a final `LOOP PAUSED`; otherwise verify
      both. T0 checks the file, T4 is the fallback producer.
- [ ] Five-section check **before** the schedule edit:
      `npm run roadmap:export -- --out /tmp/opencode/roadmap-before.json`, then
      `node -e 'const e=require("/tmp/opencode/roadmap-before.json"); if(e.sections.length!==5) process.exit(1); console.log(e.sections.length)'`.
- [ ] Add `## AIP profile layer for Holonovel (P1)` to `ROADMAP.md` with 1–3
      bullets and a `**Trigger:**`; `npm run check-roadmap` now prints
      `(7 section(s))` (6 + `Non-goals`); re-export and confirm 6.
- [ ] `npm run check:fast` → PASS; the `test:roadmap-export` line appears as
      `PASS`, and the `PASS ` count is 49.
- Predicate: the gate is wired, the table matches, the export went 5 → 6, and
      the gate went 6 → 7. Do not commit yet; the program closes after A1c.

## A1b — Pipeline profile

### T5 — Profile loader (T0)

- [ ] Snapshot existing files:
      `tar -czf harness/state/a1b-backup-20261127.tar.gz -C harness src test README.md`.
      Rollback restores it, deletes `profiles/`, and restores `ROADMAP.md`.
- [ ] Add `harness/src/profile.ts` with:
      `Profile` fields `schema` (1), `name`, `baseUrl`, `agentHost`,
      `targetRepo`, `plansDir`, `stateDir`, `registryPath`, `promptsDir`,
      `roadmapExport` (string|null), `implementerAgent`, `verifierAgent`,
      `botUsers` (`{ implementer: number[]; verifier: number | null;
      triage?: number; planner?: number }`), `defaultProjects` (number[]),
      `phaseProjects` (number[]).
      `loadProfile(env = process.env)`: name = `AIP_PROFILE` or `infobroker`;
      read `join(import.meta.dirname, "..", "profiles", `<name>.json`)` (module-
      relative, never cwd-relative); missing → throw
      `unknown profile "<name>" (expected profiles/<name>.json)`; validate the
      name match and every field. Validation checks shape only and does **not**
      stat `registryPath`. Resolve `stateDir` and `registryPath` from the
      profile object, not from cwd.
      `resolveProjectIds(cliTokens: string[], profile)` returns
      `{ ids: number[]; error: string | null }`: each token must parse as an
      integer > 0, else `invalid project id "<token>"; pass a positive integer`;
      a non-empty token list wins; else `profile.defaultProjects`; both empty →
      `profile "<name>" declares no project ids; pass --project <id>`.
- [ ] Add `harness/profiles/infobroker.json`:
      `baseUrl=http://localhost:3456`, `agentHost=/home/fluke/Vikunja`,
      `targetRepo=/home/fluke/Infobroker`, `plansDir=/home/fluke/Vikunja/plans`,
      `stateDir=/home/fluke/Vikunja/harness/state`,
      `defaultProjects=[7,8]`, `phaseProjects=[3,4,5,6,7,8,9]`,
      `registryPath=/home/fluke/Vikunja/harness/verifiers.json`,
      `promptsDir=/home/fluke/Vikunja/harness/prompts`, `roadmapExport=null`,
      `implementerAgent=aip-implementer`, `verifierAgent=aip-verifier`,
      `botUsers={implementer:[3,4],verifier:5,triage:6,planner:7}`.
- [ ] Add `harness/profiles/holonovel.json`: `baseUrl=http://localhost:3456`,
      `agentHost=/home/fluke/Holonovel`, `targetRepo=/home/fluke/Holonovel`,
      `plansDir=/home/fluke/Holonovel/docs/plans`,
      `stateDir=/home/fluke/Vikunja/harness/state/holonovel`,
      `defaultProjects=[]` and `phaseProjects=[]` until A1c sets both,
      `registryPath=/home/fluke/Vikunja/harness/profiles/holonovel-verifiers.json`,
      `promptsDir=/home/fluke/Vikunja/harness/prompts`,
      `roadmapExport=/home/fluke/Holonovel/.holonovel-state/roadmap-export.json`,
      agents as Infobroker, `botUsers={implementer:[3,4],verifier:5}`.
- Predicate: both profiles validate; an unknown name throws the named message.

### T6 — Profile-aware reads (T5)

- [ ] `config.ts`: keep `HARNESS_DIR`, `DEFAULT_BASE_URL`, `LABEL`,
      `BUCKET_ORDER`, `COMMENT_PREFIXES`, `RELATION_KINDS`; remove fixed
      `PLANS_DIR`, `TARGET_REPO`, `PHASE_PROJECTS`, `STATE_DIR`.
      `loadConfig(env = process.env, profile = loadProfile(env))`;
      `HarnessConfig` gains `profileName`, `agentHost`, `targetRepo`, `plansDir`,
      `stateDir`, `phaseProjects`, `defaultProjects`, `registryPath`,
      `promptsDir`, `roadmapExport`, `implementerAgent`, `verifierAgent`,
      `botUsers`.
- [ ] `artifact.ts`: `relativeToPlans(path, plansDir)`; drop module constants;
      `targetRepo(config)` only (no "or").
- [ ] `dispatch.ts`: `DispatchOptions` replaces `projectDir` with `agentHost`,
      adds `targetRepo`, `registryPath`, `implementerAgent`, `verifierAgent`.
      `main(argv = process.argv.slice(2), deps = { createBoard: (client) =>
      new VikunjaBoard(client), spawn: child_process.spawn })` order: parse raw
      args (collect `--project` tokens as **strings**) → `loadProfile` →
      `resolveProjectIds(rawTokens, profile)` (exit 2 **before any client is
      constructed**, observable because a throwing `createBoard` is never
      called) → `loadConfig(process.env, profile)` → `requireToken` →
      `acquireLock` (exit 1 on failure) → client.
      `loadRegistry(profile.registryPath)`.
      `opencodeLauncher(agentHost, agents: {implementer: string; verifier:
      string}, tokens, spawnFn = spawn)` spawns in `agentHost` with the
      profile's names (the injection point is the test seam).
      `botUsers` precedence for both roles: env (`AIP_BOT_IMPL_ID`,
      `AIP_BOT_VERIFIER_ID`) > `<stateDir>/agents.json` > `profile.botUsers`;
      map to `{ implementer: impl[0] ?? null, verifier: verifierId ?? null }`.
      The implementer packet adds `REPO <targetRepo>` and `PLANS <plansDir>`.
      STOP is `<stateDir>/STOP`; it stops new claims, not a running worker (the
      kill path is terminating the child or dispatcher).
- [ ] `preflight.ts`: `loadConfig` only; no path constant.
- [ ] `provision-bots.ts`: print `config.profileName` and `config.plansDir`;
      the default path makes no board call; `--execute` unchanged.
- [ ] `vikunja.ts`: `assertTaskInPhaseProject` uses `config.phaseProjects`.
- [ ] `verify-registry.ts`: `loadRegistry(path)` (keep the optional default for
      the CLI; dispatch passes the profile path).
- Predicate: `npm run typecheck` is clean.

### T7 — Tests (T6)

- [ ] `harness/test/profile.test.ts`: both profiles load; unknown name throws
      the named message; a missing field throws; `resolveProjectIds` prefers
      `--project`, falls back to `defaultProjects`, refuses both-empty, and
      refuses `abc`/`0`/`-1` with the invalid-id message. Build the
      empty-refusal profiles in a temp directory, not from `holonovel.json`.
- [ ] `harness/test/config.test.ts`: default is `infobroker`; `AIP_PROFILE=holonovel`
      yields the Holonovel paths; `VIKUNJA_BASE_URL` wins; the real
      `holonovel.json` passes shape validation regardless of `phaseProjects`.
- [ ] `harness/test/dispatch.test.ts`: an empty project list refuses with exit 2
      and zero board calls (inject a board whose every method throws); a bad
      `--project` refuses with the invalid-id message; the launcher receives
      `agentHost` and the profile's agent names (fake spawn).
- [ ] `harness/test/artifact.test.ts`: injected `plansDir`.
- [ ] `harness/test/registry.test.ts`: explicit path.
- [ ] `harness/README.md`: the `AIP_PROFILE` section and the two profile files.
- Predicate: `npm test` green (77+), `npm run typecheck` exit 0.

### T8 — Verify A1b (T7)

- [ ] `AIP_PROFILE=infobroker npm test` → green.
- [ ] `AIP_PROFILE=holonovel node -e "import('./src/profile.ts').then(m=>console.log(m.loadProfile().targetRepo))"`
      → `/home/fluke/Holonovel`.
- [ ] `AIP_PROFILE=holonovel node src/dispatch.ts --dry-run` → exit 2 with
      `declares no project ids`; no HTTP request.
- [ ] `AIP_PROFILE=holonovel node src/dispatch.ts --dry-run --project abc` →
      exit 2 with `invalid project id "abc"; pass a positive integer`.
- [ ] Remove `## AIP profile layer for Holonovel (P1)` from `ROADMAP.md`; the
      gate returns to `(6 section(s))` and the export to 5.
- Predicate: the done bar holds. Record "no VCS commit" in the AAR.

## A1c — Board and import

### T9 — Stack, tokens, snapshot (T0)

- [ ] `cd /home/fluke/Vikunja && podman compose up -d`; poll
      `curl -fsS http://127.0.0.1:3456/api/v1/info` until 200 (60 s cap).
- [ ] Snapshot before A1c edits:
      `tar -czf harness/state/a1c-backup-20261127.tar.gz -C harness src test profiles prompts README.md`.
- [ ] Read `harness/state/tokens.env`; for each `AIP_TOKEN_*`, call
      `GET /api/v2/user` and record the numeric id and username (never the
      token). `AIP_TOKEN_IMPL` must be the user `agents.json` names as
      `impl[0]`, or the dispatcher's author check refuses the HANDOFF.
- [ ] If the stack does not start or no token authenticates, stop A1c and
      record the blocker in the AAR; A1a and A1b stand.
- Predicate: the API answers and at least one token identifies a user.

### T10 — Client and board provisioning (T9)

- [ ] Extend `harness/src/vikunja.ts` and `types.ts` with: `listProjects():
      Project[]`, `createProject({ title }): Project`,
      `createView(projectId, { title, view_kind: "kanban" }): ProjectView`,
      `createBucket(projectId, viewId, { title }): Bucket`,
      `listLabels(): TaskLabel[]`, `createLabel({ title, hex_color }): TaskLabel`,
      `createTask(projectId, { title, description, priority }): Task`,
      `moveTaskToBucket` (exists), `addLabel` (exists),
      `addProjectMember(projectId, userId): void`,
      `setTaskDone(taskId, done): Task`. No delete call.
- [ ] Add `harness/src/roadmap-state.ts` (library): `ProjectState` =
      `{ schema: 1; projectId: number; viewId: number; buckets:
      Record<string, number>; labels: Record<string, number> }` and
      `readProjectState(stateDir: string): ProjectState` (validates schema,
      required buckets, and the labels the importer uses). The importer and
      sync both call it; tests cover a good file and a missing label.
- [ ] Add `harness/src/provision-board.ts` (entry point, 0/1/2, `--dry-run`):
      reads `AIP_PROFILE`; requires `VIKUNJA_TOKEN` (the project-owner token)
      in the environment; resolves bot ids for `bot-impl-1`, `bot-impl-2`, and
      `bot-verifier` with `GET /api/v2/users?q=<username>` (ids recorded, never
      tokens); find-or-create project `Holonovel — Roadmap`; get the kanban
      view, or create it if absent (if the API refuses, stop); find-or-create
      the nine `BUCKET_ORDER` buckets; find-or-create every `LABEL` value
      (`A2-review`, `v-manual`, `blast-med`, `core`, `tooling-ci`, `content`,
      `audit`, `docs`, `deps-security`, `report-finding`, and the rest) plus
      `P0`–`P3`; add the three bots as members. Write
      `/home/fluke/Vikunja/harness/state/holonovel/project.json`:
      `{ schema: 1, projectId, viewId, buckets: { Intake: id, … }, labels: {
      "A2-review": id, … } }`; `agents.json` from the resolved ids at
      `<stateDir>/agents.json`; and a 0600 `tokens.env` copied from
      `/home/fluke/Vikunja/harness/state/tokens.env`. The importer and sync
      read `project.json` through `readProjectState(profile.stateDir)`.
- [ ] Copy the two prompts to
      `/home/fluke/Holonovel/.opencode/agents/{aip-implementer,aip-verifier}.md`.
- [ ] Set `holonovel.json` `defaultProjects` and `phaseProjects` to
      `[<projectId>]`.
- Predicate: a second run is a no-op;
      `/home/fluke/Vikunja/harness/state/holonovel/` holds the ids; `tokens.env`
      is 0600.

### T11 — Importer (T10)

- [ ] Add `harness/src/roadmap-import.ts` (entry point, 0/1/2) with
      `--export <absolute path>` and `--dry-run`, plus the package script
      `"roadmap-import": "node src/roadmap-import.ts"`.
- [ ] One card per export section: title = the section `title`, bucket
      `Intake` (create, then move), numeric priority P0→5, P1→4, P2→3, P3→2,
      labels `A2-review`, `v-manual`, `blast-med`, `P<n>`, and one class label
      by exact key (default `core`):
      `MCP conformance follow-up (G0b) — 2026-11-25` → `tooling-ci`;
      `Golden fixture replay (B, N, X)` → `content`;
      `Campaign-less audit record` → `audit`;
      `Deterministic lens breadth` → `core`;
      `Split \`index.ts\`` → `tooling-ci`.
      `docs` and `deps-security` are provisioned for later cards; the current
      five keys map to the four labels above and an unmatched key falls to
      `core`.
- [ ] Description template:

      repo=/home/fluke/Holonovel
      gate=npm run check:fast
      key=<key>
      priority=<P<n>> (<suffix|default>)
      <!-- roadmap:sha256=<hash> -->

      ## Closing condition
      <trigger>

      ## Scope
      <bullets, one per line>

      ## Files expected
      Filled by the card's approved plan.

- [ ] Create-then-move: if the move fails, print the id and title and exit 1;
      leave the card (no done flag) for the next import. Re-import heals a
      partial import: an existing non-done card whose bucket is not `Intake`
      is moved to `Intake`; a done card whose section is live is left for sync
      to report. Re-import also updates title, description, priority, and
      labels, and never duplicates. The test asserts exit 1, the reported id,
      and that a second import moves the card to `Intake`.
- [ ] Tests against a fake client: create, update by key, no duplicate,
      priority mapping, safety labels, unmatched key → `core`, the
      create-then-move failure, and the re-import heal.
- Predicate: two imports leave one card per section.

### T12 — Sync check (T11)

- [ ] Add `harness/src/roadmap-sync.ts` (entry point, 0/1/2, `--export
      <absolute path>`, `--json`), plus the package script
      `"roadmap-sync": "node src/roadmap-sync.ts"`. `--json` emits
      `{ sections: number, cards: number, findings: [{ key, cardId, rule }] }`:
      - section without a card → finding;
      - active card without a section (key not `probe-*`) → finding;
      - Done card whose section remains → finding;
      - Done card whose section is gone → success;
      - hash mismatch → finding (a priority edit is expected drift: re-import
        updates the description hash and clears it);
      - `probe-*` cards ignored; bucket membership is not flagged (an
        in-flight card legitimately leaves `Intake`).
- [ ] Tests seed each case against a fake client; every finding case exits 1,
      the clean and Done-gone cases exit 0.
- Predicate: sync exits 0 on the imported board and 1 on each unit-test drift.

### T13 — Registry, prompts, dry run, live import (T12)

- [ ] Add `harness/profiles/holonovel-verifiers.json` with `approved_by`,
      `approved_at`, and entries that carry all required fields:
      `holonovel-check-fast` (`command: "npm run check:fast"`, cwd
      `/home/fluke/Holonovel`, `pass_condition: "exit 0; check:fast: PASS"`,
      `v-tests`, owning project id) and `manual-review` (null command, null cwd,
      `pass_condition: "human confirms the plan hash, orphan set, AAR, and
      upstream"`, `v-manual`, owning project id); both `approved: true`.
      `v-tests` is unused by the pilot.
- [ ] Update `harness/prompts/implementer.md`: work in `REPO` from the packet;
      commit locally in that repo with its convention; never push.
- [ ] Seed a probe in `Ready` (`key=probe-dry-run`, `A2-review`, `v-manual`,
      `blast-med`). In the harness, post
      `npm run comment -- <id> "PLAN path=2026-11-27-roadmap-aip/plan.md sha256=<plan sha> evidence=none"`,
      then source the role tokens without printing them:
      `set -a; . /home/fluke/Vikunja/harness/state/holonovel/tokens.env; set +a;`
      `AIP_PROFILE=holonovel VIKUNJA_TOKEN="$AIP_TOKEN_IMPL" npm run dispatch -- --dry-run --project <id>`.
      The report's `planned` must name the probe. Move it to `Intake`, then
      mark it done.
- [ ] In Holonovel, `npm run roadmap:export -- --out .holonovel-state/roadmap-export.json`;
      in the harness, `npm run roadmap-import -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json`,
      then `npm run roadmap-sync -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json`.
- [ ] Append the board section to `docs/roadmap-automation.md` (start, import,
      sync, dry-run commands; the private-state paths; STOP semantics; and the
      recovery rule: an import failure exits 1; sync stays red only when no
      card was created (a section without a card), while a created-but-unmoved
      card is healed by re-running the import).
- Predicate: the dry run selects the probe; sync reports 0 findings; no
      `dispatch` without `--dry-run` ran.

### T14 — Verify A1c (T13)

- [ ] `npm test` and `npm run typecheck` in the harness → green.
- [ ] `npm run roadmap-sync -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json`
      exit 0; each seeded drift (unit test) exits 1.
- [ ] The pilot card carries `v-manual` and sits in `Intake`.
- Predicate: the done bar holds; no live agent ran. If T9 stopped, record A1c
      as blocked and do not claim the bar.

## T18 — Program close (after T14, before the A2 subsection)

- [ ] Write `aar.md` (≤120 lines) with one `## Changelog entry` block and
      `LOOP PAUSED`; it covers A1a–A1c and names the pilot as scheduled.
      `session:close` renders that block into `CHANGELOG.md`.
- [ ] `npm run session:close -- --split` (tooling, docs, and the tracked
      `.opencode/agents/` files); report the commit list. No push. The tree is
      clean before T15.
- Predicate: the close exits 0 and `git status` is clean except ignored state.

## A2 — Supervised live card (its own increment)

### T15 — Draft and approve the replay plan

- [ ] Write `docs/plans/<date>-golden-replay/plan.md` (`<date>` is the session
      date, `YYYY-MM-DD`) with a `## Files expected` list that includes
      `docs/plans/<date>-golden-replay/aar.md`, plus a `tasks.md`; record the
      SHA-256.
- [ ] Present the plan; **stop**. Do not move the card, post PLAN, or dispatch.

### T16 — One supervised cycle (after approval)

- [ ] You move the pilot card to `Ready`.
- [ ] With the operator token exported as `VIKUNJA_TOKEN` (never inline):
      `AIP_PROFILE=holonovel AIP_BASE_SHA=$(git -C /home/fluke/Holonovel rev-parse HEAD) npm run dispatch -- --project <id>`
      (no `--dry-run`): the implementer posts PLAN/STEP/HANDOFF, executes,
      removes the roadmap section, writes the replay AAR, and commits locally.
      The dispatcher moves Agent → Verify.
- Predicate: the card leaves `Agent` for `Verify` with a PLAN hash matching the
      approved plan and a HANDOFF whose changed files are all planned (the AAR
      is in `## Files expected`). `v-manual` moves it from `Verify` to
      `Acceptance`.

### T17 — Acceptance and sync

- [ ] You run `npm run check:fast`, check the plan hash, orphan set, AAR, and
      upstream; move the card from `Acceptance` to `Done`.
- [ ] Re-export the roadmap (the section is gone), then run
      `npm run roadmap-sync -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json`
      → exit 0; no timer installed.
- Predicate: the A2 done bar holds; no push occurred. The replay commit is the
      implementer's; the Done move is your acceptance record.
