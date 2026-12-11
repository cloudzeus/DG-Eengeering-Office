'use client';
// Παράθυρο μιας απόφασης: η περίπτωση, το ιστορικό της, και πρόταση για το πώς να προχωρήσει
// (η ανάλυση του DGproject μαζί με του Claude). Τίποτα δεν γράφεται στο DGproject πριν πατήσεις το κουμπί της ενέργειας.
import { useEffect, useRef, useState } from 'react';
import type { CaseView } from '@/lib/case';
import type { CaseAction, Suggestion } from '@/lib/case-core.mjs';
import { btnPrimary, btnQuiet, field, Icon } from './ui';

export type CaseRef = { type: 'ticket' | 'resolution' | 'question'; id: string; projectId?: string; title: string };
const KIND = { ticket: 'Ticket', resolution: 'Παράδοση προς έγκριση', question: 'Ερώτηση προς πελάτη' };
const day = (s?: string | null) => s ? new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s)) : '';
const when = (s: string) => new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(s));
const sure = (n: number | null) => n == null ? '' : n >= 0.8 ? 'υψηλή βεβαιότητα' : n >= 0.5 ? 'μέτρια βεβαιότητα' : 'χαμηλή βεβαιότητα';

const Spin = () => <span aria-hidden className="inline-block w-3.5 h-3.5 shrink-0 rounded-full border-2 border-sisyphus-300 border-t-sisyphus-700 animate-spin motion-reduce:animate-none" />;

export default function CaseDialog({ item, onClose, onDone }: { item: CaseRef; onClose: () => void; onDone: (msg: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [c, setC] = useState<CaseView | null>(null);
  const [actions, setActions] = useState<CaseAction[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [s, setS] = useState<Suggestion | null>(null);
  const [sErr, setSErr] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [secs, setSecs] = useState(0); // πόση ώρα γράφει το Claude
  useEffect(() => { if (!thinking) return; setSecs(0); const t = setInterval(() => setSecs((x) => x + 1), 1000); return () => clearInterval(t); }, [thinking]);
  const [pick, setPick] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, { title: string; text: string }>>({});
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState<string | null>(null);
  const [files, setFiles] = useState<{ name: string; size: number }[]>([]);
  const [upNote, setUpNote] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [notes, setNotes] = useState<{ at: string; text: string }[]>([]);
  const [noteText, setNoteText] = useState('');
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [notify, setNotify] = useState(false); // email στον πελάτη: μόνο αν το τσεκάρεις
  const [decision, setDecision] = useState<{ action: string; at: string; text: string } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null); // έργο που διάλεξες, όταν το ticket δεν έχει
  const q = `kind=${item.type}&id=${encodeURIComponent(item.id)}${item.projectId ? `&projectId=${encodeURIComponent(item.projectId)}` : ''}`;

  async function suggest(fresh = false, chosenProjectId = chosen) {
    setThinking(true); setSErr(null);
    try {
      const d = await (await fetch('/api/decisions/case', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: item.type, id: item.id, projectId: item.projectId, chosenProjectId, fresh }) })).json();
      if (d.error) throw new Error(d.error);
      const sg: Suggestion = d.suggestion;
      setS(sg); setPick((p) => fresh || !p ? sg.recommended ?? p : p);
      setDraft((x) => { const n = { ...x }; for (const o of sg.options) n[o.action] = { title: o.title, text: o.text }; return n; });
    } catch (e) { setSErr(e instanceof Error ? e.message : String(e)); }
    setThinking(false);
  }

  useEffect(() => {
    ref.current?.showModal();
    fetch(`/api/decisions/case?${q}`).then((r) => r.json()).then((d) => {
      if (d.error) throw new Error(d.error);
      setC(d.case); setActions(d.actions); setProjects(d.projects ?? []); setDecision(d.decision ?? null); // καμία επιλογή εκ των προτέρων: τη συστήνει το Claude ή τη διαλέγεις εσύ
    }).catch((e) => setErr(e instanceof Error ? e.message : String(e)));
    fetch(`/api/decisions/notes?${q}`).then((r) => r.json()).then((d) => setNotes(d.notes ?? [])).catch(() => {});
    fetch(`/api/decisions/files?${q}`).then((r) => r.json()).then((d) => setFiles(d.files ?? [])).catch(() => {});
    suggest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setUploading(true); setUpNote(null);
    const fd = new FormData(); fd.set('kind', item.type); fd.set('id', item.id);
    for (const f of Array.from(list)) fd.append('file', f);
    try {
      const d = await (await fetch('/api/decisions/files', { method: 'POST', body: fd })).json();
      if (d.error) throw new Error(d.error);
      setFiles(d.files); if (d.skipped?.length) setUpNote(`Δεν ανέβηκαν: ${d.skipped.join(' · ')}`);
      suggest(true); // η πρόταση ξαναγράφεται με το περιεχόμενο των αρχείων
    } catch (e) { setUpNote(`Το ανέβασμα απέτυχε (${e instanceof Error ? e.message : e})`); }
    setUploading(false);
  }
  async function unfile(name: string) {
    const d = await (await fetch(`/api/decisions/files?${q}&name=${encodeURIComponent(name)}`, { method: 'DELETE' })).json();
    setFiles(d.files ?? []);
  }
  async function note(body: { text?: string; remove?: string }) {
    const d = await (await fetch('/api/decisions/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: item.type, id: item.id, ...body }) })).json();
    if (d.error) return;
    setNotes(d.notes); if (body.text) { setNoteText(''); suggest(true); }
  }
  const kb = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const carries = pick === 'create_task' || pick === 'request_changes';

  const act = actions.find((a) => a.key === pick);
  const d = (pick && draft[pick]) || { title: c?.title ?? '', text: '' };
  const setD = (k: 'title' | 'text', v: string) => pick && setDraft((x) => ({ ...x, [pick]: { ...d, [k]: v } }));
  const pid = chosen ?? c?.projectId ?? c?.system?.projectId ?? null;
  const pname = projects.find((p) => p.id === pid)?.name ?? (pid === c?.system?.projectId ? c?.system?.project : c?.project) ?? null;
  const noProject = pick === 'create_task' && !pid;
  const ready = !!act && !busy && !noProject && (!act.needsText || d.text.trim()) && (!act.needsTitle || d.title.trim());

  async function run() {
    if (!act || !c) return;
    setBusy(true); setActErr(null);
    const fl = files.length ? { files: { kind: item.type, id: item.id } } : {};
    const body = act.key === 'approve' ? { action: 'approve', taskId: c.id }
      : act.key === 'request_changes' ? { action: 'request_changes', taskId: c.id, text: d.text, ...fl }
      : act.key === 'answer' ? { action: 'answer', questionId: c.id, qkind: 'customer', text: d.text }
      : act.canEmail ? { action: act.key, ticketId: c.id, text: d.text, notify }
      : { action: 'create_task', projectId: pid, title: d.title, text: d.text, ticketCode: c.code, customerFiles: c.customerFiles.map(({ name, url }) => ({ name, url })), ...fl };
    try {
      const r = await (await fetch('/api/decisions/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (r.error) throw new Error(r.error);
      const fs = r.files as { sent: string[]; failed: string[] } | undefined;
      const extra = fs ? ` · ${fs.sent.length} αρχεία επισυνάφθηκαν${fs.failed.length ? `, ${fs.failed.length} δεν ανέβηκαν (${fs.failed.join('; ')})` : ''}` : '';
      ref.current?.close(); onDone(act.canEmail ? `${act.label} · ${c.code ?? c.title}: γράφτηκε στο ticket του DGproject${notify ? `, email στον πελάτη (${r.result?.emailed ?? 0})` : ', χωρίς email στον πελάτη'}` : `Έγινε: ${act.label} · ${c.title}${extra}`);
    } catch (e) { setActErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }

  return (
    <dialog ref={ref} aria-label={item.title} onClose={onClose}
      className="rounded-xl p-0 bg-neutral-0 text-neutral-90 shadow-fluent-16 w-[min(96vw,64rem)] max-h-[92dvh] overflow-y-auto">
      <header className="sticky top-0 z-10 flex items-start gap-3 px-5 py-3 border-b border-neutral-16 bg-neutral-0">
        <div className="min-w-0 flex-1">
          <div className="text-caption text-neutral-60">{[KIND[item.type], c?.code, c?.project].filter(Boolean).join(' · ')}</div>
          <h2 className="text-body font-semibold">{c?.title ?? item.title}</h2>
        </div>
        {c && <span className="mt-1 text-caption rounded-full bg-neutral-8 px-2.5 py-1 whitespace-nowrap">{c.status}</span>}
        <button type="button" aria-label="Κλείσιμο" onClick={() => ref.current?.close()} className="grid place-items-center w-9 h-9 max-lg:w-[3.15rem] max-lg:h-[3.15rem] rounded-md hover:bg-neutral-10 text-body">×</button>
      </header>

      {err ? <p role="alert" className="m-5 rounded-md bg-danger-50 text-danger-500 p-3">Δεν μπόρεσα να διαβάσω την περίπτωση από το DGproject. ({err.slice(0, 200)})</p> : (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 p-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid gap-6 content-start min-w-0">
          {decision && <p role="status" className="rounded-md bg-warning-50 text-warning-700 p-3 text-caption"><b>{decision.action === 'reject' ? 'Το απέρριψες' : 'Ζήτησες διευκρινίσεις'}</b> στις {when(decision.at)}. Ο πελάτης έχει κινηθεί από τότε, γι' αυτό ξαναεμφανίστηκε.</p>}
          <section aria-label="Η περίπτωση">
            {!c ? <div className="h-24 rounded-md bg-neutral-6 animate-pulse" /> : <>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-caption">
                {c.from && <><dt className="text-neutral-60">Από</dt><dd>{c.from}</dd></>}
                {c.to && <><dt className="text-neutral-60">Προς</dt><dd>{c.to}</dd></>}
                {c.createdAt && <><dt className="text-neutral-60">Ημερομηνία</dt><dd>{day(c.createdAt)}</dd></>}
                {c.due && <><dt className="text-neutral-60">Προθεσμία</dt><dd className={new Date(c.due) < new Date() ? 'text-warning-700 font-semibold' : ''}>{day(c.due)}{new Date(c.due) < new Date() ? ' · έχει περάσει' : ''}</dd></>}
              </dl>
              <div className="mt-3 rounded-md border border-neutral-16 bg-neutral-2 p-3 whitespace-pre-wrap break-words max-h-[18rem] overflow-y-auto">{c.body || <span className="text-neutral-60">Δεν έχει περιγραφή στο DGproject</span>}</div>
            </>}
          </section>

          <section aria-label="Αρχεία" className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-body font-semibold">Αρχεία</h3>
              <label className={`${btnQuiet} ml-auto cursor-pointer max-sm:w-full max-sm:justify-center ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                <Icon name="clip" size={16} />{uploading ? 'Ανεβαίνουν…' : 'Πρόσθεσε αρχεία'}
                <input type="file" multiple accept=".xlsx,.csv,.pdf,.txt,.md,.json,.eml,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
              </label>
            </div>
            {c && c.customerFiles.length > 0 && <ul className="grid gap-1" aria-label="Αρχεία του πελάτη">{c.customerFiles.map((f) => (
              <li key={f.url} className="flex items-center gap-2 rounded-md border border-neutral-16 bg-neutral-2 px-3 py-1.5">
                <Icon name="clip" size={14} /><a href={f.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sisyphus-700 hover:underline max-lg:py-3" title={f.name}>{f.name}</a>
                <span className="text-caption text-neutral-60 whitespace-nowrap">από τον πελάτη · {kb(f.size)}</span>
              </li>))}</ul>}
            {c && !c.customerFiles.length && <p className="text-caption text-neutral-60">Ο πελάτης δεν ανέβασε αρχεία στο DGproject</p>}
            <p className="text-caption text-neutral-70">Αν κάποια ήρθαν με email, πρόσθεσέ τα εδώ. Μένουν μόνο σε αυτόν τον υπολογιστή, τα διαβάζει το Claude για την πρόταση, και ανεβαίνουν στο DGproject μόνο όταν πατήσεις «Άνοιγμα εργασίας» ή «Επιστροφή για αλλαγές». Excel μόνο .xlsx, έως 10 MB.</p>
            {upNote && <p role="alert" className="text-caption text-warning-700">{upNote}</p>}
            {files.length > 0 && <ul className="grid gap-1">{files.map((f) => (
              <li key={f.name} className="flex items-center gap-2 rounded-md border border-neutral-16 px-3 py-1.5">
                <Icon name="clip" size={14} /><span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
                <span className="text-caption text-neutral-60 tabular-nums">{kb(f.size)}</span>
                <button type="button" aria-label={`Αφαίρεση ${f.name}`} onClick={() => unfile(f.name)} className="grid place-items-center w-8 h-8 max-lg:w-[3.15rem] max-lg:h-[3.15rem] rounded-md hover:bg-neutral-10">×</button>
              </li>))}</ul>}
          </section>

          <section aria-label="Πρόταση" className="grid gap-3">
            <h3 className="text-body font-semibold">Πώς να προχωρήσει</h3>
            {c?.system && (c.system.summary || c.system.reasoning) && (
              <div className="rounded-md border border-neutral-16 p-3">
                <div className="flex flex-wrap items-center gap-x-2 text-caption text-neutral-60"><Icon name="box" size={14} /><b className="text-neutral-90">Το DGproject προτείνει</b>{c.system.confidence != null && <span>· {sure(c.system.confidence)} ({Math.round(c.system.confidence * 100)}%)</span>}</div>
                {c.system.summary && <p className="mt-1.5">{c.system.summary}</p>}
                {c.system.reasoning && <p className="mt-1 text-neutral-70">{c.system.reasoning}</p>}
                <p className="mt-1.5 text-caption text-neutral-70">Έργο: <b>{c.system.project ?? 'δεν πρότεινε έργο'}</b>{c.system.category && ` · είδος ${c.system.category}`}{c.system.priority && ` · προτεραιότητα ${c.system.priority}`}</p>
              </div>
            )}
            <div className="rounded-md border border-sisyphus-300 bg-sisyphus-50 p-3" aria-live="polite">
              <div className="flex items-center gap-2 text-caption"><b className="text-sisyphus-700">Το Claude προτείνει</b>
                {s && !thinking && <button type="button" onClick={() => suggest(true)} className="ml-auto inline-flex items-center gap-1 text-sisyphus-700 hover:underline max-lg:min-h-[3.15rem]"><Icon name="refresh" size={14} />Νέα πρόταση</button>}</div>
              {thinking && <p className="mt-1.5 flex items-center gap-2 text-neutral-70"><Spin />{notes.length ? 'Ξαναγράφω την πρόταση με τα σχόλιά σου…' : 'Διαβάζω την περίπτωση και το ιστορικό της…'} <span className="tabular-nums text-caption">{secs}″ · συνήθως 15–40″</span></p>}
              {sErr && <p className="mt-1.5 text-danger-500">Η πρόταση δεν ήρθε ({sErr.slice(0, 160)}). Μπορείς να αποφασίσεις και χωρίς αυτήν. <button type="button" onClick={() => suggest(true)} className="underline max-lg:min-h-[3.15rem]">Ξαναδοκίμασε</button></p>}
              {s && !thinking && <>
                <p className="mt-1.5">{s.summary}</p>
                {s.missing.length > 0 && <div className="mt-2 rounded-md bg-warning-50 text-warning-700 p-2 text-caption"><b>Λείπει για να προχωρήσει σωστά:</b><ul className="list-disc pl-4">{s.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}
              </>}
            </div>

            <div className="grid gap-2 rounded-md border border-neutral-16 p-3">
              <div className="text-caption"><b>Τα σχόλιά σου</b> <span className="text-neutral-60">· τα διαβάζει το Claude και μετρούν περισσότερο από την ανάλυση του DGproject. Μένουν εδώ, δεν πάνε στον πελάτη.</span></div>
              {notes.length > 0 && <ul className="grid gap-1.5">{notes.map((n) => (
                <li key={n.at} className="flex items-start gap-2 rounded-md bg-neutral-4 px-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block text-caption text-neutral-60">{when(n.at)}</span><span className="whitespace-pre-wrap break-words">{n.text}</span></span>
                  <button type="button" aria-label="Διαγραφή σχολίου" onClick={() => note({ remove: n.at })} className="grid place-items-center w-8 h-8 max-lg:w-[3.15rem] max-lg:h-[3.15rem] rounded-md hover:bg-neutral-10">×</button>
                </li>))}</ul>}
              <label className="grid gap-1"><span className="sr-only">Νέο σχόλιο</span>
                <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={2} placeholder="Π.χ. είναι το eshop της MEGA ELECTRICS· τα Excel τα έχω στο email μου" className={`${field} resize-y`} /></label>
              <div><button type="button" disabled={!noteText.trim() || thinking} onClick={() => note({ text: noteText })} className={`${btnQuiet} max-sm:w-full !whitespace-normal`}>{thinking ? <><Spin />Το Claude γράφει νέα πρόταση… {secs}″</> : 'Πρόσθεσε σχόλιο και νέα πρόταση'}</button></div>
            </div>

            <fieldset className="grid gap-2">
              <legend className="text-caption text-neutral-60 mb-1">Διάλεξε τι θα γίνει</legend>
              {actions.map((a) => { const o = s?.options.find((x) => x.action === a.key); return (
                <label key={a.key} className={`flex gap-3 rounded-md border p-3 cursor-pointer ${pick === a.key ? 'border-sisyphus-500 bg-neutral-0 ring-1 ring-sisyphus-500' : 'border-neutral-16 hover:bg-neutral-4'}`}>
                  <input type="radio" name="case-action" checked={pick === a.key} onChange={() => setPick(a.key)} className="mt-0.5 accent-[#0078D4]" />
                  <span className="min-w-0"><span className="font-semibold">{a.label}</span>{s?.recommended === a.key && <span className="ml-2 text-caption font-semibold text-sisyphus-700">το συστήνει το Claude</span>}
                    <span className="block text-caption text-neutral-70">{o?.why || a.effect}</span></span>
                </label>
              ); })}
            </fieldset>

            {act && (
              <div className="grid gap-2">
                {act.key === 'create_task' && <label className="grid gap-1"><span className="text-caption font-semibold">Έργο στο DGproject</span>
                  <select value={pid ?? ''} onChange={(e) => { const v = e.target.value || null; setChosen(v); suggest(true, v); }} className={`${field} w-full`}>
                    <option value="">Διάλεξε έργο…</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === c?.system?.projectId ? ' (πρόταση DGproject)' : ''}</option>)}
                  </select>
                  {!chosen && c?.system?.projectId && !c.projectId && <span className="text-caption text-warning-700">Το έργο το μάντεψε το DGproject. Επιβεβαίωσέ το ή διάλεξε άλλο</span>}</label>}
                {act.needsTitle && <label className="grid gap-1"><span className="text-caption font-semibold">Τίτλος εργασίας</span><input value={d.title} onChange={(e) => setD('title', e.target.value)} className={field} /></label>}
                {act.needsText && <label className="grid gap-1"><span className="text-caption font-semibold">{act.key === 'create_task' ? 'Περιγραφή εργασίας' : act.key === 'answer' ? 'Η απάντηση που θα σταλεί' : act.key === 'reject' ? 'Η εξήγηση προς τον πελάτη' : act.key === 'clarify' ? 'Οι ερωτήσεις προς τον πελάτη' : 'Τι πρέπει να αλλάξει'}</span>
                  <textarea value={d.text} onChange={(e) => setD('text', e.target.value)} rows={6} placeholder={thinking ? 'Το Claude γράφει πρόταση…' : ''} disabled={thinking} aria-busy={thinking} className={`${field} resize-y`} /></label>}
                <p className="text-caption text-neutral-70"><b>Τι θα γίνει:</b> {act.effect}{act.key === 'create_task' && ` «${pname ?? '—'}»`}{files.length > 0 && (carries ? `, με ${files.length} ${files.length === 1 ? 'συνημμένο' : 'συνημμένα'}` : '. Τα αρχεία δεν στέλνονται με αυτή την ενέργεια')}</p>
                {act.canEmail && <>
                  <label className="flex items-start gap-3 rounded-md border border-neutral-16 p-3 cursor-pointer max-lg:min-h-[3.15rem]">
                    <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#0078D4]" />
                    <span><b>Να σταλεί και email στον πελάτη</b><span className="block text-caption text-neutral-70">{notify ? `Θα φύγει email από το DGproject στον ${c?.from?.split(' · ')[0] ?? 'πελάτη'}${act.key === 'clarify' ? ' και ειδοποίηση στο portal του' : ''}` : 'Χωρίς email: η απάντηση φαίνεται μόνο στο ticket και στο portal του πελάτη'}</span></span>
                  </label>
                  <button type="button" onClick={() => navigator.clipboard?.writeText(d.text)} disabled={!d.text.trim()} className={`${btnQuiet} justify-self-start max-sm:w-full`}><Icon name="copy" size={16} />Μόνο αντιγραφή κειμένου</button>
                </>}
                {noProject && <p className="text-caption text-warning-700">Διάλεξε σε ποιο έργο θα ανοίξει η εργασία</p>}
                {actErr && <p role="alert" className="text-caption text-danger-500">Δεν έγινε: {actErr.slice(0, 200)}</p>}
                <div className="flex flex-wrap gap-2">
                  {thinking && <p className="basis-full flex items-center gap-2 text-caption text-sisyphus-700"><Spin />Περίμενε τη νέα πρόταση: θα αντικαταστήσει το κείμενο</p>}
                  <button type="button" disabled={!ready || thinking} onClick={run} className={`${btnPrimary} max-sm:flex-1`}>{busy ? 'Στέλνω…' : act.canEmail ? (notify ? 'Καταχώριση και email στον πελάτη' : 'Καταχώριση στο DGproject') : act.label}</button>
                  <button type="button" onClick={() => ref.current?.close()} className={`${btnQuiet} max-sm:flex-1`}>Όχι τώρα</button>
                </div>
              </div>
            )}
          </section>
        </div>

        <section aria-label="Ιστορικό" className="min-w-0 lg:border-l lg:border-neutral-10 lg:pl-6">
          <h3 className="text-body font-semibold">Ιστορικό</h3>
          {!c ? <div className="mt-2 h-32 rounded-md bg-neutral-6 animate-pulse" /> : !c.history.length ? <p className="mt-1 text-neutral-60">Δεν υπάρχει ιστορικό στο DGproject</p> : (
            <ol className="mt-2 grid gap-3 border-l border-neutral-16 pl-4">
              {c.history.map((h, i) => (
                <li key={i} className="relative">
                  <i className={`absolute -left-[1.3rem] top-1.5 w-2 h-2 rounded-full ${h.text ? 'bg-sisyphus-500' : 'bg-neutral-30'}`} />
                  <div className="text-caption text-neutral-60">{when(h.at)}</div>
                  <div><b className="font-semibold">{h.who || 'Σύστημα'}</b> {h.what}{h.internal && <span className="text-caption text-neutral-60"> · εσωτερικό</span>}</div>
                  {h.text && <p className="mt-0.5 text-neutral-70 whitespace-pre-wrap break-words">{h.text}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>)}
    </dialog>
  );
}
