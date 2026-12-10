---
name: office-find-component
description: Use when the user types /office-find-component or asks whether a lib/component/integration/pattern already exists in the portfolio. Front-end over code-reuse-discovery — find it and say reuse vs extract vs build.
---

# /office-find-component

## Steps
1. Run `code-reuse-discovery`: check `registry/components/reusable-components.json`, then
   per-repo `reusable_components` in `registry/repositories/index.json`, then
   `memory/engineering/*`, then (if needed) `gh search code '…' user:cloudzeus`.
2. Assess fit against the house stack + current need.
3. Recommend: **reuse** (repo@sha:path), **extract** (promote to a shared lib →
   `registry/components/`), or **build** (nothing suitable).

## Guardrails
Reused code keeps its validation/error handling. Don't recommend copying a component with a
known defect (e.g. fail-open Milesight webhook, Woo secret-leak) without fixing it first.

## Output
What exists (repo@sha:path) · fit · reuse/extract/build recommendation.
