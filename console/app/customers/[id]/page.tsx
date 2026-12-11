import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCustomer, memoryOf, pmsProjects, type CustomerFull } from '@/lib/customers-view';
import { pendingOf } from '@/lib/customers.mjs';
import Modal from '@/app/components/Modal';
import FeedWizard from '@/app/components/FeedWizard';
import { btnDanger, btnPrimary, btnQuiet, card, Chip, Field, field, Icon } from '@/app/components/ui';
import { companyAction, contactAction, customerAction, projectAction, repoAction, syncAction } from '../actions';

export const dynamic = 'force-dynamic';
type Company = CustomerFull['companies'][number];
type Project = CustomerFull['projects'][number];
type Contact = CustomerFull['contacts'][number];
const small = `${btnQuiet} !min-h-[44px] !px-3`;

function CompanyForm({ c, co }: { c: CustomerFull; co?: Company }) {
  return (
    <form action={companyAction} className="grid gap-4">
      <input type="hidden" name="customerId" value={c.id} /><input type="hidden" name="companyId" value={co?.id ?? ''} />
      <Field label="Επωνυμία"><input name="name" required defaultValue={co?.name} className={field} /></Field>
      <Field label="ΑΦΜ" hint="9 ψηφία. Με το ΑΦΜ αναγνωρίζω τιμολόγια και έγγραφα αυτής της εταιρίας."><input name="afm" inputMode="numeric" pattern="\d{9}" defaultValue={co?.afm ?? ''} className={field} /></Field>
      <Field label="Email domains" hint="Π.χ. kolleris.com. Ό,τι έρχεται από αυτά τα domains το δένω με αυτόν τον πελάτη."><input name="domains" defaultValue={co?.domains.join(', ')} className={field} /></Field>
      <Field label="Σημειώσεις"><textarea name="notes" rows={2} defaultValue={co?.notes ?? ''} className={field} /></Field>
      <div className="flex flex-wrap gap-2 justify-end">
        {co && <button name="_delete" value="1" formNoValidate data-confirm={`Να σβηστεί η εταιρία ${co.name}; Τα έργα της θα μείνουν χωρίς εταιρία.`} className={`${btnDanger} mr-auto`}>Σβήσιμο</button>}
        <button className={btnPrimary}>Αποθήκευση</button>
      </div>
    </form>
  );
}

function ProjectForm({ c, pr, companyId, pms }: { c: CustomerFull; pr?: Project; companyId?: string | null; pms: { id: string; name: string }[] }) {
  return (
    <form action={projectAction} className="grid gap-4">
      <input type="hidden" name="customerId" value={c.id} /><input type="hidden" name="projectId" value={pr?.id ?? ''} />
      <Field label="Όνομα έργου"><input name="name" required defaultValue={pr?.name} className={field} /></Field>
      <Field label="Εταιρία">
        <select name="companyId" defaultValue={pr?.companyId ?? companyId ?? ''} className={field}><option value="">Δεν ξέρω ακόμη</option>{c.companies.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </Field>
      <Field label="Repos" hint="Ονόματα repos του GitHub, χωρισμένα με κόμμα. Η ανάλυση κάθε repo δένεται με αυτό το έργο."><textarea name="repos" rows={2} defaultValue={pr?.repos.join(', ')} className={field} /></Field>
      <Field label="Έργο στο DGproject" hint="Από εκεί διαβάζω τις εργασίες του έργου.">
        <select name="pmsProjectId" defaultValue={pr?.pmsProjectId ?? ''} className={field}><option value="">Κανένα</option>{pms.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </Field>
      <Field label="Υποφάκελος στο NAS" hint={c.nasFolder ? `Μέσα στο ${c.nasFolder}` : 'Ο πελάτης δεν έχει ακόμη φάκελο στο NAS.'}><input name="nasPath" defaultValue={pr?.nasPath ?? ''} className={field} /></Field>
      <Field label="Σημειώσεις"><textarea name="notes" rows={2} defaultValue={pr?.notes ?? ''} className={field} /></Field>
      <div className="flex flex-wrap gap-2 justify-end">
        {pr && <button name="_delete" value="1" formNoValidate data-confirm={`Να σβηστεί το έργο ${pr.name}; Η γνώση του μένει στον πελάτη.`} className={`${btnDanger} mr-auto`}>Σβήσιμο</button>}
        <button className={btnPrimary}>{pr && pr.validation !== 'confirmed' ? 'Σωστό, αποθήκευση' : 'Αποθήκευση'}</button>
      </div>
    </form>
  );
}

function ContactForm({ c, p }: { c: CustomerFull; p?: Contact }) {
  return (
    <form action={contactAction} className="grid gap-4">
      <input type="hidden" name="customerId" value={c.id} /><input type="hidden" name="contactId" value={p?.id ?? ''} />
      <Field label="Ονοματεπώνυμο"><input name="name" required defaultValue={p?.name} className={field} /></Field>
      <Field label="Ρόλος" hint="Π.χ. ιδιοκτήτης, λογιστήριο, υπεύθυνος e-shop."><input name="role" defaultValue={p?.role ?? ''} className={field} /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={p?.email ?? ''} className={field} /></Field>
      <Field label="Τηλέφωνο"><input name="phone" type="tel" defaultValue={p?.phone ?? ''} className={field} /></Field>
      <div className="flex flex-wrap gap-2 justify-end">
        {p && <button name="_delete" value="1" formNoValidate data-confirm={`Να σβηστεί ο/η ${p.name};`} className={`${btnDanger} mr-auto`}>Σβήσιμο</button>}
        <button className={btnPrimary}>Αποθήκευση</button>
      </div>
    </form>
  );
}

function ProjectRow({ c, pr, n, pms }: { c: CustomerFull; pr: Project; n: number; pms: { id: string; name: string }[] }) {
  const ok = pr.validation === 'confirmed';
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 border-t border-neutral-16">
      <span className="text-neutral-60"><Icon name="box" size={18} /></span>
      <div className="flex-1 min-w-[12rem]">
        <div className="text-body font-semibold">{pr.name}</div>
        <div className="text-body-sm text-neutral-60">{pr.repos.length} repos · {n ? `${n} γνώσεις` : 'καμία γνώση ακόμη'} · {pr.pmsProjectId ? 'έχει έργο στο DGproject' : 'χωρίς έργο στο DGproject'}</div>
      </div>
      {ok ? <Chip tone="bg-success-50 text-success-500" icon="check">Ελεγμένο</Chip> : <Chip tone="bg-warning-50 text-warning-500" icon="alert">Πρόταση, θέλει έλεγχο</Chip>}
      <Modal label={ok ? 'Αλλαγή' : 'Έλεγξε'} title={pr.name} className={small}><ProjectForm c={c} pr={pr} pms={pms} /></Modal>
    </li>
  );
}

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params, sp = await searchParams;
  const c = await getCustomer(id);
  if (!c) notFound();
  const mem = await memoryOf(id), pms = pmsProjects(), todo = pendingOf(c);
  const count = (pid: string | null) => mem.byProject.find((r) => r.project === pid)?.n ?? 0;
  const orphan = c.projects.filter((p) => !p.companyId || !c.companies.some((x) => x.id === p.companyId));
  const bars = [...c.projects.map((p) => ({ name: p.name, n: count(p.id) })), { name: 'Γενικά του πελάτη (αρχεία, στοιχεία)', n: count(null) }].sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...bars.map((b) => b.n)), empty = bars.filter((b) => !b.n).length;

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-6 py-3 border-b border-neutral-20 bg-neutral-0/90 backdrop-blur sticky top-0 z-10">
        <Link href="/customers" className="inline-flex items-center min-h-[44px] text-body-sm text-sisyphus-600 hover:underline">← Πελάτες</Link>
        <span className="font-semibold">{c.short}</span>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-auto">
          <form action={syncAction}><input type="hidden" name="customerId" value={c.id} /><button className={btnQuiet} title="Ξαναδιαβάζει τον φάκελο στο NAS και τις εργασίες του DGproject"><Icon name="refresh" />Ενημέρωση μνήμης</button></form>
          <FeedWizard customer={{ id: c.id, short: c.short }} projects={c.projects.map((p) => ({ id: p.id, name: p.name }))} people={c.contacts.map((p) => p.name)} />
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-[minmax(0,1fr)] gap-4">
        {sp.ok && <p role="status" className="rounded-lg bg-success-50 text-success-500 px-4 py-3 text-body-sm font-semibold">{sp.ok}</p>}
        {sp.err && <p role="alert" className="rounded-lg bg-danger-50 text-danger-500 px-4 py-3 text-body-sm font-semibold">{sp.err}</p>}

        <section className="flex flex-wrap items-center gap-4">
          <div className="grid place-items-center w-12 h-12 rounded-full bg-sisyphus-50 text-sisyphus-700 font-semibold">{c.short.slice(0, 2).toUpperCase()}</div>
          <div className="flex-1 min-w-[14rem]">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-title-3 font-semibold">{c.name}</h1>{c.keyAccount && <Chip tone="bg-success-50 text-success-500" icon="star">Βασικός πελάτης</Chip>}</div>
            <p className="text-body-sm text-neutral-60">{c.companies.length} {c.companies.length === 1 ? 'εταιρία' : 'εταιρίες'} · {c.projects.length} έργα · {c.nasFolder ? `φάκελος NAS ${c.nasFolder}` : 'χωρίς φάκελο στο NAS'}</p>
          </div>
          <Modal label="Στοιχεία" icon="edit" title="Στοιχεία πελάτη" className={btnQuiet}>
            <form action={customerAction} className="grid gap-4">
              <input type="hidden" name="id" value={c.id} />
              <Field label="Όνομα πελάτη"><input name="name" required defaultValue={c.name} className={field} /></Field>
              <Field label="Πώς τον λέμε"><input name="short" defaultValue={c.short} className={field} /></Field>
              <label className="flex items-center gap-3 min-h-[44px] text-body"><input type="checkbox" name="keyAccount" defaultChecked={c.keyAccount} className="w-5 h-5" />Βασικός πελάτης</label>
              <Field label="Λέξεις που τον προδίδουν" hint="Χωρισμένες με |. Αν ένα όνομα έργου ή κείμενο έχει μία από αυτές, καταλαβαίνω ότι είναι δικό του."><input name="match" defaultValue={c.match} className={field} /></Field>
              <Field label="Λέξεις σε ονόματα φακέλων" hint="Χωρισμένες με |. Για να δένω τις σημειώσεις των έργων του."><input name="pathMatch" defaultValue={c.pathMatch} className={field} /></Field>
              <Field label="Φάκελος στο NAS"><input name="nasFolder" defaultValue={c.nasFolder ?? ''} placeholder="/home/CUSTOMERS/ONOMA" className={field} /></Field>
              <Field label="Σημειώσεις"><textarea name="notes" rows={3} defaultValue={c.notes ?? ''} className={field} /></Field>
              <div className="flex justify-end"><button className={btnPrimary}>Αποθήκευση</button></div>
            </form>
          </Modal>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className={card}><div className="text-body-sm text-neutral-60 flex items-center gap-2"><Icon name="memory" />Γνώσεις στη μνήμη</div><div className="text-title-2 font-semibold tabular-nums">{mem.total}</div><p className="text-body-sm text-neutral-60">{mem.total ? 'Όταν ρωτάς για αυτόν τον πελάτη, ψάχνω μόνο εδώ.' : 'Πάτα «Ενημέρωση μνήμης» για να φορτωθούν.'}</p></div>
          <div className={card}><div className="text-body-sm text-neutral-60 flex items-center gap-2"><Icon name="folder" />Φάκελοι στο NAS</div><div className="text-title-2 font-semibold tabular-nums">{mem.nasFolders}</div><p className="text-body-sm text-neutral-60">{mem.nasFolders ? 'Ξέρω τι έχει ο καθένας, όχι το περιεχόμενο των αρχείων.' : c.nasFolder ? 'Δεν έχουν διαβαστεί ακόμη.' : 'Όρισε φάκελο στα «Στοιχεία».'}</p></div>
          <div className={`${card} ${todo.length ? '!bg-warning-50 !border-warning-500/30' : '!bg-success-50 !border-success-500/30'}`}><div className={`text-body-sm flex items-center gap-2 ${todo.length ? 'text-warning-500' : 'text-success-500'}`}><Icon name={todo.length ? 'alert' : 'check'} />Περιμένουν εσένα</div><div className={`text-title-2 font-semibold tabular-nums ${todo.length ? 'text-warning-500' : 'text-success-500'}`}>{todo.length}</div><p className="text-body-sm text-neutral-70">{todo.length ? <a href="#todo" className="inline-flex items-center min-h-[44px] underline">Δες τι λείπει ή θέλει έλεγχο</a> : 'Όλα είναι δεμένα και ελεγμένα.'}</p></div>
        </section>

        <section className={card} aria-label="Γνώση ανά έργο">
          <h2 className="text-subtitle font-semibold">Πόση γνώση έχει κάθε έργο</h2>
          <p className="text-body-sm text-neutral-60 mb-3">{empty ? `${empty} ${empty === 1 ? 'έργο δεν έχει' : 'έργα δεν έχουν'} τίποτα ακόμη. Βάλε προδιαγραφές ή σημειώσεις με την «Τροφοδοσία μνήμης».` : 'Όλα τα έργα έχουν γνώση. Όσο μακρύτερη η μπάρα, τόσο περισσότερα ξέρω.'}</p>
          <ul className="grid gap-2">{bars.map((b) => (
            <li key={b.name} className="grid grid-cols-[minmax(0,8rem)_1fr_2rem] sm:grid-cols-[minmax(0,14rem)_1fr_2.5rem] items-center gap-3 text-body-sm">
              <span className="truncate" title={b.name}>{b.name}</span>
              <span className="h-3 rounded-full bg-neutral-10"><span className="block h-3 rounded-full bg-sisyphus-500" style={{ width: `${(b.n / max) * 100}%` }} /></span>
              <span className={`text-right tabular-nums font-semibold ${b.n ? '' : 'text-warning-500'}`}>{b.n}</span>
            </li>))}
          </ul>
        </section>

        {c.companies.map((co) => {
          const mine = c.projects.filter((p) => p.companyId === co.id);
          return (
            <section key={co.id} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-subtitle font-semibold flex items-center gap-2 flex-1 min-w-[12rem]"><Icon name="building" size={18} />{co.name}</h2>
                {co.afm ? <Chip>ΑΦΜ {co.afm}</Chip> : <Chip tone="bg-warning-50 text-warning-500" icon="alert">Λείπει ΑΦΜ</Chip>}
                <Modal label={co.afm && co.domains.length ? 'Αλλαγή' : 'Συμπλήρωσε'} title={co.name} className={small}><CompanyForm c={c} co={co} /></Modal>
              </div>
              <p className="text-body-sm text-neutral-60 mt-1">{co.domains.length ? `Email: ${co.domains.map((d) => '@' + d).join(', ')}` : 'Δεν έχει email domain. Με το domain αναγνωρίζω μόνος μου από ποιον ήρθε ένα μήνυμα.'}</p>
              <ul className="mt-3">{mine.map((pr) => <ProjectRow key={pr.id} c={c} pr={pr} n={count(pr.id)} pms={pms} />)}</ul>
              {!mine.length && <p className="text-body-sm text-neutral-60 py-3 border-t border-neutral-16">Κανένα έργο ακόμη σε αυτή την εταιρία.</p>}
              <div className="pt-3 border-t border-neutral-16"><Modal label="Νέο έργο" icon="plus" title={`Νέο έργο · ${co.name}`} className={small}><ProjectForm c={c} companyId={co.id} pms={pms} /></Modal></div>
            </section>
          );
        })}

        {orphan.length > 0 && (
          <section className={card}>
            <div className="flex flex-wrap items-center gap-2"><h2 className="text-subtitle font-semibold flex-1">Έργα χωρίς εταιρία</h2><Chip tone="bg-warning-50 text-warning-500" icon="alert">Δεν ξέρω σε ποια ανήκουν</Chip></div>
            <p className="text-body-sm text-neutral-60 mt-1">Άνοιξε το έργο και διάλεξε εταιρία. Αν η εταιρία δεν υπάρχει, πρόσθεσέ την πρώτα.</p>
            <ul className="mt-3">{orphan.map((pr) => <ProjectRow key={pr.id} c={c} pr={pr} n={count(pr.id)} pms={pms} />)}</ul>
          </section>
        )}

        <div className="flex flex-wrap gap-2">
          <Modal label="Νέα εταιρία" icon="plus" title="Νέα εταιρία" className={btnQuiet}><CompanyForm c={c} /></Modal>
          {!c.companies.length && <Modal label="Νέο έργο" icon="plus" title="Νέο έργο" className={btnQuiet}><ProjectForm c={c} pms={pms} /></Modal>}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 items-start">
          <section className={card}>
            <div className="flex items-center gap-2"><h2 className="text-subtitle font-semibold flex items-center gap-2 flex-1"><Icon name="users" size={18} />Άτομα</h2><Modal label="Άτομο" icon="plus" title="Νέο άτομο" className={small}><ContactForm c={c} /></Modal></div>
            {c.contacts.length ? <ul className="mt-2">{c.contacts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 border-t border-neutral-16">
                <div className="flex-1 min-w-[10rem]"><div className="text-body font-semibold">{p.name}</div><div className="text-body-sm text-neutral-60 break-all">{[p.role, p.email, p.phone].filter(Boolean).join(' · ') || 'χωρίς στοιχεία'}</div></div>
                <Modal label="Αλλαγή" title={p.name} className={small}><ContactForm c={c} p={p} /></Modal>
              </li>))}</ul>
              : <p className="text-body-sm text-neutral-60 mt-3">Δεν έχεις βάλει κανέναν. Βάλε όνομα, ρόλο και email για κάθε άνθρωπο του πελάτη, ώστε να ξέρω ποιος ζήτησε τι.</p>}
          </section>

          <section id="todo" className={`${card} scroll-mt-24`}>
            <h2 className="text-subtitle font-semibold flex items-center gap-2"><Icon name="link" size={18} />Περιμένουν εσένα</h2>
            {!todo.length && <p className="text-body-sm text-neutral-60 mt-3">Τίποτα. Όλα είναι δεμένα.</p>}
            <ul className="mt-2">
              {c.maybeRepos.map((r) => (
                <li key={r} className="py-3 border-t border-neutral-16">
                  <div className="text-body font-semibold">{r}</div><div className="text-body-sm text-neutral-60 mb-2">Repo που ίσως είναι δικό του.</div>
                  <form action={repoAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="customerId" value={c.id} /><input type="hidden" name="repo" value={r} />
                    <select name="projectId" aria-label={`Έργο για το ${r}`} className={`${field} !w-auto flex-1 min-w-[10rem]`} defaultValue=""><option value="">Σε ποιο έργο;</option>{c.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                    <button name="verdict" value="yes" className={small}>Δικό του</button><button name="verdict" value="no" className={small}>Όχι</button>
                  </form>
                </li>))}
              {todo.filter((t) => !t.startsWith('Repo που')).map((t) => <li key={t} className="flex items-center gap-2 py-3 border-t border-neutral-16 text-body-sm"><span className="text-warning-500"><Icon name="alert" /></span>{t}</li>)}
            </ul>
          </section>
        </div>

        <section className={card}>
          <h2 className="text-subtitle font-semibold">Τελευταία που έβαλες στη μνήμη</h2>
          {mem.recent.length ? <ul className="mt-2">{mem.recent.map((r) => <li key={r.sourceRef} className="flex flex-wrap gap-x-3 py-2 border-t border-neutral-16 text-body-sm"><span className="flex-1 min-w-[12rem]">{r.title}</span><span className="text-neutral-60">{new Date(r.updatedAt).toLocaleDateString('el-GR', { day: 'numeric', month: 'short' })}</span></li>)}</ul>
            : <p className="text-body-sm text-neutral-60 mt-2">Τίποτα ακόμη. Με την «Τροφοδοσία μνήμης» βάζεις προδιαγραφές, αποφάσεις, σημειώσεις συναντήσεων και αλληλογραφία, δεμένα με πελάτη και έργο.</p>}
        </section>
      </div>
    </main>
  );
}
