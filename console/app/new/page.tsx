'use client';
import { useState } from 'react';
import Link from 'next/link';

type Analysis = {
  summary: string; architecture: string; dbChoice: string;
  reused: { name: string; why: string }[]; newComponents: string[];
  integrations: string[]; openQuestions: string[]; risks: string[]; confidence: number;
  reuseHits?: { title: string; score: number }[];
};

export default function NewProjectPage() {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [approved, setApproved] = useState<string | null>(null);
  const [tasks, setTasks] = useState<any[] | null>(null);
  const [plans, setPlans] = useState<Record<number, any>>({});
  const [busyIdx, setBusyIdx] = useState<number | null>(null);

  async function analyze(refine = false) {
    if (!desc.trim()) return;
    setLoading(true); setMsg(null); setApproved(null);
    try {
      const r = await fetch('/api/project/analyze', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ description: desc, feedback: refine ? feedback : null, prior: refine ? analysis : null }),
      });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { setAnalysis(d.analysis); setFeedback(''); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setLoading(false);
  }

  async function approve() {
    if (!analysis || !name.trim()) { setMsg('Δώσε όνομα έργου πριν την έγκριση.'); return; }
    setLoading(true); setMsg(null);
    try {
      const r = await fetch('/api/project/approve', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, description: desc, analysis }),
      });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else setApproved(d.slug);
    } catch { setMsg('Σφάλμα δικτύου'); }
    setLoading(false);
  }

  async function decompose() {
    if (!analysis) return;
    setLoading(true); setMsg(null);
    try {
      const r = await fetch('/api/project/decompose', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: desc, analysis }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error); else { setTasks(d.tasks || []); setPlans({}); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setLoading(false);
  }
  async function planFor(idx: number, task: any) {
    setBusyIdx(idx); setMsg(null);
    try {
      const r = await fetch('/api/project/plan-task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task, description: desc, analysis }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error); else setPlans((p) => ({ ...p, [idx]: d.plan }));
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusyIdx(null);
  }

  const chip = 'text-caption px-2 py-0.5 rounded-full bg-neutral-8 text-neutral-70';

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-12 border-b border-neutral-10 bg-neutral-4/80 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Console</Link>
        <span className="font-semibold">Νέο έργο</span>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-6">
        <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4 mb-4">
          <h1 className="text-title-2 font-semibold mb-1">Περιγραφή έργου</h1>
          <p className="text-caption text-neutral-60 mb-3">Ο Principal Architect θα αναλύσει το αίτημα· η εταιρική μνήμη δίνει αυτόματα τα reusables (π.χ. Box Now) — δεν χρειάζεται να τα περιγράψεις.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Όνομα έργου"
            className="w-full mb-2 rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 text-body-sm outline-none focus:border-sisyphus-500" />
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={5} placeholder="Περιέγραψε το έργο / τις απαιτήσεις…"
            className="w-full rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 text-body-sm outline-none focus:border-sisyphus-500" />
          <div className="flex items-center gap-2 mt-2">
            <button onClick={() => analyze(false)} disabled={loading || !desc.trim()}
              className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">
              {loading ? 'Ανάλυση… (~45s)' : 'Ξεκίνα ανάλυση'}</button>
            {msg && <span className="text-caption text-danger-500">{msg}</span>}
          </div>
        </section>

        {analysis && (
          <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-subtitle font-semibold">Ανάλυση</h2>
              <span className={chip}>confidence {Math.round((analysis.confidence || 0) * 100)}% · DB: {analysis.dbChoice}</span>
            </div>
            <p className="text-body-sm mb-3">{analysis.summary}</p>
            <p className="text-body-sm text-neutral-70 mb-3"><b>Architecture:</b> {analysis.architecture}</p>

            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <Block title="♻︎ Επαναχρησιμοποίηση (μνήμη)" items={(analysis.reused || []).map((r) => `${r.name} — ${r.why}`)} accent="success" />
              <Block title="Integrations" items={analysis.integrations || []} />
              <Block title="Νέα components" items={analysis.newComponents || []} />
              <Block title="Ανοιχτά ερωτήματα" items={analysis.openQuestions || []} accent="warning" />
              <Block title="Ρίσκα" items={analysis.risks || []} accent="danger" />
            </div>

            <div className="border-t border-neutral-10 pt-3">
              <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={2} placeholder="Ανατροφοδότηση για διόρθωση (π.χ. «το Box Now πάει στον τελικό πελάτη, όχι στον συνεργάτη»)…"
                className="w-full rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 text-body-sm outline-none focus:border-sisyphus-500" />
              <div className="flex items-center gap-2 mt-2">
                <button onClick={() => analyze(true)} disabled={loading || !feedback.trim()}
                  className="text-body-sm font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-4 py-2 hover:bg-neutral-10 disabled:opacity-50">Διόρθωση</button>
                <button onClick={approve} disabled={loading}
                  className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">Έγκριση & αποθήκευση στη μνήμη</button>
                {approved && <span className="text-caption text-success-500">✓ Εγκρίθηκε → memory/projects/{approved}.md (indexed)</span>}
              </div>
            </div>
          </section>
        )}

        {analysis && (
          <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-subtitle font-semibold">Σχέδιο υλοποίησης · per-agent</h2>
              <button onClick={decompose} disabled={loading}
                className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600 disabled:opacity-50">
                {loading ? '…' : tasks ? 'Ξανά' : 'Σπάσε σε tasks'}</button>
            </div>
            {tasks === null && <p className="text-caption text-neutral-60">Ο orchestrator αναθέτει tasks στους specialists· κάθε agent βγάζει σχέδιο με reuse από τη μνήμη (όχι auto-apply).</p>}
            {tasks && tasks.length === 0 && <p className="text-body-sm text-neutral-60">Καμία εργασία.</p>}
            <div className="flex flex-col gap-2">
              {(tasks || []).map((t, idx) => (
                <div key={idx} className="rounded-sm bg-neutral-6 p-3">
                  <div className="flex items-start gap-3">
                    <span className="text-caption font-semibold px-1.5 py-0.5 rounded bg-sisyphus-500/10 text-sisyphus-500 whitespace-nowrap">{t.agent}</span>
                    <div className="min-w-0 flex-1"><div className="text-body-sm font-semibold">{t.title}</div><div className="text-caption text-neutral-60">{t.scope}</div></div>
                    <button onClick={() => planFor(idx, t)} disabled={busyIdx === idx}
                      className="text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1 hover:bg-neutral-10 disabled:opacity-50 whitespace-nowrap">
                      {busyIdx === idx ? '…' : plans[idx] ? 'Ξανά' : 'Δημιουργία πλάνου'}</button>
                  </div>
                  {plans[idx] && <TaskPlanView plan={plans[idx]} />}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function TaskPlanView({ plan }: { plan: any }) {
  return (
    <div className="mt-2 border-t border-neutral-10 pt-2 text-body-sm">
      {plan.steps?.length > 0 && <><div className="text-caption font-semibold text-neutral-70">Βήματα</div><ol className="list-decimal pl-5 mb-2 space-y-0.5">{plan.steps.map((s: string, i: number) => <li key={i}>{s}</li>)}</ol></>}
      {plan.files?.length > 0 && <><div className="text-caption font-semibold text-neutral-70">Αρχεία</div><ul className="mb-2 space-y-0.5">{plan.files.map((f: any, i: number) => <li key={i}><span className={`text-caption px-1 rounded ${f.action === 'create' ? 'bg-success-50 text-success-500' : 'bg-warning-50 text-warning-500'}`}>{f.action}</span> <code className="text-caption">{f.path}</code> — {f.what}</li>)}</ul></>}
      {plan.reused?.length > 0 && <div className="mb-2"><span className="text-caption font-semibold text-success-500">♻︎ reuse:</span> {plan.reused.join(', ')}</div>}
      {plan.codeSketch && <><div className="text-caption font-semibold text-neutral-70">Code sketch</div><pre className="text-caption bg-neutral-8 rounded-sm p-2 overflow-x-auto mb-2 whitespace-pre-wrap">{plan.codeSketch}</pre></>}
      {plan.risks?.length > 0 && <div className="text-caption text-danger-500">Ρίσκα: {plan.risks.join(' · ')}</div>}
    </div>
  );
}

function Block({ title, items, accent }: { title: string; items: string[]; accent?: 'success' | 'warning' | 'danger' }) {
  if (!items || items.length === 0) return null;
  const dot = accent === 'success' ? 'text-success-500' : accent === 'warning' ? 'text-warning-500' : accent === 'danger' ? 'text-danger-500' : 'text-sisyphus-500';
  return (
    <div className="rounded-sm bg-neutral-6 p-3">
      <div className="text-caption font-semibold text-neutral-70 mb-1.5">{title}</div>
      <ul className="text-body-sm space-y-1">
        {items.map((it, i) => <li key={i} className="flex gap-1.5"><span className={dot}>•</span><span>{it}</span></li>)}
      </ul>
    </div>
  );
}
