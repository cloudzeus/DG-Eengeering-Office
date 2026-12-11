'use client';
import { useState, useRef } from 'react';

type Folder = { repo: string; folder: string; analyzed: boolean; pmsId: string | null; pmsName: string | null };

export default function FolderBrowser({ folders }: { folders: Folder[] }) {
  const [list, setList] = useState(folders);
  const [sel, setSel] = useState<Folder | null>(null);
  const [report, setReport] = useState<any>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [projects, setProjects] = useState<{ id: string; name: string; code: string }[] | null>(null);
  const [newName, setNewName] = useState('');
  const [files, setFiles] = useState<{ name: string; chunks?: number; err?: boolean }[]>([]);
  const [ask, setAsk] = useState('');
  const [askRes, setAskRes] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pick(f: Folder) { setSel(f); setReport(null); setMsg(null); setProjects(null); setNewName(''); setFiles([]); setAsk(''); setAskRes(null); }

  async function analyze() {
    if (!sel) return; setBusy('analyze'); setMsg(null);
    try {
      const r = await fetch('/api/folder/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo: sel.repo }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { setReport(d.report); setList((xs) => xs.map((x) => x.repo === sel.repo ? { ...x, analyzed: true } : x)); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function loadProjects() {
    setBusy('projects');
    try { const r = await fetch('/api/projects/list'); const d = await r.json(); setProjects(d.projects || []); } catch { setProjects([]); }
    setBusy(null);
  }
  async function link(body: any) {
    if (!sel) return; setBusy('link'); setMsg(null);
    try {
      const r = await fetch('/api/folder/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo: sel.repo, folder: sel.folder, ...body }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { const up = { pmsId: d.pmsId, pmsName: d.pmsName }; setSel({ ...sel, ...up }); setList((xs) => xs.map((x) => x.repo === sel.repo ? { ...x, ...up } : x)); setProjects(null); setNewName(''); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }
  async function upload(fl: FileList) {
    for (const f of Array.from(fl)) {
      setFiles((x) => [...x, { name: f.name }]);
      const fd = new FormData(); fd.append('file', f);
      try { const r = await fetch('/api/memory/upload', { method: 'POST', body: fd }); const d = await r.json(); setFiles((x) => x.map((it) => it.name === f.name ? { name: f.name, chunks: d.chunks, err: !!d.error } : it)); }
      catch { setFiles((x) => x.map((it) => it.name === f.name ? { name: f.name, err: true } : it)); }
    }
  }
  async function doAsk() {
    if (!ask.trim()) return; setBusy('ask'); setMsg(null); setAskRes(null);
    const ctx = `[Έργο: ${sel?.repo}${sel?.pmsName ? ` / PMS: ${sel.pmsName}` : ''}] ${ask}`;
    try {
      const r = await fetch('/api/project/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: ctx }) });
      const d = await r.json(); if (d.error) setMsg('Σφάλμα: ' + d.error); else setAskRes(d.analysis);
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }

  const rc = (c: any) => typeof c === 'string' ? c : `${c.name}${c.what ? ' — ' + c.what : ''}`;

  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: '280px 1fr' }}>
      {/* folder list */}
      <div className="border border-neutral-16 rounded-lg bg-neutral-0 overflow-hidden self-start">
        <div className="px-3 py-2 text-caption uppercase tracking-wide text-neutral-60 border-b border-neutral-16">{list.length} folders</div>
        <div className="max-h-[70vh] overflow-y-auto">
          {list.map((f) => (
            <button key={f.repo} onClick={() => pick(f)} className={`w-full text-left px-3 py-2 border-b border-neutral-8 hover:bg-neutral-6 ${sel?.repo === f.repo ? 'bg-info-50' : ''}`}>
              <div className="text-body-sm font-semibold truncate">{f.repo}</div>
              <div className="flex gap-1.5 mt-0.5">
                <span className={`text-[length:var(--fs-10)] px-1.5 py-0.5 rounded-full ${f.analyzed ? 'bg-success-50 text-success-500' : 'bg-neutral-8 text-neutral-60'}`}>{f.analyzed ? '✓ μνήμη' : 'όχι ανάλυση'}</span>
                <span className={`text-[length:var(--fs-10)] px-1.5 py-0.5 rounded-full ${f.pmsId ? 'bg-info-50 text-sisyphus-500' : 'bg-neutral-8 text-neutral-60'}`}>{f.pmsId ? '🔗 PMS' : 'χωρίς PMS'}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* detail */}
      <div>
        {!sel && <p className="text-body-sm text-neutral-60">Διάλεξε ένα folder αριστερά.</p>}
        {sel && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div><h2 className="text-subtitle font-semibold">{sel.repo}</h2><div className="text-caption text-neutral-60">{sel.folder}</div></div>
              <button onClick={analyze} disabled={busy === 'analyze'} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'analyze' ? 'Ανάλυση… (~30s)' : sel.analyzed ? 'Ξανά-ανάλυση' : 'Ανάλυσε ▸'}</button>
            </div>
            {msg && <p className="text-caption text-danger-500">{msg}</p>}

            {report && (
              <div className="bg-neutral-0 border border-neutral-16 rounded-lg p-3 text-body-sm">
                <p className="mb-2">{report.business_domain}</p>
                {report.frameworks?.length > 0 && <p className="text-caption text-neutral-60 mb-1">Stack: {report.frameworks.join(', ')}</p>}
                {report.external_integrations?.length > 0 && <p className="text-caption text-neutral-60 mb-2">Integrations: {report.external_integrations.join(', ')}</p>}
                {report.reusable_components?.length > 0 && <div className="flex flex-wrap gap-1.5 mb-1">{report.reusable_components.map((c: any, i: number) => <span key={i} className="text-caption bg-success-50 text-success-500 rounded-full px-2 py-0.5">♻︎ {rc(c)}</span>)}</div>}
                {report.risks?.length > 0 && <div className="text-caption text-danger-500 mt-1">⚠ {report.risks.slice(0, 3).join(' · ')}</div>}
                <div className="text-caption text-success-500 mt-2">✓ μπήκε στη μνήμη</div>
              </div>
            )}

            {/* PMS link */}
            <div className="bg-neutral-0 border border-neutral-16 rounded-lg p-3">
              <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">PMS project</h3>
              {sel.pmsId ? <div className="text-body-sm text-success-500">🔗 Συνδεδεμένο: {sel.pmsName}</div> : (
                <div className="flex flex-col gap-2">
                  {!projects && <button onClick={loadProjects} disabled={busy === 'projects'} className="text-body-sm rounded-sm border border-neutral-20 px-3 py-1.5 hover:bg-neutral-8 w-fit">{busy === 'projects' ? '…' : 'Σύνδεση με υπάρχον →'}</button>}
                  {projects && (
                    <div className="flex gap-2 items-center">
                      <select onChange={(e) => { const p = projects.find((x) => x.id === e.target.value); if (p) link({ pmsId: p.id, pmsName: p.name }); }} defaultValue="" className="flex-1 rounded-sm border border-neutral-20 bg-neutral-0 px-2 py-1.5 text-body-sm">
                        <option value="" disabled>— διάλεξε project ({projects.length}) —</option>
                        {projects.map((p) => <option key={p.id} value={p.id}>{p.code ? p.code + ' · ' : ''}{p.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="…ή όνομα νέου PMS project" className="flex-1 rounded-sm border border-neutral-20 bg-neutral-0 px-2 py-1.5 text-body-sm" />
                    <button onClick={() => newName.trim() && link({ createName: newName.trim() })} disabled={busy === 'link' || !newName.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'link' ? '…' : 'Δημιούργησε & σύνδεσε'}</button>
                  </div>
                </div>
              )}
            </div>

            {/* upload */}
            <div className="bg-neutral-0 border border-neutral-16 rounded-lg p-3">
              <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Files → μνήμη</h3>
              <div onClick={() => fileRef.current?.click()} className="border-[1.5px] border-dashed border-neutral-30 rounded-lg p-2.5 text-center text-caption text-neutral-60 cursor-pointer bg-neutral-6">📎 Ρίξε/διάλεξε API docs, PDF, specs → RAG
                <input ref={fileRef} type="file" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} /></div>
              {files.length > 0 && <div className="flex gap-1.5 mt-2 flex-wrap">{files.map((f, i) => <span key={i} className="text-caption bg-neutral-6 border border-neutral-16 rounded-sm px-2 py-1"><span className={f.err ? 'text-danger-500' : f.chunks != null ? 'text-success-500' : ''}>{f.err ? '✗' : f.chunks != null ? '✓' : '…'}</span> {f.name}{f.chunks != null ? ` · ${f.chunks}` : ''}</span>)}</div>}
            </div>

            {/* ask new */}
            <div className="bg-neutral-0 border border-neutral-16 rounded-lg p-3">
              <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Ζήτα κάτι νέο γι' αυτό το έργο</h3>
              <div className="flex gap-2">
                <input value={ask} onChange={(e) => setAsk(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && doAsk()} placeholder="π.χ. «πρόσθεσε εξαγωγή τιμολογίων σε myDATA»" className="flex-1 rounded-sm border border-neutral-20 bg-neutral-0 px-2 py-1.5 text-body-sm" />
                <button onClick={doAsk} disabled={busy === 'ask' || !ask.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'ask' ? '…' : 'Ανάλυση'}</button>
              </div>
              {askRes && <div className="mt-2 text-body-sm"><p>{askRes.summary}</p>{(askRes.reused || []).length > 0 && <div className="flex flex-wrap gap-1.5 mt-1">{askRes.reused.map((r: any, i: number) => <span key={i} className="text-caption bg-success-50 text-success-500 rounded-full px-2 py-0.5">♻︎ {r.name}</span>)}</div>}</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
