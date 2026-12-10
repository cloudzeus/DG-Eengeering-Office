---
name: office-init
description: Use when the user types /office-init or asks to install/bootstrap the DG Engineering Office into a project. Non-destructively makes approved agents, skills and memory retrieval available, backing up any existing Claude Code config first.
---

# /office-init

Make the office available in the current project — **non-destructively**.

## Steps
1. **Detect** existing `.claude/` (project) and `~/.claude/` (user) config. If present,
   **back them up** (`documentation/INSTALL.md` has the installer; `scripts/` holds it).
2. **Propose a merge**, don't overwrite: link/copy the office `.claude/agents` + selected
   `.claude/skills`; add a memory-retrieval pointer; never clobber the user's CLAUDE.md or settings.
3. Confirm the memory path + DGproject MCP reachability.
4. Report what was added vs backed up; nothing applied without the user seeing the diff.

## Guardrails
Never overwrite existing user/project config. Sensitive memory/customer data/clones stay
out of any shared/committed location. See `.claude/rules/security.md`.

## Output
Added · backed-up · skipped (with reason) · how to verify.
