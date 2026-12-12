# Microsoft 365 Integration — Specification (Phase 8)

Both collaborating companies share **one Microsoft 365 tenant**. The office's goal is to
**learn from authorized** engineering communication, documents, meetings, decisions and
customer requirements — **not** to ingest everything. Shared tenant ≠ blanket authorization.

> Status: **specification only** (no ingestion wired yet). Requires the user's selection of
> authorized mailboxes/sites/folders + Entra app permissions before anything runs.

## Reuse (don't rebuild)
- The office **reuses DGproject's existing Microsoft Graph integration** where practical
  (DGproject already does Azure AD auth + Graph; `electornet-ai`/euronics also uses Graph
  sendMail via client credentials). Confirm its scopes before extending.
- For ad-hoc reads during a task, the session's M365 connector tools (Outlook/Teams/
  SharePoint/Calendar) may be used **within authorized scope**.

## Surfaces & intended use (read-first, selective)
| Surface | Use | Default |
|---|---|---|
| Outlook | learn decisions/requirements from **authorized mailboxes/threads** | read, selective |
| Teams | capture decisions from **authorized channels** | read, selective |
| SharePoint / OneDrive | technical docs from **authorized libraries/folders** | read, keep originals in M365 |
| Calendar | meeting context | read |
| Entra ID | identity/scopes | read config only |

## Selective-ingestion rules (bind the knowledge-engineer + integration-engineer)
1. **Allowlist only:** ingest solely from mailboxes/sites/folders/channels the user names.
   No tenant-wide crawl. No partner-company commercial mail (sales/admin/accounting).
2. **Keep originals in M365.** Store only **validated extracted knowledge + source refs**
   in `memory/` (with scope + sensitivity). Never copy whole mailboxes/drives into memory.
3. **Confidentiality scopes** (`.claude/rules/security.md`): tag every record; customer
   content → `memory/customers/<id>` (git-ignored). Never cross scopes.
4. **No secrets/PII** into memory. Redact; store "document exists at <link>", not its secrets.
5. **Human approval** before sending any mail/message, modifying any document, or changing
   tenant/Entra config. Read is default; write is gated.

## Entra app (to be provisioned by the user — least privilege)
Delegated/application permissions scoped to the allowlisted resources only (e.g.
`Mail.Read`, `Files.Read.All` constrained by sites, `Chat.Read`/`ChannelMessage.Read`,
`Calendars.Read`). No write scopes until a specific authorized need + approval.

## Open items (need the user)
- Provide the **allowlist** (which mailboxes/sites/folders/channels).
- Confirm/extend **DGproject's Graph scopes** vs a dedicated office Entra app.
- Decide ingestion cadence (on-demand vs scheduled) — default on-demand, cost-aware.
