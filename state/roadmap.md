# DG Engineering Office — Build Roadmap & Progress

Resumable. Source of truth for machine state is `execution-state.json`; this file is the
human-readable mirror. Legend: ✅ done · 🔄 in progress · ⬜ todo.

| # | Phase | Status | Output |
|---|-------|--------|--------|
| 0 | Environment inspection + portfolio listing | ✅ | 157 repos, env verified |
| 11 | Repo scaffold (structure, CLAUDE.md, rules, settings, README) | 🔄 | this repo |
| 1 | Repository registry (metadata) + deep analysis in batches | 🔄 | `registry/repositories/` (metadata ✅, deep ⬜ gated on cost decision) |
| 2 | Corporate Engineering Profile (evidence-based) | ⬜ | `memory/corporate/engineering-profile.md` |
| 3 | 24 specialist agent definitions | ⬜ | `.claude/agents/*.md` |
| 4 | Multi-agent orchestration workflows (8) | ⬜ | `workflows/*.md` + `orchestration/` |
| 5 | Persistent corporate memory | 🔄 | `memory/` (structure + protocol ✅) |
| 6 | Continuous-learning hooks | ⬜ | `.claude/hooks/` + `.claude/settings.json` |
| 7 | DGproject integration (reuse its MCP) | ⬜ | `integrations/dgproject/` |
| 8 | Microsoft 365 integration spec | ⬜ | `integrations/microsoft365/` |
| 9 | SoftOne integration knowledge domain | ⬜ | `integrations/softone/` |
| 10 | Reusable engineering skills (~30) | ⬜ | `.claude/skills/*/SKILL.md` |
| 12 | Operational commands (`office-*`) | ⬜ | `.claude/skills/office-*` |
| 13 | Cost optimization | 🔄 | `.claude/rules/cost.md` ✅ |
| 14 | Security & governance | 🔄 | `.claude/rules/security.md` ✅ |
| 15 | Acceptance tests (15) + final deliverables | ⬜ | `tests/` + `documentation/` |

## Decision log

- **D1 (open):** Deep per-repo analysis scope/pace for 157 repos. Metadata registry is
  done cheaply; deep analysis (clone + read) is the main Claude Max cost. Awaiting the
  user's batch budget (how many repos, which tiers, concurrency) before fanning out.

## Order of execution (after D1)

Foundation (3 agents core + memory + security/cost) → DGproject/SoftOne/M365 recon
(reuse, don't duplicate) → deep repo analysis in batches → profile → remaining agents &
skills → workflows → hooks → operational commands → acceptance tests → deliverables.
