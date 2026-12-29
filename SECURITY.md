# Security & Ownership

Holonovel is a local-first MCP server. This document states its security
model, where campaign data lives, and what it deliberately does not do. It is
a description of the current design, not a marketing claim.

## Local-first by design

Holonovel runs as a local process over the MCP `stdio` transport, launched by
the user's own MCP client. There is no hosted tier, no remote endpoint, and
no account system. The threat model is a single trusted host: the server
trusts the user running it and the MCP client that spawns it.

## Data ownership

Campaign data is the user's. It is stored as plain files under the state
directory. The default is the operating system's user-data location
(`~/.local/share/holonovel` on Linux, `~/Library/Application Support/holonovel`
on macOS, `%LOCALAPPDATA%\holonovel` on Windows); `TTRPG_DATA_DIR` overrides it.
An existing `.holonovel-state/` beside the server is preserved.

- Novels: `<data-dir>/novels/<slug>.json` (atomic writes).
- Roster: `<data-dir>/roster.json`.
- Trash: `<data-dir>/.trash/` (ended Novels are moved, never deleted).

Save files are portable and inspectable. `manage_novel (action: export)` and
`manage_novel (action: import)` move a campaign between machines; `clone`,
`branch`, checkpoints, and per-badge undo/redo give recoverability. There is
no proprietary store and no silent migration to a service — leaving Holonovel
means keeping your files.

## No outbound network

The server makes no outbound network calls (REQ-051). The build-time semantic
index is constructed by deterministic offline feature extraction with no
outbound access (REQ-504). Synthesis content is inert by default and only
activates on explicit operator action; when external research is enabled, its
provenance (URL, confidence, freshness) is recorded and the content is
revertible.

## Access control

Access is enforced **server-side** by badge, not by convention. Four badges
exist (Game Master, Player, Observer, Editor). Tools, resources, prompts,
briefing sections, and error hints are filtered to the active badge; a Player
never receives GM-only content, and error responses do not disclose the
existence of invisible surfaces (REQ-445). GM-only NPC `mind` content is
excluded from every Player-facing surface.

## Filesystem containment

The server reads files only from the configured ruleset directory, its own
installation directory, and the state directory. Path traversal and malformed
input are rejected (REQ-052).

## Explicit non-goals

- **No hosting.** There is no hosted deployment, no OAuth endpoint, and no
  multi-tenant service.
- **No telemetry.** The server reports nothing about usage to any external
  party.
- **No server-side LLM.** Holonovel never invokes an external model API; the
  user's MCP client supplies the model.

## Dependencies and audit

The server's runtime dependencies are `@modelcontextprotocol/sdk` and `zod`,
pinned exactly. Local verification runs plain `npm audit` (all dependencies,
all severities) and `npm audit --omit=dev --audit-level=high` in both the
repository root and the server package root; no known advisories remain.

CI runs `npm audit --audit-level=high` over all dependencies in both roots
(matching the two `ci.yml` steps, with no separate production step) and blocks
on high or critical findings. Dependabot maintains dependency, action, and
container pull requests, including exact-version production pin bumps as
reviewed pull requests that pass the normal checks. The weekly pin check
(`npm run check-upstream-pins`) covers the six external tools recorded in
`docs/upstream/pins.json`.

## Reporting

Security concerns are reported through the project's issue tracker. Because
this is a local, single-user tool with no remote surface, the realistic risk
classes are filesystem-path handling and badge-boundary disclosure, both of
which are covered by the requirements cited above.
