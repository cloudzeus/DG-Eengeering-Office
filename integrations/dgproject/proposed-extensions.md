# DGproject — Proposed MCP changes (REQUIRE YOUR APPROVAL before touching the repo)

These modify the `cloudzeus/DGproject` repo, which is a hard-stop without your explicit
approval (`.claude/rules/security.md`). Listed as concrete proposals; **not applied.**

## P0 — Robustness: survive a bad launch (small, high value)
`mcp/index.mjs` crashes silently on any startup error. Two tweaks make it diagnosable and
resilient even if the launcher isn't used:
1. Wrap startup in `try/catch` → log the real error to `stderr` before `process.exit(1)`.
2. Make the app-services bridge **lazy** — only `loadAppServices()` when a tool that needs
   email/notifications runs (`submit_resolution`, `send_task_resolution_email`). Then the
   server connects and most tools work even if ts-node/tsconfig/Graph aren't available.

Effect: the "Connection closed" class of failures largely disappears regardless of cwd.
(The office launcher already fixes the cwd cause without this; P0 is defense-in-depth.)

## Gap extensions (from the capability map — Phase 7)
The MCP has no tools for tickets, customers, or knowledge retrieval. Proposed additions:

| # | Tool(s) | Purpose | Backed by |
|---|---------|---------|-----------|
| P1 | `list_tickets`, `get_ticket`, `classify_ticket`, `assign_ticket`, `resolve_ticket` | drive the Technical Support workflow | existing ticket models (confirm names) |
| P2 | `get_customer_context`, `list_customer_assets` | authorized customer info/history for support & projects | customer/company models |
| P3 | `search_knowledge`, `get_prior_incidents` | retrieve prior incidents/decisions from the PMS | activities/resolutions |
| P4 | **AuthN/AuthZ on the transport** | the stdio server has no auth; required before ANY non-local exposure | token/handshake + per-agent scopes |

## How we'd proceed (on your "ναι")
Work on a branch of DGproject, add tools behind the existing `registerTool` pattern +
Zod schemas (mirroring the current 24), add tests under `mcp/*.test.mjs`, verify with the
health check, open a PR for your review — **never pushed to main or merged automatically.**
Until then, the office routes around the gaps (asks you for ticket/customer info) and keeps
the MCP **local-only** (P4 unmet → no network exposure).
