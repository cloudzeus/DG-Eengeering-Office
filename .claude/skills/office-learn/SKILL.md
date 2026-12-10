---
name: office-learn
description: Use when the user types /office-learn or at the end of significant work to extract durable lessons. Runs the Knowledge Learning workflow — pull validated knowledge from completed tasks, PRs, incidents and decisions into corporate memory.
---

# /office-learn

## Steps
1. Gather candidates from the session: decisions made, verified outcomes, confirmed
   root-causes→fixes, reusable components found, standards clarified, failed approaches.
2. **Selective extraction** (knowledge-engineer): dedup against existing memory; write in the
   standard format via `corporate-memory-update`; link related records.
3. **Validation discipline:** mark `verified` ONLY after tests / reliable source / explicit
   human confirmation; else `confirmed`/`proposed`/`assumption`. Record failed approaches too
   (with the reason) so they aren't repeated.
4. Update `memory/projects/` status; append reuse candidates to `registry/components/`.

## Guardrails
Don't save transcripts or unverified guesses as facts. No secrets/PII. Audit each write.

## Output
Stored / merged / rejected (with reasons) · ids+paths · items needing human verification.
