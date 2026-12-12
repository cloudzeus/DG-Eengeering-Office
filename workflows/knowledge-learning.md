# Workflow: Knowledge Learning

**Trigger:** `office-learn` / end of significant work / session-end hook. **Pattern:**
single specialist, selective.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Gather candidates (tasks, PRs, incidents, decisions, outcomes) | knowledge-engineer | single | — |
| 2 | Selective extraction + dedup | knowledge-engineer | single | — |
| 3 | Write records (standard format) | knowledge-engineer (`corporate-memory-update`) | single | — |
| 4 | Contradiction detection / supersede | knowledge-engineer | single | flag if unsure |
| 5 | Validation tagging | knowledge-engineer | single | `verified` only w/ tests/source/human |
| 6 | Update project memory + reuse registry | knowledge-engineer | single | — |

**Limits:** record signal not transcript; no secrets/PII; no unverified guess as fact.
**Outputs:** stored/merged/rejected summary + audit lines. Record **failed approaches** too.
**Resume:** idempotent — re-running dedups.
