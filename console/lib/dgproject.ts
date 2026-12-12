// Live DGproject data for the console, via the persistent MCP client (read-only).
import { readDecision } from './case-files';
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
  ticketId?: string;    // ticket target
  projectId?: string;   // έργο στο DGproject
  opened?: string;      // πότε άνοιξε (ISO): από εδώ μετρά ο χρόνος ως τη λύση
  since?: string;       // από πότε περιμένει εσένα (ISO)
};

export async function getDecisionInbox(
  projects: { pms_project_id: string | null; pms_project_name: string | null }[],
): Promise<{ items: DecisionItem[]; error: string | null }> {
  const items: DecisionItem[] = [];
  let error: string | null = null;

  // Triaged tickets awaiting routing (global)
  try {
    const triaged = await callTool('list_tickets', { status: 'triaged' });
    for (const t of triaged || []) {
      const dec = readDecision('ticket', t.id); // απορρίφθηκε/ζητήθηκαν διευκρινίσεις: κρύβεται ως την επόμενη κίνηση του πελάτη
      if (dec && (!t.updatedAt || new Date(t.updatedAt) <= new Date(dec.at))) continue;
      items.push({ type: 'ticket', title: t.aiTitle || t.subject, meta: `${t.code} · triaged · ${t.aiCategory || ''}`, project: '', ticketId: t.id, opened: t.createdAt, since: t.updatedAt || t.createdAt });
    }
  } catch (e) { error = e instanceof Error ? e.message : String(e); }

  // Per linked project: resolutions in review + unanswered customer questions
  for (const p of projects) {
    if (!p.pms_project_id) continue;
    try {
      const review = await callTool('list_tasks', { project_id: p.pms_project_id, status: 'review' });
      for (const t of review || []) items.push({ type: 'resolution', title: t.title, meta: 'παράδοση για έγκριση', project: p.pms_project_name || '', taskId: t.id, projectId: p.pms_project_id, opened: t.createdAt, since: t.updatedAt || t.createdAt });
    } catch { /* skip project */ }
    try {
      const cq = await callTool('list_customer_questions', { project_id: p.pms_project_id, unanswered: true });
      for (const q of cq || []) items.push({ type: 'question', title: (q.question || '').slice(0, 240), meta: 'ερώτηση πελάτη, αναπάντητη', project: p.pms_project_name || '', questionId: q.id, qkind: 'customer', projectId: p.pms_project_id, opened: q.createdAt, since: q.createdAt });
    } catch { /* skip */ }
  }

  return { items, error };
}
