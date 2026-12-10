# Workflow: Project Audit

**Trigger:** `office-audit`. **Pattern:** parallel fan-out → aggregate.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 0 | Ensure repo analyzed | `repository-analysis` | single | read-only |
| 1 | Architecture & quality | principal-software-architect | parallel (≤4) | — |
| 2 | Security | cybersecurity-engineer | parallel | cross-check `reports/security-findings.md` |
| 3 | Database integrity | database-engineer | parallel | — |
| 4 | Tests / CI coverage | qa-testing-engineer | parallel | — |
| 5 | Deployment readiness | devops-engineer | parallel | — |
| 6 | Documentation | technical-documentation-engineer | parallel | — |
| 7 | Aggregate scored report | chief-orchestrator | single | — |

**Limits:** ≤4 reviewers at once; read-only (propose fixes, don't apply). **Outputs:**
`reports/audit-<repo>.md` (per-dimension score + severity-ranked findings); risks/debt into
registry + `memory/experience/`. **Resume:** per-dimension.
