import { NextRequest } from 'next/server';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { folderOf, getEnvValue } from '@/lib/env-manager';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;

// Apply the project's committed Prisma migrations to its PRODUCTION database (prisma migrate deploy).
// Production write — requires an explicit typed confirm and a PROD_DATABASE_URL set via the secure .env.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (b.confirm !== 'MIGRATE') return Response.json({ error: 'γράψε MIGRATE για επιβεβαίωση' }, { status: 400 });
  const folder = folderOf(b.repo);
  if (!folder) return Response.json({ error: 'άγνωστο έργο' }, { status: 400 });
  if (!fs.existsSync(path.join(folder, 'prisma'))) return Response.json({ error: 'δεν βρέθηκε prisma/ στο έργο' }, { status: 400 });
  const prod = getEnvValue(folder, 'PROD_DATABASE_URL'); // read to USE, never returned
  if (!prod) return Response.json({ error: 'όρισε πρώτα PROD_DATABASE_URL στο .env (Παράμετροι)' }, { status: 400 });

  try {
    const out = execSync('npx --yes prisma migrate deploy', {
      cwd: folder, encoding: 'utf8', timeout: 150000,
      // Τα migrations πάνε απευθείας στην PostgreSQL (PROD_DIRECT_URL), όχι μέσα από το PgBouncer. Χωρίς αυτό, πέφτει στο PROD_DATABASE_URL.
      env: { ...process.env, DATABASE_URL: prod, DIRECT_URL: getEnvValue(folder, 'PROD_DIRECT_URL') || prod }, // prod URLs only in the child env
    });
    appendAudit({ agent: 'console-operator', action: 'db-migrate-prod', target: b.repo }); // no URL recorded
    return Response.json({ ok: true, output: out.slice(-1500) });
  } catch (e: any) {
    const out = `${e?.stdout || ''}\n${e?.stderr || ''}`.slice(-1500);
    return Response.json({ error: 'migration απέτυχε', output: out }, { status: 500 });
  }
}
