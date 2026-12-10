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

## Gaps — the APP has these, the MCP does NOT expose them (correction 2026-12-10)

DGproject's schema already models a full ticketing + Q&A + knowledge layer; the 24 MCP
tools just don't surface it yet. Confirmed models (`prisma/schema.prisma`):
`Ticket, TicketMessage, TicketEvent, TicketAttachment, TicketRequirement, TicketSource`
(AI-triage pipeline: new→analyzing→triaged→converted→resolved→closed; categories
bug/feature/support/question/billing), `TaskQuestion`, `CustomerQuestion`,
`KnowledgeEntry`, `AcceptanceRequest`, `ProposalAnalysis/Item`, `MeetingNote/Requirement`,
`SoftoneItem`, `Vault*` (a secrets vault). Tickets/questions link to Tasks via `taskId`.

### ✅ DELIVERED 2026-12-10 — 7 new MCP tools (24 → 31), on branch `office/mcp-tickets-and-ai-fix`
(verified live: tools/list=31, list_tickets returns real tickets; unit test passes; NOT merged.)
- **Tickets** (read): `list_tickets` (status/category/project filter), `get_ticket`
  (+messages thread, events, requirements, attachments, AI triage, linked task).
- **Questions** (read+answer): `list_task_questions`, `answer_task_question`,
  `list_customer_questions`, `answer_customer_question` (answers resolve the operator + clear reminders).
- **Knowledge** (read): `search_knowledge`.

### Still proposed (approval-gated — `proposed-extensions.md`)
- **Customer context** — `get_customer_context`, `list_customer_assets` (P2).
- Ticket writes — `add_ticket_message`, `set_ticket_status`, `convert_ticket_to_task`.
- **P0 robustness** — try/catch startup + lazy app-services bridge.
- **AuthN/AuthZ on the transport** — stdio + no auth; must NOT be networked without it (P4).

## Integration status
- [x] Capabilities discovered and documented (evidence-based).
- [x] **Connection-drop diagnosed & fixed** — cause was wrong cwd breaking `tsconfig-paths`;
  fixed by `launch-dgproject-mcp.sh` (see `TROUBLESHOOTING.md`). Verified: 24 tools list.
- [x] **Wired into `.mcp.json`** (server `dgproject`, via the launcher). Checkout:
  `/Volumes/EXTERNALSSD/dgproject/dgproject/DGproject`.
- [ ] **You:** set `MCP_OPERATOR_USER_EMAIL` (operator.env or DGproject/.env) — see TROUBLESHOOTING.
- [ ] Proposed extensions (tickets/customers/knowledge/authn + robustness) in
  `proposed-extensions.md` — await your approval (no DGproject change without it).
