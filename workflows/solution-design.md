# Workflow: Solution Design

**Trigger:** `office-design`. **Pattern:** parallel sub-designs → reconcile.

| # | Step | Agent | Pattern | Gate |
|---|------|-------|---------|------|
| 1 | Requirements analysis | solution-design-engineer | single | — |
| 2 | Software architecture | principal-software-architect | parallel (≤4) | — |
| 3 | Infrastructure architecture | infrastructure-design-engineer | parallel | no host/IP leak |
| 4 | Hardware selection | iot-robotics / computer-vision | parallel | — |
| 5 | Integration design | integration / softone | parallel | — |
| 6 | Technical risk assessment | cybersecurity-engineer | single | — |
| 7 | Reconcile + BOM + cost | solution-design-engineer | single | — |
| 8 | Fill MISSING facts | technology-research-engineer | single | approve if new cost |
| 9 | Human approval | — | gate | **required for spend/purchase** |

**Limits:** sub-designs ≤4 parallel; unknowns marked MISSING (never guessed). **Outputs:**
end-to-end solution + technical BOM + risks + cost estimate (reusable template). **Resume:** per-step.
