# Security Findings — Portfolio Discovery (batch 1–2)

Pre-existing issues found during read-only analysis of your own repositories. **No secret
values were recorded** — only their location and exposure. Nothing was modified. Severity
is my estimate; verify before acting. Dates/SHAs are the analyzed commits (2026-12-10).

| # | Repo | Severity | Finding | Evidence |
|---|------|----------|---------|----------|
| 1 | boilerplatecms | **HIGH** | `.env` with secret keys is **committed to git** (legacy repo, last active May 2024) | report `boilerplatecms.json` @ 8ec04fb |
| 2 | dgwoocommSoftOne | **HIGH** | Webhook receiver has leftover TEMP diagnostic code that **leaks the secret's length and tail** in the HTTP response | report `dgwoocommSoftOne.json` @ be23a93 |
| 3 | dgsmart | **MEDIUM** | 4 public API routes (contact, quote, newsletter, send-mail) have **no auth or rate limiting**; user input goes into HTML emails **unescaped** (injection) | report `dgsmart.json` @ 4be5f63 |
| 4 | DGproject | **MEDIUM** | MCP server is **stdio with no authentication** — safe locally, but must not be exposed on a network without authn/authz | report `DGproject.json` @ 211b0ec |
| 5 | DG-Complete | **LOW** | `.env.example` discloses an internal **Tailscale IP** (`100.70.50.43:6432`) and DB user `dgcomplete_app` | report `DG-Complete.json` @ 7e4d39b |
| 6 | iotSaas | **MEDIUM** | Milesight webhook signature failure is **only logged, not rejected** (forged uplinks processed); device `appKey` stored **unencrypted** | report `iotSaas.json` @ 432e711 |
| 7 | peoplecounting | **MEDIUM** | `prisma/seed.ts` hardcodes a default admin password; people-count API **falls back to `"demo-key-change-in-production"`** if `API_KEY` unset; webhook verifies signature **only when the header is present** | report `peoplecounting.json` @ 0b0abfb |
| 8 | dgparking | **MEDIUM** | Milesight LPR webhook auth is **optional** (uplink spoofing risk) | report `dgparking.json` @ 568d601 |

## ⚠ Recurring pattern (root cause worth a shared fix)

**Milesight webhook ingestion with optional/weak signature verification** appears in
**iotSaas, peoplecounting, and dgparking** (#6, #7, #8). Same root cause: signature is
checked only if present / failures are logged not rejected. A single hardened,
fail-closed Milesight-webhook verifier (shared util) would fix all three and any future
Milesight integration. Recorded as experiential memory `milesight-webhook-pattern`.

## ✅ Remediation applied 2026-12-10 (committed `.env` removal)

Portfolio-wide scan (`scripts/validation/scan-committed-env.sh`, names only — no secret
values read) found a committed env file in **11 repos**. All were untracked
non-destructively (`git rm --cached` + `.gitignore`, `.env.example` kept, pushed to the
default branch — **no history rewrite, no force-push**, so running deployments are
unaffected). Repos: boilerplatecms, strapihotel, CRMTEMPLATE, callCenterApplication,
espaboilerPlate, nextjs-zegocloud-uikits (`.env.local`), VAT2INFO, singleConnector,
newConnectorKolleris, shopium (`.env.development`), backend.breezerentals.gr.
All verified clean at HEAD. Script: `scripts/validation/remove-committed-env.sh`.

> **STILL REQUIRED BY YOU — the keys remain compromised:**
> 1. **Rotate** every secret that was in those files (removal from the tip does NOT
>    un-leak a value already in history / already pushed). boilerplatecms was **public**.
> 2. Optional **history purge** (`git filter-repo` + force-push) to scrub the values from
>    old commits — this IS destructive (rewrites SHAs, needs force-push). Say the word and
>    I'll do it per repo, but rotate first regardless.

## Batch 3 findings (2026-12-10, +9 repos scanned)
| # | Repo | Severity | Finding |
|---|------|----------|---------|
| 9 | hdckolleris | **HIGH** | Two committed docs (`POST_DEPLOYMENT_CHECKLIST.md`, `TROUBLESHOOTING_502.md`) contain a production-looking `DATABASE_URL` with root user + password (`5.189.130.31:3333/milhdc`) → rotate the DB password |
| 10 | dgfiles (FileShareX) | **HIGH** | Seed super-admin **email + plaintext password** in `README.md` + `prisma/seed.ts`; share-cookie secret has a hardcoded fallback → rotate + require env secret |
| 11 | jordan (DGEspa) | **LOW** | `SOFTONE_SESSION_ID` read from env (ensure not logged/committed) |

Empty repos (no code): `filesStamos`, `epicGellato` — nothing to analyze/ingest.

## Recommended actions (for your decision — not auto-applied)

1. **#1** — rotate the exposed keys, then purge `.env` from history (`git filter-repo`) and
   add it to `.gitignore`. Rotation first: history purge alone doesn't un-leak a pushed key.
2. **#2** — remove the diagnostic branch; never echo any part of a secret. Rotate the
   webhook delivery secret if the endpoint was reachable publicly.
3. **#3** — add auth/rate-limit to the public routes; HTML-escape all user input in emails.
4. **#4** — keep the MCP local (stdio) or front it with authn before any remote exposure.
5. **#5** — replace concrete host/user in `.env.example` with placeholders.

> These feed the per-repo `risks`/`tech_debt` in the registry and a future
> `office-audit` run. The Cybersecurity Engineer agent (Phase 3) owns remediation review.
