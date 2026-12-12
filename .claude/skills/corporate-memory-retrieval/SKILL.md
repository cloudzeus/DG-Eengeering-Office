---
name: corporate-memory-retrieval
description: Use at the start of any office task to load ONLY the corporate memory relevant to the current objective — project context, applicable standards, prior decisions, similar patterns, known risks/incidents — without bulk-loading. Triggers when an agent needs background before acting.
---

# Corporate Memory Retrieval

Pull the minimum relevant knowledge; never bulk-load `memory/`. Over-loading wastes tokens
and buries signal.

## Procedure
1. **Identify scope:** which project/repo? which customer (if any)? which domain
   (SoftOne, AI, IoT, frontend…)? Determine the confidentiality scope (`.claude/rules/security.md`).
2. **Retrieve, in order, only what the task needs:**
   - Project: `memory/projects/<project>.md` (+ DGproject live context via its MCP).
   - Standards: `memory/corporate/*` + relevant `memory/engineering/*` (e.g. standard-stack,
     softone-auth-patterns, postgres-exceptions, fluid-typography).
   - Decisions: matching ADRs in `memory/decisions/`.
   - Patterns/components: `registry/components/reusable-components.json` for reuse.
   - Risks/incidents: `memory/experience/*` with the same signature; `reports/security-findings.md`.
3. **Respect scopes:** load `memory/customers/<id>` only for that customer's task; never
   cross into another customer/project.
4. **Prefer the index over content:** read `registry/repositories/INDEX.md` / `index.json`
   first; open a full record only when the task requires its detail.
5. **Honor validation tags:** treat `assumption`/`proposed` as not-yet-fact; prefer
   `confirmed`/`verified`. Note the `verified` date — facts go stale.

## Tools
`claude-mem` smart search (search → timeline → get_observations) for durable notes; plain
file reads for `memory/`. Use the cheapest model for retrieval/triage.

## Output
A short "context brief": the handful of records loaded (ids/paths) + the one-line takeaway
each. Not a dump. If nothing relevant exists, say so — don't invent context.
