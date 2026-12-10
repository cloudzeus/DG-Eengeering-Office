# Continuous-Learning Hooks (Phase 6)

Native Claude Code hooks. **Safe, idempotent, opt-in** — they never block a session, write
nothing on start, and guard every missing file. They do NOT replace or conflict with your
existing global hooks (ponytail, claude-mem); the office only wires a hook in its **own
project** `settings.json`, and installs into other projects via `office-init` (non-destructive).

## Hooks
| Event | Script | Does | Safe? |
|---|---|---|---|
| SessionStart | `session-start-context.sh` | prints a short read-only brief: repo, next action, registry coverage, open findings; reminds to retrieve memory selectively | read-only, always exit 0 |
| Stop / SessionEnd (opt-in) | `session-end-summary.sh` | reminds to run `office-learn` and notes uncommitted work | read-only, always exit 0 |

## Lifecycle intent (how the office learns)
- **Start:** identify repo → point to relevant project context, standards, prior decisions,
  known risks (retrieval is selective, via the `corporate-memory-retrieval` skill — the hook
  only *points*, it does not bulk-load).
- **During:** agents capture significant decisions / reusable components / findings /
  contradictions as they go (via `corporate-memory-update`), with source refs.
- **End:** `office-learn` extracts verified knowledge (tasks, PRs, incidents, decisions);
  records outcomes + failed approaches; updates project + corporate memory. Only `verified`
  after tests / reliable source / human confirmation.

## Rules
- Selective, not exhaustive — don't save every conversation/tool output.
- No secrets/PII captured. No large context injected at start.
- Idempotent + version-compatible; failure of a hook must never fail the session.

## Install into another project (office-init)
`office-init` copies these scripts to the target `.claude/hooks/` and MERGES the hook
entries into the target `settings.json` **only if absent** — existing hooks are preserved
and backed up first.
