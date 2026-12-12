'use client';
import { useEffect, useRef, useState } from 'react';
import Elapsed from './Elapsed';

type Task = { id: string; title: string; status: string; description?: string; agent?: string | null; part?: string | null };
type Col = { key: string; label: string; statuses: string[] };

const AC: Record<string, string> = { architect: '#0078D4', 'principal-software-architect': '#0078D4', backend: '#0078D4', 'backend-engineer': '#0078D4', frontend: '#106EBE', 'frontend-engineer': '#106EBE', database: '#5c5c5c', 'database-engineer': '#5c5c5c', softone: '#107C10', 'softone-engineer': '#107C10', integration: '#CA5D00', 'integration-engineer': '#CA5D00', security: '#A4262C', 'cybersecurity-engineer': '#A4262C', 'ui-ux-designer': '#8A8A8A', 'qa-testing-engineer': '#107C10', 'ai-engineer': '#8661C5', 'devops-engineer': '#424242' };
const color = (a?: string | null) => (a && AC[a]) || '#5c5c5c';
const ini = (a?: string | null) => (a || '?').replace(/-(engineer|designer|architect)$/, '').split('-').map((s) => s[0]).join('').slice(0, 3).toUpperCase();

export default function PMBoard({ repo, pmsId, parts, columns, initialTasks, initialDesc = '', initialTaskId }: { repo: string; pmsId: string | null; parts: string[]; columns: Col[]; initialTasks: Task[]; initialDesc?: string; initialTaskId?: string }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [desc, setDesc] = useState(initialDesc); // η αρχική στέλνει εδώ το «τι θέλεις να γίνει»
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [proposed, setProposed] = useState<any[] | null>(null);
  const [sel, setSel] = useState<Task | null>(() => initialTasks.find((t) => t.id === initialTaskId) ?? null); // η αρχική ανοίγει κατευθείαν την εργασία
  const [thread, setThread] = useState<{ who: 'me' | 'agent'; text: string; plan?: any; run?: any }[]>([]);
  const [run, setRun] = useState<{ state: string; branch?: string; startedAt?: string; note?: string; manual?: boolean } | null>(null); // η τοπική εκτέλεση του Claude Code για την ανοιχτή εργασία
  const [reply, setReply] = useState('');
  const [pack, setPack] = useState<{ file: string; folder: string | null; command: string; words: number; dropped: number; customer: string | null; items: { label: string; n: number }[] } | null>(null);
  const [copied, setCopied] = useState(false);
  // Η συζήτηση κάθε εργασίας φορτώνεται όταν την ανοίγεις και αποθηκεύεται σε κάθε αλλαγή.
  const loaded = useRef<string | null>(null);
  const post = (body: object) => fetch('/api/pm/task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  // Πρώτα η κατάσταση της εκτέλεσης (αν μόλις τελείωσε, ο server γράφει την αναφορά στη συζήτηση), μετά η συζήτηση.
  async function sync(id: string, off: () => boolean) {
    const r = await post({ action: 'runStatus', taskId: id }).then((x) => x.json()).catch(() => null);
    const d = await post({ action: 'thread', taskId: id }).then((x) => x.json()).catch(() => null);
    if (off()) return;
    setRun(r?.state === 'running' ? r : null);
    if (d?.thread?.length) setThread(d.thread);
    loaded.current = id;
  }
  useEffect(() => {
    loaded.current = null; setRun(null); if (!sel) return; let off = false;
    sync(sel.id, () => off);
    return () => { off = true; };
  }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // όσο τρέχει, ρωτάμε κάθε λίγα δευτερόλεπτα· όταν τελειώσει, η συζήτηση ξαναφορτώνεται με την αναφορά
    if (!sel || run?.state !== 'running') return; let off = false; const id = sel.id;
    const t = setInterval(() => sync(id, () => off), 8000);
    return () => { off = true; clearInterval(t); };
  }, [sel?.id, run?.state]); // eslint-disable-line react-hooks/exhaustive-deps
  async function runHere() {
    const last = [...thread].reverse().find((m) => m.plan)?.plan;
    if (!sel || !last) return; setBusy('run');
    try {
      const d = await (await post({ action: 'run', repo, taskId: sel.id, title: sel.title, scope: sel.description, status: sel.status, plan: last, feedback: thread.filter((m) => m.who === 'me').map((m) => m.text).join('\n') })).json();
      if (d.error) setMsg('Η εκτέλεση δεν ξεκίνησε: ' + d.error);
      else { setRun(d); setPack(null); setThread((x) => [...x, { who: 'agent', text: `Το Claude Code ξεκίνησε τοπικά, στο κλαδί ${d.branch}. Δεν κάνει push, merge ή deploy. Η αναφορά του θα εμφανιστεί εδώ όταν τελειώσει.${d.note ? `\n\n${d.note}` : ''}` }]); }
    } catch { setMsg('Η εκτέλεση δεν ξεκίνησε: σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function stopHere() { if (!sel) return; await post({ action: 'runStop', taskId: sel.id }).catch(() => {}); sync(sel.id, () => false); }
  useEffect(() => { if (sel && loaded.current === sel.id && thread.length) post({ action: 'saveThread', taskId: sel.id, thread }).catch(() => {}); }, [thread]); // eslint-disable-line react-hooks/exhaustive-deps

  const colOf = (s: string) => columns.find((c) => c.statuses.includes(s))?.key || 'todo';

  async function dispatch(create: boolean) {
    if (!desc.trim()) return;
    setBusy('dispatch'); setMsg(null); setProposed(null);
    try {
      const r = await fetch('/api/pm/dispatch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo, description: desc, create }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else {
        setProposed(d.tasks);
        if (create) { setTasks((t) => [...t, ...d.tasks.map((x: any, i: number) => ({ id: d.created?.[i]?.id || 'new-' + i, title: x.title, status: 'todo', description: x.scope, agent: x.agent }))]); setProposed(null); setDesc(''); }
      }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }

  function open(t: Task) { setSel(t); setThread([]); setReply(''); setPack(null); }

  async function makePack() {
    if (!sel) return; setBusy('pack'); setCopied(false);
    try {
      const plan = [...thread].reverse().find((m) => m.plan)?.plan; // το τελευταίο σχέδιο της συζήτησης
      const d = await (await fetch('/api/pm/task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'package', repo, taskId: sel.id, title: sel.title, scope: sel.description, status: sel.status, plan }) })).json();
      if (d.error) setMsg('Το πακέτο δεν φτιάχτηκε: ' + d.error); else setPack(d);
    } catch { setMsg('Το πακέτο δεν φτιάχτηκε: σφάλμα δικτύου'); }
    setBusy(null);
  }

  async function plan(feedback?: string) {
    if (!sel) return; setBusy('plan');
    if (feedback) setThread((x) => [...x, { who: 'me', text: feedback }]);
    try {
      const r = await fetch('/api/pm/task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'plan', title: sel.title, scope: sel.description, agent: sel.agent, feedback, repo, pmsId, taskId: sel.id }) });
      const d = await r.json();
      if (d.error) setThread((x) => [...x, { who: 'agent', text: 'Σφάλμα: ' + d.error }]);
      else {
        const lead = d.plan.answer || `Έτοιμο το σχέδιο, σε ${d.plan.steps?.length || 0} βήματα`;
        const q = d.qa, qaLine = q && (q.answered || q.open) ? `\nΔιάβασα από το PMS ${q.answered} ${q.answered === 1 ? 'απαντημένη ερώτηση' : 'απαντημένες ερωτήσεις'}${q.open ? ` και ${q.open} ${q.open === 1 ? 'ανοιχτή' : 'ανοιχτές'} (δεν υπέθεσα την απάντηση)` : ''}.${q.proposed ? ` ${q.proposed === 1 ? 'Μία απόφαση περιμένει' : `${q.proposed} αποφάσεις περιμένουν`} την έγκρισή σου στο «Τι έμαθε το γραφείο».` : ''}` : '';
        setThread((x) => [...x, { who: 'agent', text: lead + qaLine, plan: d.plan }]);
      }
    } catch { setThread((x) => [...x, { who: 'agent', text: 'Σφάλμα δικτύου' }]); }
    setReply(''); setBusy(null);
  }

  async function saveDecision() {
    const last = [...thread].reverse().find((m) => m.plan)?.plan;
    if (!sel || !last) return; setBusy('decide');
    try {
      const d = await (await post({ action: 'decide', repo, taskId: sel.id, title: sel.title, scope: sel.description, plan: last, remarks: thread.filter((m) => m.who === 'me').map((m) => m.text) })).json();
      setThread((x) => [...x, { who: 'agent', text: d.error ? 'Η απόφαση δεν αποθηκεύτηκε: ' + d.error : `Η τελική απόφαση μπήκε στη μνήμη του έργου ως λύση${d.replaced ? ' και αντικατέστησε την προηγούμενη' : ''}. Θα τη βρίσκουν οι βοηθοί σε παρόμοιες εργασίες. Αναιρείται από τη Μνήμη.` }]);
    } catch { setThread((x) => [...x, { who: 'agent', text: 'Η απόφαση δεν αποθηκεύτηκε: σφάλμα δικτύου' }]); }
    setBusy(null);
  }

  async function approve() {
    if (!sel) return; setBusy('approve');
    try {
      const last = [...thread].reverse().find((m) => m.plan)?.plan; // το σχέδιο που εγκρίνεις είναι το τελευταίο
      const d = await (await fetch('/api/pm/task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'start', taskId: sel.id, recallId: last?.recallId, reused: last?.reused }) })).json();
      setTasks((t) => t.map((x) => x.id === sel.id ? { ...x, status: 'in_progress' } : x));
      setThread((x) => [...x, { who: 'agent', text: `▶ Ξεκίνησε (in_progress) στο PMS.${d.credited ? ` Σημείωσα ότι ${d.credited === 1 ? 'μία γνώση από τη μνήμη βοήθησε' : `${d.credited} γνώσεις από τη μνήμη βοήθησαν`} σε αυτό το σχέδιο.` : ''}` }]);
    } catch { setMsg('Σφάλμα start'); }
    setBusy(null);
  }

  return (
    <div className="flex-1 grid overflow-hidden" style={{ gridTemplateColumns: sel ? 'minmax(0,1fr) minmax(0,34rem)' : '1fr' }}>
      {/* board */}
      <div className="flex flex-col overflow-hidden">
        <div className="m-3 mb-2 bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-3">
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder='Τι θέλεις να γίνει; π.χ. «Box Now αποστολές με ετικέτα A6 σε web + mobile»' className="w-full border-0 outline-none text-[15px] bg-transparent" />
          <div className="flex items-center gap-2 mt-2">
            <button onClick={() => dispatch(true)} disabled={busy === 'dispatch' || !desc.trim() || !pmsId} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'dispatch' ? 'Ανάλυση + δημιουργία…' : 'Ανάθεση στην ομάδα ▸'}</button>
            <button onClick={() => dispatch(false)} disabled={busy === 'dispatch' || !desc.trim()} className="text-body-sm font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 hover:bg-neutral-8 disabled:opacity-50">Προεπισκόπηση</button>
            {msg && <span className="text-caption text-danger-500">{msg}</span>}
            {!pmsId && <span className="text-caption text-neutral-60">σύνδεσε PMS για δημιουργία tasks</span>}
            <span className="ml-auto text-caption text-neutral-60">♻︎ η μνήμη προτείνει agents + reuse</span>
          </div>
          {proposed && <div className="mt-2 border-t border-neutral-10 pt-2">
            <div className="text-caption text-neutral-60 mb-1">Πρόταση ({proposed.length} tasks) — «Ανάθεση» για δημιουργία:</div>
            <div className="flex flex-wrap gap-1.5">{proposed.map((t, i) => <span key={i} className="text-caption bg-neutral-6 border border-neutral-16 rounded-full px-2 py-0.5"><b style={{ color: color(t.agent) }}>{ini(t.agent)}</b> {t.title}</span>)}</div>
          </div>}
        </div>

        <div className="flex-1 overflow-auto px-3 pb-3">
          <div className="grid gap-2.5 h-full" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(190px,1fr))` }}>
            {columns.map((c) => {
              const items = tasks.filter((t) => colOf(t.status) === c.key);
              return (
                <div key={c.key} className="bg-neutral-6 border border-neutral-16 rounded-[9px] p-2 flex flex-col gap-2">
                  <div className="text-caption uppercase tracking-wide text-neutral-60 flex justify-between px-1"><span>{c.label}</span><span>{items.length}</span></div>
                  {items.map((t) => (
                    <button key={t.id} onClick={() => open(t)} className={`text-left bg-neutral-0 border rounded-lg shadow-fluent-2 p-2.5 ${sel?.id === t.id ? 'border-sisyphus-500 ring-1 ring-sisyphus-500' : 'border-neutral-16'}`}>
                      <div className="text-body-sm font-semibold mb-1.5 leading-tight">{t.title}</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="grid place-items-center w-5 h-5 rounded text-white text-[length:var(--fs-9)] font-bold" style={{ background: color(t.agent) }}>{ini(t.agent)}</span>
                        {t.part && <span className="text-[length:var(--fs-10)] px-1.5 py-0.5 rounded-full bg-info-50 text-sisyphus-500">{t.part}</span>}
                      </div>
                    </button>
                  ))}
                  {items.length === 0 && <div className="text-caption text-neutral-30 px-1 py-2">—</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* task thread */}
      {sel && (
        <aside className="bg-neutral-2 border-l border-neutral-16 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-neutral-16 flex items-start gap-2">
            <span className="grid place-items-center w-7 h-7 rounded text-white text-[length:var(--fs-10)] font-bold shrink-0" style={{ background: color(sel.agent) }}>{ini(sel.agent)}</span>
            <div className="min-w-0"><div className="font-semibold text-body-sm">{sel.title}</div><div className="text-caption text-neutral-60">{sel.agent || 'agent'} · {sel.status}</div></div>
            <button onClick={() => setSel(null)} className="ml-auto text-neutral-60 text-caption">✕</button>
          </div>
          <div className="flex-1 overflow-auto p-3 flex flex-col gap-2.5">
            {sel.description && <div className="text-caption text-neutral-60 bg-neutral-6 border border-neutral-16 rounded-lg p-2 max-h-28 overflow-auto whitespace-pre-wrap">{sel.description.replace(/\[agent:[^\]]+\]/g, '').trim()}</div>}
            {thread.length === 0 && <button onClick={() => plan()} disabled={busy === 'plan'} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-2 hover:bg-sisyphus-600 disabled:opacity-50 w-fit">{busy === 'plan' ? 'Το Claude σκέφτεται τη λύση, περίπου ένα λεπτό…' : 'Πρότεινε λύση'}</button>}
            {thread.map((m, i) => (
              <div key={i} className={m.who === 'me' ? 'self-end max-w-[90%]' : 'max-w-[95%]'}>
                <div className={`rounded-[10px] px-3 py-2 text-body whitespace-pre-wrap ${m.who === 'me' ? 'bg-sisyphus-500 text-white' : 'bg-neutral-0 border border-neutral-16'}`}>{m.text}</div>
                {m.run && <div className="mt-2 rounded-lg border border-neutral-16 bg-neutral-0 p-3">
                  <dl className="grid grid-cols-4 gap-2 text-center">
                    {[['commits', m.run.commits], ['αρχεία', m.run.files], ['γραμμές +', m.run.added], ['γραμμές −', m.run.removed]].map(([k, v]) => <div key={k as string}><dd className="text-fig font-semibold tabular-nums">{v as number}</dd><dt className="text-caption text-neutral-70">{k}</dt></div>)}
                  </dl>
                  <p className={`mt-2 text-caption ${m.run.commits ? 'text-success-500' : 'text-warning-700'}`}>{m.run.commits ? 'Η δουλειά είναι αποθηκευμένη σε commits' : 'Δεν έγινε κανένα commit'}{m.run.uncommitted ? ` · ${m.run.uncommitted} αρχεία έμειναν χωρίς commit` : ''}</p>
                  <p className="mt-1 text-caption text-neutral-70">Κλαδί <span className="font-mono break-all">{m.run.branch}</span>, μόνο σε αυτόν τον υπολογιστή. Βρίσκεται στον φάκελο <span className="font-mono break-all">{m.run.worktree}</span></p>
                  <button onClick={() => sel && post({ action: 'runOpen', taskId: sel.id }).then((r) => r.json()).then((d) => d.error && setMsg(d.error)).catch(() => setMsg('Δεν άνοιξε'))} className="mt-2 text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-1.5 max-lg:min-h-[3.15rem] hover:bg-neutral-8">Άνοιξέ το στο VS Code</button>
                </div>}
                {m.plan && <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2">
                  {m.plan.solution?.length > 0 && <div className="bg-neutral-0 border border-neutral-16 rounded-lg p-3">
                    <div className="font-semibold mb-1">Η λύση με απλά λόγια</div>
                    <ol className="list-decimal pl-5 space-y-1 text-body">{m.plan.solution.map((x: string, j: number) => <li key={j}>{x}</li>)}</ol>
                  </div>}
                  {m.plan.needFromYou?.length > 0 && <div className="bg-warning-50 text-warning-700 rounded-lg p-3">
                    <div className="font-semibold mb-1">Χρειάζομαι από σένα πριν ξεκινήσουμε</div>
                    <ul className="list-disc pl-5 space-y-1 text-body">{m.plan.needFromYou.map((x: string, j: number) => <li key={j}>{x}</li>)}</ul>
                    <div className="mt-1 text-caption">Γράψε την απάντησή σου κάτω και το σχέδιο θα προσαρμοστεί</div>
                  </div>}
                  {m.plan.reused?.length > 0 && <div className="text-caption text-success-500">Υπάρχουν ήδη έτοιμα κομμάτια που θα χρησιμοποιηθούν: {m.plan.reused.length}. Δεν γράφονται από την αρχή</div>}
                  <details className="bg-neutral-6 border border-neutral-16 rounded-lg p-2.5 text-caption">
                    <summary className="cursor-pointer font-semibold max-lg:min-h-[3.15rem]">Τεχνικές λεπτομέρειες, για το Claude που θα το υλοποιήσει</summary>
                    {m.plan.reused?.length > 0 && <ul className="mt-2 list-disc pl-4">{m.plan.reused.map((r: string, j: number) => <li key={j}>{r}</li>)}</ul>}
                    {m.plan.steps?.length > 0 && <ol className="mt-2 list-decimal pl-4 space-y-1">{m.plan.steps.map((x: string, j: number) => <li key={j} className="leading-snug">{x}</li>)}</ol>}
                    {m.plan.files?.length > 0 && <ul className="mt-2 font-mono break-all">{m.plan.files.map((f: any, j: number) => <li key={j}>{typeof f === 'string' ? f : f.path}</li>)}</ul>}
                    {m.plan.risks?.length > 0 && <ul className="mt-2 list-disc pl-4 text-danger-500">{m.plan.risks.map((r: string, j: number) => <li key={j}>{r}</li>)}</ul>}
                    {m.plan.codeSketch && <pre className="mt-2 whitespace-pre-wrap break-words bg-neutral-0 border border-neutral-16 rounded p-2">{m.plan.codeSketch}</pre>}
                  </details>
                </div>}
              </div>
            ))}
            {busy === 'plan' && thread.length > 0 && <p role="status" className="text-neutral-70">Το Claude σκέφτεται τη λύση, περίπου ένα λεπτό…</p>}
          </div>
          {pack && (
            <div className="p-3 border-t border-neutral-16 bg-neutral-0 max-h-[50%] overflow-auto">
              <div className="font-semibold">Το πακέτο για το Claude είναι έτοιμο</div>
              <p className="text-caption text-neutral-60">Ένα αρχείο, περίπου {Math.max(1, Math.round(pack.words / 450))} σελίδες{pack.customer ? `. Γνώση πελάτη μόνο από: ${pack.customer}` : '. Το έργο δεν ανήκει σε πελάτη, οπότε μπήκαν μόνο γενικές γνώσεις'}</p>
              <ul className="mt-2 border border-neutral-16 rounded-md divide-y divide-neutral-10">{pack.items.map((it) => <li key={it.label} className={`flex justify-between gap-3 px-2.5 py-1.5 text-caption ${it.n ? '' : 'text-neutral-60'}`}><span>{it.label}</span><span className="tabular-nums font-semibold">{it.n || 'δεν υπάρχει'}</span></li>)}</ul>
              {pack.dropped > 0 && <p className="mt-1.5 text-caption text-warning-700">Έμειναν έξω {pack.dropped} γνώσεις που έμοιαζαν να έχουν κωδικό ή ανήκαν σε άλλον πελάτη</p>}
              <button onClick={runHere} disabled={busy === 'run' || !thread.some((m) => m.plan)} className="mt-3 w-full text-body-sm font-semibold rounded-md bg-dg-red-500 text-white px-3 py-2 max-lg:min-h-[3.15rem] hover:bg-dg-red-600 disabled:opacity-50">{busy === 'run' ? 'Ξεκινά…' : 'Τρέξε το τώρα εδώ, σε δικό του κλαδί'}</button>
              <p className="mt-1 text-caption text-neutral-70">{thread.some((m) => m.plan) ? 'Το Claude Code δουλεύει σε αυτόν τον υπολογιστή, σε ξεχωριστό αντίγραφο του έργου. Δεν κάνει push, merge ή deploy. Στο DGproject η εργασία γίνεται «σε εξέλιξη» και στο τέλος η λύση έρχεται στην αρχική για έγκριση.' : 'Ζήτα πρώτα πρόταση λύσης, για να ξέρει το Claude τι να φτιάξει.'}</p>
              <p className="mt-3 text-caption text-neutral-70">Ή τρέξ' το εσύ: άνοιξε νέα συνεδρία στο Claude (καρτέλα Code ή IDE) στον φάκελο <span className="font-mono">{pack.folder || 'του έργου'}</span> και επικόλλησε:</p>
              <pre className="mt-1 whitespace-pre-wrap break-all rounded-md bg-neutral-90 text-white p-2.5 font-mono text-caption">{pack.command}</pre>
              <button onClick={() => navigator.clipboard.writeText(pack.command).then(() => setCopied(true))} className="mt-2 w-full text-caption font-semibold rounded-md border border-neutral-20 bg-neutral-0 px-3 py-2 max-lg:min-h-[3.15rem] hover:bg-neutral-8">{copied ? 'Αντιγράφηκε' : 'Αντιγραφή εντολής'}</button>
            </div>
          )}
          {run?.state === 'running' && <div role="status" className="p-3 border-t border-neutral-16 bg-warning-50 flex flex-wrap items-center justify-between gap-2">
            <span className="text-body-sm text-warning-700"><strong>{run.manual ? 'Δουλεύεται από το Claude του IDE' : 'Το Claude δουλεύει στο repo'}</strong> εδώ και {run.startedAt && <Elapsed from={run.startedAt} plain />}<span className="block text-caption">κλαδί <span className="font-mono break-all">{run.branch}</span> · {run.manual ? 'η αναφορά θα εμφανιστεί εδώ όταν κλείσει η εργασία από το IDE' : 'μπορείς να κλείσεις τη σελίδα, η δουλειά συνεχίζει'}</span></span>
            {!run.manual && <button onClick={stopHere} className="text-caption font-semibold rounded-sm border border-warning-500 bg-neutral-0 text-warning-700 px-3 py-1.5 max-lg:min-h-[3.15rem]">Σταμάτα το</button>}
          </div>}
          <div className="p-2.5 border-t border-neutral-16 flex flex-wrap gap-2">
            <button onClick={makePack} disabled={busy === 'pack' || run?.state === 'running'} title="Μαζεύει την εργασία, το σχέδιο και τη γνώση σε ένα αρχείο, για να μην ψάχνει το Claude" className="text-caption font-semibold rounded-sm bg-dg-red-500 text-white px-3 py-1.5 hover:bg-dg-red-600 disabled:opacity-50">{busy === 'pack' ? 'Μαζεύω…' : 'Ξεκίνα την υλοποίηση στο repo'}</button>
            <button onClick={saveDecision} disabled={busy === 'decide' || !thread.some((m) => m.plan)} title="Γράφει τη λύση στη μνήμη του έργου, για να τη βρίσκουν οι βοηθοί σε παρόμοιες εργασίες" className="text-caption font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:opacity-90 disabled:opacity-50">{busy === 'decide' ? 'Αποθηκεύω…' : 'Αυτή είναι η τελική απόφαση'}</button>
            <button onClick={approve} disabled={busy === 'approve'} className="text-caption font-semibold rounded-sm bg-success-500 text-white px-3 py-1.5 hover:opacity-90 disabled:opacity-50">Σημείωσε «σε εξέλιξη» στο DGproject</button>
            <button onClick={() => plan()} disabled={busy === 'plan'} className="text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-1.5 hover:bg-neutral-8 disabled:opacity-50">Νέα πρόταση</button>
          </div>
          <div className="p-2.5 border-t border-neutral-16 grid grid-cols-[minmax(0,1fr)] gap-2">
            <textarea value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && reply.trim() && busy !== 'plan') plan(reply); }} rows={4} aria-label="Η απάντηση ή οι παρατηρήσεις σου προς το Claude" placeholder="Απάντησε ή διόρθωσε τη λύση. Γράψε όσο χρειάζεται" className="w-full min-w-0 resize-y min-h-[6rem] max-h-[40vh] rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 text-body leading-normal outline-none focus:border-sisyphus-500" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-caption text-neutral-70">Η συζήτηση αποθηκεύεται σε αυτή την εργασία · ⌘/Ctrl + Enter για αποστολή</span>
              <button onClick={() => reply.trim() && plan(reply)} disabled={busy === 'plan' || !reply.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 max-lg:min-h-[3.15rem] disabled:opacity-50">Στείλε στο Claude</button>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
