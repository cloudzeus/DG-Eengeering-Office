import Link from 'next/link';
import { getProject, COLUMNS } from '@/lib/pm';
import PMBoard from '@/app/components/PMBoard';

export const dynamic = 'force-dynamic';

export default async function PMPage({ params }: { params: Promise<{ repo: string }> }) {
  const { repo } = await params;
  const p = await getProject(decodeURIComponent(repo));
  if (!p) return <main className="p-8"><Link href="/" className="text-sisyphus-500">← Κονσόλα</Link><p className="mt-4">Άγνωστο έργο.</p></main>;
  return (
    <main className="h-screen flex flex-col bg-neutral-4">
      <header className="flex items-center gap-3 px-4 h-[52px] border-b border-neutral-16 bg-neutral-2/90 backdrop-blur">
        <Link href={`/project/${encodeURIComponent(p.repo)}`} className="text-body-sm text-sisyphus-500 hover:underline">← Έργο</Link>
        <span className="font-semibold">{p.pmsName || p.repo}</span>
        <div className="flex gap-1.5 ml-1">
          {p.parts.map((pt) => <span key={pt.label} className="text-caption px-2 py-0.5 rounded-full bg-neutral-8 text-neutral-70">{pt.label}</span>)}
        </div>
        <span className="ml-auto text-caption text-neutral-60">{p.pmsId ? `PMS συνδεδεμένο` : 'χωρίς PMS — σύνδεσε στο Folders'}</span>
      </header>
      <PMBoard repo={p.repo} pmsId={p.pmsId} parts={p.parts.map((x) => x.label)} columns={COLUMNS} initialTasks={p.tasks} />
    </main>
  );
}
