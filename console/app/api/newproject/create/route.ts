import { NextRequest } from 'next/server';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { scaffoldProject, saveBrief, writeProject, slugify } from '@/lib/scaffold.mjs';
import { reuseReport } from '@/lib/reuse-report.mjs';
import { extractText } from '@/lib/extract';
import { upsertChunk } from '@/lib/rag.mjs';
import { analyzeProject } from '@/lib/analyst.mjs';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const MAX_FILES = 20, MAX_BYTES = 25 * 1024 * 1024;
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Step 1 of a new project: standard folder + brief files + PMS project (planning) + first analysis.
// The folder is created first and kept even if a later step fails — `warnings` says what to retry.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: 'bad form' }, { status: 400 });
  const str = (k: string) => String(form.get(k) || '').trim();
  const description = str('description'), client = str('client');
  const name = str('name') || description.slice(0, 60);
  const slug = str('slug') || slugify(name);
  const files = (form.getAll('files') as File[]).filter((f) => f && typeof f !== 'string' && f.size > 0);
  if (!description) return Response.json({ error: 'γράψε περιγραφή του έργου' }, { status: 400 });
  if (files.length > MAX_FILES) return Response.json({ error: `έως ${MAX_FILES} αρχεία` }, { status: 400 });
  const big = files.find((f) => f.size > MAX_BYTES);
  if (big) return Response.json({ error: `το «${big.name}» ξεπερνά τα 25MB` }, { status: 400 });

  let dir: string;
  try { dir = scaffoldProject({ slug, name, client, description }); }
  catch (e) { return Response.json({ error: msg(e) }, { status: 400 }); }

  const warnings: string[] = [];
  const scope = `project:${slug}`;
  const briefFiles: { name: string; read: boolean }[] = [];
  let briefText = '';
  for (const f of files) {
    const buf = Buffer.from(await f.arrayBuffer());
    const stored = saveBrief(dir, f.name, buf);
    let text = '';
    try { text = await extractText(stored, buf); } catch (e) { warnings.push(`δεν διαβάστηκε το ${stored}: ${msg(e)}`); }
    briefFiles.push({ name: stored, read: !!text });
    if (!text) continue;
    briefText += `\n\n--- ${stored} ---\n${text.slice(0, 4000)}`;
    try { // project-scoped memory: never returned to another project's search
      const chunks: string[] = [];
      for (let i = 0; i < text.length && chunks.length < 20; i += 1400) chunks.push(text.slice(i, i + 1600));
      for (const [i, c] of chunks.entries()) await upsertChunk({ kind: 'file', sourceRef: `doc:${slug}:${stored}#${i}`, title: stored, body: c, scope });
    } catch (e) { warnings.push(`μνήμη: το ${stored} δεν ευρετηριάστηκε (${msg(e)})`); }
  }

  try { execFileSync('git', ['init', '-q'], { cwd: dir }); } catch (e) { warnings.push('git init: ' + msg(e)); }

  let pmsId: string | null = null, pmsName: string | null = null;
  try {
    const p = await callTool('create_project', { name: name.slice(0, 200), description: description.slice(0, 2000), status: 'planning', is_internal: false });
    pmsId = p?.id || null; pmsName = p?.name || name;
    if (!pmsId) throw new Error('χωρίς id');
    execFileSync('node', [path.join(OFFICE, 'scripts/synchronization/link-project.mjs'), 'link', slug, '--pms-id', pmsId, '--pms-name', pmsName!, '--primary', dir, '--verified'], { cwd: OFFICE });
  } catch (e) { warnings.push('PMS: δεν δημιουργήθηκε project (' + msg(e) + ')'); }

  let analysis: any = null;
  try {
    analysis = await analyzeProject({ description: description + (briefText ? `\n\nΑΠΟ ΤΑ ΑΡΧΕΙΑ ΤΟΥ ΠΕΛΑΤΗ:${briefText.slice(0, 12000)}` : ''), scope });
    fs.writeFileSync(path.join(dir, '01-analysis/analysis-v1.json'), JSON.stringify(analysis, null, 2) + '\n');
    fs.writeFileSync(path.join(dir, '01-analysis/reuse-report-v1.md'), reuseReport({ name, version: 1, analysis }) + '\n');
  } catch (e) { warnings.push('ανάλυση: ' + msg(e)); }

  writeProject(dir, { stage: analysis ? 'analysis' : 'brief', pmsId, analysisVersion: analysis ? 1 : 0, briefFiles });
  appendAudit({ agent: 'console-operator', action: 'new-project-create', target: slug, scope: pmsId, files: briefFiles.length, warnings: warnings.length });
  return Response.json({ ok: true, slug, name, dir, pmsId, pmsName, briefFiles, analysis, warnings });
}
