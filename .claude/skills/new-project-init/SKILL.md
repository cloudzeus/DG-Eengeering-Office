---
name: new-project-init
description: Use to scaffold a new project on the house stack with the office's standards baked in — correct Next.js/Prisma/auth, fluid typography, secrets hygiene, and reuse of existing house components. Triggers on "start a new project/app/repo" or office-develop for greenfield work.
---

# New Project Initialization

Start from house standards + reuse, not from scratch. Default stack per
`memory/engineering/standard-stack.md`.

## Procedure
1. **Requirements + reuse first:** run `code-reuse-discovery`. Is there a near-match product
   or boilerplate to fork? (Note: `boilerplatecms` is legacy/Payload — not the standard;
   use the current house stack.)
2. **Pick DB:** MySQL 8 default; **Postgres (+pgvector, PgBouncer)** if multi-tenant SaaS /
   analytics / RAG ([[postgres-exceptions]]). Record the choice (ADR).
3. **Scaffold** (confirm versions with the user/`claude-api`/research — don't hardcode stale):
   Next.js 16 App Router + React 19 + TS, Tailwind 4 + shadcn, Prisma 7 + Zod. Auth: Entra/
   Auth.js (or better-auth for SaaS). Server-component data fetching.
4. **Bake in standards:** fluid typography (copy `fluid-type.mjs` + globals.css tokens,
   [[fluid-typography]]); `.gitignore` with `.env` ignored + `.env.example` only (**never
   commit `.env`** — see `reports/security-findings.md`); Docker + Coolify; CI + a test baseline.
5. **Wire integrations by reuse:** SoftOne (canonical two-step client), couriers, payments,
   Milesight (fail-closed webhook) — from `registry/components/`, not rewritten.
6. **Register + link:** add to `registry/projects/`, create `memory/projects/<name>.md`, and
   (if tracked) a DGproject entry. **Auto-create the binding** (new projects link
   automatically — unlike old ones which are linked manually):
   ```bash
   bash scripts/synchronization/scan-local-checkouts.sh
   node scripts/synchronization/link-project.mjs link <repo> \
     --pms-id <newProjectId> --pms-name "<name>" --primary <folder> --verified
   ```

## Guardrails
No committed secrets. No fixed-px type. No new dependency where a house component fits.
Accessibility + responsive from the start.

## Output
Scaffold summary · stack + DB choice (with ADR) · reused components · integrations wired ·
registry/memory entries created · next steps.
