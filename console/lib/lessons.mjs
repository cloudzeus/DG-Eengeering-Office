// Προτάσεις προς έγκριση: τι μπαίνει στην ουρά, τι γίνεται όταν ο υπεύθυνος αποφασίσει, και πώς αναιρείται.
// Κανένα μάθημα δεν γίνεται γνώση του γραφείου χωρίς decide() από άνθρωπο.
import fs from 'node:fs';
import path from 'node:path';
import { db, recall, upsertChunk } from './rag.mjs';
import { choices, lessonFile, proposalProblems } from './lessons-core.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const stripFm = (md) => md.replace(/^---[\s\S]*?---\s*/, '').trim();
const KEPT = ['confirmed', 'assumption', 'both'];

/** Βάζει μια πρόταση στην ουρά. Πετάει λάθος αν δεν εξηγεί τον εαυτό της. Δεν γράφει τίποτα στη μνήμη. */
export async function propose(p) {
  const problems = proposalProblems(p);
  if (problems.length) throw new Error('Η πρόταση δεν μπήκε στην ουρά:\n- ' + problems.join('\n- '));
  const kind = p.kind ?? 'lesson', scope = p.scope ?? null;
  const dup = await db().memoryLesson.findFirst({ where: { kind, title: p.title, ...(p.supersedesRef ? { supersedesRef: p.supersedesRef, supersedesTitle: p.supersedesTitle } : {}) } });
  if (dup) return { id: dup.id, existing: true, status: dup.status };
  // Τι παρόμοιο θυμόμαστε ήδη, για να φαίνεται δίπλα στην ερώτηση. Δεν καταγράφεται ως ανάκληση.
  const similar = p.similar ?? (await recall(`${p.title}\n${p.statement}`, { k: 3, scope, log: false })).hits
    .filter((h) => h.score >= 0.8).map((h) => ({ sourceRef: h.sourceRef, title: h.title, score: h.score, helped: h.helped, notHelped: h.notHelped, body: h.body.slice(0, 400) }));
  if (p.supersedesRef && !p.similar && !similar.some((x) => x.sourceRef === p.supersedesRef && x.title === p.supersedesTitle)) {
    const old = await db().$queryRawUnsafe(`SELECT body FROM "MemoryChunk" WHERE "sourceRef" = $1 AND title = $2 LIMIT 1`, p.supersedesRef, p.supersedesTitle);
    if (!old.length) throw new Error('Η πρόταση δεν μπήκε στην ουρά:\n- Η εγγραφή που λέει ότι αντικαθιστά δεν υπάρχει στη μνήμη.');
    similar.unshift({ sourceRef: p.supersedesRef, title: p.supersedesTitle, body: old[0].body.slice(0, 600) });
  }
  const row = await db().memoryLesson.create({ data: { kind, question: p.question.trim(), title: p.title.trim(), statement: p.statement.trim(), why: p.why.trim(), evidence: p.evidence.trim(), validation: p.validation,
    ifYes: p.ifYes.trim(), ifNo: p.ifNo.trim(), scope, sourceTask: p.sourceTask.trim(), similar, supersedesRef: p.supersedesRef ?? null, supersedesTitle: p.supersedesTitle ?? null } });
  return { id: row.id, existing: false, status: row.status };
}

const memFile = (ref) => (ref && /^memory\/[\w./-]+\.md$/.test(ref) && !ref.includes('..') ? path.join(OFFICE, ref) : null);
function markOld(ref, by) { // η παλιά εγγραφή δεν σβήνεται: σημειώνεται ότι δεν ισχύει πια
  const f = memFile(ref); if (!f || !fs.existsSync(f)) return;
  const md = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, by ? md.replace(/^valid: true$/m, `valid: false\nsuperseded_by: ${by}`) : md.replace(/^valid: false\nsuperseded_by: .+$/m, 'valid: true'));
}

/** Η απόφαση του υπευθύνου. Μόνο εδώ γράφεται αρχείο μνήμης. */
export async function decide(id, status, note = '') {
  const l = await db().memoryLesson.findUnique({ where: { id } });
  if (!l) throw new Error('Η πρόταση δεν βρέθηκε.');
  if (l.status !== 'proposed') throw new Error('Η πρόταση έχει ήδη απαντηθεί. Αναίρεσε πρώτα την απόφαση.');
  const choice = choices(l).find((c) => c.value === status);
  if (!choice) throw new Error('Αυτή η απάντηση δεν ταιριάζει σε αυτή την πρόταση.');
  note = String(note || '').trim();
  if (choice.needsNote && note.length < 10) throw new Error('Γράψε στη σημείωση πότε ισχύει το καθένα.');
  let file = null;
  if (l.kind === 'lesson' && KEPT.includes(status)) {
    const f = lessonFile({ ...l, note }, status, new Date().toISOString().slice(0, 10));
    fs.mkdirSync(path.dirname(path.join(OFFICE, f.rel)), { recursive: true });
    fs.writeFileSync(path.join(OFFICE, f.rel), f.md);
    await upsertChunk({ kind: 'memory', sourceRef: f.rel, title: f.id, body: stripFm(f.md).slice(0, 3500), scope: l.scope });
    file = f.rel;
    if (status === 'confirmed' && l.supersedesRef) markOld(l.supersedesRef, f.id);
  }
  if (l.kind !== 'lesson' && status === 'confirmed') markOld(l.supersedesRef, `tidy-${l.id}`);
  await db().memoryLesson.update({ where: { id }, data: { status, note: note || null, decidedAt: new Date() } });
  return { id, status, file, label: choice.label };
}

/** Αναίρεση: η πρόταση γυρίζει στην ουρά, το αρχείο που γράφτηκε φεύγει, η παλιά εγγραφή ξαναϊσχύει. */
export async function undo(id) {
  const l = await db().memoryLesson.findUnique({ where: { id } });
  if (!l || l.status === 'proposed') return false;
  if (l.kind === 'lesson' && KEPT.includes(l.status)) {
    const f = lessonFile(l, l.status, '');
    fs.rmSync(path.join(OFFICE, f.rel), { force: true });
    await db().$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE "sourceRef" = $1 AND title = $2`, f.rel, f.id);
  }
  if (l.status === 'confirmed' && l.supersedesRef) markOld(l.supersedesRef, null);
  await db().memoryLesson.update({ where: { id }, data: { status: 'proposed', decidedAt: null } });
  return true;
}

/** Μετά από πλήρες ingest: τα εγκεκριμένα μαθήματα ξαναμπαίνουν στο ευρετήριο (τα μαθήματα πελατών δεν τα πιάνει ο σαρωτής αρχείων). */
export async function reindexLessons() {
  const rows = await db().memoryLesson.findMany({ where: { kind: 'lesson', status: { in: KEPT } } });
  for (const l of rows) { const f = lessonFile(l, l.status, (l.decidedAt ?? new Date()).toISOString().slice(0, 10)); await upsertChunk({ kind: 'memory', sourceRef: f.rel, title: f.id, body: stripFm(f.md).slice(0, 3500), scope: l.scope }); }
  return rows.length;
}

export const pending = () => db().memoryLesson.findMany({ where: { status: 'proposed' }, orderBy: [{ createdAt: 'asc' }] });
export const pendingCount = async () => db().memoryLesson.count({ where: { status: 'proposed' } });
export const decided = (take = 10) => db().memoryLesson.findMany({ where: { status: { not: 'proposed' } }, orderBy: { decidedAt: 'desc' }, take });
export const lessonCounts = () => db().memoryLesson.groupBy({ by: ['status'], _count: true });

/** Εβδομαδιαίο συμμάζεμα: ΠΡΟΤΕΙΝΕΙ συγχωνεύσεις και αρχειοθετήσεις. Δεν αλλάζει τίποτα μόνο του. */
export async function tidy({ sameAbove = 0.96, neverAfter = 5 } = {}) {
  const out = [], p = db(), cut = (s) => String(s).slice(0, 400);
  const pairs = await p.$queryRawUnsafe(
    `SELECT a."sourceRef" AS ar, a.title AS at, a.body AS ab, b."sourceRef" AS br, b.title AS bt, b.body AS bb, 1-(a.embedding <=> b.embedding) AS sim
     FROM "MemoryChunk" a JOIN "MemoryChunk" b ON a.id < b.id AND a.kind = b.kind AND a.scope IS NOT DISTINCT FROM b.scope
     WHERE a.embedding IS NOT NULL AND b.embedding IS NOT NULL AND a.kind IN ('memory','component') AND 1-(a.embedding <=> b.embedding) >= $1 ORDER BY sim DESC LIMIT 10`, sameAbove);
  for (const r of pairs) {
    const [keep, drop] = r.ab.length >= r.bb.length ? [{ ref: r.ar, title: r.at, body: r.ab }, { ref: r.br, title: r.bt, body: r.bb }] : [{ ref: r.br, title: r.bt, body: r.bb }, { ref: r.ar, title: r.at, body: r.ab }];
    const pc = Math.round(Number(r.sim) * 100);
    out.push(await propose({ kind: 'merge', title: `Ίδιο περιεχόμενο: ${drop.title}`.slice(0, 120), supersedesRef: drop.ref, supersedesTitle: drop.title, sourceTask: 'Εβδομαδιαίο συμμάζεμα',
      question: `Οι εγγραφές «${keep.title}» και «${drop.title}» λένε σχεδόν το ίδιο πράγμα (ομοιότητα ${pc}%). Να κρατήσουμε στις αναζητήσεις μόνο την πιο πλήρη;`,
      statement: `Μένει η «${keep.title}» (${keep.ref}). Η «${drop.title}» (${drop.ref}) παύει να εμφανίζεται στις αναζητήσεις.`,
      why: 'Δύο εγγραφές με το ίδιο περιεχόμενο πιάνουν δύο από τις έξι θέσεις κάθε αναζήτησης και σπρώχνουν έξω κάτι διαφορετικό που ίσως χρειαζόταν.',
      evidence: `Τα δύο κείμενα έχουν ομοιότητα ${pc}% στο ευρετήριο. Διάβασέ τα δίπλα δίπλα πιο κάτω πριν απαντήσεις: η ομοιότητα μετρά το νόημα, όχι τις λεπτομέρειες.`, validation: 'tested',
      ifYes: `Η «${drop.title}» δεν θα ξαναβγεί σε αναζήτηση. Το αρχείο της μένει στη θέση του και η απόφαση αναιρείται.`, ifNo: 'Μένουν και οι δύο όπως είναι και δεν θα ξαναπροταθεί η ίδια συγχώνευση.',
      similar: [{ sourceRef: keep.ref, title: keep.title, role: 'Μένει', body: cut(keep.body) }, { sourceRef: drop.ref, title: drop.title, role: 'Αρχειοθετείται', body: cut(drop.body) }] }));
  }
  const dead = await p.$queryRawUnsafe(
    `SELECT h."sourceRef" AS ref, h.title, count(*)::int AS n, (SELECT body FROM "MemoryChunk" c WHERE c."sourceRef" = h."sourceRef" AND c.title = h.title LIMIT 1) AS body
     FROM "MemoryRecallHit" h WHERE h.verdict IS NOT NULL GROUP BY 1, 2 HAVING count(*) >= $1 AND count(*) FILTER (WHERE h.verdict = 'helped') = 0`, neverAfter);
  for (const r of dead) if (r.body) out.push(await propose({ kind: 'retire', title: `Δεν βοήθησε ποτέ: ${r.title}`.slice(0, 120), supersedesRef: r.ref, supersedesTitle: r.title, sourceTask: 'Εβδομαδιαίο συμμάζεμα',
    question: `Η εγγραφή «${r.title}» βγήκε σε ${r.n} αναζητήσεις και δεν βοήθησε σε καμία. Να σταματήσει να εμφανίζεται;`,
    statement: `Η «${r.title}» (${r.ref}) παύει να εμφανίζεται στις αναζητήσεις.`,
    why: 'Μια εγγραφή που βγαίνει συχνά αλλά δεν βοηθά πιάνει θέση από κάτι χρήσιμο και μπερδεύει τους βοηθούς.',
    evidence: `${r.n} κρίσεις «δεν βοήθησε», καμία «βοήθησε», από την καταγραφή ανακλήσεων.`, validation: 'tested',
    ifYes: 'Δεν θα ξαναβγεί σε αναζήτηση. Το αρχείο της μένει στη θέση του και η απόφαση αναιρείται.', ifNo: 'Μένει όπως είναι. Η κατάταξή της παραμένει χαμηλή όσο δεν βοηθά.',
    similar: [{ sourceRef: r.ref, title: r.title, role: 'Αρχειοθετείται', body: cut(r.body) }] }));
  return out;
}
