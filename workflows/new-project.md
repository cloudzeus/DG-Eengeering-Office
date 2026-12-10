# Workflow: New Project

**Trigger:** `office-develop` (greenfield) / "start a new project". **Pattern:** sequential
with a parallel research/arch step. **Entry skill:** `new-project-init`.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Requirements analysis | chief-orchestrator | single | — |
| 2 | Memory + reuse retrieval | knowledge-engineer / `code-reuse-discovery` | single | — |
| 3 | Technical research (gaps) | technology-research-engineer | single | approve if new cost |
| 4 | Solution architecture | principal-software-architect | single | — |
| 5 | Security review of design | cybersecurity-engineer | producer→reviewer | — |
| 6 | Implementation plan + tasks | principal-software-architect | single | — |
| 7 | Human approval of plan | — | gate | **required** |

**Limits:** research ≤2 sources-rounds; 1 arch pass + 1 review. **Outputs:** spec + ADRs +
task list + registry/project entries. **Resume:** from the last completed step in `state/`.
Stop after approval → hand to Feature Development.
