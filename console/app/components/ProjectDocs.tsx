'use client';
import { useState, useRef } from 'react';

export default function ProjectDocs({ repo, initial }: { repo: string; initial: { name: string; chunks: number }[] }) {
  const [docs, setDocs] = useState(initial);
  const [drag, setDrag] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function upload(fl: FileList) {
    for (const f of Array.from(fl)) {
      setDocs((d) => d.some((x) => x.name === f.name) ? d : [...d, { name: f.name, chunks: 0 }]);
      const fd = new FormData(); fd.append('file', f); fd.append('project', repo);
      try { const r = await fetch('/api/memory/upload', { method: 'POST', body: fd }); const j = await r.json(); setDocs((d) => d.map((x) => x.name === f.name ? { name: f.name, chunks: j.chunks || 0 } : x)); }
      catch { /* keep */ }
    }
  }

  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files?.length) upload(e.dataTransfer.files); }}
        onClick={() => ref.current?.click()}
        className={`border-[1.5px] border-dashed rounded-lg p-2.5 text-center text-caption cursor-pointer ${drag ? 'border-sisyphus-500 bg-info-50' : 'border-neutral-30 bg-neutral-6 text-neutral-60'}`}>
        📎 Ρίξε/διάλεξε έγγραφα (API docs, PDF, specs) — μπαίνουν στη μνήμη αυτού του έργου
        <input ref={ref} type="file" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {docs.length > 0 && <div className="flex flex-col gap-1 mt-2">
        {docs.map((d, i) => <div key={i} className="flex items-center justify-between text-body-sm border-b border-neutral-8 py-1">
          <span>📄 {d.name}</span>
          <span className="text-caption text-neutral-60">{d.chunks ? `${d.chunks} chunks` : '…'}</span>
        </div>)}
      </div>}
    </div>
  );
}
