'use client';
import { useState } from 'react';

export default function ProjectDb({ repo, hasDbUrl, hasProdUrl }: { repo: string; hasDbUrl: boolean; hasProdUrl: boolean }) {
  const [db, setDb] = useState(hasDbUrl);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState('');
  const [out, setOut] = useState<string | null>(null);

  async function create() {
    setBusy('create'); setMsg(null);
    try { const r = await fetch('/api/db/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo }) }); const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else { setDb(true); setMsg(`✓ τοπική βάση «${d.db}» έτοιμη — DATABASE_URL γράφτηκε`); } }
    catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function migrate() {
    setBusy('migrate'); setMsg(null); setOut(null);
    try { const r = await fetch('/api/db/migrate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo, confirm }) }); const d = await r.json(); setOut(d.output || null); if (d.error) setMsg('Σφάλμα: ' + d.error); else { setMsg('✓ migration εφαρμόστηκε στην production'); setConfirm(''); } }
    catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* local */}
      <div>
        <div className="text-caption uppercase tracking-wide text-neutral-60 mb-1.5">Τοπική (ανάπτυξη)</div>
        {db ? <div className="text-body-sm text-success-500">✓ Τοπική Postgres έτοιμη (DATABASE_URL ορισμένο)</div>
          : <button onClick={create} disabled={busy === 'create'} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'create' ? 'Δημιουργία…' : 'Δημιούργησε τοπική Postgres'}</button>}
      </div>

      {/* prod migration */}
      <div className="border-t border-neutral-8 pt-3">
        <div className="text-caption uppercase tracking-wide text-neutral-60 mb-1.5">Production — migration</div>
        {!hasProdUrl ? <p className="text-body-sm text-neutral-60">Όρισε πρώτα <code>PROD_DATABASE_URL</code> στις <b>Παράμετρους (.env)</b> παραπάνω.</p> : (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-caption text-neutral-60">Εφαρμόζει τα prisma migrations στην production. Γράψε <b>MIGRATE</b>:</span>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="MIGRATE" className="font-mono rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1.5 text-body-sm outline-none w-28" />
            <button onClick={migrate} disabled={busy === 'migrate' || confirm !== 'MIGRATE'} className="text-body-sm font-semibold rounded-sm bg-dg-red-500 text-white px-3 py-1.5 hover:opacity-90 disabled:opacity-50">{busy === 'migrate' ? 'Migration…' : 'Migration → production'}</button>
          </div>
        )}
      </div>

      {msg && <p className={`text-caption ${msg.startsWith('✓') ? 'text-success-500' : 'text-danger-500'}`}>{msg}</p>}
      {out && <pre className="text-[length:var(--fs-10-5)] whitespace-pre-wrap bg-neutral-6 border border-neutral-16 rounded p-2 max-h-40 overflow-auto">{out}</pre>}
    </div>
  );
}
