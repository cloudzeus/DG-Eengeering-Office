// node scripts/test-scaffold.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { slugify, safeFileName, scaffoldProject, saveBrief, readProject, writeProject, LAYOUT } from '../lib/scaffold.mjs';

assert.equal(slugify('Παπαδόπουλος ΑΕ — B2B portal!'), 'papadopoulos-ae-b2b-portal');
assert.equal(slugify('../../etc'), 'etc');
assert.equal(safeFileName('../../.env'), 'env');
assert.equal(safeFileName('C:\\x\\Προδιαγραφές v2.pdf'), 'Προδιαγραφές v2.pdf');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scaf-'));
const dir = scaffoldProject({ root, slug: 'demo-b2b', name: 'Demo', client: 'X', description: 'd' });
for (const [d] of LAYOUT) assert.ok(fs.statSync(path.join(dir, d)).isDirectory(), d);
assert.equal(readProject(dir).stage, 'brief');
assert.match(fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8'), /πάντα PostgreSQL[\s\S]*GSAP/); // house rules reach every new project
assert.throws(() => scaffoldProject({ root, slug: 'demo-b2b', name: 'Demo' }), /υπάρχει ήδη/);
assert.throws(() => scaffoldProject({ root, slug: '../evil', name: 'x' }), /μη έγκυρος/);
assert.equal(saveBrief(dir, '../a.txt', Buffer.from('1')), 'a.txt');
assert.equal(saveBrief(dir, 'a.txt', Buffer.from('2')), 'a-2.txt'); // never overwrites
assert.equal(fs.readFileSync(path.join(dir, '00-brief/a.txt'), 'utf8'), '1');
assert.equal(writeProject(dir, { stage: 'analysis' }).stage, 'analysis');
fs.rmSync(root, { recursive: true });
console.log('scaffold ok');

import { reuseReport } from '../lib/reuse-report.mjs';
const md = reuseReport({ name: 'Demo', version: 1, components: [{ name: 'softone-client', what: 'S1 client', sources: ['a@1'], status: 'candidate' }],
  analysis: { reused: [{ name: 'softone-client', why: 'ίδιο ERP' }, { name: 'άγνωστο', why: 'x' }], reuseHits: [{ title: 'T', score: 0.914 }], newComponents: ['locker picker'] } });
assert.match(md, /S1 client/); assert.match(md, /a@1/); assert.match(md, /θέλει επαλήθευση/); assert.match(md, /\| T \| 91% \|/); assert.match(md, /locker picker/);
console.log('reuse-report ok');
