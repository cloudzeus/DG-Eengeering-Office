import Link from 'next/link';
import { listCustomers, pmsProjects } from '@/lib/customers-view';
import { readJson, INBOX, SEEN, TASKS } from '@/lib/transcripts-io.mjs';
import TranscriptQueue, { type QueueItem, type Cust } from '@/app/components/TranscriptQueue';
import { refreshAction } from './actions';
import RefreshButton from '@/app/components/RefreshButton';
import TaskProposals, { type Proposal } from '@/app/components/TaskProposals';
import { card, Chip, Icon } from '@/app/components/ui';

export const dynamic = 'force-dynamic';

type Seen = Record<string, { at: string; where: string; customer?: string; project?: string | null; audio?: string | null }>;

export default async function TranscriptsPage() {
  const queue = (readJson(INBOX(), []) as QueueItem[]).sort((a, b) => (a.day < b.day ? 1 : -1));
  const seen = readJson(SEEN(), {}) as Seen;
  let customers: Cust[] = [], dbError = '';
  try {
    customers = (await listCustomers()).map((c) => ({ id: c.id, short: c.short, projects: c.projects.map((p) => ({ id: p.id, name: p.name })), contacts: c.contacts.map((p) => ({ id: p.id, name: p.name, role: p.role })) }));
  } catch (e) { dbError = e instanceof Error ? e.message : String(e); }
  const name = (id?: string) => customers.find((c) => c.id === id)?.short ?? id ?? '—';
  const proposals = (readJson(TASKS(), []) as Proposal[]).filter((p) => p.status === 'proposed');
  const filed = Object.entries(seen).filter(([, v]) => v.customer).sort((a, b) => (a[1].at < b[1].at ? 1 : -1)).slice(0, 12);

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-6 py-3 border-b border-neutral-20 bg-neutral-0/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="inline-flex items-center min-h-[44px] text-body-sm text-sisyphus-600 hover:underline">← Σήμερα</Link>
        <span className="font-semibold">Συνομιλίες</span>
        {queue.length > 0 && <Chip tone="bg-warning-50 text-warning-500" icon="alert">{queue.length} περιμένουν εσένα</Chip>}
        <div className="w-full sm:w-auto sm:ml-auto"><RefreshButton action={refreshAction} label="Φέρε τις νέες" /></div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-[minmax(0,1fr)] gap-5">
        <p className="text-body-sm text-neutral-70 max-w-[76ch]">
          Ό,τι απομαγνητοφωνεί το MacWhisper — συσκέψεις Zoom/Teams, ηχογραφήσεις, αρχεία ήχου που ρίχνεις μέσα —
          περνά από εδώ: σύνοψη, αποφάσεις, ενέργειες, και δέσιμο με πελάτη, έργο και άτομα.
          Όταν ο ομιλητής είναι γνωστό άτομο ή ακούγεται καθαρά το όνομα του πελάτη, μπαίνει μόνο του.
          Ο ήχος ανεβαίνει στο NAS, σε δικό του φάκελο ανά πελάτη.
        </p>
        <p className="text-caption text-neutral-60">
          Αυτόματα: MacWhisper → Settings → Integrations → «Automatically send after finished transcription» και,
          στο Custom Webhook, <code className="rounded bg-neutral-10 px-1">http://127.0.0.1:4600/api/transcripts/hook</code>.
          Κάθε απομαγνητοφώνηση που τελειώνει έρχεται εδώ μόνη της — αρκεί να τρέχει το console.
        </p>

        {dbError && <p role="alert" className="rounded-lg bg-danger-50 text-danger-500 p-4 text-body-sm">Η βάση της μνήμης δεν απαντά, άρα δεν μπορώ να δείξω πελάτες. ({dbError.slice(0, 160)})</p>}

        <section className="grid gap-3">
          <h2 className="text-subtitle font-semibold">Περιμένουν απόφαση</h2>
          <TranscriptQueue items={queue} customers={customers} />
        </section>

        <section className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-subtitle font-semibold">Εργασίες που προτείνονται</h2>
            {proposals.length > 0 && <Chip tone="bg-warning-50 text-warning-500" icon="alert">{proposals.length}</Chip>}
          </div>
          <p className="text-body-sm text-neutral-60 max-w-[76ch]">Μόνο ό,τι ειπώθηκε ρητά ότι πρέπει να γίνει. Εσύ εγκρίνεις — τίποτα δεν μπαίνει μόνο του στο DGproject.</p>
          <TaskProposals items={proposals} pms={pmsProjects()} names={Object.fromEntries(customers.map((c) => [c.id, c.short]))} />
        </section>

        <section className="grid gap-3">
          <h2 className="text-subtitle font-semibold">Τελευταίες που μπήκαν στη μνήμη</h2>
          {filed.length === 0 ? <p className="text-body-sm text-neutral-60">Καμία ακόμη.</p> : (
            <ul className={`${card} grid gap-2`}>
              {filed.map(([id, v]) => (
                <li key={id} className="flex flex-wrap items-center gap-2 text-body-sm">
                  <Icon name="check" />
                  <Link href={`/customers/${v.customer}`} className="font-semibold text-sisyphus-600 hover:underline">{name(v.customer)}</Link>
                  {v.project && <Chip>{v.project}</Chip>}
                  <span className="text-neutral-60 truncate">{v.where.split('/').pop()}</span>
                  {v.audio ? <Chip tone="bg-success-50 text-success-500" icon="box">ήχος στο NAS</Chip> : <Chip tone="bg-neutral-10 text-neutral-70">χωρίς ήχο</Chip>}
                  <span className="text-caption text-neutral-60 ml-auto">{v.at.slice(0, 16).replace('T', ' ')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
