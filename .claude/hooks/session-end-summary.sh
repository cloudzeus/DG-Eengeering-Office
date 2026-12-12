#!/usr/bin/env bash
# Stop/SessionEnd hook (opt-in) — read-only reminder to capture learnings.
# Safe + idempotent: no writes, no network, always exits 0.
ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$ROOT" 2>/dev/null || exit 0
dirty=$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')
printf '%s\n' "── DG Engineering Office — wrap-up ──"
[ "${dirty:-0}" != "0" ] && printf '%s\n' "uncommitted changes: $dirty file(s)"
printf '%s\n' "If something durable was learned (decision, verified fix, reusable component), run /office-learn."
exit 0
