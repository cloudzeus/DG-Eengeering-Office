import test from 'node:test';
import assert from 'node:assert/strict';
import { taskHistory, ticketHistory, cleanSuggestion, redactSecrets } from './case-core.mjs';

test('ιστορικό εργασίας: μετακινήσεις στα ελληνικά, σχόλια με κείμενο, νεότερο πρώτα', () => {
  const h = taskHistory([
    { kind: 'activity', at: '2026-12-02T04:00:00Z', item: { action: 'moved', metadata: { to: 'in_progress', from: 'todo' }, actor: { name: 'Γιάννης' } } },
    { kind: 'comment', at: '2026-12-03T10:00:00Z', item: { content: 'Έτοιμο', visibility: 'internal', author: { name: 'Γιάννης' } } },
  ]);
  assert.equal(h[0].what, 'σχόλιο'); assert.equal(h[0].text, 'Έτοιμο'); assert.equal(h[0].internal, true);
  assert.equal(h[1].what, 'μετακίνησε σε «Σε εξέλιξη» από «Προς υλοποίηση»');
});

test('ιστορικό ticket: το άνοιγμα από το portal δείχνει ποιος το έστειλε', () => {
  const h = ticketHistory({ reporterName: 'Παναγιώτης', messages: [], events: [{ type: 'created', payload: '{"origin":"portal"}', createdAt: '2026-12-10T13:43:55Z' }] });
  assert.deepEqual(h.map((x) => [x.who, x.what]), [['Παναγιώτης', 'άνοιξε το ticket (από το portal)']]);
});

test('η πρόταση του Claude κρατά μόνο επιτρεπτές ενέργειες', () => {
  const s = cleanSuggestion('resolution', { summary: 'ok', recommended: 'delete_everything', options: [{ action: 'delete_everything', text: 'x' }, { action: 'request_changes', why: 'λείπει test', text: 'Πρόσθεσε test' }] });
  assert.deepEqual(s.options.map((o) => o.action), ['request_changes']);
  assert.equal(s.recommended, 'request_changes');
  assert.equal(cleanSuggestion('ticket', null).recommended, null);
});

test('redactSecrets hides keys from customer files', () => {
  const out = redactSecrets('Client ID : 195498d0-0b0e-4159-aacc-08f85fb2edea\nClient Secret : ' + 'ab12'.repeat(16) + '\nPartner ID : 13237\napi token 0123456789abcdef0123456789abcdef01');
  assert.ok(!out.includes('ab12ab12'));
  assert.ok(!out.includes('0123456789abcdef0123456789abcdef01'));
  assert.ok(out.includes('Partner ID : 13237'));
});
