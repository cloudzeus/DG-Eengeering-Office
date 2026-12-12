'use server';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { revalidatePath } from 'next/cache';
import type { PrismaClient } from '@prisma/client';
import { db as rawDb } from '@/lib/rag.mjs';
import { norm, latinId } from '@/lib/customers.mjs';
import { readJson, writeJson, INBOX, ALIASES, TASKS, SEEN, audit } from '@/lib/transcripts-io.mjs';
import { NEW } from '@/lib/transcripts.mjs';
import type { Proposal } from '@/lib/transcripts.mjs';

const db = () => rawDb() as PrismaClient; // το rag.mjs δεν έχει τύπους
const run = promisify(execFile);
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
type Res = { ok?: string; error?: string };

/** Το γράψιμο γίνεται από το ίδιο script με το ημερήσιο job: εκεί δουλεύει το ανέβασμα στο NAS
 *  (ο bundler του Next δεν φορτώνει στο runtime το module του Synology, που ζει έξω από το project). */
async function sync(args: string[]) {
  const { stdout } = await run(process.execPath, ['--env-file=.env.local', 'scripts/sync-transcripts.mjs', ...args], { cwd: process.cwd(), timeout: 170_000, env: { ...process.env, NODE_NO_WARNINGS: '1' } });
  return stdout.trim().split('\n').pop() ?? '';
}

/** Ο ιδιοκτήτης λέει σε ποιον πελάτη/έργο ανήκει μια συνομιλία και ποιος είναι κάθε ομιλητής. */
export async function assignAction(fd: FormData): Promise<Res> {
  const id = s(fd, 'id'), customerId = s(fd, 'customerId'), projectId = s(fd, 'projectId');
  if (!id || !customerId) return { error: 'Διάλεξε πελάτη.' };
  const inbox = readJson(INBOX(), []) as { id: string; speakers?: string[] }[];
  const item = inbox.find((x) => x.id === id);
  if (!item) return { error: 'Αυτή η συνομιλία δεν είναι πια στην ουρά.' };

  const customer = await db().customer.findUnique({ where: { id: customerId }, include: { contacts: true } });
  if (!customer) return { error: 'Ο πελάτης δεν βρέθηκε.' };

  // «Ποιος είναι ο ομιλητής Χ»: μένει ως αντιστοίχιση, ώστε την επόμενη φορά να γίνει μόνο του.
  const aliases = readJson(ALIASES(), {}) as Record<string, { customerId: string; contactId: string }>;
  let learned = 0;
  for (const name of item.speakers ?? []) {
    const contactId = s(fd, `speaker:${name}`);
    if (!contactId || !customer.contacts.some((p) => p.id === contactId)) continue;
    aliases[norm(name)] = { customerId, contactId }; learned++;
  }
  if (learned) writeJson(ALIASES(), aliases);

  try {
    const line = await sync(['--assign', id, '--customer', customerId, ...(projectId ? ['--project', projectId] : [])]);
    revalidatePath('/transcripts'); revalidatePath(`/customers/${customerId}`);
    return { ok: `${line}${learned ? ` Θυμάμαι ${learned === 1 ? 'έναν ομιλητή' : `${learned} ομιλητές`}.` : ''}` };
  } catch (e) {
    const err = e as { stderr?: string; message?: string };
    return { error: (err.stderr || err.message || 'άγνωστο σφάλμα').trim().split('\n').pop()!.slice(0, 300) };
  }
}

/** Δεν αφορά δουλειά: βγαίνει από την ουρά και δεν ξαναμπαίνει (το αρχείο μένει στο MacWhisper). */
export async function dismissAction(fd: FormData): Promise<Res> {
  const id = s(fd, 'id');
  const inbox = readJson(INBOX(), []) as { id: string; title: string }[];
  const item = inbox.find((x) => x.id === id);
  writeJson(INBOX(), inbox.filter((x) => x.id !== id));
  audit('transcript.dismissed', item?.title ?? id, [`macwhisper:${id}`]);
  revalidatePath('/transcripts');
  return { ok: 'Βγήκε από την ουρά.' };
}

/** «Φέρε τις νέες τώρα»: τρέχει τον ίδιο συγχρονισμό που τρέχει και το ημερήσιο job. */
export async function refreshAction(): Promise<Res> {
  try {
    const line = await sync([]);
    revalidatePath('/transcripts');
    return { ok: line || 'Έγινε.' };
  } catch (e) {
    return { error: `Ο συγχρονισμός απέτυχε: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}` };
  }
}

/**
 * Νέο έργο στο DGproject, όταν ο πελάτης δεν έχει πού να μπουν οι εργασίες — και δέσιμο με το
 * μητρώο του πελάτη, ώστε την επόμενη φορά να προτείνεται μόνο του.
 */
async function newPmsProject(name: string, p: Proposal) {
  const { callTool } = await import('@/lib/dgproject-mcp.mjs');
  const c = await db().customer.findUnique({ where: { id: p.customerId }, select: { short: true } });
  const created = await callTool('create_project', {
    name: name.slice(0, 200),
    description: `Έργο του πελάτη ${c?.short ?? p.customerId}. Άνοιξε από τη συνομιλία «${p.conversation}» (${p.day}).`,
    status: 'active', is_internal: false,
  }) as { id?: string; name?: string };
  if (!created?.id) throw new Error('το DGproject δεν επέστρεψε id');
  let linked = false;
  try { // το μητρώο του πελάτη: αν αποτύχει, η εργασία έχει ήδη πού να πάει
    const base = latinId(`${p.customerId}-${name}`) || `${p.customerId}-ergo`;
    let id = base;
    for (let i = 2; await db().customerProject.findUnique({ where: { id } }); i++) id = `${base}-${i}`;
    await db().customerProject.create({ data: { id, customerId: p.customerId, name: name.slice(0, 200), pmsProjectId: created.id, validation: 'confirmed' } });
    linked = true;
  } catch { /* το έργο στο DGproject υπάρχει· το δέσιμο γίνεται και από τη σελίδα του πελάτη */ }
  audit('transcript.project.created', `${name} → DGproject ${created.id}`, [`Customer:${p.customerId}`, `pms:${created.id}`]);
  return { id: created.id, name: created.name ?? name, linked };
}

/** Οι προτεινόμενες εργασίες που ενέκρινε ο ιδιοκτήτης γίνονται πραγματικές εργασίες στο DGproject. */
export async function createTasksAction(fd: FormData): Promise<Res> {
  const ids = fd.getAll('id').map(String).filter(Boolean);
  let pmsProjectId = s(fd, 'pmsProjectId');
  const newName = s(fd, 'newProjectName');
  if (!ids.length) return { error: 'Διάλεξε τουλάχιστον μία εργασία.' };
  if (!pmsProjectId) return { error: 'Διάλεξε έργο στο DGproject.' };
  if (pmsProjectId === NEW && !newName) return { error: 'Δώσε όνομα για το νέο έργο.' };
  const { callTool } = await import('@/lib/dgproject-mcp.mjs');
  const all = readJson(TASKS(), []) as Proposal[];
  const mine = all.filter((x) => ids.includes(x.id) && x.status === 'proposed');
  if (!mine.length) return { error: 'Αυτές οι εργασίες έχουν ήδη κριθεί.' };

  let madeProject = '';
  if (pmsProjectId === NEW) {
    try {
      const created = await newPmsProject(newName, mine[0]);
      pmsProjectId = created.id; madeProject = ` Άνοιξε νέο έργο «${created.name}»${created.linked ? ' και δέθηκε με τον πελάτη' : ''}.`;
    } catch (e) { return { error: `Το νέο έργο δεν δημιουργήθηκε: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}` }; }
  }

  let made = 0; const failed: string[] = [];
  for (const p of mine) {
    const where = (readJson(SEEN(), {}) as Record<string, { where?: string }>)[p.sessionId]?.where;
    const description = [p.why, p.who ? `Ανέλαβε: ${p.who}` : '', `Από τη συνομιλία «${p.conversation}» (${p.day}).`, where ? `Μνήμη: ${where}` : ''].filter(Boolean).join('\n\n');
    try {
      const r = await callTool('create_task', { project_id: pmsProjectId, title: p.title.slice(0, 480), description, priority: 'medium' }) as { id?: string };
      p.status = 'created'; p.taskId = r?.id ?? null; p.pmsProjectId = pmsProjectId; made++;
      audit('transcript.task.created', `${p.title} → ${pmsProjectId}`, [`Customer:${p.customerId}`, `macwhisper:${p.sessionId}`, r?.id ? `task:${r.id}` : null]);
    } catch (e) { failed.push(`${p.title}: ${e instanceof Error ? e.message.slice(0, 120) : String(e)}`); }
  }
  writeJson(TASKS(), all);
  revalidatePath('/transcripts'); revalidatePath(`/customers/${mine[0].customerId}`);
  if (!made) return { error: `Δεν μπήκε καμία: ${failed[0] ?? 'άγνωστο σφάλμα'}` };
  return { ok: `${made === 1 ? 'Μπήκε 1 εργασία' : `Μπήκαν ${made} εργασίες`} στο DGproject.${madeProject}${failed.length ? ` Απέτυχαν ${failed.length}: ${failed[0]}` : ''}` };
}

/** Μια πρόταση που δεν θέλουμε: μένει καταγεγραμμένη ως απορριφθείσα, δεν ξαναεμφανίζεται. */
export async function rejectTaskAction(fd: FormData): Promise<Res> {
  const ids = fd.getAll('id').map(String).filter(Boolean);
  const all = readJson(TASKS(), []) as Proposal[];
  let n = 0;
  for (const p of all) if (ids.includes(p.id) && p.status === 'proposed') { p.status = 'rejected'; n++; }
  writeJson(TASKS(), all);
  audit('transcript.task.rejected', `${n} προτάσεις`, ids);
  revalidatePath('/transcripts');
  return { ok: n ? `${n === 1 ? 'Η πρόταση απορρίφθηκε' : `${n} προτάσεις απορρίφθηκαν`}.` : 'Τίποτα δεν άλλαξε.' };
}
