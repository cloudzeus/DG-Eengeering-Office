---
name: corporate-memory-update
description: Use at the end of a task/session to propose and write durable corporate knowledge — decisions, verified outcomes, reusable patterns, incidents, lessons — selectively and in the standard format. Triggers when something worth retaining was learned. Never saves everything.
---

# Corporate Memory Update

Record signal, not transcript. Only durable, sourced, relevant knowledge enters memory.

## What to record (be selective)
- A **decision** (→ `memory/decisions/` ADR) · a **verified outcome** or confirmed
  root-cause→fix (→ `memory/experience/`) · a **reusable pattern/component**
  (→ note in `registry/components/`) · a **new standard** (→ `memory/engineering|corporate/`)
  · updated **project status** (→ `memory/projects/`).
- Do NOT record: routine tool output, unverified guesses as facts, secrets/PII, or anything
  only relevant to this one conversation.

## Procedure
1. **Dedup:** search existing records (corporate-memory-retrieval) — update an existing
   record rather than adding a duplicate.
2. **Write** in the standard format (`memory/README.md`): one fact/file, full frontmatter
   (id, category, scope_*, source_ref, source_sha, created, verified, confidence,
   `validation`, sensitivity, valid, supersedes, related). Link related with `[[id]]`.
3. **Validation ladder:** default new items to `confirmed` only with a path+SHA, else
   `assumption`/`proposed`. Mark **`verified` only** after passing tests / reliable source /
   explicit human confirmation.
4. **Contradictions:** if it conflicts with an existing record, don't overwrite silently —
   set the superseded one `valid: false` + `supersedes`, and flag if unsure.
5. **Audit:** append a line to `state/audit.log.jsonl` (ts, agent, action, scope, refs).

## Output
What was stored / merged / rejected (with reasons) + ids/paths + anything needing human
verification. Keep secrets out entirely.
