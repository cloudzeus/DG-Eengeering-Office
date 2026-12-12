// Κοινά κομμάτια για τις οθόνες πελατών: κουμπιά, πεδία, εικονίδια.
export const btn = 'inline-flex items-center justify-center gap-2 min-h-[2.25rem] max-lg:min-h-[3.15rem] rounded-md px-3 text-body-sm font-semibold cursor-pointer whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500 disabled:opacity-50';
export const btnPrimary = `${btn} bg-dg-red-500 text-white hover:bg-dg-red-600`;
export const btnQuiet = `${btn} border border-neutral-20 bg-neutral-0 text-neutral-90 hover:bg-neutral-6`;
export const btnDanger = `${btn} text-danger-500 hover:bg-danger-50`;
export const field = 'w-full min-h-[44px] rounded-md border border-neutral-30 bg-neutral-0 px-3 py-2 text-body text-neutral-90 focus:outline focus:outline-2 focus:outline-sisyphus-500';
export const card = 'bg-neutral-0 border border-neutral-20 rounded-xl shadow-fluent-2 p-4 sm:p-5';

/** Χρώμα κουκκίδας κατάστασης. Δίπλα της υπάρχει πάντα και λέξη. */
export const DOT = { ok: 'bg-success-500', warn: 'bg-warning-500', bad: 'bg-danger-500', off: 'bg-neutral-30' } as const;

const PATHS: Record<string, string> = {
  building: 'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18ZM6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  folder: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z',
  plus: 'M5 12h14M12 5v14',
  alert: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01',
  check: 'M20 6 9 17l-5-5',
  memory: 'M12 2a10 4 0 1 0 0 8 10 4 0 0 0 0-8ZM2 6v6c0 2.2 4.5 4 10 4s10-1.8 10-4V6M2 12v6c0 2.2 4.5 4 10 4s10-1.8 10-4v-6',
  edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
  clip: 'm16 6-8.4 8.6a2 2 0 0 0 2.8 2.8l8.4-8.6a4 4 0 1 0-5.6-5.6l-8.4 8.5a6 6 0 1 0 8.5 8.5l8.4-8.5',
  refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  case: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
  plug: 'M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z',
  copy: 'M8 8h12v12H8ZM4 16V4h12',
  box: 'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16ZM3.3 7 12 12l8.7-5M12 22V12',
};
export function Icon({ name, size = 16 }: { name: keyof typeof PATHS | string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={PATHS[name] ?? ''} /></svg>;
}
export const Chip = ({ tone = 'bg-neutral-10 text-neutral-70', icon, children }: { tone?: string; icon?: string; children: React.ReactNode }) =>
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-semibold whitespace-nowrap ${tone}`}>{icon && <Icon name={icon} size={12} />}{children}</span>;
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) =>
  <label className="grid gap-1"><span className="text-body-sm font-semibold text-neutral-90">{label}</span>{children}{hint && <span className="text-caption text-neutral-60">{hint}</span>}</label>;
