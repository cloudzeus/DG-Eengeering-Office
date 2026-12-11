// Η περίπτωση μιας απόφασης, όπως τη δείχνει το παράθυρο: τι είναι, τι προτείνει το DGproject, και το ιστορικό. Μόνο ανάγνωση.
import fs from 'node:fs';
import path from 'node:path';
import { callTool } from './dgproject-mcp.mjs';
import { STATUS, taskHistory, ticketHistory, type CaseKind, type HistoryEntry } from './case-core.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const projectName = (id?: string | null) => { if (!id) return null; try { return (JSON.parse(fs.readFileSync(path.join(OFFICE, 'registry/projects/pms-projects.json'), 'utf8')).projects as { id: string; name: string }[]).find((p) => p.id === id)?.name ?? null; } catch { return null; } };

export type CaseView = {
  kind: CaseKind; id: string; code: string | null; title: string; status: string; project: string | null; projectId: string | null;
  from: string | null; to: string | null; createdAt: string | null; due: string | null; body: string;
  /** Η ανάλυση που έκανε ήδη το DGproject (μόνο στα tickets). */
  system: { summary: string; reasoning: string; history: string; category: string; priority: string; project: string | null; projectId: string | null; confidence: number | null } | null;
  history: HistoryEntry[]; updatedAt: string;
  /** Αρχεία που ανέβασε ο πελάτης (ή η ομάδα) στο DGproject για αυτή την περίπτωση. */
  customerFiles: CustomerFile[];
};
export type CustomerFile = { name: string; size: number; url: string; mime: string };
const filesOf = (x: any): CustomerFile[] => [...(x?.attachments ?? []), ...(x?.messages ?? []).flatMap((m: any) => m.attachments ?? [])]
  .filter((a: any) => a?.url).map((a: any) => ({ name: String(a.name ?? 'αρχείο'), size: Number(a.size ?? 0), url: String(a.url), mime: String(a.mimeType ?? '') }));

export async function getCase(kind: CaseKind, id: string, projectId?: string | null): Promise<CaseView> {
  if (kind === 'ticket') {
    const t = await callTool('get_ticket', { ticket_id: id });
    const pid = t.originProjectId ?? t.aiSuggestedProjectId ?? null;
    return {
      kind, id, code: t.code, title: t.aiTitle || t.subject, status: STATUS[t.status] ?? t.status, project: projectName(t.originProjectId), projectId: pid,
      from: [t.reporterName, t.source?.name].filter(Boolean).join(' · ') || null, to: null, createdAt: t.createdAt, due: null, body: String(t.body ?? '').trim(),
      system: { summary: t.aiDescription ?? '', reasoning: t.aiReasoning ?? '', history: t.aiHistoryAnalysis ?? '', category: t.aiCategory ?? '', priority: t.aiPriority ?? t.priority ?? '', project: projectName(t.aiSuggestedProjectId), projectId: t.aiSuggestedProjectId ?? null, confidence: t.aiConfidence ?? null },
      history: ticketHistory(t), updatedAt: t.updatedAt, customerFiles: filesOf(t),
    };
  }
  if (kind === 'resolution') {
    const [t, feed] = await Promise.all([callTool('get_task', { task_id: id }), callTool('get_task_feed', { task_id: id }).catch(() => [])]);
    return {
      kind, id, code: null, title: t.title, status: STATUS[t.status] ?? t.status, project: t.project?.name ?? projectName(t.projectId), projectId: t.projectId,
      from: null, to: null, createdAt: t.createdAt, due: t.dueDate, body: String(t.description ?? '').replace(/\[(agent|part):[^\]]+\]/gi, '').trim(),
      system: null, history: taskHistory(feed), updatedAt: t.updatedAt, customerFiles: filesOf(t),
    };
  }
  // ερώτηση πελάτη: δεν υπάρχει get, τη βρίσκουμε στη λίστα του έργου
  if (!projectId) throw new Error('Λείπει το έργο της ερώτησης');
  const q = ((await callTool('list_customer_questions', { project_id: projectId })) as any[] || []).find((x) => x.id === id);
  if (!q) throw new Error('Η ερώτηση δεν βρέθηκε στο DGproject');
  const feed = q.taskId ? await callTool('get_task_feed', { task_id: q.taskId }).catch(() => []) : [];
  const history: HistoryEntry[] = [
    ...(q.answeredAt ? [{ at: q.answeredAt, who: q.askedTo?.name ?? '', what: 'απάντησε', text: String(q.answer ?? '') }] : []),
    ...(q.reminderCount ? [{ at: q.lastReminderAt ?? q.updatedAt, who: '', what: `στάλθηκε υπενθύμιση (${q.reminderCount})`, text: '' }] : []),
    { at: q.createdAt, who: q.askedBy?.name ?? '', what: `ρώτησε ${q.askedTo?.name ?? 'τον πελάτη'}`, text: '' },
    ...taskHistory(feed),
  ].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return {
    kind, id, code: null, title: String(q.question).slice(0, 120), status: q.answer ? 'Απαντήθηκε' : 'Χωρίς απάντηση', project: projectName(projectId), projectId,
    from: q.askedBy?.name ?? null, to: q.askedTo?.name ?? null, createdAt: q.createdAt, due: null, body: String(q.question ?? ''), system: null, history, updatedAt: q.updatedAt, customerFiles: [],
  };
}
