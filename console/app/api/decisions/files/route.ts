import { NextRequest } from 'next/server';
import { listFiles, saveFile, removeFile, ALLOWED, MAX_BYTES } from '@/lib/case-files';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const KINDS = new Set(['ticket', 'resolution', 'question']);
const show = (kind: string, id: string) => listFiles(kind, id).map(({ name, size }) => ({ name, size }));

// Τοπικά αρχεία μιας περίπτωσης. Δεν στέλνει τίποτα στο DGproject: αυτό γίνεται μόνο με την ενέργεια στο παράθυρο.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, kind = q.get('kind') ?? '', id = q.get('id') ?? '';
  if (!KINDS.has(kind) || !id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  return Response.json({ files: show(kind, id) });
}

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const kind = String(fd.get('kind') ?? ''), id = String(fd.get('id') ?? '');
  if (!KINDS.has(kind) || !id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  const skipped: string[] = [];
  for (const f of fd.getAll('file')) {
    if (!(f instanceof File)) continue;
    if (!ALLOWED.test(f.name)) { skipped.push(`${f.name}: δεν υποστηρίζεται αυτό το είδος`); continue; }
    if (f.size > MAX_BYTES) { skipped.push(`${f.name}: πάνω από 10 MB`); continue; }
    const n = saveFile(kind, id, f.name, Buffer.from(await f.arrayBuffer()));
    appendAudit({ agent: 'console-operator', action: 'case-file-upload', scope: 'customer', target: `${kind}:${id}`, refs: [n], approval: 'operator upload' });
  }
  return Response.json({ files: show(kind, id), skipped });
}

export async function DELETE(req: NextRequest) {
  const q = req.nextUrl.searchParams, kind = q.get('kind') ?? '', id = q.get('id') ?? '', name = q.get('name') ?? '';
  if (!KINDS.has(kind) || !id || !name) return Response.json({ error: 'kind, id, name χρειάζονται' }, { status: 400 });
  removeFile(kind, id, name);
  return Response.json({ files: show(kind, id) });
}
