---
id: lesson-νεα-εργα-παντα-postgresql-μεσω-pgbouncer
category: experience
scope_company: dg
scope_customer: null
scope_project: null
source_ref: dg-proposal-builder: αλλαγή MySQL σε PostgreSQL
created: 2026-12-11
verified: 2026-12-11
confidence: medium
validation: confirmed
sensitivity: internal
valid: true
---

# Νέα έργα: πάντα PostgreSQL μέσω PgBouncer

Κάθε νέο έργο ξεκινά με Prisma πάνω σε PostgreSQL, πάντα μέσω PgBouncer. Τα υπάρχοντα έργα κρατούν τη βάση που έχουν (MySQL όπου υπάρχει). Η MySQL δεν είναι πια προεπιλογή για τίποτα καινούριο.

## Γιατί μετράει
Η μνήμη γράφει ακόμη «MySQL 8 από προεπιλογή, PostgreSQL ως εξαίρεση». Ένας βοηθός που τη διαβάζει θα στήσει το επόμενο νέο έργο σε MySQL, αντίθετα με αυτό που όρισες, και η αλλαγή βάσης αργότερα κοστίζει μέρες.

## Από πού το ξέρουμε
Το είπες εσύ στις 10 και 11 Δεκ («πάντα Postgres μέσω PgBouncer», «και πάντα pg bouncer») και είναι γραμμένο στο registry/components/house-rules.md και στο προσωπικό σου CLAUDE.md. Το παλιό βρίσκεται στο memory/engineering/postgres-exceptions.md. Προσοχή: το ίδιο «MySQL 8 default» γράφει και το memory/corporate/engineering-profile.md, που δεν αλλάζει με αυτή την απάντηση. (Το γράφει η πηγή)

## Σημείωση του υπευθύνου
χρησιμοποιούμε mysql σε υφηστάμενα έργα που ήδη έχουμε ξεκινήσει με mysql για καθε καινούργιο postgres με pg bouncher
