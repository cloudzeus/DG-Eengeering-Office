import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choices, lessonFile, proposalProblems } from './lessons-core.mjs';
const ok = { question: 'Να θυμόμαστε ότι ο ελληνικός ΑΦΜ δεν παίρνει επωνυμία στο myDATA;', title: 'myDATA: χωρίς επωνυμία σε ελληνικό ΑΦΜ', statement: 'Για πελάτη με ελληνικό ΑΦΜ δεν στέλνουμε επωνυμία στο XML.', why: 'Η ΑΑΔΕ απορρίπτει το τιμολόγιο και ο χρήστης δεν καταλαβαίνει γιατί.', evidence: 'Κώδικας gellatocentral web/lib/mydata-aade.ts', validation: 'source', ifYes: 'Οι βοηθοί δεν θα βάζουν επωνυμία σε ελληνικούς πελάτες.', ifNo: 'Ο επόμενος που θα γράψει myDATA θα το ξαναβρεί μόνος του.', sourceTask: 'dg-mydata' };
test('μια πρόταση που δεν εξηγεί τον εαυτό της κόβεται', () => {
  assert.deepEqual(proposalProblems(ok), []);
  assert.equal(proposalProblems({ ...ok, why: 'γιατί ναι', question: 'Κράτα το', validation: 'sure', scope: 'kolleris' }).length, 5);
  assert.match(proposalProblems({ ...ok, evidence: 'το κλειδί είναι sk-abcdefgh12345 στο .env' }).at(-1), /μυστικά/);
  assert.equal(proposalProblems({ ...ok, kind: 'retire' }).length, 1);
});
test('οι απαντήσεις ταιριάζουν στην περίπτωση', () => {
  assert.deepEqual(choices(ok).map((c) => c.value), ['confirmed', 'assumption', 'rejected']);
  const a = choices({ ...ok, validation: 'assumption' }); assert.equal(a.find((c) => c.primary).value, 'assumption'); // υπόθεση: η ασφαλής απάντηση μπροστά
  const c = choices({ ...ok, supersedesRef: 'x', supersedesTitle: 'y' }); assert.deepEqual(c.map((x) => x.value), ['confirmed', 'kept-old', 'both', 'rejected']); assert.ok(c[2].needsNote);
  assert.deepEqual(choices({ ...ok, kind: 'merge' }).map((x) => x.value), ['confirmed', 'rejected']);
});
test('αρχείο μνήμης: σωστός φάκελος και βαθμός βεβαιότητας', () => {
  const f = lessonFile(ok, 'confirmed', '2026-12-11'); assert.ok(f.rel.startsWith('memory/experience/lesson-mydata-') && f.md.includes('validation: confirmed') && f.md.includes('verified: 2026-12-11'));
  assert.ok(lessonFile({ ...ok, validation: 'tested' }, 'confirmed', '2026-12-11').md.includes('validation: verified'));
  const c = lessonFile({ ...ok, scope: 'customer:kolleris' }, 'assumption', '2026-12-11'); assert.ok(c.rel.startsWith('memory/customers/kolleris/') && c.md.includes('validation: assumption') && !c.md.includes('verified:') && c.md.includes('sensitivity: customer'));
});
