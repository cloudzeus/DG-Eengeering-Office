'use client';
import { useRef, useState } from 'react';
import { createCustomerAction, type WizardInput } from '@/app/customers/actions';
import Steps from './Steps';
import { btnPrimary, btnQuiet, Field, field, Icon } from './ui';

const STEPS = ['Πελάτης', 'Εταιρίες', 'Έργα', 'Άτομα', 'Μνήμη'];
const START: WizardInput = { name: '', short: '', keyAccount: false, match: '', nasFolder: '', loadNow: true, companies: [{ name: '', afm: '', domains: '' }], projects: [{ name: '', company: 0, repos: [], pmsProjectId: '' }], contacts: [{ name: '', role: '', email: '', phone: '' }] };
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Οδηγός νέου πελάτη: πελάτης → εταιρίες → έργα → άτομα → φόρτωμα μνήμης. Γράφει στο τέλος, όλα μαζί. */
export default function CustomerWizard({ repos, taken, pms }: { repos: string[]; taken: string[]; pms: { id: string; name: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0), [w, setW] = useState<WizardInput>(START), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState<{ id: string; memory: string } | null>(null);
  const set = (patch: Partial<WizardInput>) => setW((x) => ({ ...x, ...patch }));
  const row = <K extends 'companies' | 'projects' | 'contacts'>(k: K, i: number, patch: Partial<WizardInput[K][number]>) => setW((x) => ({ ...x, [k]: x[k].map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const keys = w.match.split(/[,|\n]+/).map((k) => plain(k.trim())).filter((k) => k.length > 2);
  const suggested = repos.filter((r) => !taken.includes(r) && keys.some((k) => plain(r).includes(k)));

  function check(): string {
    if (at === 0 && !w.name.trim()) return 'Γράψε το όνομα του πελάτη.';
    if (at === 1) { const bad = w.companies.find((c) => c.afm.trim() && !/^\d{9}$/.test(c.afm.trim())); if (bad) return `Το ΑΦΜ της «${bad.name || 'εταιρίας'}» πρέπει να έχει 9 ψηφία.`; if (w.companies.some((c) => !c.name.trim() && (c.afm.trim() || c.domains.trim()))) return 'Γράψε επωνυμία στην εταιρία που έχεις ξεκινήσει.'; }
    return '';
  }
  const next = () => { const e = check(); setErr(e); if (!e) setAt(at + 1); };
  async function save() {
    setBusy(true); setErr('');
    const r = await createCustomerAction(w).catch(() => ({ error: 'Δεν αποθηκεύτηκε. Τρέχει η τοπική βάση;' } as { id?: string; error?: string; memory?: string }));
    setBusy(false);
    if (r.error || !r.id) setErr(r.error ?? 'Δεν αποθηκεύτηκε.'); else setDone({ id: r.id, memory: r.memory ?? '' });
  }
  const add = 'inline-flex items-center gap-2 min-h-[44px] text-body-sm font-semibold text-sisyphus-600 hover:underline';
  const group = 'grid gap-3 rounded-lg border border-neutral-20 bg-neutral-4 p-3';

  return (
    <>
      <button type="button" className={btnPrimary} onClick={() => ref.current?.showModal()}><Icon name="plus" />Νέος πελάτης</button>
      <dialog ref={ref} aria-label="Νέος πελάτης" className="rounded-xl p-0 bg-neutral-0 text-neutral-90 shadow-fluent-8 w-[min(94vw,46rem)] max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-neutral-20 sticky top-0 bg-neutral-0 z-10">
          <h2 className="text-subtitle font-semibold flex-1">Νέος πελάτης</h2>
          <button type="button" aria-label="Κλείσιμο" onClick={() => ref.current?.close()} className="grid place-items-center w-11 h-11 rounded-md hover:bg-neutral-10 text-body-lg">×</button>
        </div>
        <div className="p-5">
          {done ? (
            <div className="grid gap-4">
              <p role="status" className="rounded-lg bg-success-50 text-success-500 px-4 py-3 text-body font-semibold">Ο πελάτης αποθηκεύτηκε.</p>
              <p className="text-body-sm text-neutral-70">{done.memory}</p>
              <div className="flex justify-end"><a href={`/customers/${done.id}`} className={btnPrimary}>Άνοιξε τον πελάτη</a></div>
            </div>
          ) : (<>
            <Steps steps={STEPS} at={at} />
            {at === 0 && <div className="grid gap-4">
              <Field label="Όνομα πελάτη" hint="Ο όμιλος ή ο άνθρωπος με τον οποίο δουλεύεις. Οι εταιρίες του μπαίνουν στο επόμενο βήμα."><input autoFocus value={w.name} onChange={(e) => set({ name: e.target.value })} className={field} /></Field>
              <Field label="Πώς τον λέμε" hint="Σύντομα, μία λέξη. Αν το αφήσεις κενό, μπαίνει το όνομα."><input value={w.short} onChange={(e) => set({ short: e.target.value })} className={field} /></Field>
              <label className="flex items-center gap-3 min-h-[44px] text-body"><input type="checkbox" checked={w.keyAccount} onChange={(e) => set({ keyAccount: e.target.checked })} className="w-5 h-5" />Βασικός πελάτης</label>
              <Field label="Λέξεις που τον προδίδουν" hint="Χωρισμένες με κόμμα, π.χ. «κολλερ, hdc, megapark». Με αυτές βρίσκω repos, έργα και φακέλους που είναι δικά του."><input value={w.match} onChange={(e) => set({ match: e.target.value })} className={field} /></Field>
            </div>}
            {at === 1 && <div className="grid gap-3">
              <p className="text-body-sm text-neutral-60">Ένας πελάτης μπορεί να έχει πολλές εταιρίες. Βάλε όσες ξέρεις· οι υπόλοιπες μπαίνουν και αργότερα.</p>
              {w.companies.map((c, i) => <div key={i} className={group}>
                <Field label={`Επωνυμία ${i + 1}`}><input value={c.name} onChange={(e) => row('companies', i, { name: e.target.value })} className={field} /></Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="ΑΦΜ" hint="9 ψηφία"><input inputMode="numeric" value={c.afm} onChange={(e) => row('companies', i, { afm: e.target.value })} className={field} /></Field>
                  <Field label="Email domains" hint="π.χ. etairia.gr"><input value={c.domains} onChange={(e) => row('companies', i, { domains: e.target.value })} className={field} /></Field>
                </div>
              </div>)}
              <button type="button" className={add} onClick={() => set({ companies: [...w.companies, { name: '', afm: '', domains: '' }] })}><Icon name="plus" />Άλλη εταιρία</button>
            </div>}
            {at === 2 && <div className="grid gap-3">
              <p className="text-body-sm text-neutral-60">Κάθε έργο ανήκει σε μία εταιρία και μαζεύει τον κώδικα, τις προδιαγραφές και τη γνώση του.{keys.length ? ` Βρήκα ${suggested.length} repos που ταιριάζουν με τις λέξεις του.` : ' Αν γυρίσεις πίσω και βάλεις «λέξεις που τον προδίδουν», θα σου προτείνω repos.'}</p>
              {w.projects.map((p, i) => <div key={i} className={group}>
                <Field label={`Έργο ${i + 1}`}><input value={p.name} onChange={(e) => row('projects', i, { name: e.target.value })} className={field} /></Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Εταιρία"><select value={p.company ?? ''} onChange={(e) => row('projects', i, { company: e.target.value === '' ? null : Number(e.target.value) })} className={field}><option value="">Δεν ξέρω ακόμη</option>{w.companies.map((c, j) => c.name.trim() && <option key={j} value={j}>{c.name}</option>)}</select></Field>
                  <Field label="Έργο στο DGproject"><select value={p.pmsProjectId} onChange={(e) => row('projects', i, { pmsProjectId: e.target.value })} className={field}><option value="">Κανένα</option>{pms.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
                </div>
                {suggested.length > 0 && <fieldset><legend className="text-body-sm font-semibold mb-1">Repos του έργου</legend><div className="flex flex-wrap gap-2">{suggested.map((r) => { const on = p.repos.includes(r), other = w.projects.some((q, j) => j !== i && q.repos.includes(r)); return (
                  <label key={r} className={`inline-flex items-center gap-2 min-h-[44px] rounded-md border px-3 text-body-sm cursor-pointer ${on ? 'border-sisyphus-500 bg-sisyphus-50 text-sisyphus-700 font-semibold' : other ? 'border-neutral-16 text-neutral-40' : 'border-neutral-20 bg-neutral-0'}`}>
                    <input type="checkbox" className="w-4 h-4" checked={on} disabled={other} onChange={() => row('projects', i, { repos: on ? p.repos.filter((x) => x !== r) : [...p.repos, r] })} />{r}</label>); })}</div></fieldset>}
              </div>)}
              <button type="button" className={add} onClick={() => set({ projects: [...w.projects, { name: '', company: 0, repos: [], pmsProjectId: '' }] })}><Icon name="plus" />Άλλο έργο</button>
            </div>}
            {at === 3 && <div className="grid gap-3">
              <p className="text-body-sm text-neutral-60">Οι άνθρωποι του πελάτη. Με το email τους καταλαβαίνω από ποιον ήρθε μια πληροφορία. Μπορείς να το προσπεράσεις.</p>
              {w.contacts.map((c, i) => <div key={i} className={group}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Ονοματεπώνυμο"><input value={c.name} onChange={(e) => row('contacts', i, { name: e.target.value })} className={field} /></Field>
                  <Field label="Ρόλος"><input value={c.role} onChange={(e) => row('contacts', i, { role: e.target.value })} className={field} /></Field>
                  <Field label="Email"><input type="email" value={c.email} onChange={(e) => row('contacts', i, { email: e.target.value })} className={field} /></Field>
                  <Field label="Τηλέφωνο"><input type="tel" value={c.phone} onChange={(e) => row('contacts', i, { phone: e.target.value })} className={field} /></Field>
                </div>
              </div>)}
              <button type="button" className={add} onClick={() => set({ contacts: [...w.contacts, { name: '', role: '', email: '', phone: '' }] })}><Icon name="plus" />Άλλο άτομο</button>
            </div>}
            {at === 4 && <div className="grid gap-4">
              <div className="rounded-lg border border-neutral-20 bg-neutral-4 p-3 text-body-sm">
                <div className="text-body font-semibold mb-1">{w.name}{w.keyAccount ? ' · βασικός πελάτης' : ''}</div>
                {w.companies.filter((c) => c.name.trim()).length} εταιρίες · {w.projects.filter((p) => p.name.trim()).length} έργα · {w.projects.reduce((a, p) => a + p.repos.length, 0)} repos · {w.contacts.filter((c) => c.name.trim()).length} άτομα
              </div>
              <Field label="Φάκελος του πελάτη στο NAS" hint="Αν υπάρχει. Διαβάζω μόνο ονόματα φακέλων και αρχείων, ποτέ περιεχόμενο, και ποτέ τον φάκελο με τους κωδικούς."><input value={w.nasFolder} onChange={(e) => set({ nasFolder: e.target.value })} placeholder="/home/CUSTOMERS/ONOMA" className={field} /></Field>
              <label className="flex items-start gap-3 text-body"><input type="checkbox" checked={w.loadNow} onChange={(e) => set({ loadNow: e.target.checked })} className="w-5 h-5 mt-0.5" /><span>Φόρτωσε τώρα τη μνήμη του<span className="block text-body-sm text-neutral-60">Δένει τις αναλύσεις των repos, τις εργασίες του DGproject και το ευρετήριο του NAS. Παίρνει έως ένα λεπτό.</span></span></label>
            </div>}
            {err && <p role="alert" className="mt-4 rounded-lg bg-danger-50 text-danger-500 px-4 py-3 text-body-sm font-semibold">{err}</p>}
            <div className="flex gap-2 mt-5">
              {at > 0 && <button type="button" className={btnQuiet} onClick={() => { setErr(''); setAt(at - 1); }} disabled={busy}>Πίσω</button>}
              {at < 4 ? <button type="button" className={`${btnPrimary} ml-auto`} onClick={next}>Επόμενο</button>
                : <button type="button" className={`${btnPrimary} ml-auto`} onClick={save} disabled={busy}>{busy ? 'Αποθηκεύω…' : 'Αποθήκευση πελάτη'}</button>}
            </div>
          </>)}
        </div>
      </dialog>
    </>
  );
}
