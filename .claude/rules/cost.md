# Cost & Resource Rules (Phase 13)

Solo engineer on Claude Max. Native Claude Code only. No unsupported third-party use of
subscription credentials. No assumption of unlimited usage.

## Model tiering (default picks)

| Work | Model tier | Notes |
|------|-----------|-------|
| Classification, extraction, metadata triage, dedup | **cheap** (Haiku) | high volume, low stakes |
| Routine implementation, docs, tests, review passes | **mid** (Sonnet) | default working tier |
| Architecture, complex implementation, critical debugging, security | **strong** (Opus) | reserve for hard, high-stakes work |

Agent definitions set a default `model`; the orchestrator may downgrade for simple tasks.

## Concurrency & fan-out

- Deep per-repo analysis runs in **controlled batches** (default 3–4 concurrent
  subagents), never the whole portfolio at once.
- Every workflow declares: max iterations, max retries, concurrency cap, stop condition.
- No redundant agent calls. Prefer reading an existing registry/memory record over
  re-analyzing. Resume from `state/execution-state.json`; never re-do completed work.

## No new infrastructure by default

- Do **not** install LangGraph, OpenHands, Hindsight, Cognee, Zep or similar unless a
  concrete requirement cannot be met natively **and** I approve.
- Extension points for these are stubbed in `memory/` (modular interface) and
  `integrations/` — disabled until approved.
- Any paid API/service is **disabled by default** until I approve its expected cost.
