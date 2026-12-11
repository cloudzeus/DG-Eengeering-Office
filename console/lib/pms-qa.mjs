// Φέρνει ερωτήσεις και απαντήσεις από το DGproject και βάζει τις απαντημένες στην ουρά έγκρισης. Τίποτα δεν γίνεται «γνώση» χωρίς έγκριση.
import { callTool } from './dgproject-mcp.mjs';
import { propose } from './lessons.mjs';
import { db } from './rag.mjs';
import { normalizeQa, qaProposal, qaRef } from './pms-qa-core.mjs';

const list = async (tool, args) => { try { const r = await callTool(tool, args); return Array.isArray(r) ? r : []; } catch { return []; } };
/** Όλες οι ερωτήσεις ενός έργου: προς τον πελάτη και μέσα στις εργασίες (έως 80 εργασίες, 4 μαζί). */
export async function projectQa({ pmsId, tasks = [] }) {
  if (!pmsId) return [];
  const out = (await list('list_customer_questions', { project_id: pmsId })).map((r) => normalizeQa(r, 'customer', tasks.find((t) => t.id === r.taskId) ?? null));
  const todo = tasks.slice(0, 80);
  for (let i = 0; i < todo.length; i += 4) for (const rows of await Promise.all(todo.slice(i, i + 4).map(async (t) => (await list('list_task_questions', { task_id: t.id })).map((r) => normalizeQa(r, 'task', t))))) out.push(...rows);
  return out.filter(Boolean);
}
/** Οι απαντημένες που δεν έχουν προταθεί ξανά μπαίνουν στην ουρά. Επιστρέφει πόσες μπήκαν, πόσες υπήρχαν, πόσες κόπηκαν και γιατί. */
export async function proposeQa(items, { repo, projectName }) {
  const res = { proposed: 0, existing: 0, skipped: [], open: items.filter((q) => !q.answer).length };
  for (const q of items.filter((x) => x.answer)) {
    if (await db().memoryLesson.findFirst({ where: { sourceTask: { startsWith: qaRef(q) } }, select: { id: true } })) { res.existing++; continue; }
    try { (await propose(qaProposal(q, { repo, projectName }))).existing ? res.existing++ : res.proposed++; }
    catch (e) { res.skipped.push(`${q.question.slice(0, 60)}: ${String(e.message).split('\n- ')[1] ?? 'δεν πέρασε τον έλεγχο'}`); }
  }
  return res;
}
export async function syncQa(project) {
  const items = await projectQa(project);
  return { items, ...(await proposeQa(items, { repo: project.repo, projectName: project.pmsName || project.repo })) };
}
