import { getLinkedProjects, getReusableComponents, getOfficeStatus, getBindings } from '@/lib/office';
import MemorySearch from '@/app/components/MemorySearch';
import { getTickets, getDecisionInbox } from '@/lib/dgproject';

export const dynamic = 'force-dynamic'; // always read fresh office data

export default async function ConsolePage() {
  const projects = getLinkedProjects();
  const components = getReusableComponents();
  const status = getOfficeStatus();
  const unlinked = getBindings().length - projects.length;

  const [tickets, inbox] = await Promise.all([
    getTickets(30),
    getDecisionInbox(projects.map((p) => ({ pms_project_id: p.pms_project_id, pms_project_name: p.pms_project_name }))),
  ]);
  const openTickets = tickets.filter((t) => ['new', 'analyzing', 'triaged', 'needs_info'].includes(t.status));
  const ticketPill: Record<string, string> = { new: 'bg-danger-50 text-danger-500', triaged: 'bg-warning-50 text-warning-500', needs_info: 'bg-warning-50 text-warning-500', analyzing: 'bg-info-50 text-info-500' };

  return (
    <div className="grid h-screen" style={{ gridTemplateColumns: '270px 1fr 340px', gridTemplateRows: '48px 1fr' }}>
      {/* TOP BAR */}
      <header className="col-span-full flex items-center gap-3 px-4 border-b border-neutral-10 bg-neutral-4/80 backdrop-blur sticky top-0 z-10">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid place-items-center w-[22px] h-[22px] rounded-sm bg-dg-red-500 text-white text-[11px] font-bold">DG</span>
          Office Console
          <span className="text-caption px-2 py-0.5 rounded-full bg-neutral-10 text-neutral-60 font-semibold">Φάση 1</span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-caption text-neutral-60">
          <span className="w-2 h-2 rounded-full bg-success-500 shadow-[0_0_0_3px_#DFF6DD]" />
          τοπικό · {status.reposMapped} repos χαρτογραφημένα · {status.linked} συνδεδεμένα έργα
        </div>
      </header>

      {/* SIDEBAR (no scroll) */}
      <nav className="overflow-hidden flex flex-col gap-4 p-3 bg-neutral-4 border-r border-neutral-10">
        <div>
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 px-2 mb-1">Έργα (συνδεδεμένα)</h3>
          {projects.length === 0 && <p className="px-2 text-body-sm text-neutral-60">Κανένα συνδεδεμένο έργο ακόμη.</p>}
          {projects.map((p) => (
            <div key={p.repo} className="flex flex-col gap-0.5 px-2 py-2 rounded-sm hover:bg-neutral-10 cursor-pointer">
              <span className="text-body-sm font-semibold truncate">{p.pms_project_name}</span>
              <span className="text-caption text-neutral-60 truncate">{p.repo}</span>
            </div>
          ))}
          {unlinked > 0 && <p className="px-2 mt-1 text-caption text-neutral-50">+ {unlinked} repos χωρίς PMS σύνδεση (link on demand)</p>}
        </div>
        <div>
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 px-2 mb-1">Tickets (ανοιχτά · live)</h3>
          {openTickets.length === 0 && <p className="px-2 text-body-sm text-neutral-60">Κανένα ανοιχτό ticket.</p>}
          {openTickets.slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-neutral-10 cursor-pointer text-body-sm">
              <span className={`text-caption font-semibold px-1.5 rounded ${ticketPill[t.status] || 'bg-neutral-10 text-neutral-60'}`}>{t.status}</span>
              <span className="truncate">{t.aiTitle || t.subject}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto">
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 px-2 mb-1">Office</h3>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-neutral-10 cursor-pointer text-body-sm">
            <span className="text-caption font-semibold px-1.5 rounded bg-danger-50 text-danger-500">{status.securityFindings}</span> Security findings
          </div>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-neutral-10 cursor-pointer text-body-sm">
            <span className="text-caption font-semibold px-1.5 rounded bg-warning-50 text-warning-500">{status.openDecisions ?? 0}</span> Ανοιχτές αποφάσεις
          </div>
        </div>
      </nav>

      {/* MAIN (the one scroller) */}
      <main className="overflow-y-auto px-6 py-5">
        <h1 className="text-title-1 font-semibold">Καλωσήρθες στο DG Office Console</h1>
        <p className="text-body-sm text-neutral-60 mt-1 mb-5">
          Τοπικό, ζωντανό, μόνο για σένα. Φάση 1 (skeleton): διάταξη + DG design system + πραγματικά δεδομένα του office.
          Σε επόμενο βήμα: ζωντανά decisions/tickets από το DGproject MCP και semantic μνήμη (pgvector).
        </p>

        <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4 mb-4">
          <h2 className="text-subtitle font-semibold mb-1">Αποφάσεις — ζωντανά από DGproject</h2>
          <p className="text-caption text-neutral-60 mb-3">Resolutions προς έγκριση, αναπάντητες ερωτήσεις πελατών, tickets προς δρομολόγηση (όλα τα συνδεδεμένα έργα).</p>
          {inbox.error && <p className="text-caption text-danger-500 mb-2">MCP: {inbox.error}</p>}
          {inbox.items.length === 0 ? (
            <p className="text-body-sm text-neutral-60">Καμία εκκρεμής απόφαση αυτή τη στιγμή. ✓</p>
          ) : (
            <div className="flex flex-col gap-2">
              {inbox.items.map((d, i) => (
                <div key={i} className="flex items-start gap-3 rounded-sm bg-neutral-6 px-3 py-2">
                  <span className="text-caption font-semibold px-1.5 py-0.5 rounded bg-sisyphus-500/10 text-sisyphus-500 whitespace-nowrap">
                    {d.type === 'resolution' ? 'έγκριση' : d.type === 'question' ? 'ερώτηση' : 'ticket'}
                  </span>
                  <div className="min-w-0">
                    <div className="text-body-sm font-semibold truncate">{d.title}</div>
                    <div className="text-caption text-neutral-60">{d.meta}{d.project ? ` · ${d.project}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4 mb-4">
          <h2 className="text-subtitle font-semibold mb-3">Κατάσταση office</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Repos σύνολο', status.repoTotal ?? '—'],
              ['PMS έργα', status.pmsProjects ?? '—'],
              ['Συνδεδεμένα', status.linked],
              ['Reusable components', components.length],
            ].map(([k, v]) => (
              <div key={k as string} className="rounded-sm bg-neutral-6 p-3">
                <div className="text-title-2 font-semibold text-sisyphus-500">{v as any}</div>
                <div className="text-caption text-neutral-60">{k as string}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-neutral-0 border border-neutral-10 rounded-lg shadow-fluent-8 p-4">
          <h2 className="text-subtitle font-semibold mb-1">Lifecycle έργου</h2>
          <p className="text-caption text-neutral-60 mb-3">Ο κύκλος που θα οδηγεί το console (ζωντανά decisions wire-in επόμενο βήμα).</p>
          <div className="flex flex-wrap gap-1.5">
            {['Περιγραφή', 'Ανάλυση', 'Έγκριση', 'Πρόταση', 'Υλοποίηση', 'Παράδοση'].map((s, i) => (
              <div key={s} className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-caption font-semibold ${i === 4 ? 'bg-sisyphus-500 text-white' : 'bg-neutral-6 text-neutral-60'}`}>
                <span className={`grid place-items-center w-4 h-4 rounded-full text-[10px] ${i === 4 ? 'bg-white/25 text-white' : 'bg-neutral-20 text-white'}`}>{i < 4 ? '✓' : '●'}</span>
                {s}
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* RIGHT RAIL */}
      <aside className="overflow-hidden flex flex-col bg-neutral-4 border-l border-neutral-10">
        <div className="p-3.5 border-b border-neutral-10">
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2.5">Μνήμη / Επαναχρησιμοποίηση <span className="text-neutral-40 normal-case">· semantic (pgvector)</span></h3>
          <MemorySearch initial={components.map((c) => ({ name: c.name, what: c.what }))} />
        </div>
        <div className="p-3.5 mt-auto border-t border-neutral-10">
          <h3 className="text-caption uppercase tracking-wide text-neutral-60 mb-2">Επόμενα βήματα</h3>
          <ul className="text-caption text-neutral-60 list-disc pl-4 space-y-1">
            <li>Ζωντανά tickets/decisions από DGproject MCP</li>
            <li>Semantic μνήμη (pgvector) — auto reuse</li>
            <li>Actionable: approve/answer/route</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
