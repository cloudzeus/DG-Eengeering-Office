# DGproject MCP — Capability Map (Phase 7)

**Source:** `cloudzeus/DGproject` @ `211b0eca99078c93bfc5d5066387516de2013004` (analyzed 2026-12-10)
**What it is:** A-Sisyphus / `fluent-pm` — the DGsmart PMS. Next.js 16 App Router,
Prisma/MySQL (~61 models), Azure AD auth, Microsoft Graph + SoftOne integrations.
**MCP location:** `mcp/` — **stdio transport only, no real authentication.**

> **Reuse, do not duplicate.** The office consumes these tools; it does not build a
> parallel project/task store. Confirm transport/auth before any non-local exposure.

## Existing MCP tools (24) — confirmed

| Group | Tools |
|-------|-------|
| Agents | `register_agent`, `list_agents` |
| Projects | `list_projects`, `create_project`, `get_project_context` |
| Tasks (read) | `list_tasks`, `get_task`, `get_task_feed` |
| Tasks (write) | `create_task`, `update_task`, `assign_tasks`, `start_task`, `release_task` |
| Progress | `report_progress`, `add_task_comment`, `report_blocker` |
| Resolution | `submit_resolution`, `request_changes`, `approve_resolution`, `send_task_resolution_email` |
| Files | `list_files`, `read_file`, `upload_file`, `upload_task_attachment` |

Maps cleanly onto the Project Coordinator agent's needs: list/read projects, register
agents, assign/start tasks, report progress/blockers, submit resolutions, upload deliverables.

## Gaps (proposed DGproject extensions — require human approval before building)

1. **Ticket management** — no MCP tools for support tickets (list/get/classify/assign/
   resolve). Needed by the Technical Support workflow.
2. **Customer context** — no MCP tools to read authorized customer info/history.
3. **Knowledge retrieval** — no tools to query prior incidents/decisions from DGproject.
4. **AuthN/AuthZ on the MCP transport** — stdio + no auth. Must NOT be exposed beyond the
   local machine without proper authentication/authorization (Phase 7/14 requirement).

## Integration status
- [x] Capabilities discovered and documented (evidence-based).
- [x] **Connection-drop diagnosed & fixed** — cause was wrong cwd breaking `tsconfig-paths`;
  fixed by `launch-dgproject-mcp.sh` (see `TROUBLESHOOTING.md`). Verified: 24 tools list.
- [x] **Wired into `.mcp.json`** (server `dgproject`, via the launcher). Checkout:
  `/Volumes/EXTERNALSSD/dgproject/dgproject/DGproject`.
- [ ] **You:** set `MCP_OPERATOR_USER_EMAIL` (operator.env or DGproject/.env) — see TROUBLESHOOTING.
- [ ] Proposed extensions (tickets/customers/knowledge/authn + robustness) in
  `proposed-extensions.md` — await your approval (no DGproject change without it).
