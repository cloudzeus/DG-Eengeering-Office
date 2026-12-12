---
name: office-status
description: Use when the user types /office-status or asks how the office/build is doing. Reports build progress, registry coverage, memory size and open decisions from state/ — read-only, cheap.
---

# /office-status

Read-only snapshot. Cheap model.

## Steps
1. Read `state/execution-state.json` + `state/roadmap.md` → phase progress.
2. Read `registry/repositories/index.json` → total vs analyzed; tier counts.
3. Count `memory/**/*.md` records; list open decisions (`state/roadmap.md` decision log).
4. Surface anything needing the human (security findings, SoftOne drift, approvals).

## Output
Phases done/in-progress/todo · repos analyzed (N/157) · memory records (N) · open
decisions · next action (from `execution-state.json`). One screen, no dump.
