import { NextRequest } from 'next/server';
import { planTask } from '@/lib/analyst.mjs';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Agent work on one task: draft an implementation plan, read/add comments, or start it.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }

  try {
    if (b.action === 'plan') {
      const plan = await planTask({
        task: { agent: b.agent || 'principal-software-architect', title: b.title, scope: b.scope || '' },
        description: b.feedback ? `${b.scope}\n\nΑνατροφοδότηση: ${b.feedback}` : (b.scope || b.title),
        analysis: { summary: b.title, dbChoice: 'mysql' } as any,
      });
      return Response.json({ plan });
    }
    if (b.action === 'feed') {
      const feed = await callTool('get_task_feed', { task_id: b.taskId }).catch(() => []);
      return Response.json({ feed });
    }
    if (b.action === 'comment') {
      await callTool('add_task_comment', { task_id: b.taskId, comment: b.text });
      appendAudit({ agent: 'console-operator', action: 'task-comment', target: b.taskId });
      return Response.json({ ok: true });
    }
    if (b.action === 'start') {
      await callTool('start_task', { task_id: b.taskId });
      appendAudit({ agent: 'console-operator', action: 'task-start', target: b.taskId });
      return Response.json({ ok: true });
    }
    return Response.json({ error: 'unknown action' }, { status: 400 });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
