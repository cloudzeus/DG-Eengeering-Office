import Link from 'next/link';
import { getToday, type WorkItem } from '@/lib/today';
import { getLinkedProjects } from '@/lib/office';
import { pendingCount } from '@/lib/lessons.mjs';
import { readJson, INBOX } from '@/lib/transcripts-io.mjs';
import { listCustomers } from '@/lib/customers-view';
import { pendingOf } from '@/lib/customers.mjs';
import DecisionInbox from '@/app/components/DecisionInbox';
import StartWork from '@/app/components/StartWork';
import Elapsed from '@/app/components/Elapsed';
import { lateTone } from '@/lib/elapsed';
import { btnQuiet, card, Icon } from '@/app/components/ui';

export const dynamic = 'force-dynamic';

const pm = (w: WorkItem) => w.projectRepo ? `/pm/${encodeURIComponent(w.projectRepo)}` : '/projects';
const days = (n: number) => `${n.toLocaleString('el-GR', { maximumFractionDigits: 1 })} ${n === 1 ? 'μέρα' : 'μέρες'}`;
const TONE = { ok: 'text-success-500', warn: 'text-warning-700', bad: 'text-danger-500', off: 'text-neutral-90' } as const;
const FILL = { ok: 'bg-success-50', warn: 'bg-warning-50', bad: 'bg-danger-50', off: 'bg-neutral-4' } as const;

const Tidy = ({ icon, text, href, cta }: { icon: string; text: string; href: string; cta: string }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
    <span className="min-w-0 flex-1 basis-64 flex items-center gap-3"><span className="text-neutral-60"><Icon name={icon} /></span>{text}</span>
    <Link href={href} className={`${btnQuiet} max-sm:w-full`}>{cta}</Link>
  </li>
);

export default async function TodayPage() {
  const [t, lessons, customers] = await Promise.all([
    getToday(),
    pendingCount().catch(() => 0), // η αρχική δεν πέφτει αν η βάση της μνήμης είναι κλειστή
    listCustomers().catch(() => []),
  ]);
  const talks = (readJson(INBOX(), []) as unknown[]).length; // συνομιλίες που περιμένουν πελάτη ή έργο
  const custTodo = customers.filter((c) => pendingOf(c).length > 0).length;
  const questions = t.needsYou.filter((i) => i.kind === 'question');
  const approvals = t.needsYou.filter((i) => i.kind === 'resolution').length;
  const n = t.needsYou.length;
  const oldest = [...t.needsYou].filter((i) => i.opened).sort((a, b) => a.opened!.localeCompare(b.opened!))[0];
  const oldestQ = [...questions].filter((i) => i.opened).sort((a, b) => a.opened!.localeCompare(b.opened!))[0];
  const oldTone = oldest ? lateTone(Date.now() - Date.parse(oldest.opened!)) : 'ok';
  const { solved } = t;
  const faster = solved.avgDays != null && solved.prevAvgDays != null ? solved.avgDays <= solved.prevAvgDays : null;

  const flow = [
    { step: '1 Πελάτης', n: custTodo, note: custTodo ? 'με ελλιπή στοιχεία' : 'όλοι πλήρεις', tone: custTodo ? 'warn' : 'ok', href: '/customers' },
    { step: '2 Έργο', n: t.todo, note: 'δεν ξεκίνησαν', tone: 'off', href: '/projects' },
    { step: '3 Εργασία', n: t.running.length, note: t.running.length ? 'τρέχουν τώρα' : 'καμία δεν τρέχει', tone: t.running.length ? 'ok' : 'off', href: t.running[0] ? pm(t.running[0]) : '/projects' },
    { step: '4 Παράδοση', n: approvals, note: approvals ? 'για έγκριση' : 'τίποτα για έγκριση', tone: approvals ? 'warn' : 'ok', href: '#decisions' },
    { step: '5 Μάθημα', n: lessons, note: lessons ? 'για τη μνήμη' : 'όλα κριμένα', tone: lessons ? 'warn' : 'ok', href: '/learn' },
  ] as const;

  return (
    <main className="mx-auto max-w-[64rem] px-4 lg:px-8 py-5 lg:py-7 grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-page">Σήμερα</h1>
        <span className="text-neutral-70">{new Intl.DateTimeFormat('el-GR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</span>
      </header>

      <section className={card}><StartWork projects={getLinkedProjects().map((p) => ({ repo: p.repo, name: p.pms_project_name || p.repo }))} /></section>

      <p className="text-fig !font-normal mt-2" aria-live="polite">
        <b className="font-semibold">{n === 0 ? 'Καμία απόφαση δεν σε περιμένει' : n === 1 ? '1 απόφαση σε περιμένει' : `${n} αποφάσεις σε περιμένουν`}</b>
        {oldestQ && <span className="text-danger-500"> · {questions.length === 1 ? 'ένας πελάτης περιμένει' : `${questions.length} πελάτες περιμένουν`} απάντηση εδώ και <Elapsed from={oldestQ.opened} plain /></span>}
      </p>

      <section aria-label="Χρόνοι" className={`${card} !p-0 grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-10`}>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-neutral-70">Η πιο παλιά εκκρεμότητα</div>
          {oldest ? <Elapsed from={oldest.opened} className="block text-fig" /> : <div className="text-fig text-success-500">Καμία</div>}
          <div className={`text-caption ${TONE[oldTone]}`}>{!oldest ? 'Δεν περιμένει τίποτα' : oldTone === 'ok' ? 'Μέσα στον χρόνο' : oldTone === 'warn' ? 'Αργεί, πιάσε την πρώτη' : 'Πολύ καθυστερημένη, πιάσε την πρώτη'}</div>
          {oldest && <div className="text-caption text-neutral-60 truncate" title={oldest.title}>{oldest.title}</div>}
        </div>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-neutral-70">Μέσος χρόνος ως τη λύση</div>
          <div className="text-fig tabular-nums">{solved.avgDays != null ? days(solved.avgDays) : 'Δεν υπάρχει ακόμη'}</div>
          <div className={`text-caption ${faster == null ? 'text-neutral-60' : faster ? 'text-success-500' : 'text-warning-700'}`}>
            {faster == null ? 'Χωρίς σύγκριση με τον προηγούμενο μήνα' : `${faster ? 'Πιο γρήγορα' : 'Πιο αργά'} από τις προηγούμενες 30 μέρες (${days(solved.prevAvgDays!)})`}
          </div>
          <div className="text-caption text-neutral-60">{solved.n} {solved.n === 1 ? 'εργασία έκλεισε' : 'εργασίες έκλεισαν'} στις τελευταίες 30 μέρες</div>
        </div>
        <div className="p-4 lg:p-5 min-w-0">
          <div className="text-neutral-70">Τρέχουν τώρα</div>
          <div className="text-fig tabular-nums">{t.running.length}</div>
          {t.running[0]
            ? <Link href={pm(t.running[0])} className="flex items-center max-lg:min-h-[3.15rem] text-caption text-sisyphus-700 hover:underline" title={t.running[0].title}><span className="truncate">{t.running[0].title}</span></Link>
            : <div className="text-caption text-neutral-60">Καμία εργασία δεν τρέχει. Ξεκίνα μία από πάνω</div>}
        </div>
      </section>

      <div id="decisions" className="scroll-mt-4 grid grid-cols-[minmax(0,1fr)] gap-4">
        {t.error && <p role="alert" className="rounded-md bg-danger-50 text-danger-500 p-3">Το DGproject δεν απαντά, οπότε η λίστα μπορεί να είναι ελλιπής. ({t.error.slice(0, 160)})</p>}
        {n > 0 && <DecisionInbox items={t.needsYou.map((i) => ({ type: i.kind as 'ticket' | 'resolution' | 'question', title: i.title, meta: i.meta || '', project: i.project, taskId: i.taskId, questionId: i.questionId, qkind: i.qkind as 'task' | 'customer' | undefined, ticketId: i.ticketId, projectId: i.projectId, opened: i.opened, since: i.since, repo: i.projectRepo ?? undefined }))} />}
      </div>

      {lessons + talks + custTodo > 0 && (
        <section className={card}>
          <h2 className="text-body font-semibold">Τακτοποίηση, όταν βρεις χρόνο</h2>
          <ul className="mt-2 divide-y divide-neutral-10 border-t border-neutral-10">
            {lessons > 0 && <Tidy icon="memory" text={`${lessons} ${lessons === 1 ? 'μάθημα περιμένει' : 'μαθήματα περιμένουν'} να μπουν στη μνήμη`} href="/learn" cta="Έλεγξέ τα" />}
            {talks > 0 && <Tidy icon="users" text={`${talks} ${talks === 1 ? 'συνομιλία δεν έχει' : 'συνομιλίες δεν έχουν'} πελάτη`} href="/transcripts" cta="Βάλε πελάτη" />}
            {custTodo > 0 && <Tidy icon="building" text={`${custTodo} ${custTodo === 1 ? 'πελάτης' : 'πελάτες'} με ελλιπή στοιχεία`} href="/customers" cta="Συμπλήρωσε" />}
          </ul>
        </section>
      )}

      <nav aria-label="Πού βρίσκεται η δουλειά">
        <h2 className="text-neutral-70 mb-2">Πού βρίσκεται η δουλειά</h2>
        <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {flow.map((f) => (
            <li key={f.step}><Link href={f.href} className={`block h-full rounded-md p-3 ${FILL[f.tone]} hover:outline hover:outline-1 hover:outline-neutral-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500`}>
              <span className="block text-caption text-neutral-70">{f.step}</span>
              <span className={`block text-fig tabular-nums ${TONE[f.tone]}`}>{f.n}</span>
              <span className="block text-caption text-neutral-70">{f.note}</span>
            </Link></li>
          ))}
        </ol>
      </nav>
    </main>
  );
}
