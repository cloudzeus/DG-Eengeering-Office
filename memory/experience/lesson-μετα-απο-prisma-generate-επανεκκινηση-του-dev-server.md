---
id: lesson-μετα-απο-prisma-generate-επανεκκινηση-του-dev-server
category: experience
scope_company: dg
scope_customer: null
scope_project: null
source_ref: dg-ocr 0.9.0
created: 2026-12-11
verified: 2026-12-11
confidence: high
validation: verified
sensitivity: internal
valid: true
---

# Μετά από prisma generate, επανεκκίνηση του dev server

Όταν προστίθεται μοντέλο στο Prisma και τρέχει prisma generate, ο ήδη ανοιχτός dev server του Next κρατά τον παλιό client. Χρειάζεται επανεκκίνηση πριν δοκιμαστεί ο νέος πίνακας.

## Γιατί μετράει
Χωρίς επανεκκίνηση το prisma.<νέοΜοντέλο> είναι undefined και η σελίδα δίνει 500 με μήνυμα που δεν δείχνει την αιτία. Ο βοηθός ψάχνει λάθος στον δικό του κώδικα ενώ δεν υπάρχει.

## Από πού το ξέρουμε
Συνέβη στις 11 Δεκ στο dg-ocr: το prisma.ocrScan ήταν undefined και η διαδρομή έδινε 500. Με επανεκκίνηση του server δούλεψε χωρίς καμία αλλαγή στον κώδικα. Next 16.5, Prisma 5.22. (Δοκιμάστηκε)
