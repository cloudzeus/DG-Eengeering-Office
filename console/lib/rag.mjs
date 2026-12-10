// Local RAG core — fully on-device embeddings (Transformers.js) + pgvector kNN.
// Shared by the ingest script and the Next API route. Nothing leaves the machine.
import { PrismaClient } from '@prisma/client';
import { pipeline } from '@huggingface/transformers';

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
export async function upsertChunk({ kind, sourceRef, title, body, scope = null }) {
  const e = await embed(body || title, 'passage');
  const p = prisma();
  await p.$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE "sourceRef"=$1 AND title=$2`, sourceRef, title);
  await p.$executeRawUnsafe(
    `INSERT INTO "MemoryChunk"(id,kind,"sourceRef",title,body,scope,embedding,"createdAt","updatedAt")
     VALUES (gen_random_uuid()::text,$1,$2,$3,$4,$5,$6::vector,now(),now())`,
    kind, sourceRef, title, body ?? '', scope, vec(e),
  );
}

/** Semantic search: returns top-k reusable knowledge for a query. */
export async function search(query, k = 6) {
  const e = await embed(query, 'query');
  const p = prisma();
  const rows = await p.$queryRawUnsafe(
    `SELECT kind, "sourceRef", title, body, scope, 1-(embedding <=> $1::vector) AS score
     FROM "MemoryChunk" WHERE embedding IS NOT NULL
     ORDER BY embedding <=> $1::vector LIMIT $2`,
    vec(e), k,
  );
  return rows.map((r) => ({ ...r, score: Number(r.score) }));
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
