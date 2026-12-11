import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPackage, slugOf } from './package-core.mjs';

const base = { task: { id: 'abc123456', title: 'Έξοδα αποστολής', description: 'Δείξε τα έξοδα [agent: backend-engineer]' }, project: { name: 'Eshop', repo: 'shop' }, customer: { id: 'mega', name: 'MEGA' } };

test('το πακέτο δεν παίρνει γνώση άλλου πελάτη ούτε κείμενο με κωδικό', () => {
  const r = renderPackage({ ...base, knowledge: [
    { kind: 'note', title: 'Δικό του', body: 'Δωρεάν αποστολή πάνω από 50', sourceRef: 'a', customer: 'mega' },
    { kind: 'note', title: 'Άλλου πελάτη', body: 'ΜΥΣΤΙΚΟ-ΑΛΛΟΥ', sourceRef: 'b', customer: 'orithon' },
    { kind: 'note', title: 'Σύνδεση', body: 'password: hunter2secret', sourceRef: 'c', customer: 'mega' },
    { kind: 'lesson', title: 'Γενικό', body: 'Τα webhooks έρχονται δύο φορές', sourceRef: 'd', customer: null },
    { kind: 'component', title: 'dg-couriers', body: 'Έτοιμο', sourceRef: 'e', customer: null },
  ] });
  assert.equal(r.dropped, 2);
  assert.ok(!r.text.includes('ΜΥΣΤΙΚΟ-ΑΛΛΟΥ') && !r.text.includes('hunter2secret'));
  assert.ok(r.text.includes('Δωρεάν αποστολή') && r.text.includes('δύο φορές') && r.text.includes('dg-couriers'));
  assert.ok(!r.text.includes('[agent:'));
  assert.deepEqual(r.items.map((i) => i.n), [1, 0, 0, 1, 1, 1, 0]);
});

test('χωρίς εγκεκριμένο σχέδιο το πακέτο ζητά πρώτα σχέδιο· με σχέδιο το γράφει', () => {
  assert.match(renderPackage(base).text, /Πρότεινε πρώτα σχέδιο/);
  const r = renderPackage({ ...base, plan: { steps: ['Υπολογισμός', 'Μήνυμα'], files: [{ path: 'app/cart.tsx', action: 'αλλαγή' }, 'lib/ship.ts'] } });
  assert.match(r.text, /1\. Υπολογισμός\n2\. Μήνυμα/);
  assert.match(r.text, /`app\/cart\.tsx` \(αλλαγή\)/);
});

test('όνομα αρχείου σε λατινικά, μοναδικό ανά εργασία', () => {
  assert.equal(slugOf('Έξοδα αποστολής', 'abc123456'), 'exoda-apostolis-123456');
  assert.equal(slugOf('', ''), 'ergasia-x');
});
