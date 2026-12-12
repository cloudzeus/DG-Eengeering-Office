'use client';
import { useState } from 'react';
import { btnQuiet, Icon } from './ui';

type Result = { folder: string; counts: Record<string, number>; problems: string[] };

/** Μαζεύει ό,τι υπάρχει για το έργο (συνημμένα, επικοινωνία, συζητήσεις, αναφορές) στον φάκελό του στο NAS και δείχνει τι έγινε. */
export default function ProjectArchive({ repo }: { repo: string }) {
  const [busy, setBusy] = useState(false), [r, setR] = useState<Result | null>(null), [err, setErr] = useState('');
  const run = async () => {
    setBusy(true); setErr('');
    try {
      const d = await fetch('/api/project/archive', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo }) }).then((x) => x.json());
      if (d.error) setErr(d.error); else setR(d);
    } catch { setErr('Η κονσόλα δεν απάντησε. Δοκίμασε ξανά.'); }
    setBusy(false);
  };
  const c = r?.counts, bad = r?.problems.length ?? 0, total = c ? c.uploaded + c.skipped + bad : 0;
  const seg = (n: number, cls: string) => n > 0 && <span className={cls} style={{ width: `${(n / total) * 100}%` }} />;
  return (
    <div>
      <p className="text-body-sm text-neutral-70 mb-3">Ένας φάκελος με όλα του έργου: συνημμένα του DGproject, η επικοινωνία ανά εργασία, τα αιτήματα του πελάτη, τα αρχεία που ανέβασες εσύ, οι συζητήσεις με το Claude και οι αναφορές υλοποίησης. Τα email δεν μπαίνουν ακόμη.</p>
      <button type="button" disabled={busy} onClick={run} className={btnQuiet}><Icon name="refresh" />{busy ? 'Μαζεύω και ανεβάζω, μπορεί να πάρει λίγα λεπτά…' : r ? 'Ενημέρωσέ τον ξανά' : 'Φτιάξε ή ενημέρωσε τον φάκελο στο NAS'}</button>
      {err && <p role="alert" className="mt-3 text-body-sm text-danger-500">Δεν έγινε: {err}</p>}
      {r && c && (
        <div role="status" className="mt-4">
          <p className={`text-body-sm font-semibold ${bad ? 'text-warning-700' : 'text-success-500'}`}>{bad ? `Ο φάκελος ενημερώθηκε, αλλά ${bad} ${bad === 1 ? 'αρχείο δεν μπήκε' : 'αρχεία δεν μπήκαν'}. Δες παρακάτω ποια.` : 'Ο φάκελος είναι πλήρης και ενημερωμένος.'}</p>
          <p className="text-caption text-neutral-70 break-all">NAS: {r.folder}</p>
          {total > 0 && <div className="mt-3 flex h-2 rounded-full overflow-hidden bg-neutral-10" aria-hidden>{seg(c.uploaded, 'bg-success-500')}{seg(c.skipped, 'bg-neutral-30')}{seg(bad, 'bg-warning-500')}</div>}
          <p className="mt-1 text-caption text-neutral-70"><span className="text-success-500 font-semibold">{c.uploaded} {c.uploaded === 1 ? 'αρχείο ανέβηκε' : 'αρχεία ανέβηκαν'} τώρα</span> · {c.skipped} υπήρχαν ήδη ίδια · {c.docs} κείμενα επικοινωνίας γράφτηκαν ξανά{bad ? <> · <span className="text-warning-700 font-semibold">{bad} έμειναν έξω</span></> : null}</p>
          <dl className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[['εργασίες', c.tasks], ['αιτήματα', c.tickets], ['συνημμένα', c.files], ['δικά σου αρχεία', c.mine], ['συζητήσεις', c.threads], ['αναφορές', c.reports]].map(([k, v]) => <div key={k as string}><dd className="text-fig font-semibold tabular-nums">{v as number}</dd><dt className="text-caption text-neutral-70">{k}</dt></div>)}
          </dl>
          {bad > 0 && <details className="mt-3"><summary className="text-body-sm cursor-pointer min-h-[44px] lg:min-h-0 flex items-center">Τι έμεινε έξω και γιατί</summary><ul className="mt-1 text-caption text-neutral-70 list-disc pl-5">{r.problems.slice(0, 40).map((p, i) => <li key={i} className="break-words">{p}</li>)}</ul></details>}
        </div>
      )}
    </div>
  );
}
