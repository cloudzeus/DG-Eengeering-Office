---
name: office-customer
description: Use when the user types /office-customer or asks for an authorized customer's technical context — installed apps, configs, requirements, technical history. Strictly scope-isolated and read-oriented; SoftOne/DGproject stay authoritative.
---

# /office-customer

## Steps
1. Confirm authorization for this customer. Load **only** `memory/customers/<id>/` (the
   confidentiality boundary — `.claude/rules/security.md`) + authorized DGproject customer
   context + SoftOne business data (read-only).
2. Assemble: installed applications/products, customer-specific configs/requirements,
   technical history, open incidents, relevant decisions.
3. Keep SoftOne/DGproject authoritative; memory holds validated summaries + refs.

## Guardrails
**Hard scope isolation:** never load or leak another customer's data into this context, and
never leak this customer's data elsewhere. No secrets. Read-only unless a specific action is
approved. Not for the partner company's commercial data.

## Output
Customer technical profile: products/installs · configs/requirements · history · open items ·
source refs. Confidential — internal only.
