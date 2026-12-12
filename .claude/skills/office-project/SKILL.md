---
name: office-project
description: Use when the user types /office-project or asks for a project's context/status. Pulls authoritative project/task data from DGproject + project memory into a concise brief, and keeps memory in sync.
---

# /office-project

## Steps
0. **Resolve from where you are:** `node scripts/synchronization/link-project.mjs whereami`
   maps the current folder → repo → PMS project (`office-link-project`). If unlinked (old
   project), link it manually first.
1. Resolve the project. Read authoritative data via `dgproject-integration`
   (`get_project_context`, `list_tasks`, `get_task_feed`).
2. Merge with `memory/projects/<project>.md` (summaries + decisions + known problems) and the
   repo's registry entry. **DGproject wins** on live status; flag any drift.
3. Refresh `memory/projects/<project>.md` if it's stale (summaries + refs, not copies).

## Guardrails
Don't duplicate DGproject. Respect customer scope. Approval gates for task writes/resolutions.

## Output
Project brief: name · status · open tasks (id·state·owner·blocker) · recent decisions ·
architecture pointer · deployment · risks. Link DGproject items by id.
