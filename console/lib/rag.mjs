// Local RAG core — fully on-device embeddings (Transformers.js) + pgvector kNN.
// Shared by the ingest script and the Next API route. Nothing leaves the machine.
import { PrismaClient } from '@prisma/client';
import { pipeline } from '@huggingface/transformers';
import { rerank } from './memory-learn.mjs';

const MODEL = process.env.EMBED_MODEL || 'Xenova/multilingual-e5-small'; // 384d, multilingual (Greek)
let _ex, _prisma;
const prisma = () => (_prisma ??= new PrismaClient());
async function extractor() { return (_ex ??= await pipeline('feature-extraction', MODEL)); }

/** Embed text. e5 wants a "query:"/"passage:" prefix. Returns number[] (384). */
export async function embed(text, kind = 'passage') {
  const ex = await extractor();
  const out = await ex(`${kind}: ${String(text).slice(0, 4000)}`, { pooling: 'mean', normalize: true });
  return Array.from(out.data);
}
const vec = (a) => `[${a.join(',')}]`;

/** Insert/replace one knowledge chunk (idempotent by sourceRef+title). */
export async function upsertChunk({ kind, sourceRef, title, body, scope = /** @type {string | null} */ (null), customer = /** @type {string | null} */ (null), project = /** @type {string | null} */ (null) }) {
  customer ??= scope?.match(/^customer:(.+)$/)?.[1] ?? null; // ό,τι είναι εμπιστευτικό ενός πελάτη ανήκει και στο ιστορικό του
  const e = await embed(body || title, 'passage');
  const p = prisma();
  await p.$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE "sourceRef"=$1 AND title=$2`, sourceRef, title);
  await p.$executeRawUnsafe(
    `INSERT INTO "MemoryChunk"(id,kind,"sourceRef",title,body,scope,customer,project,embedding,"createdAt","updatedAt")
     VALUES (gen_random_uuid()::text,$1,$2,$3,$4,$5,$6,$7,$8::vector,now(),now())`,
    kind, sourceRef, title, body ?? '', scope, customer, project, vec(e),
  );
}

/**
 * Ανάκληση που μαθαίνει: φέρνει περισσότερους υποψήφιους, τους ξαναταξινομεί με το αν βοήθησαν παλιότερα,
 * Με `customer` ψάχνει μόνο στο ιστορικό αυτού του πελάτη (κοινά + δικά του εμπιστευτικά, ποτέ άλλου πελάτη).
 * και γράφει τι έφερε (MemoryRecall) ώστε αργότερα να δηλωθεί αν βοήθησε. Αν η καταγραφή αποτύχει, η αναζήτηση δουλεύει κανονικά.
 */
export async function recall(query, { k = 6, scope = /** @type {string | null} */ (null), customer = /** @type {string | null} */ (null), project = /** @type {string | null} */ (null), purpose = 'search', log = true } = {}) {
  if (customer) scope = `customer:${customer}`;
  const e = await embed(query, 'query');
  const p = prisma();
  const rows = (await p.$queryRawUnsafe(
    `SELECT kind, "sourceRef", title, body, scope, customer, project, 1-(embedding <=> $1::vector) AS score
     FROM "MemoryChunk" WHERE embedding IS NOT NULL
       AND (scope IS NULL OR (scope NOT LIKE 'project:%' AND scope NOT LIKE 'customer:%') OR scope = $3)
       AND ($4::text IS NULL OR customer = $4) AND ($5::text IS NULL OR project = $5)
       AND NOT EXISTS (SELECT 1 FROM "MemoryLesson" l WHERE l.status IN ('confirmed','assumption') AND l."supersedesRef" = "MemoryChunk"."sourceRef" AND l."supersedesTitle" = "MemoryChunk".title)
     ORDER BY embedding <=> $1::vector LIMIT $2`,
    vec(e), k * 3, scope, customer, project,
  )).map((r) => ({ ...r, score: Number(r.score) }));
  let stats = new Map(), recallId = null;
  try {
    const agg = await p.$queryRawUnsafe(
      `SELECT "sourceRef", title, count(*) FILTER (WHERE verdict='helped')::int AS helped, count(*) FILTER (WHERE verdict='not')::int AS "not"
       FROM "MemoryRecallHit" WHERE verdict IS NOT NULL AND "sourceRef" = ANY($1) GROUP BY 1, 2`, rows.map((r) => r.sourceRef));
    stats = new Map(agg.map((a) => [`${a.sourceRef}\n${a.title}`, a]));
  } catch { /* ο πίνακας δεν υπάρχει ακόμη: κατάταξη μόνο με ομοιότητα */ }
  const hits = rerank(rows, stats, k);
  if (log) try {
    recallId = (await p.memoryRecall.create({ data: { query: String(query).slice(0, 2000), purpose, scope, hits: { create: hits.map((h, i) => ({ sourceRef: h.sourceRef, title: h.title, rank: i + 1, score: h.score })) } }, select: { id: true } })).id;
  } catch { /* η καταγραφή δεν πρέπει ποτέ να κόψει μια αναζήτηση */ }
  return { recallId, hits };
}
/** Semantic search: returns top-k reusable knowledge for a query. `purpose` λέει για ποια δουλειά έγινε η ανάκληση. */
export async function search(query, k = 6, scope = /** @type {string | null} */ (null), purpose = 'search') {
  return (await recall(query, { k, scope, purpose })).hits;
}
/**
 * Δηλώνει αν μια ανάκληση βοήθησε. Χωρίς `only`, ισχύει για όλα όσα έφερε· με `only` ({ sourceRef, title }) για μία εγγραφή.
 * Αλλάζει μόνο τη μελλοντική κατάταξη. Αναιρείται με verdict = null.
 */
export async function feedback(recallId, verdict, only = null) {
  if (![null, 'helped', 'not'].includes(verdict)) throw new Error('verdict: helped | not | null');
  const p = prisma();
  const n = await p.memoryRecallHit.updateMany({ where: { recallId, ...(only ? { sourceRef: only.sourceRef, title: only.title } : {}) }, data: { verdict } });
  if (!only) await p.memoryRecall.update({ where: { id: recallId }, data: { outcome: verdict, decidedAt: verdict ? new Date() : null } });
  return n.count;
}
/** Αυτόματη κρίση όταν εγκρίνεται μια δουλειά: «βοήθησε» παίρνουν ΜΟΝΟ όσα χρησιμοποιήθηκαν με το όνομά τους. Τα υπόλοιπα μένουν χωρίς κρίση, δεν τιμωρούνται. */
export async function creditUsed(recallId, names) {
  const p = prisma(), want = (names || []).map((n) => String(n).toLowerCase().trim()).filter((n) => n.length > 2);
  const hits = await p.memoryRecallHit.findMany({ where: { recallId } });
  const used = hits.filter((h) => want.some((n) => h.title.toLowerCase().includes(n) || h.sourceRef.toLowerCase().includes(n)));
  if (!used.length) return 0;
  await p.memoryRecallHit.updateMany({ where: { id: { in: used.map((h) => h.id) } }, data: { verdict: 'helped' } });
  await p.memoryRecall.update({ where: { id: recallId }, data: { outcome: 'helped', decidedAt: new Date() } });
  return used.length;
}
/** Οι τελευταίες ανακλήσεις με ό,τι έφεραν, για την οθόνη «Ανακλήσεις». */
export const recentRecalls = (take = 30) => prisma().memoryRecall.findMany({ orderBy: { createdAt: 'desc' }, take, include: { hits: { orderBy: { rank: 'asc' } } } });
/** Ποιες εγγραφές έχουν κριθεί και πόσο συχνά βοήθησαν. */
export async function usefulnessTable(limit = 8) {
  return prisma().$queryRawUnsafe(
    `SELECT "sourceRef", title, count(*) FILTER (WHERE verdict='helped')::int AS helped, count(*)::int AS judged
     FROM "MemoryRecallHit" WHERE verdict IS NOT NULL GROUP BY 1, 2 ORDER BY judged DESC, helped DESC LIMIT $1`, limit);
}
export { prisma as db };
/** Για το γράφημα: ανά εβδομάδα, πόσες ανακλήσεις κρίθηκαν και πόσες βοήθησαν. */
export async function learningStats(weeks = 12) {
  return prisma().$queryRawUnsafe(
    `SELECT to_char(date_trunc('week', "createdAt"), 'YYYY-MM-DD') AS week, count(*)::int AS recalls,
            count(*) FILTER (WHERE outcome IS NOT NULL)::int AS judged, count(*) FILTER (WHERE outcome='helped')::int AS helped
     FROM "MemoryRecall" WHERE "createdAt" > now() - ($1 || ' weeks')::interval GROUP BY 1 ORDER BY 1`, String(weeks));
}

/** List uploaded documents attached to a project (sourceRef prefix doc:<repo>:). */
export async function listDocs(repo) {
  const rows = await prisma().$queryRawUnsafe(
    `SELECT "sourceRef" FROM "MemoryChunk" WHERE kind='file' AND "sourceRef" LIKE $1`,
    `doc:${repo}:%`,
  );
  const m = new Map();
  const pre = `doc:${repo}:`;
  for (const r of rows) { const name = r.sourceRef.slice(pre.length).replace(/#\d+$/, ''); m.set(name, (m.get(name) || 0) + 1); }
  return [...m.entries()].map(([name, chunks]) => ({ name, chunks }));
}

export async function clearAll() { await prisma().$executeRawUnsafe(`TRUNCATE "MemoryChunk"`); }
/** Clear only office-managed chunks (keeps user-uploaded `file` chunks). */
export async function clearManaged() { await prisma().$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE kind <> 'file'`); }
export async function count() { const r = await prisma().$queryRawUnsafe(`SELECT count(*)::int AS n FROM "MemoryChunk"`); return r[0].n; }
