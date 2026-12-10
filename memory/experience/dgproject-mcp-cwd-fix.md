---
id: dgproject-mcp-cwd-fix
category: experience
scope_company: dg
scope_customer: null
scope_project: DGproject
source_ref: integrations/dgproject/launch-dgproject-mcp.sh
source_sha: DGproject@211b0ec
created: 2026-12-10
verified: 2026-12-10
confidence: high
validation: verified
sensitivity: internal
valid: true
supersedes: []
related: [dgproject-integration]
---

# DGproject MCP "Connection closed" — root cause + verified fix

**Symptom:** the `a-sisyphus-tasks` MCP server dropped in every Claude session.

**Root cause (verified):** `DGproject/mcp/index.mjs` bridges into the Next app's TS via
`ts-node` + `tsconfig-paths/register`, which resolve `tsconfig.json` from the **process
CWD**. The global `~/.claude.json` entry ran `node .../mcp/index.mjs` with an arbitrary cwd
→ `Couldn't find tsconfig.json → Cannot find module '@/lib/prisma'` → startup crash →
"Connection closed". `index.mjs` has no try/catch, so the real error never surfaced.

**Fix (office-side, no DGproject change):** `integrations/dgproject/launch-dgproject-mcp.sh`
`cd`s into the checkout, sets `TS_NODE_PROJECT`, preflights deps/Prisma, then `exec node`
with pure stdout + stderr tee'd to `state/dgproject-mcp.log`. Wired in `.mcp.json`; the
global `~/.claude.json` `a-sisyphus-tasks` entry was repointed to the launcher (backup in
`~/.claude/backups/`). **Verified:** connects + lists all 24 tools from any cwd.

**Still required (user):** set `MCP_OPERATOR_USER_EMAIL` (operator.env or DGproject/.env).

**Lesson:** any MCP server that uses `tsconfig-paths`/path-aliases MUST be launched with
cwd = its project root. Prefer a launcher wrapper over a bare `node path/to/server`.
Optional upstream hardening proposed in `integrations/dgproject/proposed-extensions.md` (P0).
