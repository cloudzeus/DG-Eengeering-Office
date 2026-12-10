---
name: office-review
description: Use when the user types /office-review or asks for a code review of a diff/PR/branch. Runs an independent review (reviewer ≠ author) for correctness, security, reuse and house-standard compliance.
---

# /office-review

## Steps
1. Identify the target (diff / PR / branch / path).
2. **Independent review** — dispatch a reviewer agent that did NOT write the code
   (qa-testing-engineer for correctness/tests; cybersecurity-engineer for security-sensitive
   changes). For a quick pass, the built-in `/code-review` or `code-review-and-quality` skill
   may be used.
3. Check: correctness + edge cases · security (auth, secrets, webhooks fail-closed, input
   validation) · house standards (server components, fluid type, no committed secrets) ·
   reuse (did it reinvent a `registry/components/` item?).
4. Report findings ranked by severity with concrete failure scenarios.

## Guardrails
Reviewer independent of author. Don't weaken code to pass. Don't auto-merge.

## Output
Verdict · findings (severity · file:line · failure scenario · fix) · standards/reuse notes.
