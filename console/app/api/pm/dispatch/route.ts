import { NextRequest } from 'next/server';
import { getProject } from '@/lib/pm';
import { analyzeProject, decomposeProject } from '@/lib/analyst.mjs';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Describe work -> memory-aware analysis -> break into agent tasks -> create them in the real PMS.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const p = await getProject(b.repo);
  if (!p) return Response.json({ error: 'άγνωστο έργο' }, { status: 400 });
  if (!b.description?.trim()) return Response.json({ error: 'περιγραφή required' }, { status: 400 });

  try {
    const ctx = `[Έργο: ${p.pmsName || p.repo} · φάκελος ${p.folder} · μέρη: ${p.parts.map((x) => x.label).join('/')}] ${b.description}`;
    const analysis = await analyzeProject({ description: ctx });
    const tasks = await decomposeProject({ description: ctx, analysis });

    const created: any[] = [];
    if (b.create && p.pmsId) {
      for (const t of tasks) {
        try {
          const r = await callTool('create_task', {
            project_id: p.pmsId,
            title: t.title.slice(0, 480),
            description: `${t.scope}\n\n[agent: ${t.agent}]`,
            acceptance_criteria: [t.scope].filter(Boolean).slice(0, 1),
            priority: 'medium',
          });
          created.push({ id: r?.id, title: t.title, agent: t.agent });
        } catch (e) { created.push({ error: e instanceof Error ? e.message : String(e), title: t.title, agent: t.agent }); }
      }
      appendAudit({ agent: 'console-operator', action: 'pm-dispatch', target: p.repo, scope: p.pmsId });
    }
    return Response.json({ analysis: { summary: analysis.summary, reused: analysis.reused }, tasks, created });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
