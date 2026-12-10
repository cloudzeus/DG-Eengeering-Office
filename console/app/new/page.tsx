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
      </div>
    </main>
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
