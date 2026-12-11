'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { feedAction } from '@/app/customers/actions';
import Steps from './Steps';
import { btnPrimary, btnQuiet, Field, field, Icon } from './ui';

const KINDS = [
  ['spec', 'Προδιαγραφή', 'Τι ζητήθηκε να φτιαχτεί και πώς.'],
  ['decision', 'Απόφαση', 'Κάτι που συμφωνήθηκε και δεν αλλάζει.'],
  ['meeting', 'Συνάντηση', 'Σημειώσεις ή πρακτικό από κλήση ή συνάντηση.'],
  ['mail', 'Αλληλογραφία', 'Email ή μήνυμα του πελάτη.'],
  ['note', 'Σημείωση', 'Οτιδήποτε άλλο αξίζει να θυμόμαστε.'],
] as const;
const STEPS = ['Πού ανήκει', 'Περιεχόμενο', 'Έλεγχος'];
const today = () => new Date().toISOString().slice(0, 10);

/** Οδηγός τροφοδοσίας μνήμης: τι είναι, σε ποιο έργο, από ποιον, και το κείμενο ή το αρχείο. */
export default function FeedWizard({ customer, projects, people }: { customer: { id: string; short: string }; projects: { id: string; name: string }[]; people: string[] }) {
  const ref = useRef<HTMLDialogElement>(null), fileRef = useRef<HTMLInputElement>(null), router = useRouter();
  const [at, setAt] = useState(0), [kind, setKind] = useState<string>('spec'), [project, setProject] = useState(''), [title, setTitle] = useState(''), [from, setFrom] = useState(''), [date, setDate] = useState(today()), [text, setText] = useState(''), [fileName, setFileName] = useState('');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [ok, setOk] = useState('');
  const label = KINDS.find((k) => k[0] === kind)?.[1] ?? '', pName = projects.find((p) => p.id === project)?.name;

  const next = () => { const e = at === 1 && !title.trim() ? 'Δώσε έναν τίτλο.' : at === 1 && text.trim().length < 20 && !fileName ? 'Γράψε το κείμενο ή διάλεξε αρχείο.' : ''; setErr(e); if (!e) setAt(at + 1); };
  async function save() {
    setBusy(true); setErr('');
    const fd = new FormData();
    for (const [k, v] of Object.entries({ customerId: customer.id, projectId: project, kind, title, from, date, text })) fd.set(k, v);
    const f = fileRef.current?.files?.[0]; if (f) fd.set('file', f);
    const r = await feedAction(fd).catch(() => ({ error: 'Δεν αποθηκεύτηκε. Τρέχει η τοπική βάση;' } as { ok?: string; error?: string }));
    setBusy(false);
    if (r.error) setErr(r.error); else { setOk(r.ok ?? 'Αποθηκεύτηκε.'); router.refresh(); }
  }
  const again = () => { setOk(''); setAt(0); setTitle(''); setText(''); setFileName(''); if (fileRef.current) fileRef.current.value = ''; };

  return (
    <>
      <button type="button" className={btnPrimary} onClick={() => ref.current?.showModal()}><Icon name="memory" />Τροφοδοσία μνήμης</button>
      <dialog ref={ref} aria-label="Τροφοδοσία μνήμης" className="rounded-xl p-0 bg-neutral-0 text-neutral-90 shadow-fluent-8 w-[min(94vw,46rem)] max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-neutral-20 sticky top-0 bg-neutral-0 z-10">
          <h2 className="text-subtitle font-semibold flex-1">Τροφοδοσία μνήμης · {customer.short}</h2>
          <button type="button" aria-label="Κλείσιμο" onClick={() => ref.current?.close()} className="grid place-items-center w-11 h-11 rounded-md hover:bg-neutral-10 text-body-lg">×</button>
        </div>
        <div className="p-5">
          {ok ? (
            <div className="grid gap-4">
              <p role="status" className="rounded-lg bg-success-50 text-success-500 px-4 py-3 text-body font-semibold">{ok}</p>
              <p className="text-body-sm text-neutral-60">Από τώρα, όταν ρωτάς κάτι για τον {customer.short}, το βρίσκω. Κανένας άλλος πελάτης δεν το βλέπει.</p>
              <div className="flex gap-2 justify-end"><button type="button" className={btnQuiet} onClick={() => ref.current?.close()}>Κλείσιμο</button><button type="button" className={btnPrimary} onClick={again}>Βάλε κι άλλο</button></div>
            </div>
          ) : (<>
            <Steps steps={STEPS} at={at} />
            <div className={at === 0 ? 'grid gap-4' : 'hidden'}>
              <fieldset><legend className="text-body-sm font-semibold mb-2">Τι είναι αυτό που βάζεις;</legend>
                <div className="grid gap-2 sm:grid-cols-2">{KINDS.map(([k, name, help]) => (
                  <label key={k} className={`flex items-start gap-3 min-h-[44px] rounded-lg border p-3 cursor-pointer ${kind === k ? 'border-sisyphus-500 bg-sisyphus-50' : 'border-neutral-20 bg-neutral-0 hover:bg-neutral-4'}`}>
                    <input type="radio" name="kind" className="w-4 h-4 mt-1" checked={kind === k} onChange={() => setKind(k)} /><span><span className="block text-body font-semibold">{name}</span><span className="block text-body-sm text-neutral-60">{help}</span></span>
                  </label>))}</div>
              </fieldset>
              <Field label="Σε ποιο έργο ανήκει;" hint="Αν αφορά όλο τον πελάτη, άφησέ το έτσι."><select value={project} onChange={(e) => setProject(e.target.value)} className={field}><option value="">Όλος ο πελάτης</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            </div>
            <div className={at === 1 ? 'grid gap-4' : 'hidden'}>
              <Field label="Τίτλος" hint="Σύντομος, να τον αναγνωρίζεις σε έναν χρόνο."><input value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Από ποιον ήρθε" hint="Άτομο του πελάτη ή πηγή, π.χ. «κλήση Teams»."><input list="feed-people" value={from} onChange={(e) => setFrom(e.target.value)} className={field} /><datalist id="feed-people">{people.map((p) => <option key={p} value={p} />)}</datalist></Field>
                <Field label="Ημερομηνία"><input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className={field} /></Field>
              </div>
              <Field label="Κείμενο" hint="Κόλλησέ το εδώ. Χωρίς κωδικούς: αν δω κωδικό ή κλειδί, δεν το αποθηκεύω."><textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className={field} /></Field>
              <Field label="Ή αρχείο" hint="PDF, txt, md, csv, html ή eml. Διαβάζω το κείμενό του· το ίδιο το αρχείο δεν φυλάγεται εδώ."><input ref={fileRef} type="file" accept=".pdf,.txt,.md,.csv,.html,.htm,.eml,.json" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')} className={`${field} py-2`} /></Field>
            </div>
            {at === 2 && <dl className="grid gap-3 rounded-lg border border-neutral-20 bg-neutral-4 p-4 text-body-sm sm:grid-cols-[9rem_1fr]">
              <dt className="text-neutral-60">Πελάτης</dt><dd className="font-semibold">{customer.short}</dd>
              <dt className="text-neutral-60">Έργο</dt><dd className="font-semibold">{pName ?? 'Όλος ο πελάτης'}</dd>
              <dt className="text-neutral-60">Είδος</dt><dd className="font-semibold">{label}</dd>
              <dt className="text-neutral-60">Τίτλος</dt><dd className="font-semibold">{title}</dd>
              <dt className="text-neutral-60">Από</dt><dd>{from || 'δεν είπες'} · {date}</dd>
              <dt className="text-neutral-60">Περιεχόμενο</dt><dd>{text.trim() ? `${text.trim().length.toLocaleString('el-GR')} χαρακτήρες κειμένου` : ''}{text.trim() && fileName ? ' και ' : ''}{fileName ? `αρχείο ${fileName}` : ''}</dd>
              <dt className="text-neutral-60">Ποιος το βλέπει</dt><dd>Μόνο όποιος δουλεύει για τον {customer.short}. Δεν μπαίνει στο git.</dd>
            </dl>}
            {err && <p role="alert" className="mt-4 rounded-lg bg-danger-50 text-danger-500 px-4 py-3 text-body-sm font-semibold">{err}</p>}
            <div className="flex gap-2 mt-5">
              {at > 0 && <button type="button" className={btnQuiet} onClick={() => { setErr(''); setAt(at - 1); }} disabled={busy}>Πίσω</button>}
              {at < 2 ? <button type="button" className={`${btnPrimary} ml-auto`} onClick={next}>Επόμενο</button>
                : <button type="button" className={`${btnPrimary} ml-auto`} onClick={save} disabled={busy}>{busy ? 'Αποθηκεύω…' : 'Βάλ\'το στη μνήμη'}</button>}
            </div>
          </>)}
        </div>
      </dialog>
    </>
  );
}
