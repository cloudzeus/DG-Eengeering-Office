---
name: office-audit
description: Use when the user types /office-audit or asks to audit a project/repo. Runs the Project Audit workflow — architecture, code quality, dependencies, security, DB integrity, tests, docs, deployment readiness — producing a scored report.
---

# /office-audit

## Steps
1. Ensure the repo is analyzed (`repository-analysis` if not / stale).
2. **Orchestrate parallel specialist review** (bounded, ≤3–4 at once):
   - architecture & quality (principal-software-architect)
   - security (cybersecurity-engineer) — cross-check `reports/security-findings.md`
   - database integrity (database-engineer)
   - tests/CI coverage (qa-testing-engineer)
   - deployment readiness (devops-engineer) · docs (technical-documentation-engineer)
3. Aggregate into a scored `reports/audit-<repo>.md` (findings by severity + remediation).
4. Record confirmed risks/debt in the registry + `memory/experience/`.

## Guardrails
Read-only analysis; propose fixes, don't apply to production. No secrets in the report.

## Output
`reports/audit-<repo>.md`: per-dimension score · findings (severity · file · fix) · top risks.
