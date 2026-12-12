import Link from 'next/link';
import { listCustomers, memoryCounts, pmsProjects, repoNames } from '@/lib/customers-view';
import { pendingOf } from '@/lib/customers.mjs';
import CustomerWizard from '@/app/components/CustomerWizard';
import { card, Chip, Icon } from '@/app/components/ui';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  let list: Awaited<ReturnType<typeof listCustomers>> = [], mem: Record<string, number> = {}, dbError = '';
  try { [list, mem] = await Promise.all([listCustomers(), memoryCounts()]); } catch (e) { dbError = e instanceof Error ? e.message : String(e); }
  const taken = list.flatMap((c) => c.projects.flatMap((p) => p.repos));
  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-6 py-3 border-b border-neutral-20 bg-neutral-0/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="inline-flex items-center min-h-[44px] text-body-sm text-sisyphus-600 hover:underline">← Σήμερα</Link>
        <span className="font-semibold">Πελάτες</span>
        <div className="w-full sm:w-auto sm:ml-auto"><CustomerWizard repos={repoNames()} taken={taken} pms={pmsProjects()} /></div>
      </header>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-[minmax(0,1fr)] gap-4">
        <p className="text-body-sm text-neutral-70 max-w-[72ch]">Κάθε πελάτης έχει εταιρίες, κάθε εταιρία έργα, και κάθε έργο τον κώδικα, τις προδιαγραφές και τη γνώση του. Ό,τι βάζεις εδώ το χρησιμοποιώ για να καταλαβαίνω από πού ήρθε μια πληροφορία και σε ποιον ανήκει.</p>
        {dbError ? <p role="alert" className="rounded-lg bg-danger-50 text-danger-500 p-4 text-body-sm">Η βάση της μνήμης δεν απαντά. Ξεκίνα την τοπική Postgres και φόρτωσε ξανά. ({dbError.slice(0, 160)})</p>
          : !list.length ? <div className={`${card} text-center py-10`}><h2 className="text-subtitle font-semibold">Βάλε τον πρώτο σου πελάτη</h2><p className="text-body-sm text-neutral-60 mt-1">Ο οδηγός «Νέος πελάτης» σε πάει βήμα βήμα: εταιρίες, έργα, άτομα και φόρτωμα της μνήμης.</p></div>
          : <ul className="grid gap-3 md:grid-cols-2">{list.map((c) => { const todo = pendingOf(c).length; return (
            <li key={c.id}><Link href={`/customers/${c.id}`} className={`${card} block hover:border-sisyphus-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sisyphus-500`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid place-items-center w-10 h-10 rounded-full bg-sisyphus-50 text-sisyphus-700 font-semibold">{c.short.slice(0, 2).toUpperCase()}</span>
                <h2 className="text-subtitle font-semibold flex-1 min-w-[8rem]">{c.name}</h2>
                {c.keyAccount && <Chip tone="bg-success-50 text-success-500" icon="star">Βασικός</Chip>}
              </div>
              <p className="text-body-sm text-neutral-60 mt-2">{c.companies.length} {c.companies.length === 1 ? 'εταιρία' : 'εταιρίες'} · {c.projects.length} έργα · {c.contacts.length} άτομα</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Chip icon="memory">{mem[c.id] ?? 0} γνώσεις</Chip>
                {todo ? <Chip tone="bg-warning-50 text-warning-500" icon="alert">{todo} περιμένουν εσένα</Chip> : <Chip tone="bg-success-50 text-success-500" icon="check">Όλα δεμένα</Chip>}
              </div>
            </Link></li>); })}</ul>}
      </div>
    </main>
  );
}
