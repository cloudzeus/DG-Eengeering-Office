# Technology Registry

Technologies in use across the analyzed portfolio (15 repos @ 2026-12-10), with where each
is seen. Source of truth per repo: `registry/repositories/index.json`.

## Core stack (ubiquitous)
| Tech | Notes |
|---|---|
| Next.js 16 (App Router) | all active products; server components |
| React 19 | all |
| TypeScript | all active |
| Tailwind CSS 4 + shadcn/Radix | all active UI (DGEspa on Tailwind 3.4) |
| Prisma (6–7) | all; 45–181 models/app |
| Zod 4 | validation |

## Databases
| DB | Where |
|---|---|
| MySQL 8 | DGproject, dg-gdpr, dgsmart, iotSaas, peoplecounting, dgparking |
| PostgreSQL (+PgBouncer) | dgsmartbi, DG-Complete, DGEspa, kollerisFrontEnd, b2beuronics, propertymanagement |
| PostgreSQL + **pgvector** | electornet-ai (RAG) |
| MongoDB | boilerplatecms (legacy) |

## Auth
Microsoft Entra / Azure AD (Auth.js) — dominant · better-auth — dgsmartbi, DG-Complete ·
custom JWT/OTP — DGEspa · next-auth v5 beta — several.

## Integrations
SoftOne ERP (win1253, session cache) · Microsoft Graph · AADE (myDATA/DCL) · WooCommerce ·
Payments: Viva, Klarna · Couriers: ELTA, ACS, DHL, Geniki · Milesight (LoRaWAN + cameras/LPR
via webhook+API) · Feeds (XML/Excel/CSV/JSON).

## AI
Providers: OpenRouter, **Claude API (Anthropic SDK)**, DeepSeek, Gemini · RAG: pgvector +
BM25 (euronics) · Vision/OCR, local ONNX, voice (ElevenLabs/OpenRouter) · budget guard +
usage ledger pattern.

## Data / infra / ops
Cube.dev (BI semantic layer) · Recharts · pg-boss (jobs) · Playwright (automation) · Hono ·
Docker + Coolify · Cloudflare · Tailscale · Bunny CDN · Mailgun · GitHub Actions · Vitest.

## Cross-project reuse candidates
See `registry/components/reusable-components.json` (SoftOne client, Milesight webhook
verifier, fluid-type, AI provider kit, DGEspa libs, Woo client, courier clients).
