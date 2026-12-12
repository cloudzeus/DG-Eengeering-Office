---
name: office-daily-report
description: Use when the user types /office-daily-report or asks for a daily engineering summary. Compiles recent activity, open tasks/blockers, decisions, risks and next actions from state, memory and DGproject into a concise report.
---

# /office-daily-report

## Steps
1. Gather (read-only, cheap): recent `state/audit.log.jsonl` + `work_state`; `state/roadmap.md`
   open decisions; open tasks/blockers via `dgproject-integration`; new findings in `reports/`;
   recent `memory/experience/` + `memory/decisions/` entries.
2. Synthesize into a short report; highlight what needs the human.
3. Write to `reports/daily/<date>.md`.

## Guardrails
No secrets/customer data in a shareable report. Facts only — link sources. Read-only.

## Output
`reports/daily/<date>.md`: done today · open tasks/blockers · decisions · risks/findings ·
needs-human · next actions. One screen.

## Optional
If the user wants it recurring, offer to set it up with the `schedule`/`loop` skill — don't
assume; confirm first (cost-aware).
