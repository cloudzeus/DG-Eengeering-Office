---
id: lesson-αρχεια-core-ts-για-node-test-μονο-typescript-που-απλως-αφαιρ
category: experience
scope_company: dg
scope_customer: null
scope_project: null
source_ref: dg-mydata 0.9.0
created: 2026-12-11
verified: 2026-12-11
confidence: high
validation: verified
sensitivity: internal
valid: true
---

# Αρχεία core.ts για node --test: μόνο TypeScript που απλώς αφαιρείται

Τα core.ts των skills τρέχουν τα tests τους απευθείας με node --test, που μόνο αφαιρεί τους τύπους. Δεν επιτρέπονται parameter properties στον constructor (constructor(public x: string)), enum και namespace. Τα πεδία δηλώνονται ρητά και παίρνουν τιμή μέσα στον constructor.

## Γιατί μετράει
Αλλιώς το test δεν ξεκινά καν (ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX), ενώ ο ίδιος κώδικας περνά κανονικά από το build του Next, οπότε το λάθος φαίνεται μόνο όταν κάποιος τρέξει τα tests.

## Από πού το ξέρουμε
Συνέβη στις 11 Δεκ στο dg-mydata (κλάση MyDataError) με Node 24.10. Διορθώθηκε με ρητά πεδία και τα 6 tests πέρασαν. (Δοκιμάστηκε)
