# Installing the DG Engineering Office into a project

The office is designed to be **installed into your other projects** non-destructively. The
installer only **adds** files and **backs up** anything it would touch; it never overwrites
your existing agents/skills/CLAUDE.md/settings, and it never force-merges JSON.

## What gets installed
- `.claude/agents/*` — the 24 specialist agents
- `.claude/skills/office-*` + the 6 office-native skills (memory, reuse, discovery, dgproject, new-project)
- `.claude/hooks/*` — the safe SessionStart context brief (+ opt-in wrap-up)

NOT installed automatically (you decide): the SessionStart hook wiring in `settings.json`
(the installer prints a snippet to paste), and corporate `memory/` (stays central in the
office; projects reach it via retrieval, not a copy).

## Usage
```bash
# from the office repo
scripts/install-office.sh /path/to/target-project
```
The installer will:
1. Back up the target's existing `.claude/` to `.claude.backup-<timestamp>/`.
2. Copy agents, office skills and hooks **only where the same filename does not already
   exist** (existing files are kept + reported, never overwritten).
3. Print a `settings.json` hook snippet for you to paste (it does not edit your settings).
4. Report added / skipped / backed-up.

## Safety (Phase 11 & 14)
- Non-destructive: additive copy + backup; no overwrite of your files.
- No secrets, customer memory, clones or runtime state are copied (they're git-ignored and
  stay central).
- Nothing is pushed or published. The office repo is **local-only** until you decide otherwise.

## Uninstall
Delete the copied files from the target `.claude/` and restore the `.claude.backup-*` if needed.
