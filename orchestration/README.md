# Orchestration — Patterns & Limits (Phase 4)

The **chief-engineering-orchestrator** selects an execution pattern per task and runs the
workflows in `workflows/`. All orchestration is **bounded** — no infinite agent loops.

## Execution patterns
| Pattern | When |
|---|---|
| Single specialist | one clear task in one domain |
| Parallel fan-out | independent subtasks (e.g. multi-dimension audit, multi-repo analysis) |
| Sequential pipeline | each step needs the previous output (design → build → test) |
| Supervisor → specialist | supervisor decomposes + delegates + validates |
| Producer → independent reviewer | critical deliverables: reviewer ≠ author |

## Hard limits (enforced every workflow)
- **Concurrency:** ≤ 3–4 subagents at once (`.claude/rules/cost.md`).
- **Retries:** ≤ 2 per failed step, then escalate.
- **Iterations:** every loop has a max; no producer↔reviewer ping-pong beyond 2 rounds —
  then a human decides.
- **Stop conditions:** acceptance criteria met · blocker needing human · budget exceeded.
- **Model tiering:** cheap for classify/extract, mid for build/review, strong for
  architecture/hard-debug/security.

## Cross-cutting
- **Human-approval gates** (`.claude/rules/security.md`): production change, deploy, PR
  merge, external send, ERP/financial write, paid service, repo history rewrite.
- **Error recovery & resumption:** checkpoint to `state/execution-state.json`; on failure,
  record the blocker and resume from the last good step — never redo completed work.
- **Progress reporting:** each workflow emits a short status (step · status · evidence).
- **Independent verification** for critical deliverables.

## Workflows
`new-project` · `feature-development` · `bug-resolution` · `technical-support` ·
`solution-design` · `research` · `project-audit` · `knowledge-learning`.
Each file lists: trigger · steps (agent · pattern · gate) · limits · outputs · resume point.
