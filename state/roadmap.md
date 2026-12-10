# DG Engineering Office — Build Roadmap & Progress

Resumable. Source of truth for machine state is `execution-state.json`; this file is the
human-readable mirror. Legend: ✅ done · 🔄 in progress · ⬜ todo.

| # | Phase | Status | Output |
|---|-------|--------|--------|
| 0 | Environment inspection + portfolio listing | ✅ | 157 repos, env verified |
| 11 | Repo scaffold (structure, CLAUDE.md, rules, settings, README) | ✅ | this repo (INSTALL.md pending) |
| 1 | Repository registry (metadata) + deep analysis in batches | ✅ | 157 metadata + 15 deep-analyzed; 142 deferred to office-sync; `reports/security-findings.md` |
| 2 | Corporate Engineering Profile (evidence-based) | ⬜ | `memory/corporate/engineering-profile.md` (next) |
| 3 | 24 specialist agent definitions | 🔄 | 3/24 built (`.claude/agents/`) |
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

- **D1 (resolved):** deep analysis = top ~15 strategic repos only; batches of 3–4;
  office-sync extends to the other 142 later. Done.
- **D2 (resolved):** office repo stays **local only** — no push of corporate content.
- **D3 (open, for user):** 8 security findings in `reports/security-findings.md` await
  your decision (esp. #1 committed `.env`, #2 secret leak, Milesight webhook pattern).
- **D4 (open, for user):** resolve SoftOne one-step-vs-two-step drift in `dgwoocommSoftOne`
  (`memory/engineering/softone-auth-patterns.md`).

## Order of execution (after D1)

Foundation (3 agents core + memory + security/cost) → DGproject/SoftOne/M365 recon
(reuse, don't duplicate) → deep repo analysis in batches → profile → remaining agents &
skills → workflows → hooks → operational commands → acceptance tests → deliverables.
