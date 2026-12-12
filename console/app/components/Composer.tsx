'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function Composer() {
  const router = useRouter();
  const [desc, setDesc] = useState('');
  const [files, setFiles] = useState<{ name: string; chunks?: number; err?: boolean }[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [tasks, setTasks] = useState<any[] | null>(null);
  const [plans, setPlans] = useState<Record<number, any>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function analyze() {
    if (!desc.trim()) return;
    setBusy('analyze'); setMsg(null); setTasks(null); setPlans({});
    try {
      const r = await fetch('/api/project/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: desc }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else setAnalysis(d.analysis);
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function decompose() {
    setBusy('decompose'); setMsg(null);
    try {
      const r = await fetch('/api/project/decompose', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: desc, analysis }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else { setTasks(d.tasks || []); setPlans({}); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function planFor(idx: number, task: any) {
    setBusy('plan' + idx); setMsg(null);
    try {
      const r = await fetch('/api/project/plan-task', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task, description: desc, analysis }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else setPlans((p) => ({ ...p, [idx]: d.plan }));
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function upload(fileList: FileList) {
    for (const f of Array.from(fileList)) {
      setFiles((x) => [...x, { name: f.name }]);
      const fd = new FormData(); fd.append('file', f);
      try {
        const r = await fetch('/api/memory/upload', { method: 'POST', body: fd });
        const d = await r.json();
        setFiles((x) => x.map((it) => it.name === f.name ? { name: f.name, chunks: d.chunks, err: !!d.error } : it));
      } catch { setFiles((x) => x.map((it) => it.name === f.name ? { name: f.name, err: true } : it)); }
    }
    router.refresh();
  }

  return (
    <div className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-3.5 mb-4">
      <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2}
        placeholder="Τι θέλεις να φτιάξουμε ή να ρωτήσεις; (π.χ. «νέο B2B portal με SoftOne + Box Now»)"
        className="w-full border-0 outline-none resize-none text-[15px] bg-transparent" />

      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files?.length) upload(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`border-[1.5px] border-dashed rounded-lg p-2.5 text-center text-caption cursor-pointer mt-2 ${drag ? 'border-sisyphus-500 bg-info-50' : 'border-neutral-30 bg-neutral-6 text-neutral-60'}`}>
        📎 Ρίξε αρχεία εδώ — <b className="text-sisyphus-500">API docs, PDF, specs</b> → μπαίνουν στη μνήμη (RAG)
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {files.length > 0 && <div className="flex gap-1.5 mt-2 flex-wrap">
        {files.map((f, i) => <span key={i} className="flex items-center gap-1.5 bg-neutral-6 border border-neutral-16 rounded-sm px-2 py-1 text-caption">
          <span className={f.err ? 'text-danger-500' : f.chunks != null ? 'text-success-500' : 'text-neutral-40'}>{f.err ? '✗' : f.chunks != null ? '✓' : '…'}</span>{f.name}{f.chunks != null ? ` · ${f.chunks} chunks` : ''}</span>)}
      </div>}

      <div className="flex items-center gap-2 mt-2.5">
        <button onClick={analyze} disabled={busy === 'analyze' || !desc.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'analyze' ? 'Ανάλυση… (~45s)' : 'Ανάλυση ▸'}</button>
        {msg && <span className="text-caption text-danger-500">{msg}</span>}
        <span className="ml-auto text-caption text-neutral-60">♻︎ η μνήμη δίνει αυτόματα τα reusables</span>
      </div>

      {analysis && (
        <div className="mt-3 border-t border-neutral-10 pt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-body-sm font-semibold">Ανάλυση</span>
            <span className="text-caption px-2 py-0.5 rounded-full bg-neutral-8 text-neutral-70">conf {Math.round((analysis.confidence || 0) * 100)}% · {analysis.dbChoice}</span>
          </div>
          <p className="text-body-sm mb-2">{analysis.summary}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {(analysis.reused || []).slice(0, 8).map((r: any, i: number) => <span key={i} className="text-caption bg-success-50 text-success-500 rounded-full px-2 py-0.5">♻︎ {r.name}</span>)}
          </div>
          <div className="flex gap-2">
            <button onClick={decompose} disabled={busy === 'decompose'} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'decompose' ? '…' : tasks ? 'Ξανά' : 'Σπάσε σε tasks'}</button>
          </div>
          {tasks && tasks.length > 0 && (
            <div className="flex flex-col gap-2 mt-3">
              {tasks.map((t, idx) => (
                <div key={idx} className="rounded-sm bg-neutral-6 p-2.5">
                  <div className="flex items-start gap-3">
                    <span className="text-caption font-semibold px-1.5 py-0.5 rounded bg-sisyphus-500/10 text-sisyphus-500 whitespace-nowrap">{t.agent}</span>
                    <div className="min-w-0 flex-1"><div className="text-body-sm font-semibold">{t.title}</div><div className="text-caption text-neutral-60">{t.scope}</div></div>
                    <button onClick={() => planFor(idx, t)} disabled={busy === 'plan' + idx} className="text-caption font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-2.5 py-1 hover:bg-neutral-10 disabled:opacity-50 whitespace-nowrap">{busy === 'plan' + idx ? '…' : plans[idx] ? 'Ξανά' : 'Σχέδιο'}</button>
                  </div>
                  {plans[idx] && (
                    <div className="mt-2 border-t border-neutral-10 pt-2 text-caption">
                      {plans[idx].steps?.length > 0 && <ol className="list-decimal pl-4 mb-1.5 space-y-0.5">{plans[idx].steps.map((s: string, i: number) => <li key={i}>{s}</li>)}</ol>}
                      {plans[idx].reused?.length > 0 && <div className="text-success-500">♻︎ {plans[idx].reused.join(', ')}</div>}
                      {plans[idx].files?.length > 0 && <div className="text-neutral-60 mt-1">{plans[idx].files.map((f: any) => f.path).join(' · ')}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
