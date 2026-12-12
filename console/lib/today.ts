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
  opened?: string; since?: string;
};
/** Μέσος χρόνος από το άνοιγμα ως την ολοκλήρωση, σε μέρες: τελευταίες 30 μέρες και οι 30 πριν από αυτές. */
export type Solved = { n: number; avgDays: number | null; prevAvgDays: number | null };
export type Today = { needsYou: WorkItem[]; running: WorkItem[]; ready: WorkItem[]; todo: number; solved: Solved; error: string | null };

const DAY = 86_400_000;
/** Μέσος χρόνος λύσης για όσες εργασίες έκλεισαν μέσα στο παράθυρο [from, to). */
export function avgSolveDays(tasks: { createdAt?: string; completedAt?: string | null }[], from: number, to: number) {
  const ms = tasks.filter((t) => t.createdAt && t.completedAt).map((t) => [Date.parse(t.completedAt!), Date.parse(t.createdAt!)])
    .filter(([done, made]) => done >= from && done < to && done >= made).map(([done, made]) => done - made);
  return { n: ms.length, avgDays: ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length / DAY : null };
}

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
    taskId: i.taskId, questionId: i.questionId, qkind: i.qkind, ticketId: i.ticketId, projectId: i.projectId, opened: i.opened, since: i.since,
    projectRepo: Object.entries(repoByPms).find(([, r]) => projects.find((p) => p.repo === r)?.pms_project_name === i.project)?.[1] || null,
  }));

  const running: WorkItem[] = [];
  const ready: WorkItem[] = [];
  let todo = 0;
  const done: { createdAt?: string; completedAt?: string | null }[] = [];
  for (const p of projects) {
    if (!p.pms_project_id) continue;
    let tasks: any[] = [];
    try { tasks = (await callTool('list_tasks', { project_id: p.pms_project_id })) || []; } catch { continue; }
    for (const t of tasks) {
      if (t.status === 'done') { done.push(t); continue; }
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
  const now = Date.now(), cur = avgSolveDays(done, now - 30 * DAY, now + 1), prev = avgSolveDays(done, now - 60 * DAY, now - 30 * DAY);
  return { needsYou, running, ready, todo, solved: { ...cur, prevAvgDays: prev.avgDays }, error };
}
