# Workflow: Feature Development

**Trigger:** `office-develop`. **Pattern:** sequential pipeline + producer→independent-reviewer.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Project context + reuse | engineering-project-coordinator / `code-reuse-discovery` | single | — |
| 2 | Requirements validation | principal-software-architect | single | — |
| 3 | Implementation design | principal-software-architect | single | — |
| 4 | Backend / frontend / DB / integration | backend/frontend/database/integration/softone | parallel (≤4) | — |
| 5 | Tests | qa-testing-engineer | single | — |
| 6 | Independent review | qa / cybersecurity (≠ author) | producer→reviewer | — |
| 7 | Documentation | technical-documentation-engineer | single | — |
| 8 | Verify acceptance criteria | qa-testing-engineer | single | — |
| 9 | Deploy / PR merge | devops-engineer | — | **human-gated** |

**Limits:** parallel build ≤4; review ≤2 rounds then human. **Outputs:** code + tests +
docs + memory update. **Resume:** per-step checkpoint. No auto deploy/merge.
