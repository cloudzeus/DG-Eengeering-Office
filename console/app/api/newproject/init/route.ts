import { NextRequest } from 'next/server';
import { decomposeProject } from '@/lib/analyst.mjs';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// On customer acceptance: create the real PMS project + its agent tasks (and report DB/repo next steps).
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.name?.trim() || !b.description?.trim()) return Response.json({ error: 'name + description required' }, { status: 400 });
  try {
    const project = b.pmsId ? { id: b.pmsId, name: b.name } : await callTool('create_project', { name: b.name.slice(0, 200), description: (b.description || '').slice(0, 2000), status: 'active', is_internal: false });
    const pmsId = project?.id;
    if (!pmsId) return Response.json({ error: 'δεν δημιουργήθηκε project' }, { status: 500 });

    const tasks = await decomposeProject({ description: b.description, analysis: b.analysis || { summary: b.description } });
    const created: any[] = [];
    for (const t of tasks) {
      try {
        const r = await callTool('create_task', { project_id: pmsId, title: t.title.slice(0, 480), description: `${t.scope}\n\n[agent: ${t.agent}]`, acceptance_criteria: [t.scope].filter(Boolean).slice(0, 1), priority: 'medium' });
        created.push({ id: r?.id, title: t.title, agent: t.agent });
      } catch (e) { created.push({ error: e instanceof Error ? e.message : String(e), title: t.title }); }
    }
    // Extra capability tasks chosen in the proposal (charts/video/deck) — connected to their skill.
    const EXTRA_AGENT: Record<string, string> = { dataviz: 'frontend-engineer', video: 'ai-engineer', deck: 'ui-ux-designer' };
    for (const ex of (b.extras || [])) {
      try {
        const r = await callTool('create_task', { project_id: pmsId, title: `${ex.label}`.slice(0, 480), description: `Παραδοτέο με το skill «${ex.skill}».\n\n[agent: ${EXTRA_AGENT[ex.k] || 'ui-ux-designer'}] [skill: ${ex.skill}]`, priority: 'medium' });
        created.push({ id: r?.id, title: ex.label, agent: EXTRA_AGENT[ex.k] });
      } catch {}
    }
    appendAudit({ agent: 'console-operator', action: 'new-project-init', target: b.name, scope: pmsId });
    return Response.json({ ok: true, pmsId, pmsName: project.name, code: project.projectCode, created, dbChoice: b.dbChoice || null });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
