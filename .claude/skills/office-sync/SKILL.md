---
name: office-sync
description: Use when the user types /office-sync or asks to refresh the portfolio/registry or analyze more repos. Re-pulls GitHub metadata and deep-analyzes additional repos in controlled batches, incrementally and resumably.
---

# /office-sync

Keep the registry current; extend deep analysis beyond the strategic 15.

## Steps
1. Refresh metadata: `gh repo list cloudzeus … > registry/repositories/portfolio-raw.json`
   then `node scripts/discovery/build-registry.mjs` (preserves existing analysis).
2. Pick targets (next tier / repos whose HEAD moved). Confirm batch size with the user if
   large (cost — `.claude/rules/cost.md`).
3. Deep-analyze via the `repository-analysis` skill (≤3–4 subagents, read-only, SHAs pinned);
   `node scripts/discovery/fold-analysis.mjs` → rebuild.
4. Extract new knowledge (`corporate-memory-update`); append security/reuse findings.

## Guardrails
Incremental + deduped — never re-analyze a repo whose SHA is unchanged. Read-only clones.
No secrets into registry.

## Output
Repos added/updated (SHAs) · new findings · registry counts · remaining pending.
