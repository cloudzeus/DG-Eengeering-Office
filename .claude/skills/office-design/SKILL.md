---
name: office-design
description: Use when the user types /office-design or asks for a solution/architecture design. Runs the Solution Design workflow across software, infrastructure, hardware and integrations, producing a costed design + BOM.
---

# /office-design

## Steps
1. Load context + reuse (`corporate-memory-retrieval`, `code-reuse-discovery`).
2. Orchestrate (chief-engineering-orchestrator) the **Solution Design workflow**:
   requirements → software architecture (principal-software-architect) → infrastructure
   (infrastructure-design-engineer) → hardware/edge (iot-robotics / computer-vision) →
   integrations (integration / softone) → security review (cybersecurity-engineer) →
   **solution-design-engineer** reconciles into one design + technical **BOM** + risk assessment.
3. Fill MISSING facts via `office-research`; never guess specs/prices.

## Guardrails
Human approval for any spend/purchase/paid service. Mark unknowns MISSING, not guessed.
Reuse proven patterns before designing new.

## Output
Solution (software+infra+hardware+integrations) · BOM (item·qty·purpose·cost/MISSING) ·
risks · phasing · total cost estimate. Store as a reusable template.
