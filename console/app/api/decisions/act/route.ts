import { NextRequest } from 'next/server';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Executes a human-approved decision via the gated DGproject MCP write-tools.
// Each call is an explicit click by the operator = the approval gate. Audited.
export async function POST(req: NextRequest) {
  let b: any;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  try {
    let result: any;
    if (b.action === 'approve') {
      if (!b.taskId) return Response.json({ error: 'taskId required' }, { status: 400 });
      result = await callTool('approve_resolution', { task_id: b.taskId });
    } else if (b.action === 'request_changes') {
      if (!b.taskId || !b.text?.trim()) return Response.json({ error: 'taskId + feedback required' }, { status: 400 });
      result = await callTool('request_changes', { task_id: b.taskId, feedback: b.text.trim() });
    } else if (b.action === 'answer') {
      if (!b.questionId || !b.text?.trim()) return Response.json({ error: 'questionId + answer required' }, { status: 400 });
      const tool = b.qkind === 'customer' ? 'answer_customer_question' : 'answer_task_question';
      result = await callTool(tool, { question_id: b.questionId, answer: b.text.trim() });
    } else {
      return Response.json({ error: 'unknown action' }, { status: 400 });
    }
    appendAudit({ agent: 'console-operator', action: b.action, target: b.taskId || b.questionId, approval: 'operator click' });
    return Response.json({ ok: true, result });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
