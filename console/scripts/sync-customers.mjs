// Δένει κάθε επιβεβαιωμένο πελάτη με το ιστορικό του στη μνήμη (pgvector):
// πελάτης → εταιρίες → έργα → αρχεία (ευρετήριο NAS), εργασίες (DGproject), γνώση (repos, CLAUDE.md, μαθήματα).
// Ό,τι είναι του πελάτη γράφεται με scope customer:<id>, άρα δεν βγαίνει ποτέ σε αναζήτηση άλλου πελάτη.
// Τρέχει από τον φάκελο console:  node --env-file=.env.local scripts/sync-customers.mjs [--offline] [--only <id>]
import fs from 'node:fs';
import path from 'node:path';
import { upsertChunk, db } from '../lib/rag.mjs';
import { confirmed, scopeOf } from '../lib/customers.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(import.meta.dirname, '..', '..');
const OFFLINE = process.argv.includes('--offline');
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const today = new Date().toISOString().slice(0, 10);
const p = db();
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9α-ω]+/g, '-').replace(/^-|-$/g, '');
const record = (file, meta, body) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body.trim()}\n`); };
const fm = (md, key) => (md.match(new RegExp(`^${key}:\\s*(.+)$`, 'm')) || [])[1]?.trim();
const stripFm = (md) => md.replace(/^---[\s\S]*?---\s*/, '').trim();

/** Ευρετήριο του φακέλου στο NAS: ονόματα και πλήθη, ποτέ περιεχόμενο αρχείων. Ένα αρχείο μνήμης ανά κεντρικό φάκελο. */
async function snapshotNas(c, dir) {
  if (OFFLINE || !c.nasFolder || !process.env.SYNOLOGY_URL || !process.env.SYNOLOGY_PASS) return 'παραλείφθηκε';
  if (process.env.SYNOLOGY_INSECURE_TLS === 'true') process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // το NAS έχει δικό του πιστοποιητικό, μόνο στο τοπικό δίκτυο
  const { configFromEnv, createSynology } = await import(`${process.env.HOME}/.claude/skills/dg-synology/assets/synology/src/lib/synology/synology.ts`);
  const nas = createSynology(configFromEnv());
  try {
    const top = await nas.list(c.nasFolder);
    if (!top.ok) return `απέτυχε: ${top.error}`;
    const readme = await nas.download(`${c.nasFolder}/_INDEX/README.md`);
    const about = Object.fromEntries((readme.ok ? new TextDecoder().decode(readme.data) : '').split('\n').map((l) => l.match(/^\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|$/)).filter(Boolean).map((m) => [m[1], m[2]]));
    const sum = (files) => { const ext = {}; for (const f of files) { const e = (f.name.match(/\.[^.]+$/)?.[0] ?? '(χωρίς κατάληξη)').toLowerCase(); ext[e] = (ext[e] ?? 0) + 1; } return Object.entries(ext).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([e, n]) => `${n} ${e}`).join(', '); };
    fs.rmSync(path.join(dir, 'nas'), { recursive: true, force: true });
    let n = 0;
    for (const d of top.data.filter((f) => f.isDir && !/^[#@]/.test(f.name))) {
      const secret = /secret/i.test(d.name);
      const sub = secret ? { ok: true, data: [] } : await nas.list(d.path);
      const lines = [`Φάκελος στο NAS: ${d.path}`, about[d.name] ? `Περιέχει: ${about[d.name]}` : '', secret ? 'Ευαίσθητα (κλειδιά, συνδέσεις): υπάρχουν εδώ, δεν καταγράφονται.' : ''];
      if (sub.ok && !secret) {
        const files = sub.data.filter((f) => !f.isDir), dirs = sub.data.filter((f) => f.isDir);
        if (files.length) lines.push(`Αρχεία στη ρίζα: ${files.length} (${sum(files)}). ${files.slice(0, 40).map((f) => f.name).join(' · ')}`);
        if (dirs.length) lines.push(`Υποφάκελοι: ${dirs.map((f) => f.name).join(' · ')}`);
      }
      const proj = c.projects.filter((x) => x.nasPath === d.name).map((x) => x.name);
      if (proj.length) lines.push(`Έργα που έχουν υλικό εδώ: ${proj.join(' · ')}`);
      record(path.join(dir, 'nas', `${slug(d.name)}.md`), { id: `customer-${c.id}-nas-${slug(d.name)}`, title: `${c.short} · αρχεία · ${d.name}`, category: 'customer-files', scope_customer: c.id, source_ref: `nas:${d.path}`, created: today, validation: 'confirmed', sensitivity: 'customer' }, lines.filter(Boolean).join('\n\n'));
      n++;
    }
    return `${n} φάκελοι`;
  } finally { await nas.logout(); }
}

/** Έργα και εργασίες από το DGproject (μόνο ανάγνωση): τίτλος και κατάσταση κάθε εργασίας. */
async function snapshotPms(c, dir) {
  const linked = c.projects.filter((x) => x.pmsProjectId);
  if (OFFLINE || !linked.length) return 'παραλείφθηκε';
  const { callTool } = await import('../lib/dgproject-mcp.mjs');
  let n = 0;
  for (const pr of linked) {
    let tasks; try { tasks = (await callTool('list_tasks', { project_id: pr.pmsProjectId })) || []; } catch (e) { return `απέτυχε: ${e.message}`; }
    const by = {}; for (const t of tasks) by[t.status] = (by[t.status] ?? 0) + 1;
    record(path.join(dir, 'pms', `${pr.id}.md`), { id: `customer-${c.id}-pms-${pr.id}`, title: `${c.short} · εργασίες · ${pr.name}`, category: 'customer-tasks', scope_customer: c.id, project: pr.id, source_ref: `dgproject:${pr.pmsProjectId}`, created: today, validation: 'confirmed', sensitivity: 'customer' },
      `Έργο στο DGproject: ${pr.name}. Εργασίες: ${tasks.length}${tasks.length ? ` (${Object.entries(by).map(([k, v]) => `${v} ${k}`).join(', ')})` : ''}.\n\n${tasks.slice(0, 120).map((t) => `- [${t.status}] ${t.title ?? t.name ?? ''}`).join('\n')}`);
    n++;
  }
  return `${n} έργα`;
}

const mdFiles = (dir) => { const out = []; const rec = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const x = path.join(d, f.name); if (f.isDirectory()) rec(x); else if (f.name.endsWith('.md')) out.push(x); } }; try { rec(dir); } catch {} return out; };

const all = await p.customer.findMany({ include: { companies: true, projects: true, contacts: true } });
for (const c of confirmed(all).filter((x) => !ONLY || x.id === ONLY)) {
  const dir = path.join(OFFICE, 'memory/customers', c.id), scope = scopeOf(c.id);
  let nas = 'παραλείφθηκε', pms = 'παραλείφθηκε';
  try { nas = await snapshotNas(c, dir); } catch (e) { nas = `απέτυχε: ${e.message}`; } // αν το NAS λείπει, μένει το προηγούμενο ευρετήριο
  try { pms = await snapshotPms(c, dir); } catch (e) { pms = `απέτυχε: ${e.message}`; }

  await p.$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE kind = 'customer' AND customer = $1`, c.id);
  let n = 0;
  const coName = (id) => c.companies.find((x) => x.id === id)?.name ?? 'άγνωστη εταιρία';
  await upsertChunk({ kind: 'customer', sourceRef: `customer:${c.id}`, title: `Πελάτης: ${c.short}`, scope, customer: c.id, body: [
    `Πελάτης ${c.name} (${c.short}).`,
    `Εταιρίες: ${c.companies.map((x) => `${x.name}${x.afm ? ` ΑΦΜ ${x.afm}` : ''}${x.domains.length ? ` (${x.domains.join(', ')})` : ''}`).join(' · ') || 'δεν έχουν καταχωρηθεί'}.`,
    `Έργα: ${c.projects.map((x) => `${x.name} [${coName(x.companyId)}]`).join(' · ') || 'κανένα'}.`,
    `Άτομα: ${c.contacts.map((x) => `${x.name}${x.role ? ` (${x.role})` : ''}${x.email ? ` ${x.email}` : ''}`).join(' · ') || 'δεν έχουν καταχωρηθεί'}.`,
    c.nasFolder ? `Φάκελος στο NAS: ${c.nasFolder}.` : '', c.notes ?? '',
  ].filter(Boolean).join('\n') }); n++;
  for (const pr of c.projects) {
    await upsertChunk({ kind: 'customer', sourceRef: `customer:${c.id}/project:${pr.id}`, title: `${c.short} · έργο · ${pr.name}`, scope, customer: c.id, project: pr.id,
      body: `Έργο «${pr.name}» του πελάτη ${c.short}, εταιρία: ${coName(pr.companyId)}. Repos: ${pr.repos.join(', ') || 'κανένα'}.${pr.pmsProjectId ? ' Υπάρχει στο DGproject.' : ' Δεν έχει έργο στο DGproject.'}${pr.nasPath && c.nasFolder ? ` Υλικό στο NAS: ${c.nasFolder}/${pr.nasPath}.` : ''}${pr.notes ? ` ${pr.notes}` : ''}` }); n++;
  }
  for (const f of mdFiles(dir)) {
    const md = fs.readFileSync(f, 'utf8'), rel = f.replace(OFFICE + '/', '');
    if (fm(md, 'category') === 'experience') continue; // τα μαθήματα τα φορτώνει το lessons.mjs με το ίδιο scope
    await upsertChunk({ kind: 'customer', sourceRef: rel, title: fm(md, 'title') || fm(md, 'id') || path.basename(f, '.md'), body: stripFm(md).slice(0, 3500), scope, customer: c.id, project: fm(md, 'project') || null }); n++;
  }
  // Δεσμός (όχι αλλαγή εμπιστευτικότητας) για γνώση που υπάρχει ήδη: αναλύσεις repos και CLAUDE.md των έργων του.
  let linked = 0;
  for (const pr of c.projects) if (pr.repos.length) linked += await p.$executeRawUnsafe(`UPDATE "MemoryChunk" SET customer = $1, project = $2 WHERE kind = 'repo' AND title = ANY($3)`, c.id, pr.id, pr.repos.map((r) => `repo: ${r}`));
  if (c.pathMatch) linked += await p.$executeRawUnsafe(`UPDATE "MemoryChunk" SET customer = $1 WHERE kind = 'claude-md' AND customer IS NULL AND "sourceRef" ~* $2`, c.id, c.pathMatch);
  console.log(`${c.short}: ${n} εγγραφές πελάτη, ${linked} υπάρχουσες δέθηκαν · NAS: ${nas} · DGproject: ${pms}`);
}
await p.$executeRawUnsafe(`UPDATE "MemoryChunk" SET customer = substring(scope from 10) WHERE scope LIKE 'customer:%' AND customer IS NULL`);
process.exit(0);
