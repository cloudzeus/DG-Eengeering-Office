# Project Registry

Products/projects identified from deep analysis (15 repos @ 2026-12-10). The other 142
repos are metadata-only in `registry/repositories/` until `/office-sync` extends analysis.

| Project (repo) | Domain | Stack / DB | Key integrations | SHA |
|---|---|---|---|---|
| DGproject (A-Sisyphus/fluent-pm) | PMS (projects/tasks/tickets/portal) + agent MCP | Next 16, Prisma/MySQL (~61) | Azure AD, MS Graph, SoftOne | 211b0ec |
| dgsmartbi | multi-tenant BI over SoftOne | Next 16, Prisma/Postgres, Cube.dev | SoftOne, Power BI, OpenRouter | daf046f |
| DG-Complete | web-automation SaaS (Playwright, per-run billing) | Next 16, Prisma/Postgres (63), pg-boss, Hono | SoftOne, Entra, OpenRouter, Bunny | 7e4d39b |
| DGEspa (repo postgres-boilerplate) | ESPA/accounting ERP, invoice OCR | Next 16, Prisma/Postgres (98) | SoftOne, Gemini/OpenRouter vision, Entra | 0b954e4 |
| electornet-ai (euronics-redesign) | Euronics e-shop + "Ermis" AI advisor | Next 16, Prisma/Postgres+pgvector (181) | SoftOne, couriers, Viva/Klarna, OpenRouter/Claude | b3b27cd |
| b2beuronics | Euronics member stock-availability sync | Next 16, Prisma/Postgres | SoftOne (2-step), WooCommerce, feeds | 7d9e84f |
| kollerisFrontEnd | Kolleris e-shop + CMS | Next 16, Prisma/Postgres (45), next-intl | HDCtool (PIM/ERP), ACS, DHL, Viva | ef80191 |
| dg-gdpr | "GDPR OS" compliance platform | Next 16, Prisma/MySQL (~45) | DeepSeek/Gemini, Mailgun, Bunny | 8b05c98 |
| dgsmart | DGSMART marketing/lead site | Next 16, Prisma/MySQL | MS Graph sendMail | 4be5f63 |
| iotSaas (DGSmart Hub) | Milesight LoRaWAN IoT SaaS | Next 16, Prisma/MySQL | Milesight webhook+API, Viva, SoftOne | 432e711 |
| peoplecounting (Tsakiris) | retail footfall analytics | Next 16, Prisma/MySQL | Milesight cameras (webhook) | 0b0abfb |
| dgparking (Mega Parking) | LPR parking + billing | Next 16, Prisma/MySQL (~58) | Milesight LPR, SoftOne, AADE DCL | 568d601 |
| dgwoocommSoftOne | SoftOne ↔ WooCommerce sync | Next/TS | SoftOne (1-step drift), WooCommerce | be23a93 |
| propertymanagement (Orithon) | property/building mgmt (koinochrista) | Next 16, Prisma 7/Postgres (~110) | SoftOne, AADE, Viva, Daily, Mailgun | 088d59d |
| boilerplatecms | legacy CMS (non-standard) | Payload CMS, MongoDB | — | 8ec04fb |

Scope/customer mapping (e.g. kolleris, euronics, Mega Parking, Tsakiris, WWA) lives per-repo
in `registry/repositories/index.json`.
