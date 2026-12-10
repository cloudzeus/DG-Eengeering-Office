# Workflow: Technical Support

**Trigger:** `office-support`. **Pattern:** supervisor → specialist.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Classify + prioritize | technical-support-supervisor | single (cheap model) | — |
| 2 | Customer context | engineering-project-coordinator (`dgproject-integration` + `memory/customers/`) | single | scope-isolated |
| 3 | Prior-incident lookup | knowledge-engineer (`memory/experience/`) | single | — |
| 4 | Diagnostic investigation | application- or softone-support | single | read-only |
| 5 | Proposed resolution | the support engineer | single | — |
| 6 | Escalation (if needed) | — | gate | **sev-1/data-loss/security → human** |

**Limits:** check for a known fix before deep dive; ≤2 investigation rounds then escalate.
**Outputs:** triaged ticket + customer/incident context + proposed resolution + DGproject
update + memory record. **Resume:** per-step. No production/ERP write without approval.
