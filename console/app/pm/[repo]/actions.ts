'use server';
import { redirect } from 'next/navigation';
import { getProject } from '@/lib/pm';
import { syncQa } from '@/lib/pms-qa.mjs';
import { appendAudit } from '@/lib/audit';

/** Διαβάζει (μόνο ανάγνωση) τις ερωτήσεις και απαντήσεις του έργου στο PMS. Οι απαντημένες γίνονται προτάσεις προς έγκριση, όχι γνώση. */
export async function syncQaAction(fd: FormData) {
  const repo = String(fd.get('repo') || ''), to = (k: string, m: string) => `/pm/${encodeURIComponent(repo)}?${k}=${encodeURIComponent(m)}`;
  let url: string;
  try {
    const p = await getProject(repo);
    if (!p?.pmsId) throw new Error('Το έργο δεν είναι συνδεδεμένο με το PMS.');
    const r = await syncQa(p), answered = r.items.length - r.open;
    appendAudit({ agent: 'console-operator', action: 'memory.pms-qa.sync', scope: `customer:${repo}`, refs: [`dgproject:${p.pmsId}`], note: `ερωτήσεις ${r.items.length}, απαντημένες ${answered}, νέες προτάσεις ${r.proposed}, κόπηκαν ${r.skipped.length}`, approval: 'operator click' });
    url = to('qa', !r.items.length ? 'Το έργο δεν έχει ερωτήσεις στο PMS.'
      : `Βρέθηκαν ${r.items.length} ${r.items.length === 1 ? 'ερώτηση' : 'ερωτήσεις'}: ${answered} με απάντηση, ${r.open} ανοιχτές. ${r.proposed ? `${r.proposed === 1 ? 'Μία νέα απόφαση περιμένει' : `${r.proposed} νέες αποφάσεις περιμένουν`} την έγκρισή σου.` : answered ? 'Όλες οι απαντημένες είχαν ήδη προταθεί.' : 'Καμία δεν έχει απαντηθεί ακόμη, άρα δεν υπάρχει κάτι να θυμόμαστε.'}${r.skipped.length ? ` ${r.skipped.length} δεν μπήκαν (${r.skipped[0]}).` : ''}`);
  } catch (e) { url = to('qaerr', e instanceof Error ? e.message : String(e)); }
  redirect(url);
}
