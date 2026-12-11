// Το πλαίσιο κάθε οθόνης: πλαϊνό μενού σε υπολογιστή, πάνω μπάρα και κάτω μενού σε κινητό και tablet.
import Link from 'next/link';
import { pendingCount } from '@/lib/lessons.mjs';
import { btnPrimary, btnQuiet, Icon } from './ui';
import NavLink from './NavLink';

const NAV = [
  { href: '/', label: 'Σήμερα', icon: 'sun' },
  { href: '/customers', label: 'Πελάτες', icon: 'users', also: ['/transcripts'] },
  { href: '/projects', label: 'Έργα', icon: 'case', also: ['/pm', '/project', '/folders', '/new', '/new-project'] },
  { href: '/learn', label: 'Μνήμη', icon: 'memory' },
  { href: '/capabilities', label: 'Εργαλεία', icon: 'plug', also: ['/compare'] },
];
const Brand = () => <Link href="/" className="flex items-center gap-2 font-semibold text-body"><span className="grid place-items-center w-7 h-7 rounded-md bg-dg-red-500 text-white text-caption font-bold">DG</span>Office</Link>;

export default async function Shell({ children }: { children: React.ReactNode }) {
  const lessons = await pendingCount().catch(() => 0); // το μενού δεν πέφτει αν η βάση της μνήμης είναι κλειστή
  const badge = (href: string) => href === '/learn' && lessons > 0 ? lessons : 0;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="lg:hidden flex items-center justify-between gap-3 h-14 px-4 bg-neutral-0 border-b border-neutral-16">
        <Brand /><Link href="/projects" className={btnPrimary}><Icon name="plus" />Νέα δουλειά</Link>
      </header>
      <nav aria-label="Κύριο μενού" className="hidden lg:flex flex-col gap-0.5 sticky top-0 h-dvh p-3 bg-neutral-2 border-r border-neutral-16">
        <div className="px-2 pt-1 pb-4"><Brand /></div>
        {NAV.map((n) => (
          <NavLink key={n.href} href={n.href} also={n.also} on="!bg-neutral-10 !text-neutral-90 font-semibold shadow-[inset_0.1875rem_0_0_#0078D4]"
            className="flex items-center gap-2.5 h-9 px-2.5 rounded-md text-neutral-70 hover:bg-neutral-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500">
            <Icon name={n.icon} />{n.label}{badge(n.href) > 0 && <span className="ml-auto text-caption font-semibold text-warning-700 tabular-nums" aria-label={`${badge(n.href)} περιμένουν έγκριση`}>{badge(n.href)}</span>}
          </NavLink>
        ))}
        <Link href="/projects" className={`${btnQuiet} mt-4`}><Icon name="plus" />Νέα δουλειά</Link>
      </nav>
      <div className="min-w-0 max-lg:pb-16">{children}</div>
      <nav aria-label="Κύριο μενού" className="lg:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 h-14 bg-neutral-0 border-t border-neutral-16">
        {NAV.map((n) => (
          <NavLink key={n.href} href={n.href} also={n.also} on="!text-neutral-90 font-semibold [&>svg]:text-sisyphus-500"
            className="relative grid place-items-center content-center gap-0.5 text-caption text-neutral-60">
            <Icon name={n.icon} size={18} />{n.label}{badge(n.href) > 0 && <span className="absolute top-1 left-[calc(50%+0.5rem)] min-w-4 px-1 rounded-full bg-warning-50 text-warning-700 text-caption font-semibold text-center">{badge(n.href)}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
