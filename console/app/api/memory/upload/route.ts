import { NextRequest } from 'next/server';
import { upsertChunk } from '@/lib/rag.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;

// Drop a file (PDF / md / txt / json) into the local RAG memory.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file') as File | null;
  const project = (form?.get('project') as string | null)?.trim() || null;
  if (!file) return Response.json({ error: 'file required' }, { status: 400 });
  const name = file.name;
  const refBase = project ? `doc:${project}:${name}` : `upload:${name}`;
  const buf = Buffer.from(await file.arrayBuffer());

  let text = '';
  try {
    if (/\.pdf$/i.test(name)) {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const r = await extractText(pdf, { mergePages: true });
      text = Array.isArray(r.text) ? r.text.join('\n') : r.text;
    } else {
      text = buf.toString('utf8');
    }
  } catch (e) { return Response.json({ error: 'extract failed: ' + (e as Error).message }, { status: 500 }); }

  text = text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) return Response.json({ error: 'δεν εξήχθη κείμενο' }, { status: 400 });

  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += 1400) chunks.push(text.slice(i, i + 1600));
  const slice = chunks.slice(0, 60);
  let n = 0;
  for (const [i, c] of slice.entries()) {
    await upsertChunk({ kind: 'file', sourceRef: `${refBase}#${i}`, title: `${name}${chunks.length > 1 ? ` (μέρος ${i + 1}/${chunks.length})` : ''}`, body: c });
    n++;
  }
  appendAudit({ agent: 'console-operator', action: 'upload-to-rag', target: name, chunks: n });
  return Response.json({ ok: true, name, chunks: n });
}
