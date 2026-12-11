import { NextRequest } from 'next/server';
import { getCase } from '@/lib/case';
import { ACTIONS, cleanSuggestion, type CaseKind, type Suggestion } from '@/lib/case-core.mjs';
import { suggestNextStep } from '@/lib/analyst.mjs';
import { listFiles, filesText, readNotes, readDecision } from '@/lib/case-files';
import fs from 'node:fs';
import path from 'node:path';

// Τα έργα του DGproject για επιλογή όταν η περίπτωση δεν έχει έργο (τα ολοκληρωμένα και τα δοκιμαστικά E2E έξω).
function projects(): { id: string; name: string }[] {
  try {
    const all = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), '..', 'registry/projects/pms-projects.json'), 'utf8')).projects as { id: string; name: string; status: string }[];
    return all.filter((p) => p.status !== 'completed' && !/^E2E /.test(p.name)).map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'el'));
  } catch { return []; }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// Η πρόταση πληρώνεται ανά κλήση: κρατιέται όσο η περίπτωση δεν έχει αλλάξει στο DGproject.
const cache = new Map<string, Suggestion>();
const KINDS = new Set(['ticket', 'resolution', 'question']);

// GET: η περίπτωση και το ιστορικό της. POST: η πρόταση του Claude για το πώς να προχωρήσει. Κανένα από τα δύο δεν γράφει στο DGproject.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, kind = q.get('kind') as CaseKind, id = q.get('id');
  if (!KINDS.has(kind) || !id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  try { return Response.json({ case: await getCase(kind, id, q.get('projectId')), actions: ACTIONS[kind], projects: projects(), decision: readDecision(kind, id) }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 }); }
}

export async function POST(req: NextRequest) {
  let b: { kind?: CaseKind; id?: string; projectId?: string; chosenProjectId?: string; fresh?: boolean };
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.kind || !KINDS.has(b.kind) || !b.id) return Response.json({ error: 'kind και id χρειάζονται' }, { status: 400 });
  try {
    const c = await getCase(b.kind, b.id, b.projectId);
    const dec = readDecision(b.kind, b.id);
    const notes = [...readNotes(b.kind, b.id), ...(dec ? [{ at: dec.at, text: `(Παλαιότερη απόφασή μου: ${dec.action === 'reject' ? 'απόρριψη' : 'ζήτησα διευκρινίσεις'}) ${dec.text.slice(0, 1500)}` }] : [])], chosen = projects().find((p) => p.id === b.chosenProjectId)?.name ?? null;
    const key = `${b.kind}:${b.id}:${c.updatedAt}:${listFiles(b.kind, b.id).map((f) => f.name + f.size).join(',')}:${notes.length}:${notes.at(-1)?.at ?? ''}:${chosen ?? ''}`;
    if (!b.fresh && cache.has(key)) return Response.json({ suggestion: cache.get(key), cached: true });
    const s = cleanSuggestion(b.kind, await suggestNextStep({ c, actions: ACTIONS[b.kind], files: await filesText(b.kind, b.id, c.customerFiles), notes, chosen }));
    cache.set(key, s);
    return Response.json({ suggestion: s, cached: false });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 }); }
}
