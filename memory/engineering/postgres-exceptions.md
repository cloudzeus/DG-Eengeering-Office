---
id: postgres-exceptions
category: engineering
scope_company: dg
scope_customer: null
scope_project: null
source_ref: registry/repositories/index.json
source_sha: multiple
created: 2026-12-10
verified: null
confidence: high
validation: confirmed
sensitivity: internal
valid: true
supersedes: []
related: [standard-stack]
---

# PostgreSQL as a deliberate exception to the MySQL-8 default

> Ενημέρωση 2026-12-11: η PostgreSQL δεν είναι πια εξαίρεση. Κάθε νέο έργο ξεκινά σε PostgreSQL μέσω PgBouncer· τα υπάρχοντα έργα σε MySQL 8 δεν αλλάζουν. Τα παρακάτω μένουν ως ιστορικό του γιατί.

The house default was MySQL 8, but the newer **multi-tenant SaaS** products intentionally
run **PostgreSQL behind PgBouncer** (app via pooled URL, migrations via `DIRECT_URL`):

- `dgsmartbi` @ daf046f — Postgres warehouse + Cube.dev semantic layer (docs/PLAN.md calls
  it a deliberate exception)
- `DG-Complete` @ 7e4d39b — Postgres, 63 models, pg-boss job queue (fork of dgsmartbi)
- `DGEspa` (repo `postgres-boilerplate`) @ 0b954e4 — Postgres, 98 models
- `electornet-ai` / euronics-redesign @ b3b27cd — Postgres + **pgvector** (181 models) for RAG
- `kollerisFrontEnd` @ ef80191 — Postgres 16, 45 models

Pattern: choose Postgres when the product needs multi-tenant scale, a warehouse/analytics
layer, job queues, or **pgvector** for embeddings. MySQL 8 remains the default for
SoftOne-adjacent and simpler apps. Not a contradiction of [[standard-stack]] — a scoped,
documented choice.
