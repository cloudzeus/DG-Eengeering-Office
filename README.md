# DG Autonomous Engineering Office

A native **Claude Code** engineering office for a solo engineer: persistent specialist
agents, reusable skills, multi-agent workflows, and a local-first corporate memory —
designed to be installed across all my projects. Runs on an existing **Claude Max**
subscription, local-first and cost-aware, with no extra paid platforms.

> GitHub remote note: the remote repo is named `DG-Eengeering-Office` (typo in the repo
> name). The local/project name is `DG-Engineering-Office`.

## What this is

- **24 specialist agents** (`.claude/agents/`) — orchestrator, architects, backend/
  frontend/DB/integration/SoftOne engineers, QA, AI/CV/IoT, support, DevOps, security,
  SRE, docs. Activated on demand, never all at once.
- **Reusable skills** (`.claude/skills/`) — concrete procedures, checklists, examples.
- **Workflows** (`workflows/`) — new-project, feature, bug-fix, support, solution-design,
  research, audit, learning. Bounded (retry/concurrency/stop limits), with human gates.
- **Corporate memory** (`memory/`) — semantic/episodic/procedural/customer/project/
  experiential/research + standards. Markdown + metadata + local index; pluggable.
- **Registry** (`registry/`) — repositories, projects, technologies, reusable components.
- **Integrations** (`integrations/`) — GitHub, DGproject (MCP), Microsoft 365, SoftOne.

## Guardrails (see `.claude/rules/`)

No automatic production changes, deploys, PR merges, external email, or ERP writes.
Strict confidentiality scopes. Secrets never stored. Untrusted input treated as data.
Cost-tiered models; controlled fan-out. Paid services off by default.

## Status & resume

- Roadmap + progress: [`state/roadmap.md`](state/roadmap.md)
- Machine checkpoint: [`state/execution-state.json`](state/execution-state.json)
- Repo inventory: [`registry/repositories/INDEX.md`](registry/repositories/INDEX.md)

## Install into other projects

See [`documentation/INSTALL.md`](documentation/INSTALL.md) — a non-destructive merge that
backs up existing Claude Code config before linking approved agents/skills/memory.

## Operational commands

`office-init · status · sync · research · design · develop · support · audit · review ·
learn · memory · project · customer · find-component · daily-report` (Phase 12).
