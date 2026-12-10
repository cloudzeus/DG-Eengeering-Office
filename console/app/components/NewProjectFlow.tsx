'use client';
import { useState } from 'react';

const STEPS = ['Ανάλυση', 'Σχέδιο & Πρόταση', 'Διορθώσεις', 'Αρχικοποίηση', 'Ξεκίνησε'];

export default function NewProjectFlow() {
  const [desc, setDesc] = useState('');
  const [data, setData] = useState<{ analysis: any; proposal: any; mockup: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [fb, setFb] = useState('');
  const [name, setName] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const [initRes, setInitRes] = useState<any>(null);
  const EXTRAS = [{ k: 'dataviz', label: '📊 Γραφήματα/dashboard', skill: 'dataviz' }, { k: 'video', label: '🎬 Promo video', skill: 'motion-video' }, { k: 'deck', label: '📄 Πλήρης πρόταση (deck)', skill: 'dg-proposal-builder' }];
  const toggle = (k: string) => setExtras((x) => x.includes(k) ? x.filter((y) => y !== k) : [...x, k]);

  const step = initRes ? 4 : data ? 1 : 0;

  async function propose(feedback?: string) {
    if (!desc.trim()) return;
    setBusy('propose'); setMsg(null);
    try {
      const r = await fetch('/api/newproject/proposal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description: desc, analysis: feedback ? data?.analysis : null, feedback }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error);
      else { setData(d); if (!name && d.proposal) setName(desc.slice(0, 40)); }
    } catch { setMsg('Σφάλμα δικτύου'); }
    setFb(''); setBusy(null);
  }

  async function init(start: boolean) {
    setBusy('init'); setMsg(null);
    try {
      const r = await fetch('/api/newproject/init', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, description: desc, analysis: data?.analysis, dbChoice: data?.proposal?.dbChoice, extras: extras.map((k) => EXTRAS.find((e) => e.k === k)).filter(Boolean) }) });
      const d = await r.json();
      if (d.error) setMsg('Σφάλμα: ' + d.error); else setInitRes(d);
    } catch { setMsg('Σφάλμα δικτύου'); }
    setBusy(null);
  }

  const p = data?.proposal;

  return (
    <div className="max-w-4xl mx-auto px-6 py-5">
      {/* stepper */}
      <div className="flex gap-1.5 mb-5 flex-wrap">
        {STEPS.map((s, i) => (
          <div key={s} className={`flex-1 min-w-[110px] flex items-center gap-2 rounded-lg border px-3 py-2 text-caption ${i < step ? 'border-success-500' : i === step ? 'border-sisyphus-500 bg-info-50' : 'border-neutral-16 text-neutral-60'}`}>
            <span className={`grid place-items-center w-5 h-5 rounded-full text-[10px] font-bold ${i < step ? 'bg-success-500 text-white' : i === step ? 'bg-sisyphus-500 text-white' : 'bg-neutral-8 text-neutral-60'}`}>{i < step ? '✓' : i + 1}</span>{s}
          </div>
        ))}
      </div>

      {/* step 0: intake */}
      {!data && !initRes && (
        <div className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4">
          <h2 className="text-subtitle font-semibold mb-1">Περίγραψε το αίτημα του πελάτη</h2>
          <p className="text-caption text-neutral-60 mb-3">Ο architect θα το αναλύσει με τη μνήμη, ο ui/ux agent θα φτιάξει mockup, και θα βγει έτοιμη πρόταση.</p>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} placeholder='π.χ. «B2B portal παπουτσιών για Παπαδόπουλος ΑΕ — SoftOne stock, παραγγελίες, Box Now αποστολές»' className="w-full border border-neutral-16 rounded-lg p-3 text-body-sm outline-none focus:border-sisyphus-500" />
          <div className="flex items-center gap-2 mt-3">
            <button onClick={() => propose()} disabled={busy === 'propose' || !desc.trim()} className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2 hover:bg-sisyphus-600 disabled:opacity-50">{busy === 'propose' ? 'Ανάλυση + πρόταση + mockup… (~90s)' : 'Ανάλυση & πρόταση ▸'}</button>
            {msg && <span className="text-caption text-danger-500">{msg}</span>}
          </div>
        </div>
      )}

      {/* steps 1-3: proposal + mockup + corrections */}
      {data && !initRes && (
        <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="flex flex-col gap-4">
            <section className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4">
              <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Απλό σχέδιο</div>
              <ul className="list-disc pl-5 text-body-sm space-y-1">{(p.design || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
              <div className="flex flex-wrap gap-1.5 mt-3">{(data.analysis.reused || []).slice(0, 6).map((r: any, i: number) => <span key={i} className="text-caption bg-success-50 text-success-500 rounded-full px-2 py-0.5">♻︎ {r.name}</span>)}</div>
              <div className="flex gap-5 mt-3">
                <div><div className="text-title-3 font-semibold">~{p.estimateDays}</div><div className="text-caption text-neutral-60">ημέρες</div></div>
                <div><div className="text-title-3 font-semibold">{p.readyPct}%</div><div className="text-caption text-neutral-60">έτοιμο/reuse</div></div>
                <div><div className="text-title-3 font-semibold">{p.dbChoice}</div><div className="text-caption text-neutral-60">βάση</div></div>
              </div>
            </section>

            <section className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4">
              <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Πρόταση προς τον πελάτη</div>
              <div className="text-body-sm whitespace-pre-wrap bg-neutral-6 border border-neutral-16 rounded-lg p-3">{p.proposalText}</div>
            </section>

            <section className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4">
              <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Διορθώσεις (σχέδιο / πρόταση / UI)</div>
              <div className="flex gap-2">
                <input value={fb} onChange={(e) => setFb(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fb.trim() && propose(fb)} placeholder='π.χ. «βάλε και επιστροφές», «πιο λιτό UI»' className="flex-1 border border-neutral-20 rounded-sm px-3 py-2 text-body-sm outline-none" />
                <button onClick={() => fb.trim() && propose(fb)} disabled={busy === 'propose'} className="text-body-sm font-semibold rounded-sm border border-neutral-20 bg-neutral-0 px-3 py-2 hover:bg-neutral-8 disabled:opacity-50">{busy === 'propose' ? '…' : 'Διόρθωση'}</button>
              </div>
            </section>

            <section className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4">
              <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Αποδοχή → αρχικοποίηση</div>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Όνομα PMS project" className="w-full border border-neutral-20 rounded-sm px-3 py-2 text-body-sm outline-none mb-2" />
              <ul className="text-caption text-neutral-60 mb-2 space-y-0.5">
                <li>• Δημιουργία PMS project + tasks ανά agent</li>
                <li>• Τοπική βάση {p.dbChoice} (επόμενο βήμα) · init repo · .env (ασφαλώς)</li>
              </ul>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {EXTRAS.map((e) => <button key={e.k} onClick={() => toggle(e.k)} className={`text-caption rounded-full px-2.5 py-1 border ${extras.includes(e.k) ? 'bg-success-50 border-success-500 text-success-500' : 'border-neutral-20 bg-neutral-0 text-neutral-70'}`}>{extras.includes(e.k) ? '✓ ' : '+ '}{e.label}</button>)}
              </div>
              <button onClick={() => init(true)} disabled={busy === 'init' || !name.trim()} className="text-body-sm font-semibold rounded-sm bg-success-500 text-white px-4 py-2 hover:opacity-90 disabled:opacity-50">{busy === 'init' ? 'Αρχικοποίηση…' : 'Εγκρίθηκε από πελάτη → Αρχικοποίηση & Ξεκίνα'}</button>
              {msg && <span className="text-caption text-danger-500 ml-2">{msg}</span>}
            </section>
          </div>

          {/* mockup — part of the proposal */}
          <div className="flex flex-col">
            <div className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Mockup (ui/ux agent) — μέρος της πρότασης</div>
            <div className="flex-1 bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 overflow-hidden" style={{ minHeight: '70vh' }}>
              <iframe srcDoc={data.mockup} title="mockup" className="w-full h-full" style={{ minHeight: '70vh', border: 0 }} />
            </div>
          </div>
        </div>
      )}

      {/* step 4: done */}
      {initRes && (
        <div className="bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-5 max-w-xl">
          <h2 className="text-subtitle font-semibold mb-2">✅ Το έργο ξεκίνησε</h2>
          <p className="text-body-sm mb-2">Δημιουργήθηκε <b>{initRes.pmsName}</b> {initRes.code ? `(${initRes.code})` : ''} με <b>{(initRes.created || []).filter((c: any) => c.id).length}</b> tasks ανά agent.</p>
          <div className="flex flex-wrap gap-1.5 mb-4">{(initRes.created || []).map((c: any, i: number) => <span key={i} className="text-caption bg-neutral-6 border border-neutral-16 rounded-full px-2 py-0.5">{c.agent}: {c.title}</span>)}</div>
          <div className="flex gap-2">
            <a href="/" className="text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-4 py-2">→ Σήμερα</a>
          </div>
        </div>
      )}
    </div>
  );
}
