// Μαζεύει ό,τι χρειάζεται μία εργασία και το γράφει σε ένα αρχείο για το Claude Code. Μόνο ανάγνωση από DGproject και μνήμη.
import fs from 'node:fs';
import path from 'node:path';
import { listLocalFolders } from './folders';
import { listCustomers } from './customers-view';
import { ownerOfRepo } from './customers.mjs';
import { callTool } from './dgproject-mcp.mjs';
import { recall } from './rag.mjs';
import { appendAudit } from './audit';
import { renderPackage, slugOf } from './package-core.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const read = (rel: string) => { try { return fs.readFileSync(path.join(OFFICE, rel), 'utf8'); } catch { return ''; } };

export async function buildPackage(i: { repo: string; taskId?: string; title: string; scope?: string; status?: string; plan?: unknown }) {
  const f = listLocalFolders().find((x) => x.repo === i.repo);
  const customers = await listCustomers().catch(() => []);
  const own = ownerOfRepo(i.repo, customers);
  const c = own ? customers.find((x) => x.id === own.customer) : null;
  const query = `${i.title}\n${i.scope ?? ''}`.slice(0, 1500);
  // Δύο αναζητήσεις: η γενική δεν βλέπει ποτέ γνώση πελάτη, η δεύτερη βλέπει μόνο του πελάτη αυτού του έργου.
  const [task, feed, general, mine] = await Promise.all([
    i.taskId ? callTool('get_task', { task_id: i.taskId }).catch(() => null) : null,
    i.taskId ? callTool('get_task_feed', { task_id: i.taskId }).catch(() => []) : [],
    recall(query, { k: 6, purpose: 'package' }).then((r) => r.hits).catch(() => []),
    own ? recall(query, { k: 6, customer: own.customer, purpose: 'package', log: false }).then((r) => r.hits).catch(() => []) : [],
  ]);
  let analysis: unknown = null;
  try { analysis = JSON.parse(read(`reports/analysis/${i.repo}.json`)); } catch { /* το έργο δεν έχει αναλυθεί */ }
  const r = renderPackage({
    task: { id: i.taskId, title: i.title, description: task?.description ?? i.scope, status: task?.status ?? i.status },
    project: { name: f?.pmsName || i.repo, repo: i.repo, folder: f?.folder ?? null },
    customer: c ? { id: c.id, name: c.short || c.name } : null,
    feed: Array.isArray(feed) ? feed : feed?.items ?? feed?.feed ?? [], plan: i.plan, knowledge: [...mine, ...general], rules: read('registry/components/house-rules.md'), analysis,
  });
  const dir = path.join(OFFICE, 'state/packages'); // εκτός git: έχει γνώση πελάτη
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${slugOf(i.title, i.taskId)}.md`);
  fs.writeFileSync(file, r.text);
  appendAudit({ agent: 'console-operator', action: 'package-built', scope: own ? `customer:${own.customer}` : 'dg', refs: [path.relative(OFFICE, file)], target: i.taskId ?? null });
  return { file, folder: f?.folder ?? null, items: r.items, dropped: r.dropped, words: r.words, customer: c ? c.short || c.name : null,
    command: `Διάβασε το αρχείο ${file} και κάνε την εργασία που περιγράφει. Είναι πλήρες πακέτο, μην ψάξεις αλλού για πληροφορίες.` };
}
