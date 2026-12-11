import Link from 'next/link';
import { getBindings } from '@/lib/office';
import { btnPrimary, btnQuiet, card } from '@/app/components/ui';

export const dynamic = 'force-dynamic';

export default function ProjectsPage() {
  const all = getBindings().sort((a, b) => Number(!!b.pms_project_id) - Number(!!a.pms_project_id) || (a.pms_project_name || a.repo).localeCompare(b.pms_project_name || b.repo));
  const linked = all.filter((p) => p.pms_project_id);
  return (
    <main className="mx-auto max-w-[80rem] px-4 lg:px-8 py-5 lg:py-7 grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex-1 basis-64"><h1 className="text-page">Έργα</h1><p className="text-neutral-70">Διάλεξε έργο για να δώσεις νέα δουλειά, να ζητήσεις σχέδιο ή να φτιάξεις πακέτο για το Claude</p></div>
        <Link href="/folders" className={btnQuiet}>Φάκελοι στον δίσκο</Link>
        <Link href="/new-project" className={btnPrimary}>Νέο έργο</Link>
      </header>
      <section className={card}>
        <h2 className="text-body font-semibold">{linked.length} έργα δεμένα με το DGproject</h2>
        {!linked.length ? <p className="mt-2 text-neutral-60">Κανένα έργο δεν είναι δεμένο ακόμη. Άνοιξε τους «Φακέλους στον δίσκο» και δέσε έναν φάκελο με το έργο του στο DGproject</p>
          : <ul className="mt-2 divide-y divide-neutral-10">{linked.map((p) => (
            <li key={p.repo} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-64"><div className="font-semibold">{p.pms_project_name || p.repo}</div><div className="text-caption text-neutral-60">repo {p.repo}</div></div>
              <Link href={`/project/${encodeURIComponent(p.repo)}`} className={`${btnQuiet} max-sm:flex-1`}>Στοιχεία</Link>
              <Link href={`/pm/${encodeURIComponent(p.repo)}`} className={`${btnQuiet} max-sm:flex-1`}>Εργασίες</Link>
            </li>))}</ul>}
      </section>
    </main>
  );
}
