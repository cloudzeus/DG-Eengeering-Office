import Link from 'next/link';
import { getDossier } from '@/lib/project';
import ProjectDocs from '@/app/components/ProjectDocs';
import ProjectEnv from '@/app/components/ProjectEnv';
import ProjectDb from '@/app/components/ProjectDb';
import ProjectArchive from '@/app/components/ProjectArchive';
import { lastArchive } from '@/lib/project-archive';
import LiveStatus from '@/app/components/LiveStatus';

export const dynamic = 'force-dynamic';

const rc = (c: any) => {
  if (typeof c === 'string') return c;
  if (c?.name && c?.what) return `${c.name} — ${c.what}`;
  return c?.name || c?.what || c?.where || 'component';
};

export default async function ProjectPage({ params }: { params: Promise<{ repo: string }> }) {
  const { repo } = await params;
  const d = await getDossier(decodeURIComponent(repo));
  if (!d) return <main className="p-8"><Link href="/" className="text-sisyphus-500">← Console</Link><p className="mt-4">Άγνωστο έργο.</p></main>;
  const a = d.analysis;
  const tasksByStatus: Record<string, number> = {};
  for (const t of d.pms.tasks) tasksByStatus[t.status || '—'] = (tasksByStatus[t.status || '—'] || 0) + 1;
  const running = d.pms.tasks.filter((t: any) => ['in_progress', 'doing', 'started', 'planning'].includes(t.status))
    .map((t: any) => ({ title: t.title, agent: t.agentKey || (t.description || '').match(/\[agent:\s*([^\]]+)\]/i)?.[1] || null }));

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-12 border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Κονσόλα</Link>
        <span className="font-semibold truncate">{d.pmsName || d.repo}</span>
        <Link href={`/pm/${encodeURIComponent(d.repo)}`} className="ml-auto text-body-sm font-semibold rounded-sm bg-sisyphus-500 text-white px-3 py-1.5 hover:bg-sisyphus-600">▦ Διαχείριση (board)</Link>
        <Link href="/folders" className="text-caption text-sisyphus-500 hover:underline">📁 Φάκελος</Link>
      </header>

      <div className="max-w-6xl mx-auto px-5 pt-5">
        <LiveStatus repo={d.repo} running={running} initialLastAt={null} />
      </div>
      <div className="max-w-6xl mx-auto px-5 pt-4 pb-5 grid gap-4 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ΑΡΙΣΤΕΡΑ: το τεκμηριωμένο έργο */}
        <div className="flex flex-col gap-4 min-w-0">
          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <div className="flex flex-wrap gap-2 items-center mb-2">
              <span className="text-caption px-2 py-0.5 rounded-full bg-neutral-8">repo: {d.repo}</span>
              {d.pmsId ? <span className="text-caption px-2 py-0.5 rounded-full bg-info-50 text-sisyphus-500">🔗 PMS{d.pmsName ? ` · ${d.pmsName}` : ''}</span> : <span className="text-caption px-2 py-0.5 rounded-full bg-neutral-8 text-neutral-60">χωρίς PMS</span>}
              <span className={`text-caption px-2 py-0.5 rounded-full ${a ? 'bg-success-50 text-success-500' : 'bg-neutral-8 text-neutral-60'}`}>{a ? '✓ αναλυμένο' : 'μη αναλυμένο'}</span>
            </div>
            <div className="text-caption text-neutral-60">{d.folder}</div>
          </section>

          {a ? (
            <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
              <h2 className="text-subtitle font-semibold mb-2">Τι είναι</h2>
              <p className="text-body-sm mb-3">{a.business_domain}</p>
              {a.architecture && <p className="text-caption text-neutral-60 mb-1"><b>Αρχιτεκτονική:</b> {a.architecture}</p>}
              {a.frameworks?.length > 0 && <p className="text-caption text-neutral-60 mb-1"><b>Stack:</b> {a.frameworks.join(', ')}</p>}
              {a.databases?.length > 0 && <p className="text-caption text-neutral-60 mb-1"><b>Βάση:</b> {a.databases.join(', ')}</p>}
              {a.external_integrations?.length > 0 && <p className="text-caption text-neutral-60 mb-1"><b>Διασυνδέσεις:</b> {a.external_integrations.join(', ')}</p>}
              {a.auth && <p className="text-caption text-neutral-60 mb-2"><b>Αυθεντικοποίηση:</b> {a.auth}</p>}
              {a.reusable_components?.length > 0 && <>
                <div className="text-caption font-semibold text-neutral-70 mt-3 mb-1">Επαναχρησιμοποιήσιμα → μνήμη</div>
                <div className="flex flex-wrap gap-1.5">{a.reusable_components.map((c: any, i: number) => <span key={i} className="text-caption bg-success-50 text-success-500 rounded-full px-2 py-0.5">♻︎ {rc(c)}</span>)}</div>
              </>}
              {a.risks?.length > 0 && <div className="mt-3 text-caption text-danger-500">⚠ {a.risks.slice(0, 6).join(' · ')}</div>}
            </section>
          ) : (
            <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
              <p className="text-body-sm text-neutral-60">Δεν έχει αναλυθεί ακόμη. <Link href="/folders" className="text-sisyphus-500 hover:underline">Τρέξε ανάλυση στο Folders →</Link></p>
            </section>
          )}

          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">PMS — εργασίες & ερωτήσεις</h2>
            {!d.pmsId && <p className="text-body-sm text-neutral-60">Δεν είναι συνδεδεμένο με PMS project.</p>}
            {d.pmsId && (<>
              {d.pms.tasks.length === 0 && d.pms.questions.length === 0 && <p className="text-body-sm text-neutral-60">Κανένα task/ερώτηση ακόμη (νέο ή άδειο PMS project).</p>}
              {Object.keys(tasksByStatus).length > 0 && <div className="flex flex-wrap gap-2 mb-2">{Object.entries(tasksByStatus).map(([s, n]) => <span key={s} className="text-caption px-2 py-0.5 rounded-full bg-neutral-8">{s}: {n}</span>)}</div>}
              {d.pms.tasks.slice(0, 12).map((t: any) => <div key={t.id} className="text-body-sm py-0.5 border-b border-neutral-8"><span className="text-caption text-neutral-60">{t.status}</span> · {t.title}</div>)}
              {d.pms.questions.length > 0 && <div className="mt-2 text-caption text-warning-500">{d.pms.questions.length} ερωτήσεις πελάτη</div>}
            </>)}
          </section>

          {/* Έγγραφα */}
          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">Έγγραφα</h2>
            <ProjectDocs repo={d.repo} initial={d.documents} />
          </section>

          {d.pmsId && <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">Φάκελος έργου στο NAS</h2>
            <ProjectArchive repo={d.repo} last={lastArchive(d.repo)} />
          </section>}

          {/* Παράμετροι (.env) */}
          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">Παράμετροι (.env) — ασφαλές</h2>
            <ProjectEnv repo={d.repo} initialKeys={d.envKeys} />
          </section>

          {/* Βάση δεδομένων */}
          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">Βάση δεδομένων</h2>
            <ProjectDb repo={d.repo} hasProdUrl={d.envKeys.includes('PROD_DATABASE_URL')} hasDbUrl={d.envKeys.includes('DATABASE_URL')} />
          </section>

          {/* Διάταξη έργου */}
          <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
            <h2 className="text-subtitle font-semibold mb-2">Διάταξη έργου</h2>
            {d.tree.length === 0 ? <p className="text-body-sm text-neutral-60">—</p> : (
              <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-caption font-mono">
                {d.tree.map((n, i) => (
                  <div key={i}>
                    <span className={n.name.endsWith('/') ? 'text-sisyphus-500 font-semibold' : 'text-neutral-70'}>{n.name}</span>
                    {n.children.length > 0 && <span className="text-neutral-60"> · {n.children.slice(0, 8).join(', ')}{n.children.length > 8 ? '…' : ''}</span>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ΔΕΞΙΑ: μνήμη + πραγματικό ιστορικό ανάπτυξης */}
        <div className="flex flex-col gap-4">
          <section className="bg-neutral-2 border border-neutral-16 rounded-[10px] p-4">
            <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Σχετική μνήμη</h3>
            {d.memory.length === 0 && <p className="text-body-sm text-neutral-60">—</p>}
            {d.memory.map((m, i) => <div key={i} className="text-body-sm py-0.5"><span className="text-caption text-neutral-60">{Math.round(m.score * 100)}%</span> <b className="text-sisyphus-500">{m.title}</b></div>)}
          </section>

          <section className="bg-neutral-2 border border-neutral-16 rounded-[10px] p-4">
            <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-1">Ιστορικό ανάπτυξης (Claude Code)</h3>
            {d.claude.prompts.length === 0 ? <p className="text-body-sm text-neutral-60">Καμία τοπική session για αυτόν τον φάκελο.</p> : (<>
              <p className="text-caption text-neutral-60 mb-2">{d.claude.sessions} sessions · {d.claude.prompts.length} αιτήματα</p>
              <div className="max-h-[60vh] overflow-y-auto flex flex-col gap-2">
                {d.claude.prompts.map((p, i) => (
                  <div key={i} className="text-body-sm border-b border-neutral-8 pb-1.5">
                    <div className="text-[length:var(--fs-11)] text-neutral-60">{p.ts}</div>
                    <div>{p.text}</div>
                  </div>
                ))}
              </div>
            </>)}
          </section>

          {/* Agents */}
          <section className="bg-neutral-2 border border-neutral-16 rounded-[10px] p-4">
            <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-1">Agents</h3>
            {d.agents.activity.length > 0 && <>
              <div className="text-caption text-neutral-60 mb-1">Πρόσφατη δραστηριότητα</div>
              <div className="flex flex-col gap-1 mb-3">
                {d.agents.activity.slice(0, 8).map((r, i) => (
                  <div key={i} className="text-caption"><span className="text-neutral-60">{r.ts}</span> · <b className="text-sisyphus-500">{r.agent}</b> {r.action} {r.target && <span className="text-neutral-60">→ {r.target}</span>}</div>
                ))}
              </div>
            </>}
            <details>
              <summary className="text-caption text-neutral-70 cursor-pointer">Διαθέσιμοι agents ({d.agents.roster.length}) — τι κάνει ο καθένας</summary>
              <div className="flex flex-col gap-1.5 mt-2">
                {d.agents.roster.map((ag, i) => (
                  <div key={i} className="text-caption"><b>{ag.name}</b>{ag.desc ? <span className="text-neutral-60"> — {ag.desc}</span> : null}</div>
                ))}
              </div>
            </details>
          </section>
        </div>
      </div>
    </main>
  );
}
