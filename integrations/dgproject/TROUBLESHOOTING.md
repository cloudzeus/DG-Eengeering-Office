# DGproject MCP — "Connection closed" troubleshooting

## Diagnosis (verified 2026-12-10)
**Root cause: wrong working directory.** `mcp/index.mjs` bridges into the Next app's
TypeScript via `ts-node` + `tsconfig-paths/register`, which resolve `tsconfig.json` from
the **process CWD**. When an MCP client launches `node .../mcp/index.mjs` with any cwd other
than the DGproject root:

```
Couldn't find tsconfig.json. tsconfig-paths will be skipped
Error: Cannot find module '@/lib/prisma'
  at .../lib/notifications/index.ts:1:1
```

…the `@/…` path aliases don't resolve, the import throws at startup, the process exits, and
the client reports **"Connection closed."** Because `index.mjs` has **no try/catch around
startup**, the real error never reaches the client.

Proof: launched from the DGproject root → connects, `tools/list` returns 24 tools.
Launched from elsewhere → the crash above.

## Fix (applied, office-side — no change to DGproject)
`integrations/dgproject/launch-dgproject-mcp.sh`:
- `cd`s into the DGproject root (the real fix) and sets `TS_NODE_PROJECT`.
- Preflights: checks the checkout, `ts-node`/`tsconfig-paths`, and the generated Prisma
  client — fails with a clear message instead of a silent "Connection closed."
- Resolves `MCP_OPERATOR_USER_EMAIL` (env → `operator.env` → DGproject `.env`) and warns if unset.
- `exec`s node with pure stdout (JSON-RPC) and stderr tee'd to `state/dgproject-mcp.log`.

Wired in `.mcp.json` as server `dgproject` (command `bash` → the launcher).

## Remaining setup (you)
Set the operator's Microsoft email (a human PMS login). Either:
- `cp integrations/dgproject/operator.env.example integrations/dgproject/operator.env` and edit, **or**
- add `MCP_OPERATOR_USER_EMAIL="you@company.gr"` to `DGproject/.env`.
Without it the server connects but operator-scoped tools (create_project, assign_tasks,
submit_resolution, send_task_resolution_email) will fail.

## Other possible causes (if it still drops)
| Symptom in `state/dgproject-mcp.log` | Fix |
|---|---|
| `Cannot find module 'ts-node'`/`tsconfig-paths` | `(cd DGproject && npm install)` — they're devDeps; don't use `--omit=dev` |
| Prisma "did not initialize"/client missing | `(cd DGproject && npx prisma generate)` |
| DB conn/timeout | check `DATABASE_URL` in `DGproject/.env`; DB reachable? |
| Graph/Mailgun error at a tool call | only affects `send_task_resolution_email`; set `MICROSOFT_MAIL_SEND_MODE` + consent |

## Health check
```bash
printf '%s\n' \
 '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"diag","version":"0"}}}' \
 '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
 '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
 | bash integrations/dgproject/launch-dgproject-mcp.sh 2>/dev/null | grep -c '"name":"register_agent"'
```
Expect `1`. Live log: `state/dgproject-mcp.log`.
