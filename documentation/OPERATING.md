# Daily Operating Guide

How to use the office day to day. Everything runs on native Claude Code + Claude Max; no
paid services.

## The commands (type `/office-…`)
| Command | Use it to |
|---|---|
| `/office-status` | see build/registry/memory status + what needs you |
| `/office-sync` | refresh the repo registry / analyze more repos |
| `/office-develop` | build a feature or start a new project |
| `/office-support` | work a bug/incident/ticket |
| `/office-design` | design a full solution + BOM |
| `/office-research` | evaluate a technology / compare options |
| `/office-audit` | audit a repo (architecture/security/DB/tests/docs/deploy) |
| `/office-review` | independent code review of a diff/PR/branch |
| `/office-learn` | capture durable lessons into memory |
| `/office-memory` | query/add/verify corporate knowledge |
| `/office-project` | a project's context/status (via DGproject) |
| `/office-customer` | an authorized customer's technical context |
| `/office-find-component` | check if something reusable already exists |
| `/office-daily-report` | a daily engineering summary |
| `/office-init` | install the office into another project |

## A typical flow
1. Start in a project → the SessionStart hook prints a tiny context brief.
2. Run the fitting `/office-…` command. The **chief-engineering-orchestrator** decomposes
   the work, activates only the specialists needed, and runs a bounded workflow.
3. Critical deliverables get an **independent review** (reviewer ≠ author).
4. At the end, `/office-learn` records verified knowledge.

## What always needs you (approval gates)
Production changes, deploys, PR merges, external emails/messages, SoftOne/ERP writes, paid
services, and any git history rewrite/force-push. The office proposes; you approve.

## Cost habits (Claude Max)
Cheap models for triage/extraction, strong models for architecture/hard-debug/security.
Reuse registry/memory instead of re-analyzing. Deep repo analysis runs in small batches.
