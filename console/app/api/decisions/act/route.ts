import { NextRequest } from 'next/server';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';
import fs from 'node:fs';
import { listFiles, writeDecision } from '@/lib/case-files';

// Ανεβάζει στο DGproject τα αρχεία που πρόσθεσε ο ιδιοκτήτης στην περίπτωση: στην εργασία, αλλιώς στο έργο.
async function attach(c: { kind: string; id: string }, taskId?: string, projectId?: string) {
  const agent_key = process.env.DGPROJECT_AGENT_KEY || 'dg-office-console';
  const sent: string[] = [], failed: string[] = [];
  for (const f of listFiles(c.kind, c.id)) {
    const base = { agent_key, file_name: f.name, content_base64: fs.readFileSync(f.path).toString('base64'), title: f.name, visibility: 'internal' };
    try { await callTool('upload_file', { ...base, task_id: taskId }); sent.push(f.name); }
    catch (e) {
      if (!projectId) { failed.push(`${f.name}: ${e instanceof Error ? e.message : e}`.slice(0, 200)); continue; }
      try { await callTool('upload_file', { ...base, project_id: projectId }); sent.push(`${f.name} (στο έργο)`); }
      catch (e2) { failed.push(`${f.name}: ${e2 instanceof Error ? e2.message : e2}`.slice(0, 200)); }
    }
  }
  return { sent, failed };
}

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
    } else if (b.action === 'create_task') {
      if (!b.projectId || !b.title?.trim()) return Response.json({ error: 'projectId + title required' }, { status: 400 });
      result = await callTool('create_task', { project_id: b.projectId, title: b.title.trim().slice(0, 480), description: `${(b.text || '').trim()}${b.ticketCode ? `\n\nΑπό το ticket ${b.ticketCode}` : ''}${Array.isArray(b.customerFiles) && b.customerFiles.length ? `\n\nΑρχεία του πελάτη στο ticket:\n${b.customerFiles.slice(0, 20).map((f: any) => `- ${String(f.name).slice(0, 120)}: ${String(f.url).slice(0, 300)}`).join('\n')}` : ''}`, priority: 'medium' });
    } else if (b.action === 'reject' || b.action === 'clarify') {
      // Γράφεται ως απάντηση στο ticket του DGproject. Email στον πελάτη μόνο αν το διάλεξε ο ιδιοκτήτης.
      if (!b.ticketId || !b.text?.trim()) return Response.json({ error: 'ticketId + text required' }, { status: 400 });
      const text = b.text.trim().slice(0, 3000), notify = b.notify === true;
      result = b.action === 'reject'
        ? await callTool('reject_ticket', { ticket_id: b.ticketId, reason: text, notify_customer: notify })
        : await callTool('request_ticket_clarification', { ticket_id: b.ticketId, message: text, notify_customer: notify });
      writeDecision('ticket', String(b.ticketId), { action: b.action, at: new Date().toISOString(), text });
    } else {
      return Response.json({ error: 'unknown action' }, { status: 400 });
    }
    const taskForFiles = b.action === 'create_task' ? result?.id : b.action === 'request_changes' ? b.taskId : undefined;
    const files = b.files?.kind && b.files?.id && taskForFiles ? await attach(b.files, taskForFiles, b.projectId) : undefined;
    appendAudit({ agent: 'console-operator', action: b.action, target: b.taskId || b.questionId || b.ticketId || b.ticketCode || b.projectId, approval: 'operator click', ...(b.notify != null ? { notify_customer: b.notify === true } : {}), ...(files ? { refs: files.sent } : {}) });
    return Response.json({ ok: true, result, files });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
