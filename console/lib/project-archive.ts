// Ο φάκελος ενός έργου στο NAS: συνημμένα και επικοινωνία από το DGproject, τα αρχεία και οι συζητήσεις της κονσόλας, οι αναφορές υλοποίησης.
// Μόνο ανάγνωση από DGproject και κονσόλα· γράφει μόνο στο NAS, κάτω από τον φάκελο του πελάτη του έργου. Ξανατρέχει με ασφάλεια: ό,τι υπάρχει ίδιο δεν ξανανεβαίνει.
import fs from 'node:fs';
import path from 'node:path';
import { listLocalFolders } from './folders';
import { listCustomers } from './customers-view';
import { ownerOfRepo } from './customers.mjs';
import { callTool } from './dgproject-mcp.mjs';
import { projectQa } from './pms-qa.mjs';
import { nas } from './transcripts-io.mjs';
import { redactSecrets } from './case-core.mjs';
import { dirOf, readThread } from './case-files';
import { reportDir } from './package';
import { appendAudit } from './audit';
import { indexDoc, safeName, taskDir, taskDoc, threadDoc, ticketsDoc } from './archive-core.mjs';

const ROOT = () => process.env.NAS_PROJECTS || '/home/PROJECTS';
const CDN = /^https:\/\/dgsoft\.b-cdn\.net\//; // τα συνημμένα κατεβαίνουν μόνο από το CDN του DGproject
const MAX = 200 * 1024 * 1024;
const text = (s: string) => new TextEncoder().encode(redactSecrets(s));

export async function archiveProject(repo: string) {
  const f = listLocalFolders().find((x) => x.repo === repo);
  if (!f) throw new Error(`Το έργο «${repo}» δεν είναι γνωστό στο γραφείο.`);
  if (!f.pmsId) throw new Error('Το έργο δεν είναι συνδεδεμένο με το DGproject, οπότε δεν υπάρχει επικοινωνία ή συνημμένα να μαζευτούν.');
  const { client: c, error } = await nas();
  if (!c) throw new Error(`Το NAS δεν είναι διαθέσιμο: ${error}`);
  const customers = await listCustomers().catch(() => []), own = ownerOfRepo(repo, customers);
  const cust = own ? customers.find((x: any) => x.id === own.customer) : null;
  const base = `${ROOT()}/${own?.customer ?? '_χωρίς-πελάτη'}/${safeName(repo)}`;
  const problems: string[] = [], counts = { tasks: 0, tickets: 0, questions: 0, files: 0, mine: 0, threads: 0, reports: 0, uploaded: 0, skipped: 0, docs: 0 };
  const have = new Map<string, Map<string, number>>(); // τι υπάρχει ήδη σε κάθε φάκελο του NAS (όνομα → μέγεθος)
  const existing = async (folder: string) => { if (!have.has(folder)) { const r = await c.list(folder); have.set(folder, new Map(r.ok ? r.data.map((x: any) => [String(x.name).normalize('NFC'), x.size]) : [])); } return have.get(folder)!; };
  // Τα κείμενα (doc) ξαναγράφονται πάντα, γιατί η επικοινωνία αλλάζει· τα αρχεία μόνο αν λείπουν ή άλλαξε το μέγεθος.
  const put = async (folder: string, name: string, data: Uint8Array, always = false, doc = always) => {
    if (!always && (await existing(folder)).get(name.normalize('NFC')) === data.length) { counts.skipped++; return; }
    const r = await c.upload(folder, name, data);
    if (r.ok) counts[doc ? 'docs' : 'uploaded']++; else problems.push(`${name}: ${r.error}`);
  };

  const list: any[] = (await callTool('list_tasks', { project_id: f.pmsId })) || [];
  const qas = await projectQa({ pmsId: f.pmsId, tasks: list }).catch(() => []);
  counts.questions = qas.filter((q: any) => q.kind === 'customer').length;
  for (const brief of list) {
    const t = await callTool('get_task', { task_id: brief.id }).catch(() => brief), dir = taskDir(brief);
    await put(`${base}/επικοινωνία`, `${dir}.md`, text(taskDoc(t, qas.filter((q: any) => q.taskId === brief.id))), true); counts.tasks++;
    const thread = readThread(brief.id);
    if (thread.length) { await put(`${base}/συζητήσεις-claude`, `${dir}.md`, text(threadDoc(brief.title, thread)), true); counts.threads++; }
    const rep = path.join(reportDir(brief.id), 'result.md');
    if (fs.existsSync(rep)) { await put(`${base}/αναφορές`, `${dir}.md`, text(fs.readFileSync(rep, 'utf8')), true); counts.reports++; }
    for (const kind of ['task', 'resolution']) { // ό,τι ανέβασες εσύ στην κονσόλα για αυτή την εργασία
      const d = dirOf(kind, brief.id);
      if (fs.existsSync(d)) for (const n of fs.readdirSync(d).filter((x) => !x.startsWith('.'))) { await put(`${base}/δικά-μου-αρχεία/${dir}`, safeName(n), new Uint8Array(fs.readFileSync(path.join(d, n)))); counts.mine++; }
    }
  }
  const loose = qas.filter((q: any) => q.kind === 'customer' && !q.taskId);
  if (loose.length) await put(`${base}/επικοινωνία`, '_ερωτήσεις-προς-πελάτη.md', text('# Ερωτήσεις προς τον πελάτη\n\n' + loose.map((q: any) => `- ${q.askedAt} · ${q.askedBy}: ${q.question}\n  ${q.answer ? `Απάντηση (${q.answeredAt}): ${q.answer}` : 'Χωρίς απάντηση ακόμη'}`).join('\n') + '\n'), true);

  const briefs: any[] = (await callTool('list_tickets', { project_id: f.pmsId, limit: 200 }).catch(() => [])) || [];
  const tickets = []; for (const b of briefs) tickets.push({ ...b, ...(await callTool('get_ticket', { ticket_id: b.id }).catch(() => ({}))) });
  counts.tickets = tickets.length;
  if (tickets.length) await put(`${base}/επικοινωνία`, '_αιτήματα-πελάτη.md', text(ticketsDoc(tickets)), true);

  const files: any[] = (await callTool('list_files', { project_id: f.pmsId }).catch((e: Error) => { problems.push(`Η λίστα συνημμένων δεν διαβάστηκε: ${e.message}`); return []; })) || [];
  const byId = new Map(list.map((t) => [t.id, t]));
  for (const a of files) {
    const folder = `${base}/συνημμένα/${a.taskId && byId.has(a.taskId) ? taskDir(byId.get(a.taskId)) : '_χωρίς-εργασία'}`, name = safeName(a.name);
    if (!CDN.test(a.url ?? '')) { problems.push(`${a.name}: δεν είναι στο CDN του DGproject (π.χ. SharePoint), δεν κατέβηκε`); continue; }
    if (a.size > MAX) { problems.push(`${a.name}: πάνω από 200 MB, δεν κατέβηκε`); continue; }
    if ((await existing(folder)).get(name.normalize('NFC')) === a.size) { counts.files++; counts.skipped++; continue; }
    try {
      const r = await fetch(a.url, { signal: AbortSignal.timeout(120000) });
      if (!r.ok) { problems.push(`${a.name}: το CDN απάντησε ${r.status}`); continue; }
      await put(folder, name, new Uint8Array(await r.arrayBuffer()), true, false); counts.files++;
    } catch (e) { problems.push(`${a.name}: ${(e as Error).message}`); }
  }

  await put(base, 'ΠΕΡΙΕΧΟΜΕΝΑ.md', text(indexDoc({ project: f.pmsName || repo, customer: cust ? (cust as any).short || (cust as any).name : null, today: new Date().toISOString().slice(0, 10), counts, problems: problems.slice(0, 60) })), true);
  appendAudit({ agent: 'console-operator', action: 'project-archive-nas', target: repo, scope: own ? `customer:${own.customer}` : 'dg', refs: [`nas:${base}`], result: `${counts.uploaded} αρχεία ανέβηκαν, ${counts.skipped} ίδια, ${counts.docs} κείμενα γράφτηκαν, ${problems.length} προβλήματα` });
  return { folder: base, counts, problems };
}
