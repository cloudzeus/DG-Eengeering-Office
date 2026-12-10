# Workflow: Bug Resolution

**Trigger:** `office-support` (defect) / "fix this bug". **Pattern:** sequential; systematic
debugging. **Skill:** `superpowers:systematic-debugging` / `engineering:debug`.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Incident analysis | application-support-engineer | single | — |
| 2 | Historical knowledge | knowledge-engineer (`memory/experience/`) | single | — |
| 3 | Reproduce (safe/dev env) | application-support-engineer | single | — |
| 4 | Root-cause (evidence) | application/softone-support | single | — |
| 5 | Fix at the cause (+ callers) | backend/frontend/database/softone | single | — |
| 6 | Regression test | qa-testing-engineer | single | — |
| 7 | Independent review | qa (≠ author) | producer→reviewer | — |
| 8 | Document resolution | technical-documentation-engineer | single | — |
| 9 | Apply to production | devops-engineer | — | **human-gated** |

**Limits:** reproduce before fixing; no guessed causes; grep all callers before touching
shared code. **Outputs:** confirmed root cause + fix + regression test + memory record
(verified after test). **Resume:** per-step. No production change without approval.
