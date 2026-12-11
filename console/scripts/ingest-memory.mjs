// Ingest the Engineering Office's reusable knowledge into pgvector (local embeddings).
// Sources: registry/components + memory/**/*.md + registry/projects index.
// Run from the console dir:  DATABASE_URL=... node scripts/ingest-memory.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { upsertChunk, clearManaged, count, search } from '../lib/rag.mjs';
import { reindexLessons } from '../lib/lessons.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const read = (rel) => { try { return fs.readFileSync(path.join(OFFICE, rel), 'utf8'); } catch { return null; } };
const walk = (dir) => {
  const abs = path.join(OFFICE, dir); const out = [];
  const rec = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) rec(p); else if (f.name.endsWith('.md')) out.push(p);
  } };
  try { rec(abs); } catch {}
  return out;
};
const stripFm = (md) => md.replace(/^---[\s\S]*?---\s*/, '').trim();
const fm = (md, key) => (md.match(new RegExp(`^${key}:\\s*(.+)$`, 'm')) || [])[1]?.trim();

let n = 0;
async function add(c) { await upsertChunk(c); n++; process.stdout.write('.'); }

console.log('Ingesting office knowledge into pgvector (local embeddings)...');
await clearManaged(); // keep user-uploaded files

// 1) Reusable components
const comps = JSON.parse(read('registry/components/reusable-components.json') || '{"components":[]}');
for (const c of comps.components || []) {
  await add({ kind: 'component', sourceRef: `registry/components:${c.name}`, title: c.name,
    body: `${c.what}. Πηγές: ${(c.sources || []).join('; ')}. Προτεραιότητα: ${c.priority || '-'}.` });
}

// 2) Memory records (semantic/experience/decisions/corporate/engineering/research)
for (const abs of walk('memory')) {
  const rel = abs.replace(OFFICE + '/', '');
  if (/\/README\.md$/.test(rel) || /customers\//.test(rel)) continue; // skip readme + customer scope
  const md = read(rel); if (!md) continue;
  const title = fm(md, 'id') || path.basename(rel, '.md');
  await add({ kind: 'memory', sourceRef: rel, title, body: stripFm(md).slice(0, 3500), scope: fm(md, 'scope_project') || null });
}

// 3) Analyzed repositories (registry) — so scanned repos are semantically reusable
const reg = JSON.parse(read('registry/repositories/index.json') || '{"repositories":[]}');
for (const r of reg.repositories || []) {
  const a = r.analysis || {};
  if (a.status !== 'done') continue;
  const body = [
    a.business_domain || r.domain_inferred,
    `stack: ${(a.frameworks || []).join(', ')}`,
    `db: ${(a.databases || []).join(', ')}`,
    `integrations: ${(a.integrations || []).join(', ')}`,
    `reusable: ${(Array.isArray(a.reusable_components) ? a.reusable_components : []).map((c) => typeof c === 'string' ? c : (c.name || c.what || '')).join('; ')}`,
    a.architecture, a.notes,
  ].filter(Boolean).join('. ').slice(0, 3000);
  await add({ kind: 'repo', sourceRef: `registry:${r.name}@${a.commit_sha || ''}`, title: `repo: ${r.name}`, body, scope: a.product_or_customer || null });
}

// 4) CLAUDE.md project-knowledge files across local project folders (deduped by content hash)
const KN_ROOTS = (process.env.KNOWLEDGE_ROOTS || `/Volumes/EXTERNALSSD,/Volumes/EXTERNALSSD/PROJECTS,/Volumes/EXTERNALSSD/DGSMART,${process.env.HOME}/EURONICS`).split(',');
function findClaudeMd(root) {
  const out = [];
  const rec = (d, depth) => {
    if (depth > 4) return;
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (['node_modules', '.next', '.git', 'standalone'].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) rec(p, depth + 1);
      else if (e.name === 'CLAUDE.md') out.push(p);
    }
  };
  try { rec(root, 0); } catch {}
  return out;
}
const seenHash = new Set();
let cm = 0;
for (const root of KN_ROOTS) {
  for (const f of findClaudeMd(root)) {
    let txt; try { txt = fs.readFileSync(f, 'utf8').trim(); } catch { continue; }
    if (txt.length < 80) continue;
    const h = crypto.createHash('md5').update(txt).digest('hex');
    if (seenHash.has(h)) continue; // skip worktree duplicates
    seenHash.add(h);
    const proj = path.basename(path.dirname(f));
    await add({ kind: 'claude-md', sourceRef: f.replace(process.env.HOME, '~'), title: `CLAUDE.md: ${proj}`, body: txt.slice(0, 3500) });
    cm++;
  }
}
console.log(`\n+${cm} CLAUDE.md files (deduped)`);

try { console.log(`\n+ ${await reindexLessons()} εγκεκριμένα μαθήματα`); } catch { /* ο πίνακας μαθημάτων δεν υπάρχει ακόμη */ }
console.log(`\nStored ${n} chunks (db count=${await count()}).`);

// quick self-check
for (const q of ['courier που αφήνει δέματα σε locker', 'σύνδεση με ERP SoftOne', 'fluid τυπογραφία μεγέθη']) {
  const r = await search(q, 3);
  console.log(`\nquery: "${q}"`);
  for (const x of r) console.log(`  ${x.score.toFixed(3)}  [${x.kind}] ${x.title}`);
}
process.exit(0);
