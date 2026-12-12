import test from 'node:test';
import assert from 'node:assert/strict';
import { indexDoc, safeName, taskDoc, threadDoc } from './archive-core.mjs';

test('ονόματα αρχείων ασφαλή για το NAS', () => {
  assert.equal(safeName('../../etc/passwd'), '_.._etc_passwd'); assert.ok(!/[\/\\]/.test(safeName('a/b\\c.pdf')));
  assert.equal(safeName(''), 'αρχείο'); const long = safeName('α'.repeat(300) + '.xlsx'); assert.ok(long.length <= 120 && long.endsWith('.xlsx'));
});

test('η επικοινωνία μίας εργασίας μαζεύεται σε ένα αρχείο', () => {
  const d = taskDoc({ id: 't1', title: 'Έξοδα αποστολής', status: 'review', createdAt: '2026-11-02T10:00:00Z', description: 'Δείξε τα έξοδα',
    comments: [{ createdAt: '2026-11-03', author: { name: 'Μαρία' }, content: 'Το είδα', visibility: 'shared' }], resolutions: [{ submittedAt: '2026-11-04', status: 'submitted', summary: 'Έγινε' }] },
  [{ askedBy: 'Γιάννης', askedTo: 'Πελάτης', askedAt: '2026-11-03', question: 'Με ΦΠΑ;', answer: null }]);
  assert.match(d, /# Έξοδα αποστολής[\s\S]*Μαρία \(το βλέπει ο πελάτης\): Το είδα[\s\S]*Χωρίς απάντηση ακόμη από: Πελάτης[\s\S]*Έγινε/);
  assert.match(threadDoc('Χ', [{ who: 'me', text: 'κάθε δύο ώρες' }, { who: 'agent', text: 'Συμφωνώ', plan: { solution: ['Έλεγχος'] } }]), /Εσύ:\*\* κάθε δύο ώρες[\s\S]*Claude:\*\* Συμφωνώ[\s\S]*- Έλεγχος/);
  assert.match(indexDoc({ project: 'Eshop', customer: null, today: '2026-12-12', counts: { tasks: 2, tickets: 0, questions: 1, files: 3, mine: 0, threads: 1, reports: 0 }, problems: ['x.pdf: πολύ μεγάλο'] }), /δεν έχει οριστεί[\s\S]*3 αρχεία[\s\S]*Τα email δεν περιλαμβάνονται[\s\S]*x\.pdf/);
});
