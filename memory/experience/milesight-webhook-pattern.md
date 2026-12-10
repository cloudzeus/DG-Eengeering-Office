---
id: milesight-webhook-pattern
category: experience
scope_company: dg
scope_customer: null
scope_project: null
source_ref: reports/security-findings.md
source_sha: multiple
created: 2026-12-10
verified: null
confidence: high
validation: confirmed
sensitivity: internal
valid: true
supersedes: []
related: [standard-stack, milesight-iot-vision-stack]
---

# Recurring issue: Milesight webhook ingestion with weak signature verification

**Observed in 3 products** during portfolio discovery:
- `iotSaas` @ 432e711 — signature failure only **logged**, not rejected.
- `peoplecounting` @ 0b0abfb — signature checked **only when header present**.
- `dgparking` @ 568d601 — webhook auth **optional**.

**Root cause:** the Milesight-webhook handler is re-implemented per project and each one
fails *open* (processes unsigned/forged uplinks) instead of *closed*.

**Confirmed resolution (pattern, not yet implemented):** one shared, fail-closed
Milesight-webhook verifier — require the signature header, HMAC-SHA256 over the raw body,
timing-safe compare, reject (401) on missing/invalid. Reuse across all Milesight
integrations. This is a **reusable-component opportunity** → `registry/components/`.

Lesson: when the same integration appears in ≥3 repos, extract a hardened shared util
rather than re-implementing. Mark `verified` once the shared util exists and passes a test.
