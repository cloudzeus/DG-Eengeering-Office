'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function ComparePage() {
  const [component, setComponent] = useState('');
  const [res, setRes] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run() {
    if (!component.trim()) return;
    setLoading(true); setMsg(null); setRes(null);
    try {
      const r = await fetch('/api/compare', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ component }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else setRes(d.result);
    } catch { setMsg('Σφάλμα δικτύου'); }
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-12 border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Console</Link>
        <span className="font-semibold">⚖︎ Σύγκριση υλοποιήσεων</span>
      </header>
      <div className="max-w-3xl mx-auto px-5 py-6">
        <div className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4 mb-4">
          <p className="text-caption text-neutral-60 mb-2">Το ίδιο component/pattern σε πολλά projects → ο Architect αξιολογεί και διαλέγει το καλύτερο (canonical), με βάση τη μνήμη + τους house κανόνες.</p>
          <div className="flex gap-2">
            <input value={component} onChange={(e) => setComponent(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()}
              placeholder="component / pattern (π.χ. «softone client», «webhook verifier», «fluid typography»)"
              className="flex-1 rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 text-body-sm outline-none focus:border-sisyphus-500" />
            <button onClick={run} disabled={loading || !component.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">{loading ? '…' : 'Σύγκρινε'}</button>
          </div>
          {msg && <p className="text-caption text-danger-500 mt-2">{msg}</p>}
        </div>

        {res && (
          <div className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-1">{res.component}</h2>
            <div className="grid sm:grid-cols-2 gap-3 my-3">
              {(res.implementations || []).map((im: any, i: number) => {
                const win = im.where === res.best;
                return (
                  <div key={i} className={`rounded-lg border p-3 ${win ? 'border-success-500 shadow-[0_0_0_2px_#dff6dd]' : 'border-neutral-16'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-body-sm font-semibold">{im.where}</span>
                      {win ? <span className="text-caption font-semibold bg-success-50 text-success-500 rounded-full px-2 py-0.5">✓ καλύτερο</span> : <span className="text-caption text-neutral-60">{Math.round((im.score || 0) * 100)}%</span>}
                    </div>
                    <div className="h-[5px] rounded bg-neutral-8 mb-2"><div className="h-[5px] rounded" style={{ width: `${Math.round((im.score || 0) * 100)}%`, background: win ? '#107C10' : '#0078D4' }} /></div>
                    {im.pros?.length > 0 && <ul className="text-caption text-success-500 mb-1">{im.pros.map((p: string, j: number) => <li key={j}>+ {p}</li>)}</ul>}
                    {im.cons?.length > 0 && <ul className="text-caption text-danger-500">{im.cons.map((c: string, j: number) => <li key={j}>− {c}</li>)}</ul>}
                  </div>
                );
              })}
            </div>
            <div className="rounded-sm bg-neutral-6 p-3 text-body-sm"><span className="text-success-500 font-semibold">🧠 Καλύτερο: {res.best}</span> — {res.why}</div>
            {res.recommendation && <p className="text-caption text-neutral-70 mt-2"><b>Πρόταση:</b> {res.recommendation}</p>}
          </div>
        )}
      </div>
    </main>
  );
}
