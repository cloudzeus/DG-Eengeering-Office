import Link from 'next/link';
import { getToday, type WorkItem } from '@/lib/today';
import { pendingCount } from '@/lib/lessons.mjs';
import { readJson, INBOX } from '@/lib/transcripts-io.mjs';
import { listCustomers } from '@/lib/customers-view';
import { pendingOf } from '@/lib/customers.mjs';
import type { Tone, WorkflowEdge } from '@/lib/workflow';
import DecisionInbox from '@/app/components/DecisionInbox';
import { Workflow } from '@/app/components/Workflow';
import { btnPrimary, btnQuiet, card, DOT, Icon } from '@/app/components/ui';

export const dynamic = 'force-dynamic';

type Step = { id: string; title: string; count: number; unit: string; note: string; tone: Tone; why: string; stats: [string, number][]; actions: { label: string; href: string }[] };
const EDGES: WorkflowEdge[] = [{ from: 'customer', to: 'project' }, { from: 'project', to: 'task' }, { from: 'task', to: 'delivery' }, { from: 'delivery', to: 'lesson' }, { from: 'delivery', to: 'task', label: 'πίσω για αλλαγές' }];
const pm = (w: WorkItem) => w.projectRepo ? `/pm/${encodeURIComponent(w.projectRepo)}` : '/projects';

const Dot = ({ tone }: { tone: Tone }) => <i className={`inline-block w-2 h-2 rounded-full shrink-0 ${DOT[tone]}`} />;
/** Γραμμή της λίστας «θέλουν εσένα» που οδηγεί σε άλλη οθόνη. */
const Row = ({ icon, title, meta, href, cta }: { icon: string; title: string; meta: string; href: string; cta: string }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
    <div className="min-w-0 flex-1 basis-64 flex gap-3"><span className="text-neutral-60 mt-0.5"><Icon name={icon} /></span><div><div className="font-semibold">{title}</div><div className="text-caption text-neutral-60">{meta}</div></div></div>
    <Link href={href} className={`${btnQuiet} max-sm:w-full`}>{cta}</Link>
  </div>
);

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ node?: string }> }) {
  const { node } = await searchParams;
  const [t, lessons, customers] = await Promise.all([
    getToday(),
    pendingCount().catch(() => 0), // η αρχική δεν πέφτει αν η βάση της μνήμης είναι κλειστή
    listCustomers().catch(() => []),
  ]);
  const talks = (readJson(INBOX(), []) as unknown[]).length; // συνομιλίες που περιμένουν πελάτη ή έργο
  const custTodo = customers.filter((c) => pendingOf(c).length > 0).length;
  const approvals = t.needsYou.filter((i) => i.kind === 'resolution').length;
  const waiting = t.needsYou.length + (lessons ? 1 : 0) + (talks ? 1 : 0);

  const steps: Step[] = [
    { id: 'customer', title: '1 Πελάτης', count: custTodo, unit: custTodo === 1 ? 'πελάτης' : 'πελάτες', note: custTodo ? 'λείπουν στοιχεία' : 'όλοι πλήρεις', tone: custTodo ? 'warn' : 'ok',
      why: 'Πελάτες που τους λείπει εταιρία, έργο ή δέσιμο με repo. Όσο λείπουν, η γνώση τους δεν φτάνει στο πακέτο προς το Claude',
      stats: [['Πελάτες συνολικά', customers.length], ['Με στοιχεία που λείπουν', custTodo], ['Συνομιλίες χωρίς πελάτη', talks]],
      actions: [{ label: 'Συμπλήρωσε τους πελάτες', href: '/customers' }, ...(talks ? [{ label: 'Βάλε τις συνομιλίες σε πελάτη', href: '/transcripts' }] : [])] },
    { id: 'project', title: '2 Έργο', count: t.todo, unit: t.todo === 1 ? 'εργασία' : 'εργασίες', note: t.todo ? 'δεν έχουν ξεκινήσει' : 'τίποτα σε αναμονή', tone: 'off',
      why: 'Εργασίες στο DGproject που δεν έχουν ξεκινήσει. Άνοιξε το έργο, ζήτα σχέδιο και φτιάξε το πακέτο για το Claude',
      stats: [['Δεν έχουν ξεκινήσει', t.todo]], actions: [{ label: 'Δες τα έργα', href: '/projects' }] },
    { id: 'task', title: '3 Εργασία', count: t.running.length, unit: t.running.length === 1 ? 'εργασία' : 'εργασίες', note: t.running.length ? 'σε εξέλιξη' : 'καμία σε εξέλιξη', tone: t.running.length ? 'ok' : 'off',
      why: 'Εργασίες που έχουν ξεκινήσει. Η δουλειά γίνεται στο Claude Code, στον φάκελο του έργου',
      stats: [['Σε εξέλιξη', t.running.length], ['Ερωτήσεις προς εσένα', t.needsYou.filter((i) => i.kind === 'question').length]],
      actions: t.running.length ? t.running.slice(0, 2).map((r) => ({ label: `Άνοιξε: ${r.project}`, href: pm(r) })) : [{ label: 'Δες τα έργα', href: '/projects' }] },
    { id: 'delivery', title: '4 Παράδοση', count: t.ready.length + approvals, unit: 'για έλεγχο', note: t.ready.length + approvals ? 'περιμένουν εσένα' : 'τίποτα για έλεγχο', tone: t.ready.length + approvals ? 'warn' : 'ok',
      why: 'Δουλειές που τελείωσαν και θέλουν τον έλεγχό σου πριν κλείσουν. Τίποτα δεν κλείνει στο DGproject χωρίς την έγκρισή σου',
      stats: [['Έτοιμες για έλεγχο', t.ready.length], ['Παραδόσεις προς έγκριση', approvals]],
      actions: [{ label: 'Δες τι θέλει έγκριση', href: '#approvals' }, ...t.ready.slice(0, 1).map((r) => ({ label: `Άνοιξε: ${r.project}`, href: pm(r) }))] },
    { id: 'lesson', title: '5 Μάθημα', count: lessons, unit: lessons === 1 ? 'μάθημα' : 'μαθήματα', note: lessons ? 'θέλουν έγκριση' : 'όλα κριμένα', tone: lessons ? 'warn' : 'ok',
      why: 'Ό,τι έμαθε το γραφείο από δουλειές που έκλεισαν. Μπαίνει στη μνήμη μόνο αν πεις ότι είναι σωστό',
      stats: [['Μαθήματα προς έγκριση', lessons]], actions: [{ label: 'Έλεγξε τα μαθήματα', href: '/learn' }] },
  ];
  const open = steps.find((s) => s.id === node) ?? [...steps].sort((a, b) => Number(b.tone === 'warn') - Number(a.tone === 'warn') || b.count - a.count)[0];

  const stats: { tone: Tone; label: string; n: number; hint: string }[] = [
    { tone: waiting ? 'warn' : 'ok', label: 'Περιμένουν την έγκρισή σου', n: waiting, hint: waiting ? 'Ξεκίνα από εδώ' : 'Τίποτα εκκρεμές' },
    { tone: t.running.length ? 'ok' : 'off', label: 'Σε εξέλιξη', n: t.running.length, hint: t.running[0] ? t.running[0].project : 'Καμία εργασία δεν τρέχει' },
    { tone: t.ready.length ? 'warn' : 'off', label: 'Έτοιμα για έλεγχο', n: t.ready.length, hint: t.ready.length ? 'Δες τι άλλαξε και έγκρινε' : 'Τίποτα σε έλεγχο' },
  ];

  return (
    <main className="mx-auto max-w-[80rem] px-4 lg:px-8 py-5 lg:py-7 grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-page">Σήμερα</h1>
        <span className="text-neutral-70">{new Intl.DateTimeFormat('el-GR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</span>
      </header>

      <section aria-label="Σύνοψη" className={`${card} !p-0 grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-10`}>
        {stats.map((s) => (
          <div key={s.label} className="p-4 lg:p-5 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-1 gap-x-4 gap-y-0.5 items-center">
            <div className="flex items-center gap-2 text-neutral-70"><Dot tone={s.tone} />{s.label}</div>
            <div className={`text-fig tabular-nums sm:order-none row-span-2 sm:row-span-1 ${s.tone === 'warn' ? 'text-warning-700' : ''}`}>{s.n}</div>
            <div className="text-caption text-neutral-60">{s.hint}</div>
          </div>
        ))}
      </section>

      <section id="approvals" className={`${card} scroll-mt-4`}>
        <h2 className="text-body font-semibold">Περιμένουν την έγκρισή σου</h2>
        <p className="text-neutral-70">Τίποτα δεν γράφεται στο DGproject και τίποτα δεν φεύγει προς πελάτη πριν το εγκρίνεις</p>
        {t.error && <p role="alert" className="mt-3 rounded-md bg-danger-50 text-danger-500 p-3">Το DGproject δεν απαντά, οπότε η λίστα μπορεί να είναι ελλιπής. ({t.error.slice(0, 160)})</p>}
        <div className="mt-2 divide-y divide-neutral-10">
          {waiting === 0 && !t.error && <p className="py-3 text-neutral-60">Δεν περιμένει τίποτα. Όταν το Claude ετοιμάσει κάτι, θα το δεις εδώ</p>}
          {t.needsYou.length > 0 && <DecisionInbox items={t.needsYou.map((i) => ({ type: i.kind as 'ticket' | 'resolution' | 'question', title: i.title, meta: i.meta || '', project: i.project, taskId: i.taskId, questionId: i.questionId, qkind: i.qkind as 'task' | 'customer' | undefined, ticketId: i.ticketId, projectId: i.projectId }))} error={null} />}
          {lessons > 0 && <Row icon="memory" title={`${lessons} ${lessons === 1 ? 'μάθημα' : 'μαθήματα'} για τη μνήμη`} meta="Τι μάθαμε από δουλειές που έκλεισαν. Μπαίνουν στη μνήμη μόνο αν πεις «Σωστό»" href="/learn" cta="Έλεγξέ τα" />}
          {talks > 0 && <Row icon="users" title={`${talks} ${talks === 1 ? 'συνομιλία' : 'συνομιλίες'} χωρίς πελάτη`} meta="Ηχογραφημένες συνομιλίες που δεν ξέρω σε ποιον πελάτη ανήκουν" href="/transcripts" cta="Βάλε τες σε πελάτη" />}
        </div>
      </section>

      <section className={`${card} !px-0`}>
        <div className="px-4 sm:px-5 pb-4">
          <h2 className="text-body font-semibold">Πού βρίσκεται η δουλειά</h2>
          <p className="text-neutral-70">Πάτησε ένα βήμα για να δεις τι περιμένει εκεί και τι μπορείς να κάνεις</p>
        </div>
        <Workflow label="Ροή δουλειάς" selectedId={open.id} edges={EDGES}
          nodes={steps.map((s, i) => ({ id: s.id, title: s.title, count: s.count, unit: s.unit, note: s.note, tone: s.tone, actions: s.actions.length, col: i, row: 0 }))} />
        <div aria-live="polite" className="px-4 sm:px-5 pt-4 grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <h3 className="text-body font-semibold">{open.title} · {open.count} {open.unit}</h3>
            <p className="text-neutral-70 max-w-[70ch]">{open.why}</p>
            <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5 max-w-md">
              {open.stats.map(([k, v]) => <div key={k} className="contents"><dt className="text-neutral-70">{k}</dt><dd className="font-semibold tabular-nums text-right">{v}</dd></div>)}
            </dl>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">{open.actions.map((a, i) => <Link key={a.label} href={a.href} className={`${i ? btnQuiet : btnPrimary} !whitespace-normal text-center py-1.5`}>{a.label}</Link>)}</div>
        </div>
      </section>

      {(t.running.length > 0 || t.ready.length > 0) && (
        <section className={card}>
          <h2 className="text-body font-semibold">Εργασίες σε εξέλιξη και σε έλεγχο</h2>
          <ul className="mt-2 divide-y divide-neutral-10">
            {[...t.ready, ...t.running].map((w) => { const ready = t.ready.includes(w); return (
              <li key={w.taskId}><Link href={pm(w)} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 max-lg:min-h-[3.15rem] hover:bg-neutral-4 -mx-2 px-2 rounded-md">
                <span className="min-w-0 flex-1 basis-64 font-semibold">{w.title}</span>
                <span className="text-neutral-70">{w.project}</span>
                <span className="flex items-center gap-2 text-neutral-70 sm:w-40"><Dot tone={ready ? 'warn' : 'ok'} />{ready ? 'Έτοιμη για έλεγχο' : 'Σε εξέλιξη'}</span>
              </Link></li>
            ); })}
          </ul>
        </section>
      )}
    </main>
  );
}
