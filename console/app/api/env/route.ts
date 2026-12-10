import { NextRequest } from 'next/server';
import { folderOf, listEnvKeys, setEnvKey, validKey } from '@/lib/env-manager';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const repo = req.nextUrl.searchParams.get('repo') || '';
  const folder = folderOf(repo);
  if (!folder) return Response.json({ error: 'άγνωστο έργο' }, { status: 400 });
  return Response.json({ keys: listEnvKeys(folder) });
}

export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const folder = folderOf(b.repo);
  if (!folder) return Response.json({ error: 'άγνωστο έργο' }, { status: 400 });
  if (!validKey(b.key || '')) return Response.json({ error: 'μη έγκυρο όνομα (ΚΕΦΑΛΑΙΑ_ΜΕ_ΚΑΤΩ_ΠΑΥΛΑ)' }, { status: 400 });
  if (typeof b.value !== 'string' || !b.value.length) return Response.json({ error: 'κενή τιμή' }, { status: 400 });
  const keys = setEnvKey(folder, b.key, b.value); // value is NOT logged or returned
  appendAudit({ agent: 'console-operator', action: 'env-set', target: b.repo, scope: b.key }); // key name only, never the value
  return Response.json({ ok: true, keys });
}
