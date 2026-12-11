---
id: standard-stack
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
related: [softone-auth-patterns, postgres-exceptions, fluid-typography]
---

# DG standard web stack (confirmed across active repos)

The current house stack, observed consistently in 2026 repos:

- **Next.js 16** (App Router, server components) · **React 19** · **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (Radix) — note DGEspa still on Tailwind 3.4
- **Prisma 7** ORM · **Zod 4** validation
- **Auth:** mixed — Azure AD / Microsoft Entra (Auth.js) is the dominant choice;
  `better-auth` in newer SaaS (dgsmartbi, DG-Complete); custom JWT/OTP in DGEspa
- **Deploy:** Docker + Coolify; Bunny CDN; Mailgun for mail

Evidence (path = repo @ sha):
- DGproject @ 211b0ec — Next 16 App Router, Prisma/MySQL, Azure AD
- dgsmart @ 4be5f63 — Next 16.1.6, React 19, Tailwind 4, shadcn, Prisma 7
- dgsmartbi @ daf046f — Next 16.3.8, React 19, Tailwind 4, Prisma 7, better-auth
- DG-Complete @ 7e4d39b — Next 16.4, React 19.3, Prisma 7, Better Auth
- DGEspa (repo `postgres-boilerplate`) @ 0b954e4 — Next 16.2, React 19.2, Prisma 7, Tailwind 3.4

**Από 2026-12-11 κάθε νέο έργο ξεκινά σε PostgreSQL μέσω PgBouncer (απόφαση ιδιοκτήτη).** Ιστορικά: database default was MySQL 8, and a growing set of multi-tenant SaaS deliberately use
**PostgreSQL** (behind PgBouncer) — see [[postgres-exceptions]]. Not a contradiction: an
intentional, documented choice for those products.
