import test from 'node:test';
import assert from 'node:assert/strict';
import { norm, resolveCustomer, ownerOfRepo, confirmed, latinId, looksSecret, pendingOf } from './customers.mjs';

const list = [
  { id: 'kolleris', short: 'Κολλέρης', match: 'koller|κολλερ|hdc', companies: [{ afm: '000000001', domains: ['kolleris.example'] }], contacts: [{ email: 'maria@other.example' }], projects: [{ id: 'kolleris-hdc', repos: ['hdc-front'] }], maybeRepos: ['dgfiles'], validation: 'confirmed' },
  { id: 'acme', short: 'Acme', match: 'acme', projects: [{ id: 'acme-shop', repos: ['acme-shop'] }], validation: 'confirmed' },
  { id: 'draft', short: 'Πρόχειρος', match: 'draft', projects: [{ id: 'draft-app', repos: ['draft-app'] }], validation: 'proposed' },
];
test('βρίσκει τον πελάτη με τόνους, κεφαλαία ή όνομα έργου', () => {
  assert.equal(norm('ΚΟΛΛΈΡΗΣ'), 'κολλερης');
  assert.equal(resolveCustomer('ΚΟΛΛΕΡΗΣ PIM', list)?.id, 'kolleris');
  assert.equal(resolveCustomer('τι έχουμε κάνει στο hdc e-shop;', list)?.id, 'kolleris');
  assert.equal(resolveCustomer('From: nikos@kolleris.example', list)?.id, 'kolleris');
  assert.equal(resolveCustomer('μήνυμα από maria@other.example', list)?.id, 'kolleris');
  assert.equal(resolveCustomer('τιμολόγιο προς ΑΦΜ 000000001', list)?.id, 'kolleris');
});
test('δεν μαντεύει: κανένας, δύο πελάτες ή μη επιβεβαιωμένος δίνουν null', () => {
  assert.equal(resolveCustomer('νέο site ξενοδοχείου', list), null);
  assert.equal(resolveCustomer('σύγκριση acme με κολλέρη', list), null);
  assert.equal(resolveCustomer('draft', list), null);
  assert.equal(confirmed(list).length, 2);
});
test('repo ανήκει σε πελάτη και έργο μόνο από τα έργα του', () => {
  assert.deepEqual(ownerOfRepo('hdc-front', list), { customer: 'kolleris', project: 'kolleris-hdc' });
  assert.equal(ownerOfRepo('dgfiles', list), null);
  assert.equal(ownerOfRepo('draft-app', list), null);
});
test('id, φύλακας κωδικών και εκκρεμότητες', () => {
  assert.equal(latinId('Κολλέρης ΑΦΟΙ'), 'kolleris-afoi');
  assert.equal(looksSecret('password: hunter2222'), true);
  assert.equal(looksSecret('Ο πελάτης ζήτησε αλλαγή κωδικού είδους στο PIM'), false);
  assert.deepEqual(pendingOf({ companies: [{ name: 'Α', afm: '123456789', domains: ['a.gr'] }], projects: [{ name: 'Π', companyId: 'x', validation: 'proposed' }], contacts: [{}], maybeRepos: [] }), ['Έργο που θέλει έλεγχο: Π']);
});
