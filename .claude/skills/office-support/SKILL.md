---
name: office-support
description: Use when the user types /office-support or reports an incident/ticket. Runs the Technical Support workflow — classify, pull customer + prior-incident context, diagnose, propose a resolution, escalate when required.
---

# /office-support

## Steps
1. **Triage** (technical-support-supervisor): classify + prioritize; attach customer context
   (`dgproject-integration` + `memory/customers/<id>`); **check prior incidents**
   (`memory/experience/`) — a known issue may have a known fix.
2. **Route + diagnose:** application-support-engineer (app) or softone-support-engineer (ERP);
   systematic debugging → confirmed root cause (evidence, not guess).
3. **Propose resolution** (do not auto-apply to production); hand code fixes to a builder +
   QA for independent verification.
4. **Record** the confirmed root-cause→fix (`corporate-memory-update`) and update DGproject.

## Guardrails
No production change / ERP write / external send without approval. Customer scope isolated.
Sev-1 / data-loss / security → escalate to the human immediately.

## Output
Ticket · classification/severity · customer + prior-incident context · root cause · proposed
resolution · escalations.
