import { NextRequest } from 'next/server';
import { readNotes, writeNotes } from '@/lib/case-files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const KINDS = new Set(['ticket', 'resolution', 'question']);

// Τοπικά σχόλια του ιδιοκτήτη σε μια περίπτωση. Δεν γράφει στο DGproject.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, kind = q.get('kind') ?? '', id = q.get('id') ?? '';
  if (!KINDS.has(kind) || !id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  return Response.json({ notes: readNotes(kind, id) });
}
export async function POST(req: NextRequest) {
  let b: { kind?: string; id?: string; text?: string; remove?: string };
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.kind || !KINDS.has(b.kind) || !b.id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  let notes = readNotes(b.kind, b.id);
  if (b.remove) notes = notes.filter((n) => n.at !== b.remove);
  else if (b.text?.trim()) notes.push({ at: new Date().toISOString(), text: b.text.trim().slice(0, 4000) });
  else return Response.json({ error: 'κενό σχόλιο' }, { status: 400 });
  writeNotes(b.kind, b.id, notes);
  return Response.json({ notes });
}
