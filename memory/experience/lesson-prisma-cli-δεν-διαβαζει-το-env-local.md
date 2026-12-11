---
id: lesson-prisma-cli-δεν-διαβαζει-το-env-local
category: experience
scope_company: dg
scope_customer: null
scope_project: null
source_ref: Μνήμη που μαθαίνει: πίνακες ανακλήσεων
created: 2026-12-11
confidence: low
validation: assumption
sensitivity: internal
valid: true
---

# Prisma CLI: δεν διαβάζει το .env.local

Το prisma db push και το prisma migrate διαβάζουν μόνο το .env. Σε έργο που κρατά το DATABASE_URL στο .env.local τρέχουμε: node --env-file=.env.local node_modules/prisma/build/index.js db push.

> Υπόθεση: δεν έχει επιβεβαιωθεί. Έλεγξέ το πριν βασιστείς πάνω του.

## Γιατί μετράει
Αλλιώς η εντολή σταματά με «Environment variable not found: DATABASE_URL» και οι πίνακες δεν δημιουργούνται, ενώ η εφαρμογή συνεχίζει να τρέχει και το λάθος φαίνεται αργότερα ως «ο πίνακας δεν υπάρχει».

## Από πού το ξέρουμε
Συνέβη στις 11 Δεκ στο console του γραφείου (Prisma 6.19): το db push απέτυχε με P1012 και πέτυχε με την εντολή αυτή. Το npx dotenv δεν είναι εγκατεστημένο στο έργο. (Δοκιμάστηκε)
