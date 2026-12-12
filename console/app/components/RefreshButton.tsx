'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { btnQuiet, Icon } from './ui';

/** Τρέχει έναν συγχρονισμό τώρα και δείχνει τι έφερε. */
export default function RefreshButton({ action, label }: { action: () => Promise<{ ok?: string; error?: string }>; label: string }) {
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy} className={btnQuiet}
        onClick={() => start(async () => { const r = await action().catch((e) => ({ error: String(e?.message ?? e) })) as { ok?: string; error?: string }; setMsg({ kind: r.error ? 'err' : 'ok', text: r.error ?? r.ok ?? '' }); if (!r.error) router.refresh(); })}>
        <Icon name="refresh" />{busy ? 'Κοιτάζω…' : label}
      </button>
      {msg && <span role="status" className={`text-caption ${msg.kind === 'err' ? 'text-danger-500' : 'text-neutral-70'}`}>{msg.text}</span>}
    </div>
  );
}
