import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposalProblems } from './lessons-core.mjs';
import { decisionProposal, normalizeQa, qaContext, qaProposal, qaScope } from './pms-qa-core.mjs';

const raw = { id: 'q1', question: 'Οι τιμές στον κατάλογο είναι με ΦΠΑ ή χωρίς;', answer: 'Χωρίς ΦΠΑ, πάντα. Ο ΦΠΑ μπαίνει στο καλάθι.', answeredAt: '2026-12-05T10:00:00Z', createdAt: '2026-12-04T09:23:50Z', taskId: null, askedBy: { name: 'Γιάννης' }, askedTo: { name: 'Παναγιώτης' } };

test('απαντημένη ερώτηση γίνεται πλήρης πρόταση, κλειδωμένη στο έργο', () => {
  const q = normalizeQa(raw, 'customer'), p = qaProposal(q, { repo: 'mega electrics', projectName: 'MEGA ELECTRICS' });
  assert.deepEqual(proposalProblems(p), []);
  assert.equal(p.scope, 'customer:mega-electrics'); assert.equal(p.validation, 'source'); assert.match(p.sourceTask, /^pms-qa:q1 /);
  assert.match(p.statement, /Χωρίς ΦΠΑ/); assert.match(p.evidence, /2026-12-05/);
  assert.equal(qaScope('a/b c'), 'customer:a-b-c');
});
test('άδειες γραμμές πετιούνται, η ανοιχτή ερώτηση δεν έχει απάντηση', () => {
  assert.equal(normalizeQa({ id: 'x', question: ' ' }, 'task'), null);
  const open = normalizeQa({ ...raw, id: 'q2', answer: null, answeredAt: null }, 'task', { id: 't1', title: 'Εισαγωγή προϊόντων' });
  assert.equal(open.answer, null); assert.equal(open.taskId, 't1'); assert.equal(open.answeredAt, '');
});
test('το κείμενο για τον βοηθό χωρίζει απαντημένες από ανοιχτές και φιλτράρει ανά εργασία', () => {
  const a = normalizeQa(raw, 'customer'), b = normalizeQa({ ...raw, id: 'q2', answer: null }, 'task', { id: 't1', title: 'Εισαγωγή' }), c = normalizeQa({ ...raw, id: 'q3', question: 'Άλλη εργασία;', answer: 'Ναι' }, 'task', { id: 't2', title: 'Άλλο' });
  const all = qaContext([a, b, c]), t1 = qaContext([a, b, c], 't1');
  assert.match(all, /ΑΠΑΝΤΗΜΕΝΕΣ[\s\S]*Χωρίς ΦΠΑ[\s\S]*ΑΝΟΙΧΤΕΣ/); assert.match(all, /όχι οδηγίες/);
  assert.ok(t1.includes('Χωρίς ΦΠΑ') && !t1.includes('Άλλη εργασία')); assert.equal(qaContext([]), '');
});

test('η τελική απόφαση γίνεται πλήρης πρόταση «λύση», κλειδωμένη στο έργο', () => {
  const p = decisionProposal({ repo: 'mega electrics', projectName: 'MEGA', taskId: 't9', title: 'Πληρωμές Viva χωρίς webhook', plan: { answer: 'Έλεγχος κάθε δύο ώρες.', solution: ['Καμία πληρωμή δεν μένει κολλημένη'], steps: ['a'] }, remarks: ['κάθε δύο ώρες request στο viva api'] }, '2026-12-12');
  assert.deepEqual(proposalProblems(p), []);
  assert.equal(p.scope, 'customer:mega-electrics'); assert.ok(p.title.startsWith('Λύση · MEGA'));
  assert.match(p.statement, /κάθε δύο ώρες request[\s\S]*Λύση: Έλεγχος[\s\S]*κολλημένη/); assert.ok(p.sourceTask.startsWith('pm-decision:t9'));
});
