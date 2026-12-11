'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { assignAction, dismissAction } from '@/app/transcripts/actions';
import { btnPrimary, btnQuiet, btnDanger, card, field, Chip, Field, Icon } from './ui';

export type QueueItem = {
  id: string; day: string; app: string; secs: number | null; lang: string | null; chars: number;
  title: string; summary: string; decisions?: string[]; actions?: string[]; topics?: string[]; mentions?: string[];
  speakers: string[]; unknownSpeakers?: string[]; candidates?: string[];
  suggest?: { customerId: string | null; projectId: string | null; by: string | null }; secret?: boolean;
};
export type Cust = { id: string; short: string; projects: { id: string; name: string }[]; contacts: { id: string; name: string; role: string | null }[] };

const mmss = (s: number | null) => { const n = Math.round(s ?? 0); return n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : ''; };

/** Η ουρά συνομιλιών: για κάθε μία, σε ποιον πελάτη/έργο ανήκει και ποιος είναι κάθε ομιλητής. */
export default function TranscriptQueue({ items, customers }: { items: QueueItem[]; customers: Cust[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  const [pick, setPick] = useState<Record<string, string>>(Object.fromEntries(items.map((i) => [i.id, i.suggest?.customerId ?? i.candidates?.[0] ?? ''])));
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ id: string; kind: 'ok' | 'err'; text: string } | null>(null);

  type Res = { ok?: string; error?: string };
  async function run(fn: (fd: FormData) => Promise<Res>, fd: FormData, id: string) {
    setBusy(id); setMsg(null);
    const r: Res = await fn(fd).catch((e) => ({ error: String(e?.message ?? e) }));
    setBusy(null);
    setMsg({ id, kind: r.error ? 'err' : 'ok', text: r.error ?? r.ok ?? '' });
    if (!r.error) router.refresh();
  }

  if (!items.length) return (
    <div className={`${card} text-center py-8`}>
      <p className="text-subtitle font-semibold">Καμία συνομιλία περιμένει εσένα ✓</p>
      <p className="text-body-sm text-neutral-60 mt-1">Ό,τι αναγνωρίζεται από ομιλητή ή όνομα μπαίνει μόνο του στη μνήμη του πελάτη.</p>
    </div>
  );

  return (
    <ul className="grid gap-3">
      {items.map((it) => {
        const c = customers.find((x) => x.id === pick[it.id]);
        const isOpen = open === it.id, m = msg?.id === it.id ? msg : null;
        return (
          <li key={it.id} className={card}>
            <button type="button" onClick={() => setOpen(isOpen ? null : it.id)} className="w-full text-left cursor-pointer">
              <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <h3 className="text-subtitle font-semibold w-full sm:w-auto sm:flex-1 sm:min-w-[16rem]">{it.title}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {it.secret && <Chip tone="bg-danger-50 text-danger-500" icon="alert">φαίνεται να λέει κωδικό</Chip>}
                  <Chip>{it.day}</Chip>
                  {it.app && <Chip>{it.app}</Chip>}
                  {mmss(it.secs) && <Chip>{mmss(it.secs)}</Chip>}
                </div>
              </div>
              <p className="text-body-sm text-neutral-70 mt-2 max-w-[80ch]">{it.summary || '(χωρίς σύνοψη)'}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {(it.speakers ?? []).map((sp) => <Chip key={sp} icon="users">{sp}</Chip>)}
                {(it.topics ?? []).map((t) => <Chip key={t} tone="bg-sisyphus-50 text-sisyphus-700">{t}</Chip>)}
                {!!it.candidates?.length && <Chip tone="bg-warning-50 text-warning-500" icon="alert">υποψήφιοι: {it.candidates.join(', ')}</Chip>}
              </div>
            </button>

            {isOpen && (
              <div className="mt-4 border-t border-neutral-20 pt-4 grid gap-4">
                {!!it.decisions?.length && <div><p className="text-body-sm font-semibold">Αποφάσεις</p><ul className="text-body-sm text-neutral-70 list-disc pl-5">{it.decisions.map((d) => <li key={d}>{d}</li>)}</ul></div>}
                {!!it.actions?.length && <div><p className="text-body-sm font-semibold">Ενέργειες</p><ul className="text-body-sm text-neutral-70 list-disc pl-5">{it.actions.map((d) => <li key={d}>{d}</li>)}</ul></div>}
                {!!it.mentions?.length && <p className="text-caption text-neutral-60">Ακούστηκαν: {it.mentions.join(' · ')}</p>}

                <form action={(fd) => run(assignAction, fd, it.id)} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="id" value={it.id} />
                  <Field label="Πελάτης" hint="Εδώ θα μπει η συνομιλία και ο ήχος της.">
                    <select name="customerId" required value={pick[it.id] ?? ''} onChange={(e) => setPick({ ...pick, [it.id]: e.target.value })} className={field}>
                      <option value="">— διάλεξε —</option>
                      {customers.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}
                    </select>
                  </Field>
                  <Field label="Έργο" hint={c?.projects.length ? 'Προαιρετικό: αν αφορά ένα έργο του.' : 'Ο πελάτης δεν έχει έργα.'}>
                    <select name="projectId" defaultValue={it.suggest?.projectId ?? ''} className={field} disabled={!c?.projects.length}>
                      <option value="">— όλος ο πελάτης —</option>
                      {(c?.projects ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </Field>

                  {!!(it.speakers ?? []).length && (
                    <fieldset className="sm:col-span-2 grid gap-2">
                      <legend className="text-body-sm font-semibold">Ποιος είναι ποιος</legend>
                      <p className="text-caption text-neutral-60">Ό,τι δηλώσεις εδώ το θυμάμαι: την επόμενη φορά που θα μιλήσει ο ίδιος, η συνομιλία πάει μόνη της σε αυτόν τον πελάτη.</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {it.speakers.map((sp) => (
                          <Field key={sp} label={sp}>
                            <select name={`speaker:${sp}`} className={field} disabled={!c?.contacts.length} defaultValue="">
                              <option value="">— δεν ξέρω / εγώ —</option>
                              {(c?.contacts ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}{p.role ? ` (${p.role})` : ''}</option>)}
                            </select>
                          </Field>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {m && <p role="alert" className={`sm:col-span-2 text-body-sm rounded-md px-3 py-2 ${m.kind === 'err' ? 'bg-danger-50 text-danger-500' : 'bg-success-50 text-success-500'}`}>{m.text}</p>}
                  <div className="sm:col-span-2 flex flex-wrap gap-2">
                    <button type="submit" disabled={busy === it.id || !pick[it.id]} className={btnPrimary}><Icon name="check" />{busy === it.id ? 'Γράφεται…' : 'Στη μνήμη του πελάτη'}</button>
                    <a href={`macwhisper://`} className={btnQuiet} title="Άνοιγμα MacWhisper για ακρόαση ή διόρθωση"><Icon name="edit" />MacWhisper</a>
                    <button type="button" disabled={busy === it.id} className={`${btnDanger} ml-auto`}
                      onClick={() => { if (confirm('Να βγει από την ουρά; Δεν αφορά δουλειά πελάτη.')) { const fd = new FormData(); fd.set('id', it.id); void run(dismissAction, fd, it.id); } }}>
                      Δεν αφορά πελάτη
                    </button>
                  </div>
                </form>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
