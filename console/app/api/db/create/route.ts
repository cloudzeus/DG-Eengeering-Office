import { NextRequest } from 'next/server';
import { execFileSync } from 'node:child_process';
import { folderOf, setEnvKey } from '@/lib/env-manager';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CONTAINER = process.env.PG_CONTAINER || 'dg-office-db';
const PG_USER = process.env.PG_USER || 'office';
const PG_PASS = process.env.PG_PASS || 'office_local_dev';
const PG_HOSTPORT = process.env.PG_HOSTPORT || '127.0.0.1:5433';

// Create a local Postgres database for a project (in the console's pgvector container) and
// write its DATABASE_URL into the project's .env.local.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const folder = folderOf(b.repo);
  if (!folder) return Response.json({ error: 'άγνωστο έργο' }, { status: 400 });
  const db = (b.repo as string).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) + '_dev';

  try {
    try { execFileSync('docker', ['exec', CONTAINER, 'createdb', '-U', PG_USER, db], { encoding: 'utf8' }); }
    catch (e: any) { const out = `${e?.stdout || ''}${e?.stderr || ''}`; if (!/already exists/i.test(out)) throw new Error(out.slice(0, 200) || 'createdb failed'); }
    const url = `postgresql://${PG_USER}:${PG_PASS}@${PG_HOSTPORT}/${db}`;
    // Τοπικά δεν υπάρχει PgBouncer: και τα δύο δείχνουν στην ίδια βάση. Στην παραγωγή DATABASE_URL = PgBouncer (?pgbouncer=true), DIRECT_URL = PostgreSQL.
    setEnvKey(folder, 'DATABASE_URL', url);
    setEnvKey(folder, 'DIRECT_URL', url);
    appendAudit({ agent: 'console-operator', action: 'db-create-local', target: b.repo, scope: db });
    return Response.json({ ok: true, db });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
