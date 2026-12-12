'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createTasksAction, rejectTaskAction } from '@/app/transcripts/actions';
import { NEW } from '@/lib/transcripts.mjs';
import { btnPrimary, btnQuiet, card, field, Chip, Icon } from './ui';

export type Proposal = {
  id: string; sessionId: string; day: string; conversation: string;
  customerId: string; customerProjectId: string | null; pmsProjectId: string | null;
  title: string; who: string; why: string; status: 'proposed' | 'created' | 'rejected'; taskId: string | null;
};

/** Οι εργασίες που προτείνει κάθε συνομιλία: τσεκάρεις όσες ισχύουν και μπαίνουν στο DGproject. */
export default function TaskProposals({ items, pms, names }: { items: Proposal[]; pms: { id: string; name: string }[]; names: Record<string, string> }) {
  const router = useRouter();
  const [checked, setChecked] = useState<Record<string, boolean>>(Object.fromEntries(items.map((i) => [i.id, true])));
  const [target, setTarget] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ key: string; kind: 'ok' | 'err'; text: string } | null>(null);

  const groups = Object.values(items.reduce<Record<string, Proposal[]>>((acc, p) => { (acc[p.sessionId] ??= []).push(p); return acc; }, {}));

  async function run(fn: (fd: FormData) => Promise<{ ok?: string; error?: string }>, fd: FormData, key: string) {
    setBusy(key); setMsg(null);
    const r: { ok?: string; error?: string } = await fn(fd).catch((e) => ({ error: String(e?.message ?? e) }));
    setBusy(null);
    setMsg({ key, kind: r.error ? 'err' : 'ok', text: r.error ?? r.ok ?? '' });
    if (!r.error) router.refresh();
  }

  if (!items.length) return <p className="text-body-sm text-neutral-60">Καμία πρόταση αυτή τη στιγμή. Όταν σε μια συνομιλία ανατεθεί δουλειά, θα τη βρεις εδώ πριν μπει στο DGproject.</p>;

  return (
    <ul className="grid gap-3">
      {groups.map((g) => {
        const first = g[0], key = first.sessionId;
        const m = msg?.key === key ? msg : null;
        const some = g.some((p) => checked[p.id]);
        const where = target[key] ?? first.pmsProjectId ?? '';
        return (
          <li key={key} className={card}>
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              <h3 className="text-subtitle font-semibold w-full sm:w-auto sm:flex-1">{first.conversation}</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Chip icon="users">{names[first.customerId] ?? first.customerId}</Chip>
                <Chip>{first.day}</Chip>
              </div>
            </div>

            <form action={(fd) => run(createTasksAction, fd, key)} className="mt-3 grid gap-3">
              <ul className="grid gap-2">
                {g.map((p) => (
                  <li key={p.id} className="flex gap-3 items-start rounded-md bg-neutral-4 px-3 py-2">
                    <input type="checkbox" name="id" value={p.id} checked={!!checked[p.id]} onChange={(e) => setChecked({ ...checked, [p.id]: e.target.checked })}
                      className="mt-1 w-5 h-5 accent-dg-red-500 shrink-0" aria-label={p.title} />
                    <div className="min-w-0">
                      <p className="text-body-sm font-semibold">{p.title}</p>
                      {(p.who || p.why) && <p className="text-caption text-neutral-60">{[p.who && `Ανέλαβε: ${p.who}`, p.why].filter(Boolean).join(' · ')}</p>}
                    </div>
                  </li>
                ))}
              </ul>

              <label className="grid gap-1">
                <span className="text-body-sm font-semibold">Σε ποιο έργο του DGproject</span>
                <select name="pmsProjectId" value={where} onChange={(e) => setTarget({ ...target, [key]: e.target.value })} required className={field}>
                  <option value="">— διάλεξε έργο —</option>
                  {pms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  <option value={NEW}>＋ Νέο έργο στο DGproject…</option>
                </select>
                {!first.pmsProjectId && where !== NEW && <span className="text-caption text-warning-500">Ο πελάτης δεν έχει δεμένο έργο — διάλεξε ένα ή άνοιξε νέο.</span>}
              </label>

              {where === NEW && (
                <label className="grid gap-1">
                  <span className="text-body-sm font-semibold">Όνομα του νέου έργου</span>
                  {/* κενό επίτηδες: ο τίτλος της συνομιλίας είναι πρόταση, όχι όνομα έργου */}
                  <input name="newProjectName" required maxLength={200} className={field}
                    placeholder={`${names[first.customerId] ?? first.customerId} — τι αφορά`} />
                  <span className="text-caption text-neutral-60">Ανοίγει στο DGproject και δένεται με τον πελάτη, ώστε την επόμενη φορά να προτείνεται μόνο του.</span>
                </label>
              )}

              {m && <p role="alert" className={`text-body-sm rounded-md px-3 py-2 ${m.kind === 'err' ? 'bg-danger-50 text-danger-500' : 'bg-success-50 text-success-500'}`}>{m.text}</p>}

              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={busy === key || !some} className={btnPrimary}><Icon name="plus" />{busy === key ? 'Καταχωρώ…' : 'Καταχώριση στο DGproject'}</button>
                <button type="button" disabled={busy === key || !some} className={btnQuiet}
                  onClick={() => { const fd = new FormData(); g.filter((p) => checked[p.id]).forEach((p) => fd.append('id', p.id)); void run(rejectTaskAction, fd, key); }}>
                  Δεν χρειάζονται
                </button>
              </div>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
