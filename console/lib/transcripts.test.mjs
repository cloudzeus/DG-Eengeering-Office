import test from 'node:test';
import assert from 'node:assert/strict';
import { isStubSpeaker, samePerson, matchPeople, pickProject, pickTarget, renderRecord, mmss, proposalsFrom } from './transcripts.mjs';

const customers = [
  { id: 'kolleris', short: 'Κολλέρης', match: 'koller|κολλερ', validation: 'confirmed',
    companies: [{ afm: '000000001', domains: ['kolleris.example'] }],
    contacts: [{ id: 'c1', name: 'Νίκος Κολλέρης' }, { id: 'c2', name: 'Μαρία Παππά' }],
    projects: [{ id: 'kolleris-eshop', name: 'E-shop Κολλέρης', repos: ['kolleris-shop'] }, { id: 'kolleris-pim', name: 'PIM', repos: [] }] },
  { id: 'acme', short: 'Acme', match: 'acme', validation: 'confirmed',
    companies: [], contacts: [{ id: 'a1', name: 'Νίκος Κολλέρης' }, { id: 'a2', name: 'Γιώργος Δήμου' }], projects: [] },
];

test('ετικέτες whisper δεν είναι άνθρωποι', () => {
  assert.equal(isStubSpeaker('Speaker 1'), true);
  assert.equal(isStubSpeaker('Ομιλητής 2'), true);
  assert.equal(isStubSpeaker(''), true);
  assert.equal(isStubSpeaker('Μαρία Παππά'), false);
});

test('ίδιο άτομο με άλλη σειρά, τόνους ή αρχικό', () => {
  assert.equal(samePerson('ΠΑΠΠΑ ΜΑΡΙΑ', 'Μαρία Παππά'), true);
  assert.equal(samePerson('Μ. Παππά', 'Μαρία Παππά'), true);
  assert.equal(samePerson('Γιώργος Παππάς', 'Μαρία Παππά'), false);
  assert.equal(samePerson('Μαρία', 'Μαρία Παππά'), false); // μόνο μικρό όνομα: δεν αρκεί
});

test('ομιλητές → άτομα πελάτη, με alias και με διπλό όνομα', () => {
  const m = matchPeople(['Μαρία Παππά', 'Speaker 2', 'Άγνωστος Τύπος'], customers);
  assert.deepEqual(m.people.map((p) => [p.customerId, p.contactId, p.by]), [['kolleris', 'c2', 'contact']]);
  assert.deepEqual(m.unknown, ['Άγνωστος Τύπος']);
  // «Νίκος Κολλέρης» υπάρχει σε δύο πελάτες: δεν μαντεύουμε
  assert.deepEqual(matchPeople(['Νίκος Κολλέρης'], customers).people, []);
  // ο ιδιοκτήτης το έλυσε μία φορά → alias
  const a = matchPeople(['Νίκος Κολλέρης'], customers, { 'νικος κολλερης': { customerId: 'acme', contactId: 'a1' } });
  assert.deepEqual(a.people.map((p) => [p.customerId, p.contactId]), [['acme', 'a1']]);
});

test('έργο μόνο όταν ταιριάζει ακριβώς ένα', () => {
  assert.equal(pickProject('μιλήσαμε για το e-shop κολλερης', customers[0])?.id, 'kolleris-eshop');
  assert.equal(pickProject('αλλαγές στο repo kolleris-shop', customers[0])?.id, 'kolleris-eshop');
  assert.equal(pickProject('τίποτα συγκεκριμένο', customers[0]), null);
});

test('αντιστοίχιση μόνο με απόδειξη· αντίφαση ή κενό → ουρά', () => {
  const byName = pickTarget({ title: 'Κλήση', text: 'συνάντηση με ΚΟΛΛΕΡΗΣ για το PIM', speakers: ['Speaker 1'], customers });
  assert.equal(byName.matched, true);
  assert.equal(byName.customerId, 'kolleris');
  assert.equal(byName.projectId, 'kolleris-pim');

  const bySpeaker = pickTarget({ text: 'να δούμε τα τιμολόγια', speakers: ['Παππά Μαρία'], customers });
  assert.deepEqual([bySpeaker.matched, bySpeaker.customerId, bySpeaker.by], [true, 'kolleris', 'ομιλητής']);
  assert.equal(bySpeaker.people[0].contactId, 'c2');

  const clash = pickTarget({ text: 'δουλειά για την acme', speakers: ['Μαρία Παππά'], customers });
  assert.equal(clash.matched, false);
  assert.deepEqual(clash.candidates.sort(), ['acme', 'kolleris']);

  const none = pickTarget({ text: 'νέο site ξενοδοχείου', speakers: ['Speaker 1', 'Κάποιος Άλλος'], customers });
  assert.deepEqual([none.matched, none.customerId, none.unknownSpeakers], [false, null, ['Κάποιος Άλλος']]);
});

test('το αρχείο μνήμης έχει σύνοψη πριν την απομαγνητοφώνηση και δένει τα άτομα', () => {
  const r = renderRecord({
    id: 'ABCDEF12-3456', customerId: 'kolleris', customerShort: 'Κολλέρης', project: customers[0].projects[0],
    day: '2026-12-11', title: 'Κλήση για παραγγελίες', source: 'Zoom', duration: 125,
    people: [{ person: 'Μαρία Παππά', contactId: 'c2' }], speakers: ['Μαρία Παππά'],
    summary: 'Συμφωνήθηκε αλλαγή στις παραγγελίες.', decisions: ['Αλλάζει το cut-off στις 14:00'], actions: ['Να σταλεί δείγμα feed'],
    text: 'Μαρία: καλημέρα...', by: 'ομιλητής',
  });
  assert.match(r.md, /scope_customer: kolleris/);
  assert.match(r.md, /project: kolleris-eshop/);
  assert.match(r.md, /people: Μαρία Παππά \(c2\)/);
  assert.match(r.md, /source_ref: macwhisper:ABCDEF12-3456/);
  assert.ok(r.md.indexOf('Συμφωνήθηκε') < r.md.indexOf('Απομαγνητοφώνηση'));
  assert.equal(r.file, '2026-12-11-sinomilia-ABCDEF12.md');
  assert.match(r.body, /2:05/);
  assert.equal(mmss(125), '2:05');
});

test('οι προτεινόμενες εργασίες βγαίνουν μόνο από όσα ειπώθηκαν, με το έργο του πελάτη', () => {
  const p = proposalsFrom({
    session: { id: 'abc123' }, day: '2026-12-11',
    summary: { title: 'Κλήση', actions: [{ title: 'Στείλε δείγμα feed', who: 'Γιάννης', why: 'το ζήτησε ο πελάτης' }, 'Έλεγξε τα τιμολόγια'] },
    customer: customers[0], project: { id: 'kolleris-eshop', pmsProjectId: 'PRJ-1' },
  });
  assert.equal(p.length, 2);
  assert.deepEqual([p[0].id, p[0].title, p[0].who, p[0].pmsProjectId, p[0].status], ['abc123:0', 'Στείλε δείγμα feed', 'Γιάννης', 'PRJ-1', 'proposed']);
  assert.deepEqual([p[1].title, p[1].who], ['Έλεγξε τα τιμολόγια', '']); // παλιές συνομιλίες με σκέτο κείμενο
  assert.deepEqual(proposalsFrom({ session: { id: 'x' }, day: '2026-12-11', summary: { title: 'Κ', actions: [] }, customer: customers[0] }), []);
});

test('οι εργασίες γράφονται και μέσα στην εγγραφή της συνομιλίας', () => {
  const r = renderRecord({ id: 'ABC', customerId: 'kolleris', customerShort: 'Κολλέρης', day: '2026-12-11', title: 'Κλήση',
    actions: [{ title: 'Στείλε δείγμα feed', who: 'Γιάννης', why: 'το ζήτησε ο πελάτης' }], text: '…' });
  assert.match(r.md, /- Στείλε δείγμα feed — Γιάννης \(το ζήτησε ο πελάτης\)/);
});
