---
name: office-research
description: Use when the user types /office-research or asks to evaluate a technology, compare alternatives, or check compatibility. Runs the Research workflow and stores validated findings in research memory.
---

# /office-research

## Steps
1. Load prior findings (`corporate-memory-retrieval` → `memory/research/`) — avoid redoing.
2. Dispatch the **technology-research-engineer** (Research workflow): define objective →
   gather authoritative sources → compare alternatives → assess house-stack compatibility.
3. Verify current facts (prices/limits/versions) live — never from memory; `claude-api`
   skill for Claude/LLM questions.
4. Store the validated conclusion in `memory/research/` (sourced + dated) via `corporate-memory-update`.

## Guardrails
Every claim sourced + dated. A recommendation implying new cost/subscription → flag for the
user's approval (no paid service by default, `.claude/rules/cost.md`).

## Output
Question · options compared · recommendation + why · sources (URL+date) · cost/limits · confidence.
