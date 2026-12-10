import { getLinkedProjects, getReusableComponents, getOfficeStatus } from '@/lib/office';
import { getTickets, getDecisionInbox } from '@/lib/dgproject';
import MemorySearch from '@/app/components/MemorySearch';
import DecisionInbox from '@/app/components/DecisionInbox';
import Composer from '@/app/components/Composer';

export const dynamic = 'force-dynamic';

const AV = ['#0078D4', '#107C10', '#CA5D00', '#8A8A8A', '#5c5c5c'];
const initials = (s: string) => (s || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 1).join('').slice(0, 2).toUpperCase();

export default async function ConsolePage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const sel = (await searchParams).project || null;
  const projects = getLinkedProjects();
  const components = getReusableComponents();
  const status = getOfficeStatus();
  const [tickets, inbox] = await Promise.all([
    getTickets(30),
    getDecisionInbox(projects.map((p) => ({ pms_project_id: p.pms_project_id, pms_project_name: p.pms_project_name }))),
  ]);
  const openTickets = tickets.filter((t) => ['new', 'analyzing', 'triaged', 'needs_info'].includes(t.status));
  const shownItems = sel ? inbox.items.filter((i) => i.project === sel) : inbox.items;

  return (
    <div className="grid h-screen" style={{ gridTemplateColumns: '64px 1fr 320px', gridTemplateRows: '50px 1fr' }}>
      {/* TOP */}
      <header className="col-span-full flex items-center gap-3 px-4 border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <a href="/" className="flex items-center gap-2 font-semibold text-[15px]">
          <span className="grid place-items-center w-6 h-6 rounded-md bg-dg-red-500 text-white text-[12px] font-bold">DG</span> Office
        </a>
        <div className="flex-1 max-w-[460px] ml-3">
          <input placeholder="🔎 Αναζήτηση σε έργα, tickets, μνήμη, components… (φυσική γλώσσα)"
            className="w-full border border-neutral-20 rounded-md px-3 py-1.5 text-body-sm outline-none focus:border-sisyphus-500 bg-neutral-0" />
        </div>
        <div className="ml-auto flex items-center gap-2 text-caption text-neutral-60">
          <span className="w-2 h-2 rounded-full bg-success-500 shadow-[0_0_0_3px_#dff6dd]" /> live · μνήμη · {status.linked} έργα
        </div>
      </header>

      {/* ICON RAIL */}
      <nav className="flex flex-col items-center gap-1.5 py-2.5 bg-neutral-2 border-r border-neutral-16 overflow-hidden">
        {projects.map((p, i) => {
          const name = p.pms_project_name || p.repo;
          const active = sel === name;
          return (
            <a key={p.repo} href={active ? '/' : `/?project=${encodeURIComponent(name)}`} title={name}
              className={`grid place-items-center w-10 h-10 rounded-[10px] text-white font-bold text-caption shadow-fluent-2 ${active ? 'ring-2 ring-offset-1 ring-sisyphus-500' : ''}`}
              style={{ background: AV[i % AV.length] }}>{initials(name)}</a>
          );
        })}
        <hr className="w-8 border-neutral-16 my-1" />
        <a href="/folders" className="grid place-items-center w-10 h-10 rounded-[10px] bg-neutral-70 text-white shadow-fluent-2" title="Folders — ανάλυση / PMS / files">📁</a>
        <div className="relative grid place-items-center w-10 h-10 rounded-[10px] bg-warning-500 text-white cursor-pointer shadow-fluent-2" title="Tickets">🎫
          {openTickets.length > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-dg-red-500 text-white text-[10px] grid place-items-center px-1 border-2 border-neutral-2">{openTickets.length}</span>}
        </div>
        <div className="mt-auto relative grid place-items-center w-10 h-10 rounded-[10px] bg-danger-500 text-white cursor-pointer shadow-fluent-2" title="Security">⚠
          {status.securityFindings > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-dg-red-500 text-white text-[10px] grid place-items-center px-1 border-2 border-neutral-2">{status.securityFindings}</span>}
        </div>
      </nav>

      {/* MAIN */}
      <main className="overflow-y-auto px-6 py-5">
        <h1 className="text-title-2 font-semibold">{sel || 'Office Console'}</h1>
        <p className="text-caption text-neutral-60 mb-4">
          {sel ? <>Φιλτράρισμα σε αυτό το έργο · <a href="/" className="text-sisyphus-500 hover:underline">× όλα τα έργα</a></>
               : <>Γράψε τι θες, ρίξε αρχεία, αποφάσισε — όλα εδώ. {status.reposMapped} repos · {components.length} reusables · μνήμη τοπική.</>}
        </p>

        <Composer />

        <section className="bg-neutral-0 border border-neutral-16 rounded-[10px] shadow-fluent-8 p-4">
          <h2 className="text-subtitle font-semibold mb-1">Αποφάσεις — ζωντανά</h2>
          <p className="text-caption text-neutral-60 mb-3">Resolutions προς έγκριση, αναπάντητες ερωτήσεις πελατών — κάθε κλικ = η έγκρισή σου.</p>
          <DecisionInbox items={shownItems} error={inbox.error} />
        </section>
      </main>

      {/* RIGHT */}
      <aside className="overflow-hidden flex flex-col bg-neutral-2 border-l border-neutral-16">
        <div className="p-3.5 border-b border-neutral-16">
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2.5">Μνήμη · semantic (τοπικό)</h3>
          <MemorySearch initial={components.map((c) => ({ name: c.name, what: c.what }))} />
        </div>
        <div className="p-3.5 border-b border-neutral-16">
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Tickets ζωντανά</h3>
          {openTickets.length === 0 && <p className="text-body-sm text-neutral-60">Κανένα ανοιχτό.</p>}
          {openTickets.slice(0, 6).map((t) => (
            <div key={t.id} className="text-body-sm py-0.5"><span className="text-caption font-semibold text-warning-500">{t.status}</span> {t.aiTitle || t.subject}</div>
          ))}
        </div>
        <div className="p-3.5 mt-auto">
          <a href="/compare" className="block text-body-sm font-semibold text-sisyphus-500 hover:underline mb-2">⚖︎ Σύγκριση υλοποιήσεων →</a>
          <p className="text-caption text-neutral-60">Νέα γνώση; ρίξε αρχεία στον composer ή <code>npm run ingest</code>.</p>
        </div>
      </aside>
    </div>
  );
}
