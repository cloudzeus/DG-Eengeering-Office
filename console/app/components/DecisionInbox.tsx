'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Item = {
  type: 'ticket' | 'resolution' | 'question';
  title: string; meta: string; project: string;
  taskId?: string; questionId?: string; qkind?: 'task' | 'customer';
};

export default function DecisionInbox({ items, error }: { items: Item[]; error: string | null }) {
  const router = useRouter();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [mode, setMode] = useState<'answer' | 'changes' | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const keyOf = (it: Item, i: number) => it.taskId || it.questionId || String(i);

  async function act(body: Record<string, unknown>, k: string) {
    setBusy(k); setMsg(null);
    try {
      const r = await fetch('/api/decisions/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { setOpenKey(null); setMode(null); setText(''); router.refresh(); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }

  if (error) return <p className="text-caption text-danger-500">MCP: {error}</p>;
  if (items.length === 0) return <p className="text-body-sm text-neutral-60">Καμία εκκρεμής απόφαση αυτή τη στιγμή. ✓</p>;

  return (
    <div className="flex flex-col gap-2">
      {msg && <p className="text-caption text-danger-500">{msg}</p>}
      {items.map((d, i) => {
        const k = keyOf(d, i);
        const open = openKey === k;
        const badge = d.type === 'resolution' ? 'έγκριση' : d.type === 'question' ? 'ερώτηση' : 'ticket';
        return (
          <div key={k} className="rounded-sm bg-neutral-6 px-3 py-2">
            <div className="flex items-start gap-3">
              <span className="text-caption font-semibold px-1.5 py-0.5 rounded bg-sisyphus-500/10 text-sisyphus-500 whitespace-nowrap">{badge}</span>
              <div className="min-w-0 flex-1">
                <div className="text-body-sm font-semibold">{d.title}</div>
                <div className="text-caption text-neutral-60">{d.meta}{d.project ? ` · ${d.project}` : ''}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {d.type === 'resolution' && (
                  <>
                    <button disabled={busy === k} onClick={() => { if (confirm('Έγκριση resolution και ολοκλήρωση του task;')) act({ action: 'approve', taskId: d.taskId }, k); }}
                      className="text-caption font-semibold rounded-sm bg-sisyphus-500 text-white px-2.5 py-1 hover:bg-sisyphus-600 disabled:opacity-50">{busy === k ? '…' : 'Έγκριση'}</button>
                    <button disabled={busy === k} onClick={() => { setOpenKey(open && mode === 'changes' ? null : k); setMode('changes'); setText(''); }}
                      className="text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1 hover:bg-neutral-10">Αλλαγές</button>
                  </>
                )}
                {d.type === 'question' && (
                  <button disabled={busy === k} onClick={() => { setOpenKey(open && mode === 'answer' ? null : k); setMode('answer'); setText(''); }}
                    className="text-caption font-semibold rounded-sm bg-sisyphus-500 text-white px-2.5 py-1 hover:bg-sisyphus-600 disabled:opacity-50">Απάντηση</button>
                )}
              </div>
            </div>
            {open && mode && (
              <div className="mt-2">
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2}
                  placeholder={mode === 'answer' ? 'Η απάντησή σου…' : 'Τι αλλαγές χρειάζονται…'}
                  className="w-full rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1.5 text-body-sm outline-none focus:border-sisyphus-500" />
                <div className="flex gap-1.5 mt-1.5">
                  <button disabled={!text.trim() || busy === k}
                    onClick={() => act(mode === 'answer'
                      ? { action: 'answer', questionId: d.questionId, qkind: d.qkind, text }
                      : { action: 'request_changes', taskId: d.taskId, text }, k)}
                    className="text-caption font-semibold rounded-sm bg-sisyphus-500 text-white px-2.5 py-1 hover:bg-sisyphus-600 disabled:opacity-50">
                    {busy === k ? '…' : 'Αποστολή'}</button>
                  <button onClick={() => { setOpenKey(null); setMode(null); setText(''); }}
                    className="text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1 hover:bg-neutral-10">Άκυρο</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
