import test from 'node:test';
import assert from 'node:assert/strict';
import { parseShortstat, runState } from './task-run-core.mjs';
import { renderPackage } from './package-core.mjs';

test('κατάσταση εκτέλεσης από τα αρχεία του φακέλου της', () => {
  const b = { hasStatus: true, exit: '', alive: true, hasResult: false, finalized: false };
  assert.equal(runState(b), 'running');
  assert.equal(runState({ ...b, alive: false }), 'finished'); // πέθανε χωρίς να γράψει έξοδο: κλείνει ως αποτυχία, δεν μένει «τρέχει» για πάντα
  assert.equal(runState({ ...b, exit: '0' }), 'finished');
  assert.equal(runState({ ...b, exit: '0', finalized: true }), 'finalized'); // ο κύκλος κλείνει μία φορά
  assert.equal(runState({ ...b, hasStatus: false }), 'none');
  assert.equal(runState({ ...b, alive: false, manual: true }), 'running'); // δουλειά στο IDE: δεν υπάρχει διεργασία να ζει
  assert.equal(runState({ ...b, alive: false, manual: true, hasResult: true }), 'finished');
  assert.equal(runState({ ...b, hasStatus: false, hasResult: true }), 'finished'); // επικόλληση με το χέρι
});

test('αριθμοί από το git και οδηγίες κλεισίματος στο πακέτο', () => {
  assert.deepEqual(parseShortstat(' 3 files changed, 40 insertions(+), 2 deletions(-)'), { files: 3, added: 40, removed: 2 });
  assert.deepEqual(parseShortstat(' 1 file changed, 1 insertion(+)'), { files: 1, added: 1, removed: 0 });
  assert.deepEqual(parseShortstat(''), { files: 0, added: 0, removed: 0 });
  const base = { task: { id: 't1', title: 'Έξοδα' }, project: { name: 'Eshop', repo: 'shop' } };
  const t = renderPackage({ ...base, run: { dir: '/x/runs/t1', branch: 'office/task-t1' } }).text;
  assert.match(t, /Όταν τελειώσεις[\s\S]*office\/task-t1[\s\S]*\/x\/runs\/t1\/result\.md[\s\S]*lesson\.json/); assert.match(t, /Ποτέ push, merge ή deploy/);
  assert.ok(!renderPackage(base).text.includes('Όταν τελειώσεις'));
});
