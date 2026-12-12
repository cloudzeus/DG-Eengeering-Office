# SoftOne Integration — Engineering Knowledge Domain (Phase 9)

SoftOne is the **authoritative source of business data**. The office is **read-only by
default**; any write needs explicit per-action approval + company/customer authorization.
Do **not** build a duplicate ERP/customer registry.

> Canonical how-to lives in the global **`softone` skill** and the user's CLAUDE.md. This
> file is the office's map: what we reuse, the confirmed patterns, and the rules.

## Reuse (don't rewrite)
- **Standard client:** the `lib/softone.ts` pattern (two-step `login`→`authenticate`,
  daily `clientID` cache, win1253 decode, re-auth on -100/-101). Confirmed in the portfolio;
  canonical form in CLAUDE.md. Candidate shared lib → `registry/components/softone-client`.
- Real integrations to learn from: `dgwoocommSoftOne` (Woo sync; **one-step drift**,
  [[softone-auth-patterns]]), `b2beuronics` (correct two-step, read-only stock), `dgparking`
  (SoftOne billing + AADE DCL), `dgsmartbi` (MCP-for-SoftOne + warehouse).

## Confirmed facts
- **Encoding:** all responses Windows-1253 → `iconv-lite` + `arrayBuffer()`, never `res.json()`.
- **Session:** cache `clientID` for the day; re-auth only on -100/-101.
- **Auth:** two-step is canonical; the one-step shortcut + custom `/JS/` endpoints are drift
  / documented exceptions, not the standard.
- **Multi-company:** objects like MTRGROUP have per-company rows; writes can hit phantom
  rows — `setData success:true` ≠ persisted → **always read back**. Name write-back needs
  the real edit object (ITECATEGORY, `$cccSubgroup2`), not the bare table object.
- **Services:** login, authenticate, getData, setData, delData, GetTable, getBrowserInfo/
  Data, getSelectorData, SqlData, getObjects/ObjectTables/TableFields, getReportInfo/Data,
  calculate, eInvoice. (full table in the `softone` skill).
- **Error codes:** -101/-100 session; 0 business error; 13/213 reqID expired; 101 access.

## Rules (bind softone-engineer + softone-support-engineer agents)
1. Official WS only; two-step auth; win1253; daily clientID cache.
2. Read-only default; no financial ops / document issuance / record modification without
   explicit per-action approval.
3. Company- and customer-level authorization; multi-company isolation respected.
4. Verify every write by read-back. Never store SoftOne secrets in memory.

## ENV (per the standard client — values live in each project's `.env`, never here)
`S1_SERIAL, S1_USERNAME, S1_PASSWORD, S1_APP_ID, S1_COMPANY, S1_BRANCH, S1_MODULE, S1_REFID`

## Open
- D4: resolve dgwoocommSoftOne one-step vs two-step (standardize or document exception).
- Extract the canonical `softone-client` shared lib and migrate repos onto it.
