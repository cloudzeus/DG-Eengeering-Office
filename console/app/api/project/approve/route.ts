import { NextRequest } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { creditUsed, upsertChunk } from '@/lib/rag.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

export async function POST(req: NextRequest) {
  let b: any;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const { name, analysis } = b;
  if (!name?.trim() || !analysis) return Response.json({ error: 'name + analysis required' }, { status: 400 });
  const slug = name.toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'project';

  const body =
    `# ${name}\n\n${analysis.summary || ''}\n\n` +
    `## Architecture\n${analysis.architecture || ''}\n\nDB: ${analysis.dbChoice || '-'}\n\n` +
    `## Reused (from memory)\n${(analysis.reused || []).map((r: any) => `- ${r.name}: ${r.why}`).join('\n')}\n\n` +
    `## Integrations\n${(analysis.integrations || []).join(', ')}\n\n` +
    `## New components\n${(analysis.newComponents || []).map((c: string) => `- ${c}`).join('\n')}\n\n` +
    `## Open questions\n${(analysis.openQuestions || []).map((q: string) => `- ${q}`).join('\n')}\n\n` +
    `## Risks\n${(analysis.risks || []).map((r: string) => `- ${r}`).join('\n')}\n`;
  const fm = `---\nid: project-${slug}\ncategory: project\nscope_project: ${slug}\ncreated: ${new Date().toISOString().slice(0, 10)}\nvalidation: confirmed\nsensitivity: internal\n---\n\n`;

  try {
    fs.mkdirSync(path.join(OFFICE, 'memory/projects'), { recursive: true });
    fs.writeFileSync(path.join(OFFICE, `memory/projects/${slug}.md`), fm + body);
  } catch (e) { return Response.json({ error: 'write failed: ' + (e as Error).message }, { status: 500 }); }

  try { await upsertChunk({ kind: 'analysis', sourceRef: `memory/projects/${slug}.md`, title: `project: ${name}`, body: `${analysis.summary} ${analysis.architecture}`.slice(0, 3000), scope: slug }); } catch { /* indexed on next full ingest */ }
  // Η έγκριση είναι το σήμα ότι η μνήμη βοήθησε: πιστώνονται μόνο όσα μπήκαν στην ανάλυση ως «επαναχρησιμοποιούμενα».
  if (analysis.recallId) try { await creditUsed(analysis.recallId, (analysis.reused || []).map((r: any) => r.name)); } catch { /* η έγκριση δεν εξαρτάται από τη μάθηση */ }
  appendAudit({ agent: 'console-operator', action: 'approve-project-analysis', target: slug, approval: 'operator click' });
  return Response.json({ ok: true, slug });
}
