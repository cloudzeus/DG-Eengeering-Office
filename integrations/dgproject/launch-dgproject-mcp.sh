#!/usr/bin/env bash
# Robust launcher for the DGproject (A-Sisyphus) stdio MCP server.
#
# WHY THIS EXISTS: mcp/index.mjs bridges into the Next app's TypeScript via
# ts-node + tsconfig-paths/register, which resolves tsconfig.json from the PROCESS CWD.
# If an MCP client launches `node .../mcp/index.mjs` with any other cwd, tsconfig-paths
# is skipped, `@/lib/*` aliases don't resolve, the import throws, and the process dies →
# the client reports "Connection closed". (Verified 2026-12-10.)
#
# This launcher: cd's into the DGproject root (the real fix), sets TS_NODE_PROJECT as a
# belt-and-suspenders, resolves the operator email, preflights, and tees stderr to a log
# so future failures are diagnosable. stdout stays PURE for the MCP JSON-RPC stream.

set -uo pipefail
OFFICE="$(cd "$(dirname "$0")/../.." && pwd)"
LOG="$OFFICE/state/dgproject-mcp.log"
mkdir -p "$OFFICE/state"
log(){ printf '%s %s\n' "$(date +%H:%M:%S)" "$*" >>"$LOG"; printf '%s\n' "$*" >&2; }

# 1) Locate the DGproject checkout (env override, else known default).
DIR="${DGPROJECT_DIR:-/Volumes/EXTERNALSSD/dgproject/dgproject/DGproject}"
if [ ! -f "$DIR/mcp/index.mjs" ]; then
  log "[dgproject-mcp] FATAL: mcp/index.mjs not found under DGPROJECT_DIR='$DIR'. Set DGPROJECT_DIR to the checkout path."
  exit 1
fi
if [ ! -d "$DIR/node_modules/ts-node" ] || [ ! -d "$DIR/node_modules/tsconfig-paths" ]; then
  log "[dgproject-mcp] FATAL: ts-node/tsconfig-paths missing in $DIR/node_modules. Run: (cd '$DIR' && npm install)   (do NOT use --omit=dev — they are devDependencies)."
  exit 1
fi
if [ ! -d "$DIR/node_modules/.prisma/client" ]; then
  log "[dgproject-mcp] FATAL: Prisma client not generated. Run: (cd '$DIR' && npx prisma generate)."
  exit 1
fi

# 2) Resolve the operator email (human PMS Microsoft login). Never guessed here.
#    Priority: env  ->  office operator.env (gitignored)  ->  DGproject/.env (index.mjs loads it).
if [ -z "${MCP_OPERATOR_USER_EMAIL:-}" ] && [ -f "$OFFICE/integrations/dgproject/operator.env" ]; then
  # shellcheck disable=SC1091
  set -a; . "$OFFICE/integrations/dgproject/operator.env"; set +a
fi
if [ -z "${MCP_OPERATOR_USER_EMAIL:-}" ] && ! grep -q '^MCP_OPERATOR_USER_EMAIL=' "$DIR/.env" 2>/dev/null && ! grep -q '^MCP_OPERATOR_USER_ID=' "$DIR/.env" 2>/dev/null; then
  log "[dgproject-mcp] WARN: MCP_OPERATOR_USER_EMAIL not set (env / operator.env / DGproject .env). The server will start, but operator-scoped tools (create_project, assign_tasks, submit_resolution, send_task_resolution_email) will fail until you set it to the Microsoft email you log into the PMS with."
fi
export MCP_OPERATOR_USER_EMAIL="${MCP_OPERATOR_USER_EMAIL:-}"
export TS_NODE_PROJECT="$DIR/tsconfig.json"

log "[dgproject-mcp] launching from $DIR (operator=${MCP_OPERATOR_USER_EMAIL:-<from .env or unset>})"

# 3) Run from the repo root. exec so node OWNS stdin/stdout (pure JSON-RPC) and receives
#    signals directly; stderr is tee'd to the log via process substitution (set up before
#    exec, so the FIFO survives). Never background node — that detaches stdin.
cd "$DIR" || { log "[dgproject-mcp] FATAL: cannot cd into $DIR"; exit 1; }
exec node mcp/index.mjs 2> >(tee -a "$LOG" >&2)
