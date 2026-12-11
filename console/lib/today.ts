// "Σήμερα" operating cockpit: everything needing the operator, across all linked projects.
import { getLinkedProjects } from './office';
import { getDecisionInbox } from './dgproject';
import { callTool } from './dgproject-mcp.mjs';

export type WorkItem = {
  kind: 'ticket' | 'question' | 'resolution' | 'task';
  title: string; project: string; projectRepo?: string | null;
  agent?: string | null; status?: string; meta?: string;
  taskId?: string; questionId?: string; qkind?: string; ticketId?: string; projectId?: string;
  progress?: number; eta?: string | null;
};
export type Today = { needsYou: WorkItem[]; running: WorkItem[]; ready: WorkItem[]; todo: number; error: string | null };

const PROG: Record<string, number> = { todo: 5, planning: 15, in_progress: 55, doing: 55, review: 85, done: 100, completed: 100 };
const agentTag = (d?: string) => { const m = (d || '').match(/\[agent:\s*([^\]]+)\]/i); return m ? m[1].trim() : null; };

export async function getToday(): Promise<Today> {
  const projects = getLinkedProjects();
  const repoByPms: Record<string, string> = {};
  for (const p of projects) if (p.pms_project_id) repoByPms[p.pms_project_id] = p.repo;

  let error: string | null = null;
  const inbox = await getDecisionInbox(projects.map((p) => ({ pms_project_id: p.pms_project_id, pms_project_name: p.pms_project_name })));
  error = inbox.error;
  const needsYou: WorkItem[] = inbox.items.map((i) => ({
    kind: i.type as any, title: i.title, project: i.project, meta: i.meta,
    taskId: i.taskId, questionId: i.questionId, qkind: i.qkind, ticketId: i.ticketId, projectId: i.projectId,
    projectRepo: Object.entries(repoByPms).find(([, r]) => projects.find((p) => p.repo === r)?.pms_project_name === i.project)?.[1] || null,
  }));

  const running: WorkItem[] = [];
  const ready: WorkItem[] = [];
  let todo = 0;
  for (const p of projects) {
    if (!p.pms_project_id) continue;
    let tasks: any[] = [];
    try { tasks = (await callTool('list_tasks', { project_id: p.pms_project_id })) || []; } catch { continue; }
    for (const t of tasks) {
      const item: WorkItem = {
        kind: 'task', title: t.title, project: p.pms_project_name || p.repo, projectRepo: p.repo,
        agent: t.agentKey || agentTag(t.description), status: t.status,
        progress: PROG[t.status] ?? 0, eta: t.estimatedHours ? `~${t.estimatedHours}h` : null, taskId: t.id,
      };
      if (['in_progress', 'doing', 'started', 'planning'].includes(t.status)) running.push(item);
      else if (['review', 'in_review'].includes(t.status)) ready.push(item);
      else if (['todo', 'new', 'backlog'].includes(t.status || 'todo')) todo++;
    }
  }
  return { needsYou, running, ready, todo, error };
}
