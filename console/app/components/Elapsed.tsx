'use client';
// Μετρητής χρόνου που τρέχει: πόση ώρα είναι ανοιχτό κάτι. Αλλάζει χρώμα όσο αργεί, πάντα με λέξεις δίπλα.
import { useEffect, useState } from 'react';

import { fmtElapsed, lateTone } from '@/lib/elapsed';

const TEXT = { ok: 'text-neutral-70', warn: 'text-warning-700', bad: 'text-danger-500' } as const;

export default function Elapsed({ from, className = '', plain = false }: { from?: string; className?: string; plain?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t); }, []);
  const start = from ? Date.parse(from) : NaN;
  if (Number.isNaN(start)) return null;
  const ms = now - start;
  return <time dateTime={from} suppressHydrationWarning className={`tabular-nums ${plain ? '' : TEXT[lateTone(ms)]} ${className}`}>{fmtElapsed(ms)}</time>;
}
