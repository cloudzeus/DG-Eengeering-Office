// Η εικόνα ενός πελάτη από τη μνήμη, ή ερώτηση μόνο μέσα στο ιστορικό του.
//   node --env-file=.env.local scripts/customer.mjs kolleris
//   node --env-file=.env.local scripts/customer.mjs kolleris "πού είναι τα λογότυπα;"
import { recall, db } from '../lib/rag.mjs';
const [id, q] = process.argv.slice(2);
if (!id) { console.error('Δώσε id πελάτη, π.χ. kolleris'); process.exit(2); }
if (q) for (const h of (await recall(q, { customer: id, k: 6, purpose: 'customer' })).hits) console.log(`${h.score.toFixed(3)}  [${h.kind}${h.project ? ' · ' + h.project : ''}] ${h.title}\n        ${h.body.replace(/\s+/g, ' ').slice(0, 170)}`);
else for (const r of await db().$queryRawUnsafe(`SELECT kind, coalesce(project,'(όλος ο πελάτης)') AS project, count(*)::int AS n, string_agg(title, ' · ' ORDER BY title) AS titles FROM "MemoryChunk" WHERE customer = $1 GROUP BY 1,2 ORDER BY 2,1`, id)) console.log(`${r.project} · ${r.kind} (${r.n}): ${r.titles.slice(0, 260)}`);
process.exit(0);
