// Hook του Claude Code (PostToolUse): όταν ένας βοηθός διαβάζει απευθείας αρχείο του memory/, το γράφει στο ημερολόγιο ανακλήσεων,
// για να μπορείς να κρίνεις στο «Τι έμαθε το γραφείο» αν αυτή η γνώση βοήθησε. Δεν σταματά ποτέ τον βοηθό: σε κάθε σφάλμα βγαίνει σιωπηλά.
import path from 'node:path';
import { memoryReads, readScope } from '../lib/memory-read-core.mjs';
try {
  let raw = ''; for await (const c of process.stdin) raw += c;
  const ev = JSON.parse(raw), office = process.env.OFFICE_ROOT || path.resolve(import.meta.dirname, '../..');
  const refs = memoryReads(ev, office);
  if (refs.length) {
    const { PrismaClient } = await import('@prisma/client'); const db = new PrismaClient();
    for (const ref of refs) {
      const query = `Απευθείας ανάγνωση: ${ref}`;
      if (await db.memoryRecall.findFirst({ where: { query, purpose: 'direct', createdAt: { gt: new Date(Date.now() - 30 * 60_000) } }, select: { id: true } })) continue; // ίδιο αρχείο μέσα σε μισή ώρα = μία ανάκληση
      const chunks = await db.memoryChunk.findMany({ where: { sourceRef: ref }, select: { title: true }, take: 12 });
      await db.memoryRecall.create({ data: { query, purpose: 'direct', scope: readScope(ref), hits: { create: chunks.map((c, i) => ({ sourceRef: ref, title: c.title, rank: i + 1, score: 1 })) } } });
    }
    await db.$disconnect();
  }
} catch {}
