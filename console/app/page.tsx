import { getLinkedProjects, getOfficeStatus } from '@/lib/office';
import { getToday } from '@/lib/today';
import { pendingCount } from '@/lib/lessons.mjs';
import DecisionInbox from '@/app/components/DecisionInbox';

export const dynamic = 'force-dynamic';

const AV = ['#0078D4', '#107C10', '#CA5D00', '#8A8A8A', '#5c5c5c'];
const initials = (s: string) => (s || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 1).join('').slice(0, 2).toUpperCase();
const AC: Record<string, string> = { 'principal-software-architect': '#0078D4', 'backend-engineer': '#0078D4', 'frontend-engineer': '#106EBE', 'database-engineer': '#5c5c5c', 'softone-engineer': '#107C10', 'integration-engineer': '#CA5D00', 'cybersecurity-engineer': '#A4262C', 'ui-ux-designer': '#8A8A8A', 'devops-engineer': '#424242', 'qa-testing-engineer': '#107C10', 'ai-engineer': '#8661C5' };
const ac = (a?: string | null) => (a && AC[a]) || '#5c5c5c';
const ai = (a?: string | null) => (a || '?').replace(/-(engineer|designer|architect)$/, '').split('-').map((s) => s[0]).join('').slice(0, 3).toUpperCase();

function Running({ title, agent, status, progress, project, repo }: any) {
  return (
    <a href={repo ? `/pm/${encodeURIComponent(repo)}` : '#'} className="block bg-neutral-0 border border-neutral-16 rounded-[12px] shadow-fluent-8 p-4 mb-3 hover:border-sisyphus-500">
      <div className="flex items-center gap-2 mb-1">
        <span className="grid place-items-center w-6 h-6 rounded text-white text-[length:var(--fs-9)] font-bold" style={{ background: ac(agent) }}>{ai(agent)}</span>
        <span className="text-caption text-neutral-60">{agent || 'agent'} · {status}</span>
        <span className="ml-auto text-caption text-neutral-60">{project}</span>
      </div>
      <div className="text-body font-semibold mb-2">{title}</div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-[7px] rounded bg-neutral-8 overflow-hidden"><div className="h-[7px] rounded bg-sisyphus-500" style={{ width: `${progress || 0}%` }} /></div>
        <span className="text-caption text-neutral-60">{progress || 0}%</span>
      </div>
    </a>
  );
}

export default async function TodayPage() {
  const projects = getLinkedProjects();
  const status = getOfficeStatus();
  const t = await getToday();
  const lessons = await pendingCount().catch(() => 0); // η αρχική δεν πέφτει αν η βάση της μνήμης είναι κλειστή

  return (
    <div className="grid h-screen" style={{ gridTemplateColumns: '56px 1fr' }}>
      {/* rail */}
      <nav className="flex flex-col items-center gap-1.5 py-3 bg-neutral-2 border-r border-neutral-16 overflow-hidden">
        <a href="/" className="grid place-items-center w-9 h-9 rounded-lg bg-dg-red-500 text-white text-[length:var(--fs-11)] font-bold mb-1" title="Σήμερα">DG</a>
        {projects.map((p, i) => (
          <a key={p.repo} href={`/project/${encodeURIComponent(p.repo)}`} title={p.pms_project_name || p.repo}
            className="grid place-items-center w-9 h-9 rounded-[9px] text-white font-bold text-[length:var(--fs-10)] shadow-fluent-2 hover:ring-2 hover:ring-sisyphus-500" style={{ background: AV[i % AV.length] }}>{initials(p.pms_project_name || p.repo)}</a>
        ))}
        <hr className="w-7 border-neutral-16 my-1" />
        <a href="/folders" className="grid place-items-center w-9 h-9 rounded-[9px] bg-neutral-70 text-white" title="Folders">📁</a>
        <a href="/capabilities" className="grid place-items-center w-9 h-9 rounded-[9px] bg-neutral-60 text-white" title="Δυνατότητες / skills">🧩</a>
        <a href="/learn" className="relative grid place-items-center w-9 h-9 rounded-[9px] bg-sisyphus-700 text-white" title={lessons ? `Τι έμαθε το γραφείο: ${lessons} περιμένουν έγκριση` : 'Τι έμαθε το γραφείο'}>🎓{lessons > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-warning-500 text-white text-caption font-bold grid place-items-center">{lessons}</span>}</a>
        <a href="/compare" className="grid place-items-center w-9 h-9 rounded-[9px] bg-neutral-60 text-white" title="Σύγκριση">⚖︎</a>
      </nav>

      {/* cockpit */}
      <main className="overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center gap-3 px-6 py-3 bg-neutral-2/90 backdrop-blur border-b border-neutral-16">
          <h1 className="text-title-3 font-semibold">Σήμερα</h1>
          <div className="ml-3 flex gap-4 text-caption text-neutral-60">
            <span><b className="text-neutral-90">{t.needsYou.length}</b> χρειάζονται εσένα</span>
            <span><b className="text-neutral-90">{t.running.length}</b> τρέχουν</span>
            <span><b className="text-neutral-90">{t.ready.length}</b> έτοιμα</span>
            {lessons > 0 && <a href="/learn" className="text-warning-500 font-semibold hover:underline"><b>{lessons}</b> μαθήματα θέλουν έγκριση</a>}
          </div>
          <a href="/new-project" className="ml-auto text-body-sm font-semibold rounded-sm bg-success-500 text-white px-4 py-2 hover:opacity-90">＋ Νέο έργο</a>
        </header>

        <div className="max-w-3xl mx-auto px-6 py-5">
          <h2 className="text-caption uppercase tracking-wide text-neutral-60 mt-2 mb-2">⚡ Χρειάζονται εσένα τώρα</h2>
          {t.error && <p className="text-caption text-danger-500 mb-2">σφάλμα σύνδεσης PMS: {t.error}</p>}
          {t.needsYou.length === 0 ? <p className="text-body-sm text-neutral-60 mb-4">Τίποτα εκκρεμές — καθαρό! 🎉</p>
            : <DecisionInbox items={t.needsYou.map((i) => ({ type: i.kind as any, title: i.title, meta: i.meta || '', project: i.project, taskId: i.taskId, questionId: i.questionId, qkind: i.qkind as any }))} error={null} />}

          <h2 className="text-caption uppercase tracking-wide text-neutral-60 mt-6 mb-2">🔄 Τρέχουν — οι agents δουλεύουν</h2>
          {t.running.length === 0 ? <p className="text-body-sm text-neutral-60 mb-4">Κανένα task σε εξέλιξη.</p>
            : t.running.map((r, i) => <Running key={i} {...r} repo={r.projectRepo} />)}

          <h2 className="text-caption uppercase tracking-wide text-neutral-60 mt-6 mb-2">✅ Έτοιμα για σένα</h2>
          {t.ready.length === 0 ? <p className="text-body-sm text-neutral-60">Τίποτα σε review.</p>
            : t.ready.map((r, i) => <Running key={i} {...r} repo={r.projectRepo} />)}

          <p className="text-caption text-neutral-60 mt-8">{status.linked} έργα συνδεδεμένα · μνήμη τοπική · «πρότεινε &amp; εγκρίνω»</p>
        </div>
      </main>
    </div>
  );
}
