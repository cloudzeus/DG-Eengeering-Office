'use client';
import { useState } from 'react';

export default function ProjectEnv({ repo, initialKeys }: { repo: string; initialKeys: string[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [k, setK] = useState('');
  const [v, setV] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    if (!k.trim() || !v) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/env', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo, key: k.trim().toUpperCase(), value: v }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { setKeys(d.keys); setK(''); setV(''); setMsg('✓ αποθηκεύτηκε (η τιμή δεν εμφανίζεται ποτέ)'); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(false);
  }

  return (
    <div>
      {keys.length > 0 ? <div className="flex flex-wrap gap-1.5 mb-3">{keys.map((key) => <span key={key} className="text-caption font-mono bg-neutral-6 border border-neutral-16 rounded px-2 py-0.5">🔑 {key} <span className="text-success-500">•••</span></span>)}</div>
        : <p className="text-caption text-neutral-60 mb-3">Καμία παράμετρος ακόμη.</p>}
      <div className="flex flex-wrap gap-2 items-center">
        <input value={k} onChange={(e) => setK(e.target.value)} placeholder="ΟΝΟΜΑ_ΚΛΕΙΔΙΟΥ" className="font-mono rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1.5 text-body-sm outline-none w-48" />
        <input value={v} onChange={(e) => setV(e.target.value)} type="password" placeholder="τιμή (κρυφή)" className="flex-1 min-w-40 font-mono rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1.5 text-body-sm outline-none" />
        <button onClick={save} disabled={busy || !k.trim() || !v} className="text-body-sm font-semibold rounded-sm bg-success-500 text-white px-3 py-1.5 hover:opacity-90 disabled:opacity-50">{busy ? '…' : 'Αποθήκευσε 🔒'}</button>
      </div>
      <p className="text-caption text-neutral-60 mt-2">🔒 Γράφεται στο <code>.env.local</code> του έργου (mode 600). Δεν εμφανίζεται, δεν καταγράφεται, δεν φτάνει ποτέ στο AI.</p>
      {msg && <p className={`text-caption mt-1 ${msg.startsWith('✓') ? 'text-success-500' : 'text-danger-500'}`}>{msg}</p>}
    </div>
  );
}
