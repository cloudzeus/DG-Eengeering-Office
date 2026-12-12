# DG Engineering Office — Build Roadmap & Progress

**Build complete (Phases 0–15).** Machine state: `execution-state.json`. Verify:
`bash tests/acceptance.sh` (15/15). Day-to-day: `documentation/OPERATING.md`.

| # | Phase | Status | Output |
|---|-------|--------|--------|
| 0 | Environment + portfolio listing | ✅ | 157 repos, env verified |
| 11 | Repo scaffold + installer | ✅ | this repo + `scripts/install-office.sh`, `documentation/INSTALL.md` |
| 1 | Registry + deep analysis | ✅ | 157 registered, 15 deep-analyzed; `reports/security-findings.md` |
| 2 | Corporate Engineering Profile | ✅ | `memory/corporate/engineering-profile.md` |
| 3 | 24 specialist agents | ✅ | `.claude/agents/` (24) |
| 4 | Orchestration workflows | ✅ | `orchestration/` + `workflows/` (8) |
| 5 | Persistent corporate memory | ✅ | `memory/` (structure + protocol + 8 records) |
| 6 | Continuous-learning hooks | ✅ | `.claude/hooks/` + local SessionStart wiring |
| 7 | DGproject integration | ✅ | `integrations/dgproject/` (MCP map + gaps) |
| 8 | Microsoft 365 integration | ✅ | `integrations/microsoft365/` (spec) |
| 9 | SoftOne integration | ✅ | `integrations/softone/` |
| 10 | Reusable skills | ✅ | 6 native + 15 commands + map to global skills |
| 12 | Operational commands | ✅ | `.claude/skills/office-*` (15) |
| 13 | Cost optimization | ✅ | `.claude/rules/cost.md` |
| 14 | Security & governance | ✅ | `.claude/rules/security.md` + 11-repo `.env` remediation |
| 15 | Acceptance tests + deliverables | ✅ | `tests/acceptance.sh` 15/15 + `documentation/` |

## Decision log
- **D1 (resolved):** deep analysis = top 15 strategic; extend via `/office-sync`.
- **D2 (resolved):** repo stays **local only** — not pushed.
- **D3 (open, user):** rotate the 11 `.env` keys; optional history purge. Findings #2–#8.
- **D4 (open, user):** SoftOne one-step-vs-two-step drift in `dgwoocommSoftOne`.

## Open for the user (see `documentation/COMPLETION-REPORT.md`)
Rotate keys · M365 allowlist + Entra scopes · DGproject MCP run-cmd + 4 extensions ·
deep-analyze the other 142 repos · decide repo visibility/push.

## Εκκρεμότητες που περιμένουν κλειδιά (2026-12-11)
- ~~myDATA στο δοκιμαστικό της ΑΑΔΕ~~: έγινε 2026-12-11 με δοκιμαστικό λογαριασμό του ιδιοκτήτη (σύνδεση, τιμολόγιο 1.1 με ΜΑΡΚ, ακύρωση, προμηθευτές). Δύο διορθώσεις, δες `dg-mydata` 0.11.0. Την ίδια μέρα πέρασαν και όλοι οι άλλοι τύποι (0.13.0), το Ψηφιακό Πελατολόγιο για πάρκινγκ και το νέο `dg-opencar`.
- ~~OCR με πραγματικό μοντέλο~~: έγινε 2026-12-11 (3 κλήσεις, ~$0,0011 ανά έγγραφο, δες `dg-ocr` SKILL.md). Μένει δοκιμή σε αληθινές φωτογραφίες και αποδείξεις.
