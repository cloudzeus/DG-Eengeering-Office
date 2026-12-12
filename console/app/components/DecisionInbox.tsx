'use client';
// Οι αποφάσεις από το DGproject, με σειρά επείγοντος: πρώτα ό,τι περιμένει πελάτης, μετά νέα αιτήματα, μετά οι παραδόσεις ανά έργο.
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CaseDialog, { type CaseRef } from './CaseDialog';
import Elapsed from './Elapsed';
import { btnPrimary, btnQuiet, card, Chip, Icon } from './ui';

type Item = {
  type: 'ticket' | 'resolution' | 'question';
  title: string; meta: string; project: string;
  taskId?: string; questionId?: string; qkind?: 'task' | 'customer'; ticketId?: string; projectId?: string;
  opened?: string; since?: string;
  repo?: string; // ο φάκελος του έργου: εκεί δουλεύεται η λύση με το Claude
};
type Group = { key: string; title: string; icon: string; chip: string; tone: 'bad' | 'warn'; items: Item[] };
const CTA = { ticket: 'Αποφάσισε', resolution: 'Δες', question: 'Απάντησε' };
const TONE = { bad: { chip: 'bg-danger-50 text-danger-500', icon: 'text-danger-500', border: '!border-danger-500' }, warn: { chip: 'bg-warning-50 text-warning-700', icon: 'text-warning-700', border: '' } };
const SHOWN = 3;
const idOf = (d: Item) => d.taskId || d.questionId || d.ticketId;
const oldest = (a: Item, b: Item) => (a.opened ?? '').localeCompare(b.opened ?? '');

export function groupDecisions(items: Item[]): Group[] {
  const q = items.filter((i) => i.type === 'question').sort(oldest), t = items.filter((i) => i.type === 'ticket').sort(oldest);
  const byProject = new Map<string, Item[]>();
  for (const i of items.filter((x) => x.type === 'resolution').sort(oldest)) byProject.set(i.project, [...(byProject.get(i.project) ?? []), i]);
  return [
    ...(q.length ? [{ key: 'q', title: q.length === 1 ? 'Πελάτης περιμένει απάντηση' : 'Πελάτες περιμένουν απάντηση', icon: 'alert', chip: 'πρώτα αυτό', tone: 'bad' as const, items: q }] : []),
    ...(t.length ? [{ key: 't', title: 'Νέα αιτήματα πελατών', icon: 'edit', chip: `${t.length} για απόφαση`, tone: 'warn' as const, items: t }] : []),
    ...[...byProject].map(([project, list]) => ({ key: `p:${project}`, title: project || 'Χωρίς έργο', icon: 'box', chip: `${list.length} ${list.length === 1 ? 'παράδοση' : 'παραδόσεις'} για έγκριση`, tone: 'warn' as const, items: list })),
  ];
}

export default function DecisionInbox({ items }: { items: Item[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<CaseRef | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [armed, setArmed] = useState<string | null>(null); // η έγκριση θέλει δεύτερο πάτημα
  const [busy, setBusy] = useState<string | null>(null);

  async function approve(d: Item) {
    if (armed !== d.taskId) return setArmed(d.taskId!);
    setBusy(d.taskId!); setArmed(null);
    try {
      const r = await (await fetch('/api/decisions/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'approve', taskId: d.taskId }) })).json();
      if (r.error) throw new Error(r.error);
      setMsg({ ok: true, text: `Εγκρίθηκε: ${d.title}` }); router.refresh();
    } catch (e) { setMsg({ ok: false, text: `Η έγκριση δεν έγινε. ${e instanceof Error ? e.message : e}. Δοκίμασε ξανά` }); }
    setBusy(null);
  }

  const row = (d: Item) => {
    const id = idOf(d), ref: CaseRef | null = id ? { type: d.type, id, projectId: d.projectId, title: d.title } : null;
    return (
      <li key={id ?? d.title} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <button type="button" disabled={!ref} onClick={() => ref && setOpen(ref)} className="min-w-0 flex-1 basis-64 text-left rounded-sm hover:text-sisyphus-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500">
          <span className="block text-body">{d.type === 'question' ? `«${d.title}»` : d.title}</span>
          <span className="block text-caption text-neutral-60 mt-0.5">
            {d.type !== 'resolution' && d.project ? `${d.project} · ` : ''}{d.opened ? <>ανοιχτό <Elapsed from={d.opened} className="font-semibold" /></> : d.meta}
            {d.type === 'resolution' && d.since && d.since !== d.opened && <> · περιμένει την έγκρισή σου <Elapsed from={d.since} plain /></>}
          </span>
        </button>
        <span className="flex flex-wrap gap-2 max-sm:w-full">
          <button type="button" disabled={!ref} onClick={() => ref && setOpen(ref)} className={`${d.type === 'resolution' ? btnQuiet : btnPrimary} max-sm:flex-1`}>{CTA[d.type]}</button>
          {d.type === 'resolution' && d.taskId && d.repo && <Link href={`/pm/${encodeURIComponent(d.repo)}?task=${encodeURIComponent(d.taskId)}`} title="Ανοίγει την εργασία στο έργο: φτιάχνεις το σχέδιο μαζί με το Claude και παίρνεις την εντολή που ξεκινά την υλοποίηση στο repo" className={`${btnQuiet} max-sm:flex-1`}><Icon name="edit" />Λύσε το με το Claude</Link>}
          {d.type === 'resolution' && d.taskId && <button type="button" disabled={busy === d.taskId} onClick={() => approve(d)} onBlur={() => setArmed(null)} className={`${btnPrimary} max-sm:flex-1`}>{busy === d.taskId ? 'Εγκρίνεται…' : armed === d.taskId ? 'Ναι, έγκρινε' : 'Έγκρινε'}</button>}
        </span>
      </li>
    );
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`rounded-md p-3 ${msg.ok ? 'bg-success-50 text-success-500' : 'bg-danger-50 text-danger-500'}`}>{msg.text}</p>}
      {groupDecisions(items).map((g) => (
        <section key={g.key} className={`${card} ${TONE[g.tone].border}`}>
          <h2 className="flex flex-wrap items-center gap-2 text-body font-semibold"><span className={TONE[g.tone].icon}><Icon name={g.icon} size={18} /></span>{g.title}<Chip tone={TONE[g.tone].chip}>{g.chip}</Chip></h2>
          <ul className="mt-2 divide-y divide-neutral-10 border-t border-neutral-10">{g.items.slice(0, SHOWN).map(row)}</ul>
          {g.items.length > SHOWN && (
            <details className="border-t border-neutral-10">
              <summary className="py-3 cursor-pointer text-sisyphus-700 font-semibold max-lg:min-h-[3.15rem]">και {g.items.length - SHOWN} ακόμη</summary>
              <ul className="divide-y divide-neutral-10 border-t border-neutral-10">{g.items.slice(SHOWN).map(row)}</ul>
            </details>
          )}
        </section>
      ))}
      {open && <CaseDialog item={open} onClose={() => setOpen(null)} onDone={(m) => { setMsg({ ok: true, text: m }); router.refresh(); }} />}
    </div>
  );
}
