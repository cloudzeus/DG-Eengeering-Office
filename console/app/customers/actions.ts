'use server';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { PrismaClient } from '@prisma/client';
import { db as rawDb, upsertChunk } from '@/lib/rag.mjs';
import { latinId, looksSecret, scopeOf } from '@/lib/customers.mjs';
import { extractText } from '@/lib/extract';
import { appendAudit } from '@/lib/audit';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const run = promisify(execFile);
const db = () => rawDb() as PrismaClient; // το rag.mjs δεν έχει τύπους
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const words = (v: string) => v.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
/** «κολλερ, hdc» → κολλερ|hdc, για να ταιριάζει σε ονόματα έργων και φακέλων. */
const rx = (v: string) => v.split(/[,|\n]+/).map((x) => x.trim().toLowerCase().replace(/[.*+?^${}()[\]\\]/g, '\\$&')).filter(Boolean).join('|');
const afmBad = (v: string) => !!v && !/^\d{9}$/.test(v);
const go = (id: string, kind: 'ok' | 'err', msg: string): never => { revalidatePath('/customers'); revalidatePath(`/customers/${id}`); redirect(`/customers/${id}?${kind}=${encodeURIComponent(msg)}`); };
const audit = (action: string, id: string, note: string) => appendAudit({ agent: 'console-operator', action, scope: scopeOf(id), refs: [`Customer:${id}`], note, approval: 'operator click' });

/** Ξαναγράφει τις εγγραφές του πελάτη στη μνήμη. Με NAS και DGproject όταν online, αλλιώς μόνο από τη βάση και τα αρχεία μνήμης. */
async function sync(id: string, online: boolean) {
  const args = ['--env-file=.env.local', 'scripts/sync-customers.mjs', '--only', id, ...(online ? [] : ['--offline'])];
  const { stdout } = await run(process.execPath, args, { cwd: process.cwd(), timeout: 170_000, env: { ...process.env, NODE_NO_WARNINGS: '1' } });
  return stdout.trim().split('\n').pop() ?? '';
}
/** Μετά από κάθε αλλαγή στοιχείων: φρεσκάρισμα στο παρασκήνιο, χωρίς να περιμένει η οθόνη. */
const refresh = (id: string) => { void sync(id, false).catch(() => {}); };

export type WizardInput = {
  name: string; short: string; keyAccount: boolean; match: string; nasFolder: string; loadNow: boolean;
  companies: { name: string; afm: string; domains: string }[];
  projects: { name: string; company: number | null; repos: string[]; pmsProjectId: string }[];
  contacts: { name: string; role: string; email: string; phone: string }[];
};

/** Οδηγός νέου πελάτη: τα γράφει όλα μαζί ή τίποτα. */
export async function createCustomerAction(w: WizardInput): Promise<{ id?: string; error?: string; memory?: string }> {
  const id = latinId(w.short || w.name);
  if (!w.name.trim() || !id) return { error: 'Γράψε το όνομα του πελάτη.' };
  const companies = w.companies.filter((c) => c.name.trim()), projects = w.projects.filter((p) => p.name.trim()), contacts = w.contacts.filter((c) => c.name.trim());
  const bad = companies.find((c) => afmBad(c.afm.trim()));
  if (bad) return { error: `Το ΑΦΜ της «${bad.name}» πρέπει να έχει 9 ψηφία.` };
  const p = db();
  if (await p.customer.findUnique({ where: { id } })) return { error: `Υπάρχει ήδη πελάτης με αυτό το σύντομο όνομα (${id}).` };
  const taken = new Set((await p.customerProject.findMany({ select: { id: true } })).map((x) => x.id));
  try {
    await p.$transaction(async (tx) => {
      await tx.customer.create({ data: { id, name: w.name.trim(), short: (w.short || w.name).trim(), keyAccount: w.keyAccount, match: rx(w.match), pathMatch: rx(w.match), nasFolder: w.nasFolder.trim() || null, validation: 'confirmed', source: `Ιδιοκτήτης, οδηγός νέου πελάτη ${new Date().toISOString().slice(0, 10)}` } });
      const ids: string[] = [];
      for (const c of companies) ids.push((await tx.customerCompany.create({ data: { customerId: id, name: c.name.trim(), afm: c.afm.trim() || null, domains: words(c.domains.toLowerCase().replaceAll('@', '')) } })).id);
      for (const pr of projects) {
        let pid = `${id}-${latinId(pr.name)}`; while (taken.has(pid)) pid += '-2'; taken.add(pid);
        await tx.customerProject.create({ data: { id: pid, customerId: id, companyId: pr.company == null ? null : ids[pr.company] ?? null, name: pr.name.trim(), repos: pr.repos, pmsProjectId: pr.pmsProjectId || null, validation: 'confirmed' } });
      }
      for (const c of contacts) await tx.customerContact.create({ data: { customerId: id, name: c.name.trim(), role: c.role.trim() || null, email: c.email.trim().toLowerCase() || null, phone: c.phone.trim() || null } });
    });
  } catch (e) { return { error: e instanceof Error ? e.message.slice(0, 200) : String(e) }; }
  audit('customer.create', id, `${companies.length} εταιρίες, ${projects.length} έργα, ${contacts.length} άτομα`);
  let memory = 'Η μνήμη θα φορτωθεί στην επόμενη καθημερινή ενημέρωση.';
  if (w.loadNow) try { memory = await sync(id, true); } catch (e) { memory = `Ο πελάτης αποθηκεύτηκε, αλλά η μνήμη δεν φορτώθηκε: ${e instanceof Error ? e.message.slice(0, 160) : e}`; }
  revalidatePath('/customers');
  return { id, memory };
}

export async function customerAction(fd: FormData) {
  const id = s(fd, 'id');
  await db().customer.update({ where: { id }, data: { name: s(fd, 'name'), short: s(fd, 'short') || s(fd, 'name'), keyAccount: fd.get('keyAccount') === 'on', match: s(fd, 'match'), pathMatch: s(fd, 'pathMatch'), nasFolder: s(fd, 'nasFolder') || null, notes: s(fd, 'notes') || null } });
  audit('customer.update', id, 'στοιχεία πελάτη'); refresh(id); go(id, 'ok', 'Τα στοιχεία αποθηκεύτηκαν');
}

export async function companyAction(fd: FormData) {
  const id = s(fd, 'customerId'), cid = s(fd, 'companyId'), afm = s(fd, 'afm'), name = s(fd, 'name'), p = db();
  if (fd.get('_delete')) { await p.customerCompany.delete({ where: { id: cid } }); audit('customer.company.delete', id, name); refresh(id); go(id, 'ok', 'Η εταιρία σβήστηκε. Τα έργα της έμειναν χωρίς εταιρία'); }
  if (!name) go(id, 'err', 'Γράψε την επωνυμία.');
  if (afmBad(afm)) go(id, 'err', 'Το ΑΦΜ πρέπει να έχει 9 ψηφία.');
  const data = { name, afm: afm || null, domains: words(s(fd, 'domains').toLowerCase().replaceAll('@', '')), notes: s(fd, 'notes') || null };
  if (cid) await p.customerCompany.update({ where: { id: cid }, data }); else await p.customerCompany.create({ data: { ...data, customerId: id } });
  audit('customer.company.save', id, name); refresh(id); go(id, 'ok', `Αποθηκεύτηκε η εταιρία ${name}`);
}

export async function projectAction(fd: FormData) {
  const id = s(fd, 'customerId'), pid = s(fd, 'projectId'), name = s(fd, 'name'), p = db();
  if (fd.get('_delete')) { await p.customerProject.delete({ where: { id: pid } }); await p.$executeRawUnsafe(`UPDATE "MemoryChunk" SET project = NULL WHERE customer = $1 AND project = $2`, id, pid); audit('customer.project.delete', id, name); refresh(id); go(id, 'ok', 'Το έργο σβήστηκε. Η γνώση του έμεινε στον πελάτη'); }
  if (!name) go(id, 'err', 'Γράψε το όνομα του έργου.');
  const data = { name, companyId: s(fd, 'companyId') || null, repos: words(s(fd, 'repos')), pmsProjectId: s(fd, 'pmsProjectId') || null, nasPath: s(fd, 'nasPath') || null, notes: s(fd, 'notes') || null, validation: 'confirmed' };
  if (pid) await p.customerProject.update({ where: { id: pid }, data });
  else { let nid = `${id}-${latinId(name)}`; while (await p.customerProject.findUnique({ where: { id: nid } })) nid += '-2'; await p.customerProject.create({ data: { ...data, id: nid, customerId: id } }); }
  audit('customer.project.save', id, name); refresh(id); go(id, 'ok', `Αποθηκεύτηκε το έργο ${name}`);
}

export async function contactAction(fd: FormData) {
  const id = s(fd, 'customerId'), cid = s(fd, 'contactId'), name = s(fd, 'name'), p = db();
  if (fd.get('_delete')) { await p.customerContact.delete({ where: { id: cid } }); audit('customer.contact.delete', id, 'άτομο'); refresh(id); go(id, 'ok', 'Το άτομο σβήστηκε'); }
  if (!name) go(id, 'err', 'Γράψε το όνομα.');
  const data = { name, role: s(fd, 'role') || null, email: s(fd, 'email').toLowerCase() || null, phone: s(fd, 'phone') || null };
  if (cid) await p.customerContact.update({ where: { id: cid }, data }); else await p.customerContact.create({ data: { ...data, customerId: id } });
  audit('customer.contact.save', id, 'άτομο'); refresh(id); go(id, 'ok', `Αποθηκεύτηκε: ${name}`);
}

/** Repo που «ίσως είναι δικό του»: ή μπαίνει σε έργο, ή φεύγει από τη λίστα. */
export async function repoAction(fd: FormData) {
  const id = s(fd, 'customerId'), repo = s(fd, 'repo'), pid = s(fd, 'projectId'), p = db();
  const c = await p.customer.findUniqueOrThrow({ where: { id } });
  if (fd.get('verdict') === 'yes' && !pid) go(id, 'err', `Διάλεξε σε ποιο έργο ανήκει το ${repo}.`);
  await p.customer.update({ where: { id }, data: { maybeRepos: c.maybeRepos.filter((r) => r !== repo) } });
  if (fd.get('verdict') === 'yes') await p.customerProject.update({ where: { id: pid }, data: { repos: { push: repo } } });
  audit('customer.repo', id, `${repo}: ${fd.get('verdict') === 'yes' ? 'δικό του, ' + pid : 'όχι δικό του'}`); refresh(id);
  go(id, 'ok', fd.get('verdict') === 'yes' ? `Το ${repo} δέθηκε στο έργο` : `Το ${repo} δεν είναι δικό του`);
}

export async function syncAction(fd: FormData) {
  const id = s(fd, 'customerId'); let msg = '', kind: 'ok' | 'err' = 'ok';
  try { msg = await sync(id, true); } catch (e) { kind = 'err'; msg = `Η ενημέρωση απέτυχε: ${e instanceof Error ? e.message.slice(0, 200) : e}`; }
  audit('customer.sync', id, msg); go(id, kind, msg);
}

const FEED: Record<string, string> = { spec: 'προδιαγραφή', meeting: 'συνάντηση', decision: 'απόφαση', mail: 'αλληλογραφία', note: 'σημείωση' };

/** Οδηγός τροφοδοσίας: κείμενο ή αρχείο γίνεται αρχείο μνήμης του πελάτη (git-ignored) και μπαίνει αμέσως στην αναζήτηση. */
export async function feedAction(fd: FormData): Promise<{ ok?: string; error?: string }> {
  const id = s(fd, 'customerId'), pid = s(fd, 'projectId') || null, kind = FEED[s(fd, 'kind')] ? s(fd, 'kind') : 'note', title = s(fd, 'title'), from = s(fd, 'from'), day = s(fd, 'date') || new Date().toISOString().slice(0, 10);
  const file = fd.get('file') as File | null;
  let text = s(fd, 'text');
  if (file && file.size) { try { const t = await extractText(file.name, Buffer.from(await file.arrayBuffer())); if (!t) return { error: 'Από αυτό το αρχείο δεν βγαίνει κείμενο. Δέχομαι PDF, txt, md, csv, html, eml.' }; text = text ? `${text}\n\n${t}` : t; } catch { return { error: 'Το αρχείο δεν διαβάστηκε.' }; } }
  if (!title) return { error: 'Δώσε έναν τίτλο.' };
  if (text.length < 20) return { error: 'Γράψε το κείμενο ή διάλεξε αρχείο.' };
  if (looksSecret(text)) return { error: 'Το κείμενο φαίνεται να έχει κωδικό ή κλειδί. Οι κωδικοί δεν μπαίνουν στη μνήμη: σβήσ\'τον και ξαναδοκίμασε.' };
  const c = await db().customer.findUnique({ where: { id }, include: { projects: true } });
  if (!c) return { error: 'Ο πελάτης δεν βρέθηκε.' };
  const pr = c.projects.find((x) => x.id === pid), parts: string[] = [];
  for (let i = 0; i < text.length && parts.length < 40; i += 3000) parts.push(text.slice(i, i + 3200));
  const base = `${day}-${kind}-${latinId(title) || 'keimeno'}`, dir = path.join(OFFICE, 'memory/customers', id, 'feed');
  fs.mkdirSync(dir, { recursive: true });
  for (const [i, body] of parts.entries()) {
    const name = parts.length > 1 ? `${base}-p${i + 1}` : base, rel = `memory/customers/${id}/feed/${name}.md`;
    const full = `${c.short} · ${FEED[kind]} · ${title}${parts.length > 1 ? ` (${i + 1}/${parts.length})` : ''}`;
    const head = `${FEED[kind][0].toUpperCase()}${FEED[kind].slice(1)} της ${day}${pr ? `, έργο «${pr.name}»` : ''}${from ? `. Από: ${from}` : ''}.`;
    fs.writeFileSync(path.join(OFFICE, rel), `---\nid: customer-${id}-${name}\ntitle: ${full}\ncategory: customer-${kind}\nscope_customer: ${id}\n${pr ? `project: ${pr.id}\n` : ''}source_ref: ${from || 'ιδιοκτήτης'}${file?.size ? ` · ${file.name}` : ''}\ncreated: ${day}\nvalidation: confirmed\nsensitivity: customer\n---\n${head}\n\n${body}\n`);
    await upsertChunk({ kind: 'customer', sourceRef: rel, title: full, body: `${head}\n\n${body}`.slice(0, 3500), scope: scopeOf(id), customer: id, project: pr?.id ?? null });
  }
  audit('customer.feed', id, `${FEED[kind]}: ${title} (${parts.length} μέρη)`);
  revalidatePath(`/customers/${id}`);
  return { ok: `Μπήκε στη μνήμη του πελάτη${pr ? `, στο έργο «${pr.name}»` : ''}: ${parts.length} ${parts.length === 1 ? 'κομμάτι' : 'κομμάτια'}.` };
}
