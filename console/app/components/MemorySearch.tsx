'use client';
import { useState } from 'react';

type Hit = { kind: string; sourceRef: string; title: string; body: string; score: number };

export default function MemorySearch({ initial }: { initial: Array<{ name: string; what: string }> }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) { setHits(null); return; }
    setLoading(true);
    try {
      const r = await fetch(`/api/memory/search?q=${encodeURIComponent(query)}`);
      const d = await r.json();
      setHits(d.results || []);
    } catch { setHits([]); }
    setLoading(false);
  }

  return (
    <div>
      <form onSubmit={run} className="mb-2.5">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Σημασιολογική αναζήτηση μνήμης… (π.χ. «courier σε locker»)"
          className="w-full rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1.5 text-body-sm outline-none focus:border-sisyphus-500 focus:ring-2 focus:ring-sisyphus-500/20"
        />
      </form>

      {loading && <p className="text-caption text-neutral-60">Αναζήτηση…</p>}

      {hits === null ? (
        <div className="flex flex-col gap-2">
          {initial.slice(0, 7).map((c) => (
            <div key={c.name} className="text-body-sm">
              <span className="text-success-500">♻︎</span> <b className="text-sisyphus-500">{c.name}</b>
              <span className="text-neutral-60"> — {c.what.length > 70 ? c.what.slice(0, 70) + '…' : c.what}</span>
            </div>
          ))}
        </div>
      ) : hits.length === 0 ? (
        <p className="text-body-sm text-neutral-60">Καμία σχετική εγγραφή.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {hits.map((h, i) => (
            <div key={i} className="text-body-sm">
              <span className="text-success-500">♻︎</span> <b className="text-sisyphus-500">{h.title}</b>
              <span className="text-caption text-neutral-50"> · {(h.score * 100).toFixed(0)}% · {h.kind}</span>
              <div className="text-caption text-neutral-60">{h.body.replace(/\s+/g, ' ').slice(0, 90)}…</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
