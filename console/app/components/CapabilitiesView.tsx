'use client';
import { useState } from 'react';

type Skill = { name: string; desc: string; category: string; source: string };
const LABELS: Record<string, string> = { design: '🎨 Design & UI/UX', dataviz: '📊 Γραφήματα', video: '🎬 Video', proposal: '📄 Προτάσεις', integration: '🔌 Integrations/ERP', marketing: '📣 Marketing/SEO', engineering: '🛠 Engineering', content: '📑 Έγγραφα/Media', other: '• Άλλα' };
const KEY = ['dg-design-system', 'ui-ux-pro-max', 'unslop', 'dataviz', 'motion-video', 'dg-proposal-builder', 'softone', 'woocommerce', 'vies', 'remocn'];

export default function CapabilitiesView({ skills }: { skills: Skill[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const cats = [...new Set(skills.map((s) => s.category))].sort((a, b) => (skills.filter((x) => x.category === b).length) - (skills.filter((x) => x.category === a).length));
  const filtered = skills.filter((s) => (!cat || s.category === cat) && (!q || (s.name + ' ' + s.desc).toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <button onClick={() => setCat(null)} className={`text-caption rounded-full px-3 py-1 border ${!cat ? 'bg-sisyphus-500 text-white border-sisyphus-500' : 'border-neutral-20 bg-neutral-0'}`}>Όλα ({skills.length})</button>
        {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`text-caption rounded-full px-3 py-1 border ${cat === c ? 'bg-sisyphus-500 text-white border-sisyphus-500' : 'border-neutral-20 bg-neutral-0'}`}>{LABELS[c] || c} ({skills.filter((x) => x.category === c).length})</button>)}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔎 Αναζήτηση δυνατότητας… (π.χ. «γράφημα», «video», «softone»)" className="w-full border border-neutral-20 rounded-md px-3 py-2 text-body-sm outline-none focus:border-sisyphus-500 mb-4 bg-neutral-0" />

      {!q && !cat && (
        <div className="mb-5">
          <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">★ Συνδεδεμένα στις ροές</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {KEY.map((k) => { const s = skills.find((x) => x.name === k); return s ? (
              <div key={k} className="bg-neutral-0 border border-sisyphus-500/40 rounded-lg p-3">
                <div className="text-body-sm font-semibold">{s.name}</div>
                <div className="text-caption text-neutral-60 line-clamp-2">{s.desc}</div>
              </div>) : null; })}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-2">
        {filtered.map((s, i) => (
          <div key={i} className="bg-neutral-0 border border-neutral-16 rounded-lg p-3">
            <div className="flex items-center gap-2"><span className="text-body-sm font-semibold">{s.name}</span><span className="text-[length:var(--fs-10)] text-neutral-60 ml-auto">{LABELS[s.category]?.replace(/^\S+\s/, '') || s.category}</span></div>
            <div className="text-caption text-neutral-60 line-clamp-3">{s.desc}</div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <p className="text-body-sm text-neutral-60">Καμία δυνατότητα για «{q}».</p>}
    </div>
  );
}
