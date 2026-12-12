'use client';
import { useState } from 'react';
import { btnQuiet, Icon } from './ui';

type Result = { folder: string; counts: Record<string, number>; problems: string[] };
type Last = { at: string; by: string; folder?: string; counts?: Record<string, number>; problems?: string[]; error?: string } | null;
const when = (iso: string) => new Date(iso).toLocaleString('el-GR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Μαζεύει ό,τι υπάρχει για το έργο (συνημμένα, επικοινωνία, συζητήσεις, αναφορές) στον φάκελό του στο NAS και δείχνει τι έγινε. */
export default function ProjectArchive({ repo, last }: { repo: string; last: Last }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [at, setAt] = useState(last ? { at: last.at, by: last.by } : null);
  const [r, setR] = useState<Result | null>(last?.folder && last.counts ? { folder: last.folder, counts: last.counts, problems: last.problems ?? [] } : null);
  const stale = at ? Date.now() - Date.parse(at.at) > 13 * 3600 * 1000 : false; // δύο χαμένοι κύκλοι = κάτι δεν πάει καλά
  const run = async () => {
    setBusy(true); setErr('');
    try {
      const d = await fetch('/api/project/archive', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo }) }).then((x) => x.json());
      if (d.error) setErr(d.error); else { setR(d); setAt({ at: new Date().toISOString(), by: 'κουμπί' }); }
    } catch { setErr('Η κονσόλα δεν απάντησε. Δοκίμασε ξανά.'); }
    setBusy(false);
  };
  const c = r?.counts, bad = r?.problems.length ?? 0, total = c ? c.uploaded + c.skipped + bad : 0;
  const seg = (n: number, cls: string) => n > 0 && <span className={cls} style={{ width: `${(n / total) * 100}%` }} />;
  return (
    <div>
      <p className="text-body-sm text-neutral-70 mb-3">Ένας φάκελος με όλα του έργου: συνημμένα του DGproject, η επικοινωνία ανά εργασία, τα αιτήματα του πελάτη, τα αρχεία που ανέβασες εσύ, οι συζητήσεις με το Claude και οι αναφορές υλοποίησης. Τα email δεν μπαίνουν ακόμη.</p>
      <p className={`text-body-sm mb-3 ${last?.error || stale ? 'text-warning-700' : 'text-neutral-90'}`}>
        <span className="font-semibold">Ενημερώνεται μόνος του</span> κάθε 6 ώρες όσο είναι ανοιχτή η κονσόλα, και αμέσως όταν κλείνει εργασία ή σώζεις τελική απόφαση.{' '}
        {at ? <>Τελευταία φορά: <span className="font-semibold">{when(at.at)}</span> ({at.by}).</> : 'Δεν έχει φτιαχτεί ακόμη· θα γίνει μόνο του μέσα σε λίγα λεπτά ή πάτα το κουμπί.'}
        {last?.error ? <> Η τελευταία αυτόματη προσπάθεια απέτυχε: {last.error} Πάτα το κουμπί για να ξαναδοκιμάσεις.</> : stale ? ' Έχουν περάσει πάνω από 13 ώρες: άνοιξε την κονσόλα ή πάτα το κουμπί.' : null}
      </p>
      <button type="button" disabled={busy} onClick={run} className={btnQuiet}><Icon name="refresh" />{busy ? 'Μαζεύω και ανεβάζω, μπορεί να πάρει λίγα λεπτά…' : r ? 'Ενημέρωσέ τον τώρα' : 'Φτιάξε τον φάκελο τώρα'}</button>
      {err && <p role="alert" className="mt-3 text-body-sm text-danger-500">Δεν έγινε: {err}</p>}
      {r && c && (
        <div role="status" className="mt-4">
          <p className={`text-body-sm font-semibold ${bad ? 'text-warning-700' : 'text-success-500'}`}>{bad ? `Ο φάκελος ενημερώθηκε, αλλά ${bad} ${bad === 1 ? 'αρχείο δεν μπήκε' : 'αρχεία δεν μπήκαν'}. Δες παρακάτω ποια.` : 'Ο φάκελος είναι πλήρης και ενημερωμένος.'}</p>
          <p className="text-caption text-neutral-70 break-all">NAS: {r.folder}</p>
          {total > 0 && <div className="mt-3 flex h-2 rounded-full overflow-hidden bg-neutral-10" aria-hidden>{seg(c.uploaded, 'bg-success-500')}{seg(c.skipped, 'bg-neutral-30')}{seg(bad, 'bg-warning-500')}</div>}
          <p className="mt-1 text-caption text-neutral-70"><span className="text-success-500 font-semibold">{c.uploaded} {c.uploaded === 1 ? 'αρχείο ανέβηκε' : 'αρχεία ανέβηκαν'} στην τελευταία ενημέρωση</span> · {c.skipped} υπήρχαν ήδη ίδια · {c.docs} κείμενα επικοινωνίας γράφτηκαν ξανά{bad ? <> · <span className="text-warning-700 font-semibold">{bad} έμειναν έξω</span></> : null}</p>
          <dl className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[['εργασίες', c.tasks], ['αιτήματα', c.tickets], ['συνημμένα', c.files], ['δικά σου αρχεία', c.mine], ['συζητήσεις', c.threads], ['αναφορές', c.reports]].map(([k, v]) => <div key={k as string}><dd className="text-fig font-semibold tabular-nums">{v as number}</dd><dt className="text-caption text-neutral-70">{k}</dt></div>)}
          </dl>
          {bad > 0 && <details className="mt-3"><summary className="text-body-sm cursor-pointer min-h-[44px] lg:min-h-0 flex items-center">Τι έμεινε έξω και γιατί</summary><ul className="mt-1 text-caption text-neutral-70 list-disc pl-5">{r.problems.slice(0, 40).map((p, i) => <li key={i} className="break-words">{p}</li>)}</ul></details>}
        </div>
      )}
    </div>
  );
}
