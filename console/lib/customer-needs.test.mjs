import test from 'node:test';
import assert from 'node:assert/strict';
import { customerNeeds, appendixText } from './customer-needs.mjs';

const cat = { families: [
  { id: 'acs', skill: 'dg-couriers', ready: true, status: 'tested', name: 'Couriers: ετικέτες', fromCustomer: [{ what: 'Στοιχεία αποστολέα', where: 'Από εσάς' }, { what: 'ACS: API key', where: 'ACS', for: 'acs' }, { what: 'ΕΛΤΑ: κωδικός', where: 'ΕΛΤΑ', for: 'elta' }] },
  { id: 'elta', skill: 'dg-couriers', ready: true, status: 'tested', name: 'ΕΛΤΑ', fromCustomer: [{ what: 'Στοιχεία αποστολέα', where: 'Από εσάς' }, { what: 'ACS: API key', where: 'ACS', for: 'acs' }, { what: 'ΕΛΤΑ: κωδικός', where: 'ΕΛΤΑ', for: 'elta' }] },
  { id: 'opencar', skill: 'dg-opencar', ready: true, status: 'core-tested', name: 'Στοιχεία οχήματος (μητρώο)', fromCustomer: [], offer: { when: 'πινακίδ|πάρκινγκ', text: 'Με την πινακίδα φέρνουμε τα στοιχεία' } },
  { id: 'aade-mydata', skill: 'dg-mydata', ready: true, status: 'tested', name: 'Παραστατικά ΑΑΔΕ', fromCustomer: [{ what: 'Κλειδί myDATA', where: 'myAADE' }], offer: { when: 'πάρκινγκ', text: 'ΜΑΡΚ' } },
  { id: 'x', skill: 'x', ready: false, name: 'Υποψήφιο', fromCustomer: [{ what: 'όχι', where: '-' }] },
] };

test('κωδικοί μόνο για ό,τι διάλεξε η ανάλυση· οι courier μόνο όσοι χρησιμοποιούνται· το ίδιο πράγμα μία φορά', () => {
  const n = customerNeeds({ reused: [{ name: '[acs]' }, { name: 'elta' }, { name: 'x' }] }, cat, 'e-shop');
  assert.deepEqual(n.items.map((i) => i.what), ['Στοιχεία αποστολέα', 'ACS: API key', 'ΕΛΤΑ: κωδικός']);
  assert.equal(n.parts.length, 1);
  assert.match(appendixText(n), /ΠΑΡΑΡΤΗΜΑ[\s\S]*Couriers[\s\S]*Πού το βρίσκετε: ACS[\s\S]*μη στείλετε κωδικούς με email/);
});
test('έργο με πινακίδες παίρνει την πρόταση για το μητρώο οχημάτων ακόμη κι αν η ανάλυση δεν το διάλεξε, χωρίς να ζητά κωδικούς γι αυτό', () => {
  const n = customerNeeds({ reused: [] }, cat, 'Πάρκινγκ με αναγνώριση ΠΙΝΑΚΊΔΩΝ στην είσοδο');
  assert.deepEqual(n.offers.map((o) => o.skill), ['dg-opencar', 'dg-mydata']);
  assert.ok(n.offers.every((o) => !o.picked) && n.items.length === 0 && appendixText(n) === '');
  assert.deepEqual(customerNeeds({ reused: [] }, cat, 'blog'), { parts: [], offers: [], items: [] });
});
