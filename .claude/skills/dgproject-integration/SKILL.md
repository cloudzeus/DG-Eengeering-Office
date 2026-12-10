---
name: dgproject-integration
description: Use to interact with DGproject (the authoritative projects/tasks/tickets system) via its MCP — list/read projects & tasks, register the agent, assign/start tasks, report progress/blockers, submit resolutions, upload deliverables. Triggers on project/task/ticket work or office-project/office-support.
---

# DGproject Integration

DGproject is the **system of record** for projects, tasks, tickets, customers and approvals.
**Reuse its MCP; do not duplicate it.** Capability map: `integrations/dgproject/mcp-capabilities.md`.

## Available MCP tools (24) — confirmed @ 211b0ec
- Agents: `register_agent`, `list_agents`
- Projects: `list_projects`, `create_project`, `get_project_context`
- Tasks: `list_tasks`, `get_task`, `get_task_feed`, `create_task`, `update_task`,
  `assign_tasks`, `start_task`, `release_task`
- Progress: `report_progress`, `add_task_comment`, `report_blocker`
- Resolution: `submit_resolution`, `request_changes`, `approve_resolution`,
  `send_task_resolution_email`
- Files: `list_files`, `read_file`, `upload_file`, `upload_task_attachment`
- Tickets (new): `list_tickets`, `get_ticket`
- Questions (new): `list_task_questions`, `answer_task_question`, `list_customer_questions`, `answer_customer_question`
- Knowledge (new): `search_knowledge`

## Launch / connection
Wired in `.mcp.json` as server **`dgproject`** via `integrations/dgproject/launch-dgproject-mcp.sh`
(it `cd`s into the checkout — the fix for the old "Connection closed" bug, which was a
cwd/`tsconfig-paths` crash; see `integrations/dgproject/TROUBLESHOOTING.md`). If it drops,
read `state/dgproject-mcp.log`. Operator email must be set (operator.env or DGproject/.env).

## Procedure
1. Ensure the DGproject MCP is reachable (stdio, local, via the launcher). Do **not** expose
   it on a network without authn/authz (it has none) — `.claude/rules/security.md`.
2. `register_agent` once; then read context (`get_project_context`, `list_tasks`) before acting.
3. Report progress/blockers as work proceeds; keep `memory/projects/<project>.md` in sync
   (summaries + refs, DGproject stays authoritative).
4. **Approval gates:** `submit_resolution`, `approve_resolution`, `send_task_resolution_email`,
   and deliverable uploads are human-visible actions — confirm before firing unless durably authorized.

## Known gaps (route around; propose, don't build without approval)
No tools for **tickets**, **customer context**, or **knowledge retrieval**. For tickets/
customers, fall back to what's available + ask the human; log the gap as a proposed DGproject
extension. **Do not modify the DGproject repo without explicit approval.**

## Output
What was read/updated in DGproject (ids) + any gap that blocked the task.
