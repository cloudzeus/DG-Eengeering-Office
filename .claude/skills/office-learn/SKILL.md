---
name: office-learn
description: Use when the user types /office-learn or at the end of significant work to extract durable lessons. Runs the Knowledge Learning workflow — pull validated knowledge from completed tasks, PRs, incidents and decisions into corporate memory.
---

# /office-learn

## Steps
1. Gather candidates from the session: decisions made, verified outcomes, confirmed
   root-causes→fixes, reusable components found, standards clarified, failed approaches.
2. **Selective extraction** (knowledge-engineer): dedup against existing memory; write in the
   standard format via `corporate-memory-update`; link related records.
3. **Validation discipline:** mark `verified` ONLY after tests / reliable source / explicit
   human confirmation; else `confirmed`/`proposed`/`assumption`. Record failed approaches too
   (with the reason) so they aren't repeated.
4. Update `memory/projects/` status; append reuse candidates to `registry/components/`.

## Ουρά έγκρισης (υποχρεωτικό για κάθε νέο μάθημα)
Μην γράφεις μάθημα απευθείας στο `memory/`. Γράψε το ως πρόταση σε ένα JSON (πεδία: `console/lib/lessons.d.mts` → `Proposal`)
και βάλ' το στην ουρά: `cd console && node --env-file=.env.local scripts/propose-lesson.mjs <αρχείο.json>`.
Ο υπεύθυνος το εγκρίνει στο console (`/learn`)· μόνο τότε γράφεται το αρχείο μνήμης.
- `question`: μία ερώτηση σε απλά ελληνικά που απαντιέται με ναι/όχι. `statement`: τι ακριβώς θα θυμόμαστε.
- `why`: τι θα πάθαινε κάποιος χωρίς αυτό. `evidence`: από πού το ξέρουμε, με αρχείο/ημερομηνία/έκδοση.
- `validation`: `tested` μόνο αν έτρεξε και φάνηκε· `source` αν το λέει κώδικας ή επίσημο έγγραφο· αλλιώς `assumption`.
- `ifYes` / `ifNo`: τι αλλάζει με κάθε απάντηση. `scope`: κενό για κοινή γνώση, `customer:<id>` ή `project:<repo>`.
- Αν αντικρούει υπάρχουσα εγγραφή: `supersedesRef` + `supersedesTitle` της παλιάς. Ποτέ μυστικά ή δεδομένα πελάτη σε κοινή γνώση.
Εβδομαδιαίο συμμάζεμα (προτείνει μόνο): `node --env-file=.env.local scripts/memory-tidy.mjs`.

## Guardrails
Don't save transcripts or unverified guesses as facts. No secrets/PII. Audit each write.

## Output
Stored / merged / rejected (with reasons) · ids+paths · items needing human verification.
