---
name: office-link-project
description: Use when the user types /office-link-project or asks to connect a PMS project to a local working folder and GitHub repo, or "which PMS project is this repo / where does this project live". Maintains the office binding PMS project ↔ working folder ↔ repo.
---

# /office-link-project

Bind a DGproject (PMS) project ↔ its local working folder ↔ its GitHub repo. The office
keeps this mapping locally in `registry/projects/bindings.json` (it does **not** modify
DGproject). Tool: `scripts/synchronization/link-project.mjs`. Repo↔folder data comes from
`scripts/synchronization/scan-local-checkouts.sh` → `registry/projects/local-checkouts.tsv`.

## Resolve where you are (most common)
```bash
node scripts/synchronization/link-project.mjs whereami         # uses cwd
node scripts/synchronization/link-project.mjs whereami /path/to/checkout
```
Prints folder → repo → PMS project (or "(unlinked)" with the exact link command). If a repo
has several checkouts, they're listed.

## Link a project
1. Get PMS projects: read `registry/projects/pms-projects.json`, or live via the
   `dgproject-integration` MCP `list_projects` (authoritative, refresh if stale).
2. Identify the repo: `whereami`, or `list` to see all bindings.
3. Link:
```bash
node scripts/synchronization/link-project.mjs link <repo> \
  --pms-id <projectId> --pms-name "<name>" [--primary <folder>] [--verified]
```

## Refresh the folder↔repo map
```bash
bash scripts/synchronization/scan-local-checkouts.sh      # re-scan local checkouts
node scripts/synchronization/link-project.mjs rebuild     # merge into bindings (keeps PMS links)
```

## Use in other commands
- `office-project` / `office-develop` / `office-support`: call `whereami` first so the
  office knows the PMS project for the current folder, then pull its context via
  `dgproject-integration`. Report progress/blockers back to that PMS project.
- One repo may map to multiple local folders; `primary_folder` is the canonical one.

## Old vs new projects
- **Old/existing projects → link MANUALLY.** The office never auto-guesses a PMS↔repo link
  (PMS names are Greek business names, not repo slugs — auto-matching would mislink). Run
  `whereami` in the repo and `link` it to the right PMS project when you first work on it.
  The folder↔repo side IS auto-discovered by the scan; only the PMS↔repo side is manual.
- **New projects → linked automatically** at creation by `new-project-init` (it knows the
  PMS project id, the repo, and the folder it just scaffolded).

## Rules
Local-only mapping; never guess a PMS↔repo link — confirm with the user or clear evidence
before `--verified`. No secrets stored.
