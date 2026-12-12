# Maintenance Guide

Keep the office accurate, lean and trustworthy over time.

## Regular
- **Registry freshness:** run `/office-sync` periodically (or after big repo changes). It
  re-pulls metadata and can analyze more of the 142 not-yet-deep-analyzed repos, incrementally.
- **Memory hygiene:** `/office-memory verify` on records whose `verified` date is old —
  facts go stale. Retire (`valid:false`) superseded ones. Keep `assumption`/`proposed`
  items from drifting into `confirmed` without evidence.
- **Audit log:** `state/audit.log.jsonl` records important actions/memory updates — review
  after autonomous runs.

## When a repo changes materially
Re-analyze it (`repository-analysis` / `/office-sync`) so its registry entry + SHA update.
The fold is idempotent; unchanged repos are skipped.

## When standards change
Update the relevant `memory/engineering/*` record (e.g. a Next.js/Prisma major bump) and
`memory/corporate/engineering-profile.md`. Agents read these, so one edit propagates.

## Adding an agent / skill / workflow
Drop a new `.claude/agents/<name>.md`, `.claude/skills/<name>/SKILL.md`, or
`workflows/<name>.md` following the existing shape (frontmatter + the required sections).
Re-run `bash tests/acceptance.sh`.

## Scripts (the plumbing)
- `scripts/discovery/build-registry.mjs` — metadata → registry (preserves analysis)
- `scripts/discovery/fold-analysis.mjs` — merge analysis reports → registry
- `scripts/validation/scan-committed-env.sh` — portfolio secret scan (names only)
- `scripts/validation/remove-committed-env.sh` — non-destructive `.env` untrack
- `scripts/install-office.sh` — non-destructive install into another project
- `tests/acceptance.sh` — the 15 acceptance checks (run after changes)

## Health check
`bash tests/acceptance.sh` should stay 15/15. `/office-status` for a quick read.

## Backups
The office is version-controlled (local). If you later push, keep it **private** (registry
lists private repo names). Customer memory + clones + secrets are git-ignored by design.
