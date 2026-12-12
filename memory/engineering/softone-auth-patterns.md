---
id: softone-auth-patterns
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

# SoftOne integration — observed patterns + a standards drift to resolve

All active SoftOne integrations decode **Windows-1253** (iconv) and cache the session
`clientID` per day with re-auth on `-100/-101`. Two auth variants coexist:

- **Two-step `login` → `authenticate` (standard, per global CLAUDE.md):**
  confirmed in `b2beuronics` @ 7d9e84f — read-only, win1253.
- **One-step `login` shortcut (DRIFT):** `dgwoocommSoftOne` @ be23a93 passes
  COMPANY/BRANCH/MODULE/REFID inside the `login` call and has **no separate
  `authenticate`**. It also calls a **custom `/JS/S1Middleware/woocommerce.getStock`**
  endpoint — the global rules say to use only official WS and the two-step flow
  (the custom endpoint is noted there as a deliberate exception).

Services seen in the wild (evidence: `dgwoocommSoftOne` @ be23a93, src/lib/softone.ts):
`login, getData, setData, delData, GetTable (~34 call sites), getBrowserInfo,
getBrowserData, SqlData, calculate, getObjects, getObjectTables, getTableFields`.
Objects: ITEM, SALDOC, CUSTOMER.

**Action (proposed, needs human decision):** either bring `dgwoocommSoftOne` onto the
two-step flow to match the standard, or record the one-step + custom-endpoint usage as an
approved, documented exception. Until resolved, treat the two-step flow as canonical for
new code. Also: `dgwoocommSoftOne` webhook receiver leaks secret length/tail — see
`reports/security-findings.md` #2.
