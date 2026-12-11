'use client';
// Λίστα αποφάσεων από το DGproject. Κάθε γραμμή ανοίγει το παράθυρο της περίπτωσης, όπου γίνεται και η ενέργεια.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CaseDialog, { type CaseRef } from './CaseDialog';
import { btnQuiet } from './ui';

type Item = {
  type: 'ticket' | 'resolution' | 'question';
  title: string; meta: string; project: string;
  taskId?: string; questionId?: string; qkind?: 'task' | 'customer'; ticketId?: string; projectId?: string;
};
const LABEL = { ticket: 'Ticket', resolution: 'Έγκριση παράδοσης', question: 'Ερώτηση' };
const CTA = { ticket: 'Δες και αποφάσισε', resolution: 'Δες και έγκρινε', question: 'Δες και απάντησε' };

export default function DecisionInbox({ items, error }: { items: Item[]; error: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState<CaseRef | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  if (error) return <p className="text-caption text-danger-500">DGproject: {error}</p>;
  if (items.length === 0) return <p className="text-neutral-60">Καμία εκκρεμής απόφαση αυτή τη στιγμή</p>;

  return (
    <div className="divide-y divide-neutral-10">
      {msg && <p role="status" className="py-2 text-success-500">{msg}</p>}
      {items.map((d, i) => {
        const id = d.taskId || d.questionId || d.ticketId;
        const ref: CaseRef | null = id ? { type: d.type, id, projectId: d.projectId, title: d.title } : null;
        return (
          <div key={id ?? i} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <button type="button" disabled={!ref} onClick={() => ref && setOpen(ref)} className="min-w-0 flex-1 basis-64 text-left rounded-sm hover:text-sisyphus-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500">
              <div><b className="font-semibold">{LABEL[d.type]}</b> {d.title}</div>
              <div className="text-caption text-neutral-60">{d.meta}{d.project ? ` · ${d.project}` : ''}</div>
            </button>
            <button type="button" disabled={!ref} onClick={() => ref && setOpen(ref)} className={`${btnQuiet} max-sm:w-full`}>{CTA[d.type]}</button>
          </div>
        );
      })}
      {open && <CaseDialog item={open} onClose={() => setOpen(null)} onDone={(m) => { setMsg(m); router.refresh(); }} />}
    </div>
  );
}
