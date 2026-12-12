import Link from 'next/link';
import { getProject, COLUMNS } from '@/lib/pm';
import PMBoard from '@/app/components/PMBoard';
import { syncQaAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function PMPage({ params, searchParams }: { params: Promise<{ repo: string }>; searchParams: Promise<{ qa?: string; qaerr?: string; brief?: string; task?: string }> }) {
  const { repo } = await params, flash = await searchParams;
  const p = await getProject(decodeURIComponent(repo));
  if (!p) return <main className="p-8"><Link href="/" className="text-sisyphus-500">← Κονσόλα</Link><p className="mt-4">Άγνωστο έργο.</p></main>;
  return (
    <main className="h-[calc(100dvh-7rem)] lg:h-dvh flex flex-col bg-neutral-4">
      <header className="flex items-center gap-3 px-4 h-[52px] border-b border-neutral-16 bg-neutral-2/90 backdrop-blur">
        <Link href={`/project/${encodeURIComponent(p.repo)}`} className="text-body-sm text-sisyphus-500 hover:underline">← Έργο</Link>
        <span className="font-semibold">{p.pmsName || p.repo}</span>
        <div className="flex gap-1.5 ml-1">
          {p.parts.map((pt) => <span key={pt.label} className="text-caption px-2 py-0.5 rounded-full bg-neutral-8 text-neutral-70">{pt.label}</span>)}
        </div>
        <span className="ml-auto text-caption text-neutral-60">{p.pmsId ? `PMS συνδεδεμένο` : 'χωρίς PMS — σύνδεσε στο Folders'}</span>
        {p.pmsId && <form action={syncQaAction}><input type="hidden" name="repo" value={p.repo} /><button type="submit" title="Διαβάζει τις ερωτήσεις και απαντήσεις του έργου στο PMS (δικές σου και του πελάτη) και βάζει τις απαντημένες στην ουρά έγκρισης" className="text-body-sm font-semibold rounded-sm border border-neutral-20 bg-neutral-2 px-3 min-h-[44px] lg:min-h-0 lg:py-1.5 hover:bg-neutral-6">Φέρε απαντήσεις από το PMS</button></form>}
      </header>
      {(flash.qa || flash.qaerr) && <p role={flash.qaerr ? 'alert' : 'status'} className={`px-4 py-2 text-body-sm ${flash.qaerr ? 'bg-danger-50 text-danger-700' : 'bg-success-50 text-success-700'}`}>{flash.qaerr ?? flash.qa} {flash.qa && <Link href="/learn" className="underline font-semibold">Άνοιξε το «Τι έμαθε το γραφείο»</Link>}</p>}
      <PMBoard repo={p.repo} pmsId={p.pmsId} parts={p.parts.map((x) => x.label)} columns={COLUMNS} initialTasks={p.tasks} initialDesc={(flash.brief ?? '').slice(0, 2000)} initialTaskId={flash.task} />
    </main>
  );
}
