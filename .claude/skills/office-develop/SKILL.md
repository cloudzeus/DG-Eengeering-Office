---
name: office-develop
description: Use when the user types /office-develop or asks to build a feature/app. Runs the Feature Development workflow (or new-project-init for greenfield) — design, implement, test, independent review, document — with reuse and house standards.
---

# /office-develop

## Steps
1. **Context + reuse:** `corporate-memory-retrieval` + `code-reuse-discovery`; pull project
   context (`dgproject-integration` / `memory/projects/`). Greenfield → `new-project-init`.
2. **Orchestrate (chief-engineering-orchestrator) the Feature Development workflow:**
   validate requirements → design (principal-software-architect) → implement
   (backend/frontend/database/integration/softone as needed) → tests (qa-testing-engineer)
   → **independent review** (different agent) → docs (technical-documentation-engineer).
3. **Verify** against acceptance criteria before done.
4. **Learn:** `corporate-memory-update` (decisions, reusable pieces, outcome).

## Guardrails (`.claude/rules/security.md`)
No auto deploy / PR merge / production change / external send. Server-component data
fetching; fluid type; no committed secrets; reused code keeps its validation.

## Output
What was built (files) · tests · review verdict · docs · follow-ups · memory updates.
