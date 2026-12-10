// Live DGproject data for the console, via the persistent MCP client (read-only).
import { callTool } from './dgproject-mcp.mjs';

export type Ticket = {
  id: string; code: string; subject: string; status: string;
  aiTitle?: string; aiCategory?: string; aiPriority?: string; aiConfidence?: number;
};

export async function getTickets(limit = 30): Promise<Ticket[]> {
  try { const t = await callTool('list_tickets', { limit }); return Array.isArray(t) ? t : []; }
  catch { return []; }
}

export type DecisionItem = {
  type: 'ticket' | 'resolution' | 'question';
  title: string; meta: string; project: string;
  taskId?: string;      // resolution target
  questionId?: string;  // question target
  qkind?: 'task' | 'customer';
};

export async function getDecisionInbox(
  projects: { pms_project_id: string | null; pms_project_name: string | null }[],
): Promise<{ items: DecisionItem[]; error: string | null }> {
  const items: DecisionItem[] = [];
  let error: string | null = null;

  // Triaged tickets awaiting routing (global)
  try {
    const triaged = await callTool('list_tickets', { status: 'triaged' });
    for (const t of triaged || []) items.push({ type: 'ticket', title: t.aiTitle || t.subject, meta: `${t.code} · triaged · ${t.aiCategory || ''}`, project: '' });
  } catch (e) { error = e instanceof Error ? e.message : String(e); }

  // Per linked project: resolutions in review + unanswered customer questions
  for (const p of projects) {
    if (!p.pms_project_id) continue;
    try {
      const review = await callTool('list_tasks', { project_id: p.pms_project_id, status: 'review' });
      for (const t of review || []) items.push({ type: 'resolution', title: t.title, meta: 'resolution προς έγκριση', project: p.pms_project_name || '', taskId: t.id });
    } catch { /* skip project */ }
    try {
      const cq = await callTool('list_customer_questions', { project_id: p.pms_project_id, unanswered: true });
      for (const q of cq || []) items.push({ type: 'question', title: (q.question || '').slice(0, 90), meta: 'ερώτηση πελάτη — αναπάντητη', project: p.pms_project_name || '', questionId: q.id, qkind: 'customer' });
    } catch { /* skip */ }
  }

  return { items, error };
}
