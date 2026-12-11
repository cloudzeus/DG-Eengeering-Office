'use client';
import { useState, useEffect } from 'react';

type Run = { title: string; agent?: string | null };
const AC: Record<string, string> = { 'principal-software-architect': '#0078D4', 'backend-engineer': '#0078D4', 'frontend-engineer': '#106EBE', 'database-engineer': '#5c5c5c', 'softone-engineer': '#107C10', 'integration-engineer': '#CA5D00', 'cybersecurity-engineer': '#A4262C', 'ui-ux-designer': '#8A8A8A', 'devops-engineer': '#424242', 'qa-testing-engineer': '#107C10', 'ai-engineer': '#8661C5' };
const ac = (a?: string | null) => (a && AC[a]) || '#5c5c5c';
const ai = (a?: string | null) => (a || '?').replace(/-(engineer|designer|architect)$/, '').split('-').map((s) => s[0]).join('').slice(0, 3).toUpperCase();

export default function LiveStatus({ repo, running, initialLastAt }: { repo: string; running: Run[]; initialLastAt: string | null }) {
  const [live, setLive] = useState<{ active: boolean; lastAt: string | null; agoMin: number | null }>({ active: false, lastAt: initialLastAt, agoMin: null });

  useEffect(() => {
    let on = true;
    const poll = async () => { try { const r = await fetch(`/api/project/live?repo=${encodeURIComponent(repo)}`, { cache: 'no-store' }); const d = await r.json(); if (on) setLive(d); } catch {} };
    poll(); const id = setInterval(poll, 8000);
    return () => { on = false; clearInterval(id); };
  }, [repo]);

  const busy = live.active || running.length > 0;
  return (
    <section className={`rounded-[10px] border p-3.5 ${busy ? 'border-success-500 bg-success-50' : 'border-neutral-16 bg-neutral-2'}`}>
      <div className="flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${busy ? 'bg-success-500 animate-pulse' : 'bg-neutral-30'}`} />
        <span className="text-body-sm font-semibold">
          {live.active ? 'Ενεργή session Claude Code — δουλεύει τώρα'
            : running.length > 0 ? `${running.length} task σε εξέλιξη`
              : 'Κανένας agent δεν τρέχει αυτή τη στιγμή'}
        </span>
        <span className="ml-auto text-caption text-neutral-60">{live.lastAt ? `τελευταία δραστηριότητα: ${live.lastAt}${live.agoMin != null ? ` (${live.agoMin}′ πριν)` : ''}` : 'καμία τοπική session'}</span>
      </div>
      {running.length > 0 && <div className="flex flex-col gap-1 mt-2">
        {running.map((r, i) => <div key={i} className="flex items-center gap-2 text-body-sm"><span className="grid place-items-center w-5 h-5 rounded text-white text-[length:var(--fs-9)] font-bold" style={{ background: ac(r.agent) }}>{ai(r.agent)}</span>{r.title}</div>)}
      </div>}
    </section>
  );
}
