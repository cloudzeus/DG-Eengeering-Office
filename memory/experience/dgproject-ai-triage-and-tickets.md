---
id: dgproject-ai-triage-and-tickets
category: experience
scope_company: dg
scope_customer: null
scope_project: DGproject
source_ref: DGproject branch office/mcp-tickets-and-ai-fix
source_sha: DGproject@211b0ec (base)
created: 2026-12-10
verified: 2026-12-10
confidence: high
validation: verified
sensitivity: internal
valid: true
supersedes: []
related: [dgproject-mcp-cwd-fix, dgproject-integration]
---

# DGproject: AI ticket triage fixed + MCP ticket/question tools added

On branch `office/mcp-tickets-and-ai-fix` (NOT merged; branched off `feat/functionality-acceptance`
which carries the user's uncommitted WIP — committed only my own files).

## AI triage "poor results" — fixed
`lib/tickets/triage.ts` ran on **deepseek-chat** with `max_tokens: 3072` (too small → the
Greek analysis + historyAnalysis truncated). Now **provider-configurable** (`TRIAGE_LLM_PROVIDER`,
default `claude` = Anthropic Messages API, model `claude-opus-5-5`, no `temperature`, adaptive
thinking, `max_tokens` 8192). Fallbacks: deepseek / azure-openai / openrouter. Reads
`CLAUDE_API_KEY` or `ANTHROPIC_API_KEY`. PII masking + JSON contract + validation unchanged.
**Verified live:** key ping returned HTTP 200 from claude-opus-5-5.

## MCP extension — 7 new tools (24 → 31)
Added to `mcp/task-service.mjs` + registered in `mcp/server.mjs`, reusing the TaskService
operator/prisma pattern: `list_tickets`, `get_ticket`, `list_task_questions`,
`answer_task_question`, `list_customer_questions`, `answer_customer_question`,
`search_knowledge`. Reads need no operator; answers resolve the operator + clear reminders.
**Verified live:** tools/list=31, `list_tickets` returned real tickets; `mcp/tickets-questions.test.mjs`
+ the updated `server.test.mjs` (count 31) pass.

## Still open (proposed, approval-gated — `integrations/dgproject/proposed-extensions.md`)
Customer-context tools, ticket writes (add message / set status / convert), P0 startup
robustness, and transport authN/authZ (keep MCP local-only until then).

## To ship
Review the branch, merge/PR when ready. The user must have `CLAUDE_API_KEY` in `DGproject/.env`
(done) and restart for triage; the MCP launcher already handles the server.
