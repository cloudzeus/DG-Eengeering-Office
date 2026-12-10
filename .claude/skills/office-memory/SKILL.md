---
name: office-memory
description: Use when the user types /office-memory or asks to query, add, correct or audit corporate memory. Thin front-end over corporate-memory-retrieval/update — search, show, write, or verify knowledge records.
---

# /office-memory

## Modes
- **query** — `corporate-memory-retrieval`: find records for a topic/scope; show ids +
  one-line takeaways + validation tags. No bulk dump.
- **add / correct** — `corporate-memory-update`: write or amend a record in the standard
  format; dedup; handle contradictions (supersede, don't overwrite); audit.
- **verify** — re-check a record's source/claim; update `verified` date only on real
  confirmation; mark stale/invalid ones `valid:false`.

## Guardrails
Respect confidentiality scopes; customer memory stays isolated. No secrets. Never promote an
`assumption` to `verified` without tests/source/human confirmation.

## Output
query: matching records (id · scope · validation · takeaway). write/verify: what changed + audit line.
