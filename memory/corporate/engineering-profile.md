---
id: corporate-engineering-profile
category: corporate
scope_company: dg
scope_customer: null
scope_project: null
source_ref: registry/repositories/index.json + reports/analysis/*
source_sha: multiple (15 repos @ 2026-12-10)
created: 2026-12-10
verified: null
confidence: high
validation: confirmed
sensitivity: internal
valid: true
supersedes: []
related: [standard-stack, softone-auth-patterns, postgres-exceptions, fluid-typography, milesight-webhook-pattern]
---

# Corporate Engineering Profile — DGsoft (solo engineering)

Built from the metadata of 157 repos + deep analysis of 15 strategic repos (SHAs in the
registry). **CONFIRMED** = seen in code at a SHA. **ASSUMPTION** = inferred, not yet verified.

## 1. Technical expertise (CONFIRMED)
Full-stack TypeScript product engineering for Greek SMB/ERP-adjacent markets: multi-tenant
SaaS, e-commerce, ERP integration, compliance, IoT/vision, and AI product features. Strong
in Next.js App Router, Prisma data modeling at scale (45–181 models/app), SoftOne ERP, and
Microsoft-ecosystem auth/integration.

## 2. Preferred stack (CONFIRMED — see [[standard-stack]])
Next.js 16 (App Router, server components) · React 19 · TypeScript · Tailwind 4 +
shadcn/Radix · Prisma 7 · Zod 4. **DB:** κάθε ΝΕΟ έργο **PostgreSQL (+pgvector) μέσω PgBouncer**
(απόφαση ιδιοκτήτη 2026-12-11· τα υπάρχοντα έργα σε MySQL 8 κρατούν τη βάση τους, [[postgres-exceptions]]). **Auth:** Microsoft Entra
/ Azure AD (Auth.js) dominant; `better-auth` in newer SaaS; custom JWT/OTP in DGEspa.
**Deploy:** Docker + Coolify · Cloudflare · Tailscale · Bunny CDN · Mailgun.

## 3. Architectural patterns (CONFIRMED)
- Server-component data fetching; route handlers + server actions.
- Multi-tenant SaaS with large Prisma schemas; PgBouncer pooling + `DIRECT_URL` migrations.
- Integration-heavy: SoftOne ERP sync, Microsoft Graph, AADE (myDATA/DCL), payments
  (Viva/Klarna), couriers (ELTA/ACS/DHL), feeds, Milesight IoT/vision webhooks.
- Semantic/analytics layer (Cube.dev) in BI (dgsmartbi); job queues (pg-boss) in DG-Complete.
- Fluid rem-based typography system ([[fluid-typography]], reference in propertymanagement).

## 4. Product portfolio (CONFIRMED domains)
| Product / repo | Domain |
|---|---|
| DGproject (A-Sisyphus/fluent-pm) | PMS: projects/tasks/tickets/portal + **agent MCP** |
| dgsmartbi | multi-tenant BI over SoftOne (Cube.dev, Power BI) |
| DG-Complete | web-automation SaaS (Playwright workers, billed per run) — fork of dgsmartbi |
| DGEspa (repo postgres-boilerplate) | ESPA/accounting ERP, invoice OCR + SoftOne sync |
| electornet-ai (euronics-redesign) | Euronics e-shop + "Ermis" AI advisor (pgvector RAG) |
| b2beuronics | Euronics member stock-availability sync engine |
| kollerisFrontEnd | Kolleris e-shop + CMS (via HDCtool PIM/ERP gateway) |
| dg-gdpr | "GDPR OS" compliance platform |
| dgsmart | DGSMART marketing/lead-capture site |
| iotSaas (DGSmart Hub) | Milesight LoRaWAN IoT SaaS |
| peoplecounting (Tsakiris) | retail footfall (Milesight cameras) |
| dgparking (Mega Parking) | LPR parking + SoftOne billing + AADE DCL |

## 5. Integration patterns (CONFIRMED)
- **SoftOne:** win1253 decode, daily `clientID` cache, re-auth on -100/-101. Two-step
  login→authenticate is standard (b2beuronics); **drift** in dgwoocommSoftOne (one-step +
  custom `/JS/`) — [[softone-auth-patterns]].
- **Webhooks:** best-practice raw-body HMAC + timing-safe + replay guard exists
  (dgwoocommSoftOne Woo webhook), but **Milesight webhooks fail open** in 3 repos —
  [[milesight-webhook-pattern]].
- **AI:** provider-switchable OpenRouter/Claude API, daily budget guard + usage ledger,
  pgvector + BM25 retrieve-then-rewrite (euronics-redesign).

## 6. Strengths (CONFIRMED) · Recurring problems (CONFIRMED)
**Strengths:** consistent modern stack; deep SoftOne + Microsoft + Greek-compliance (AADE)
know-how; real AI productization with cost guards; large well-modeled schemas; strong test
suite where it exists (euronics-redesign ~218 tests).
**Recurring problems:** committed `.env` secrets (11 repos — now untracked, keys need
rotation); webhooks failing open (Milesight ×3); public routes without auth/rate-limit;
thin/no tests & no CI in several products; code duplicated across repos (SoftOne client,
Milesight webhook, fluid-type, courier clients).

## 7. Opportunities (ASSUMPTION / recommendation)
- **Reuse:** extract shared libs → `registry/components/`: SoftOne client (canonical
  two-step + win1253), hardened Milesight webhook verifier, fluid-type module, courier
  clients, AI provider/ledger/RAG kit, `lib/rbac`/`lib/vat-check`/`lib/bunny` (from DGEspa).
- **Standardize:** one auth approach per product class; a CI+test baseline template; a
  secrets policy (gitignored `.env`, `.env.example` only).
- **Automate:** the office workflows (new-project, bug-fix, support, audit) + office-*
  commands; DGproject MCP for agent task flow.

## Open items for the human
D3 security findings (`reports/security-findings.md`), D4 SoftOne auth drift. Profile covers
15/157 repos; the other 142 are metadata-only until `office-sync` extends analysis.
