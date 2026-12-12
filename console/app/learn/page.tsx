import Link from 'next/link';
import { decided, lessonCounts, pending, type Lesson } from '@/lib/lessons.mjs';
import type { RecallRow } from '@/lib/rag';
import { choices, VALIDATION } from '@/lib/lessons-core.mjs';
import { count, learningStats, recentRecalls, usefulnessTable } from '@/lib/rag.mjs';
import { decideAction, undoAction, verdictAction } from './actions';

export const dynamic = 'force-dynamic';

const KIND: Record<string, string> = { lesson: 'Νέο μάθημα', merge: 'Συμμάζεμα', retire: 'Συμμάζεμα' };
const VTONE: Record<string, string> = { tested: 'bg-success-50 text-success-500', source: 'bg-info-50 text-sisyphus-700', assumption: 'bg-warning-50 text-warning-500' };
const VHELP: Record<string, string> = { tested: 'Έτρεξε και φάνηκε να ισχύει.', source: 'Το λέει κώδικας ή επίσημο έγγραφο· δεν το δοκιμάσαμε οι ίδιοι.', assumption: 'Συμπέρασμα του βοηθού χωρίς απόδειξη.' };
const STATUS: Record<string, string> = { confirmed: 'Έγινε γνώση του γραφείου', assumption: 'Κρατήθηκε ως υπόθεση', rejected: 'Απορρίφθηκε', both: 'Κρατήθηκαν και τα δύο', 'kept-old': 'Έμεινε το παλιό' };
const PURPOSE: Record<string, string> = { search: 'δική σου αναζήτηση', project: 'ανάλυση νέου έργου', task: 'σχέδιο εργασίας', reuse: 'αναζήτηση έτοιμου κομματιού', direct: 'βοηθός διάβασε το αρχείο απευθείας' };
const day = (d: Date) => new Date(d).toLocaleDateString('el-GR', { day: 'numeric', month: 'short' });
const when = (d: Date) => new Date(d).toLocaleString('el-GR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const scopeText = (s: string | null) => !s ? ['Κοινή γνώση', 'Θα το βλέπουν οι βοηθοί σε όλα τα έργα.']
  : s.startsWith('customer:') ? [`Μόνο πελάτης ${s.slice(9)}`, 'Μένει στη μνήμη αυτού του πελάτη. Δεν εμφανίζεται σε κανένα άλλο έργο ή πελάτη και δεν μπαίνει στο git.']
  : [`Μόνο έργο ${s.slice(8)}`, 'Θα το βλέπουν οι βοηθοί μόνο όταν δουλεύουν σε αυτό το έργο.'];

const Tag = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold ${tone}`}>{children}</span>;
const Part = ({ label, children }: { label: string; children: React.ReactNode }) => <div><div className="text-caption font-semibold text-neutral-60 mb-1">{label}</div><div className="text-body-sm text-neutral-90 max-w-[72ch]">{children}</div></div>;
const btn = 'inline-flex items-center justify-center min-h-[44px] rounded-md px-4 text-body-sm font-semibold';

function Proposal({ l, err }: { l: Lesson; err?: string }) {
  const conflict = l.kind === 'lesson' && !!l.supersedesRef, opts = choices(l), sim = l.similar ?? [], [scopeName, scopeHelp] = scopeText(l.scope);
  const old = sim.find((s) => s.sourceRef === l.supersedesRef && s.title === l.supersedesTitle), rest = sim.filter((s) => s !== old);
  return (
    <article id={`l-${l.id}`} className="bg-neutral-0 border border-neutral-20 rounded-xl shadow-fluent-2 p-4 sm:p-6 scroll-mt-20">
      <div className="flex flex-wrap gap-2 mb-3">
        <Tag tone={conflict ? 'bg-danger-50 text-danger-500' : 'bg-info-50 text-sisyphus-700'}>{conflict ? 'Αντίφαση με κάτι που θυμόμαστε' : KIND[l.kind]}</Tag>
        <Tag tone="bg-neutral-10 text-neutral-70">{scopeName}</Tag>
        {l.kind === 'lesson' && <Tag tone={VTONE[l.validation]}>{VALIDATION[l.validation]}</Tag>}
      </div>
      <h2 className="text-subtitle font-semibold text-neutral-90 mb-4 max-w-[60ch]">{l.question}</h2>

      <div className="grid gap-4">
        {conflict && old ? (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-neutral-20 bg-neutral-4 p-3"><div className="text-caption font-semibold text-neutral-60 mb-1">Θυμόμαστε σήμερα · {old.title}{old.helped ? ` · βοήθησε ${old.helped} φορές` : ''}</div><p className="text-body-sm whitespace-pre-line break-words">{old.body}{old.body.length >= 600 ? "…" : ""}</p></div>
            <div className="rounded-lg border border-sisyphus-500 bg-sisyphus-50 p-3"><div className="text-caption font-semibold text-sisyphus-700 mb-1">Το νέο</div><p className="text-body-sm">{l.statement}</p></div>
          </div>
        ) : <Part label={l.kind === 'lesson' ? 'Τι ακριβώς θα θυμόμαστε' : 'Τι θα γίνει'}>{l.statement}</Part>}
        <Part label="Γιατί μετράει">{l.why}</Part>
        <Part label="Από πού το ξέρουμε">{l.evidence}<span className="block text-caption text-neutral-60 mt-1">{l.kind === 'lesson' && `${VALIDATION[l.validation]}: ${VHELP[l.validation]} `}Από τη δουλειά «{l.sourceTask}», {day(l.createdAt)}.</span></Part>
        {l.kind === 'lesson' ? (
          <Part label="Τι θυμόμαστε ήδη σχετικό">
            {rest.length ? <ul className="grid gap-2">{rest.map((s) => (
              <li key={s.sourceRef + s.title}><details className="rounded-lg border border-neutral-20 bg-neutral-4"><summary className="cursor-pointer px-3 py-[14px] text-body-sm"><b>{s.title}</b> <span className="text-neutral-60">· μοιάζει {Math.round((s.score ?? 0) * 100)}%{(s.helped || s.notHelped) ? ` · βοήθησε ${s.helped} από ${(s.helped ?? 0) + (s.notHelped ?? 0)}` : ''}</span></summary><p className="px-3 pb-3 text-body-sm whitespace-pre-line">{s.body}</p></details></li>))}</ul>
              : 'Τίποτα παρόμοιο. Θα είναι καινούρια γνώση.'}
            {rest.length > 0 && <span className="block text-caption text-neutral-60 mt-1">Άνοιξέ τα: αν λένε ήδη το ίδιο, το μάθημα περισσεύει· αν λένε το αντίθετο, πες το στη σημείωση.</span>}
          </Part>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{sim.map((s) => <div key={s.sourceRef + s.title} className="rounded-lg border border-neutral-20 bg-neutral-4 p-3"><div className="text-caption font-semibold text-neutral-60 mb-1">{s.role} · {s.title}</div><p className="text-body-sm whitespace-pre-line">{s.body}</p></div>)}</div>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg bg-success-50 p-3"><div className="text-caption font-semibold text-success-500 mb-1">Αν πεις ναι</div><p className="text-body-sm">{l.ifYes}</p></div>
          <div className="rounded-lg bg-neutral-6 p-3"><div className="text-caption font-semibold text-neutral-70 mb-1">Αν πεις όχι</div><p className="text-body-sm">{l.ifNo}</p></div>
        </div>
        <Part label="Ποιος θα το βλέπει">{scopeHelp}</Part>
      </div>

      <form action={decideAction} className="mt-5 pt-5 border-t border-neutral-20">
        <input type="hidden" name="id" value={l.id} />
        <fieldset className="grid gap-2">
          <legend className="text-body-sm font-semibold mb-2">Η απάντησή σου</legend>
          {opts.map((c) => (
            <label key={c.value} className="flex gap-3 items-start rounded-lg border border-neutral-20 p-3 min-h-[44px] cursor-pointer has-[:checked]:border-sisyphus-500 has-[:checked]:bg-sisyphus-50">
              <input type="radio" name="status" value={c.value} required className="mt-1 h-4 w-4 shrink-0 accent-[#0078D4]" />
              <span><span className="text-body-sm font-semibold">{c.label}</span>{c.primary && l.kind === 'lesson' && !conflict && <span className="ml-2 text-caption text-sisyphus-700">προτείνεται</span>}<span className="block text-caption text-neutral-60">{c.means}</span></span>
            </label>
          ))}
        </fieldset>
        <label className="block mt-3"><span className="text-body-sm font-semibold">Σημείωση <span className="font-normal text-neutral-60">(προαιρετική· γράφεται μαζί με το μάθημα)</span></span>
          <textarea name="note" rows={2} className="mt-1 w-full rounded-md border border-neutral-30 px-3 py-2 text-body" placeholder="π.χ. ισχύει μόνο για τιμολόγια χονδρικής" /></label>
        {err && <p role="alert" className="mt-2 text-body-sm font-semibold text-danger-500">{err}</p>}
        <button className={`${btn} mt-3 bg-sisyphus-500 text-white hover:bg-sisyphus-600`}>Καταχώρισε την απάντηση</button>
      </form>
    </article>
  );
}

export default async function LearnPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams, tab = sp.tab === 'how' || sp.tab === 'log' ? sp.tab : 'ask';
  let queue: Lesson[] = [], dbError = '';
  try { queue = await pending(); } catch (e) { dbError = e instanceof Error ? e.message : String(e); }
  const tabs = [['ask', 'Έγκριση'], ['how', 'Πόσο βοηθά'], ['log', 'Ανακλήσεις']] as const;

  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 sm:px-6 py-3 border-b border-neutral-20 bg-neutral-0/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="inline-flex items-center min-h-[44px] text-body-sm text-sisyphus-600 hover:underline">← Σήμερα</Link>
        <span className="font-semibold">Τι έμαθε το γραφείο</span>
        <nav className="flex gap-1 w-full sm:w-auto sm:ml-auto" aria-label="Ενότητες">
          {tabs.map(([k, label]) => (
            <Link key={k} href={k === 'ask' ? '/learn' : `/learn?tab=${k}`} aria-current={tab === k ? 'page' : undefined}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-md text-body-sm font-semibold ${tab === k ? 'bg-sisyphus-50 text-sisyphus-700' : 'text-neutral-70 hover:bg-neutral-10'}`}>
              {label}{k === 'ask' && queue.length > 0 && <span className="rounded-full bg-warning-50 text-warning-500 px-2 text-caption">{queue.length}</span>}
            </Link>))}
        </nav>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        {dbError ? <p role="alert" className="rounded-lg bg-danger-50 text-danger-500 p-4 text-body-sm">Η βάση της μνήμης δεν απαντά, οπότε δεν φαίνονται οι προτάσεις. Ξεκίνα την τοπική Postgres και φόρτωσε ξανά. ({dbError.slice(0, 160)})</p>
          : tab === 'ask' ? <Ask queue={queue} sp={sp} /> : tab === 'how' ? <How /> : <Log />}
      </div>
    </main>
  );
}

async function Ask({ queue, sp }: { queue: Lesson[]; sp: Record<string, string | undefined> }) {
  const past = await decided(8);
  return (
    <>
      <p className="text-body text-neutral-70 mb-5 max-w-[72ch]">Μετά από κάθε δουλειά οι βοηθοί προτείνουν τι αξίζει να θυμόμαστε. Τίποτα δεν γίνεται γνώση του γραφείου αν δεν το εγκρίνεις εσύ. Κάθε πρόταση λέει τι θα θυμόμαστε, από πού το ξέρουμε και τι αλλάζει με κάθε απάντηση.</p>
      {sp.done && <p role="status" className="mb-4 rounded-lg bg-success-50 text-success-500 p-3 text-body-sm font-semibold">Η απάντηση καταχωρίστηκε. Τη βλέπεις πιο κάτω, στις «Πρόσφατες αποφάσεις», και μπορείς να την αναιρέσεις.</p>}
      {queue.length === 0 ? <div className="rounded-xl border border-neutral-20 bg-neutral-0 p-6 text-body-sm"><b>Δεν περιμένει τίποτα την έγκρισή σου.</b><p className="text-neutral-60 mt-1">Οι προτάσεις εμφανίζονται εδώ όταν ένας βοηθός τελειώσει μια δουλειά, ή όταν τρέξει το εβδομαδιαίο συμμάζεμα.</p></div>
        : <div className="grid gap-5">{queue.map((l) => <Proposal key={l.id} l={l} err={sp.err === l.id ? sp.msg : undefined} />)}</div>}
      {past.length > 0 && (
        <section className="mt-8"><h2 className="text-body font-semibold mb-2">Πρόσφατες αποφάσεις</h2>
          <ul className="rounded-xl border border-neutral-20 bg-neutral-0 divide-y divide-neutral-20">{past.map((l) => (
            <li key={l.id} id={`l-${l.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 sm:px-4">
              <div className="min-w-0 flex-1 basis-64"><div className="text-body-sm font-semibold">{l.title}</div><div className="text-caption text-neutral-60">{STATUS[l.status] ?? l.status}{l.decidedAt ? ` · ${day(l.decidedAt)}` : ''}{l.note ? ` · «${l.note}»` : ''}</div></div>
              <form action={undoAction}><input type="hidden" name="id" value={l.id} /><button className={`${btn} border border-neutral-30 bg-neutral-0 hover:bg-neutral-10`}>Αναίρεση</button></form>
            </li>))}</ul>
        </section>)}
    </>
  );
}

async function How() {
  const [weeks, top, chunks, lessons, recalls] = (await Promise.all([learningStats(8), usefulnessTable(8), count(), lessonCounts(), recentRecalls(200)])) as [{ week: string; recalls: number; judged: number; helped: number }[], { sourceRef: string; title: string; helped: number; judged: number }[], number, { status: string; _count: number }[], RecallRow[]];
  const cur = weeks.at(-1), first = weeks.find((w) => w.judged > 0), unjudged = recalls.filter((r) => !r.outcome && r.hits.every((h) => !h.verdict)).length;
  const n = (s: string) => lessons.find((x) => x.status === s)?._count ?? 0, anyJudged = weeks.some((w) => w.judged > 0);
  const Tile = ({ label, value, children }: { label: string; value: string; children: React.ReactNode }) => <div className="rounded-xl border border-neutral-20 bg-neutral-0 p-4"><div className="text-caption font-semibold text-neutral-60">{label}</div><div className="text-title-3 font-semibold tabular-nums my-1">{value}</div><p className="text-caption text-neutral-70">{children}</p></div>;
  return (
    <>
      <p className="text-body text-neutral-70 mb-5 max-w-[72ch]">Κάθε φορά που ένας βοηθός ψάχνει στη μνήμη, γράφουμε τι βρήκε. Όταν κριθεί αν βοήθησε, η κατάταξη προσαρμόζεται μόνη της: ό,τι βοηθά ανεβαίνει, ό,τι δεν βοηθά πέφτει.</p>
      <div className="grid gap-3 sm:grid-cols-3 mb-5">
        <Tile label="Αυτή την εβδομάδα" value={cur?.judged ? `${pct(cur.helped, cur.judged)}% βοήθησε` : 'Καμία κρίση'}>{cur?.judged ? `Στις ${cur.helped} από τις ${cur.judged} ανακλήσεις που κρίθηκαν η μνήμη έφερε κάτι χρήσιμο.${first && first !== cur ? ` Την εβδομάδα ${day(new Date(first.week))} ήταν ${pct(first.helped, first.judged)}%.` : ''}${cur.judged < 10 ? ' Λίγες κρίσεις ακόμη: το ποσοστό λέει λίγα.' : ''}` : 'Δεν έχει κριθεί καμία ανάκληση αυτή την εβδομάδα, οπότε δεν ξέρουμε αν η μνήμη βοηθά.'}</Tile>
        <Tile label="Χωρίς κρίση" value={unjudged === 1 ? '1 ανάκληση' : `${unjudged} ανακλήσεις`}>{unjudged ? <>Δεν ξέρουμε αν βοήθησαν. <Link href="/learn?tab=log" className="text-sisyphus-600 underline">Κρίνε τες</Link>: όσο περισσότερες κρίνεις, τόσο πιο γρήγορα μαθαίνει.</> : 'Όλες οι πρόσφατες ανακλήσεις έχουν κριθεί.'}</Tile>
        <Tile label="Γνώση του γραφείου" value={`${chunks} εγγραφές`}>{n('confirmed')} μαθήματα εγκεκριμένα από σένα, {n('assumption')} κρατημένα ως υποθέσεις, {n('proposed')} περιμένουν έγκριση.</Tile>
      </div>
      <div className="grid gap-3 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-xl border border-neutral-20 bg-neutral-0 p-4"><h2 className="text-body font-semibold">Ποσοστό ανακλήσεων που βοήθησαν, ανά εβδομάδα</h2>
          {anyJudged ? <>
            <p className="text-caption text-neutral-60 mb-3">Πιο ανοιχτή μπάρα: λιγότερες από 10 κρίσεις εκείνη την εβδομάδα, άρα το ποσοστό λέει λίγα. Πέρνα πάνω από μια μπάρα για τους αριθμούς.</p>
            <div className="relative flex items-end gap-1.5 h-36 border-b border-neutral-20">
              <div className="absolute inset-x-0 bottom-1/2 border-t border-dashed border-neutral-20 text-right text-caption text-neutral-60 pointer-events-none">50%</div>
              {weeks.map((w, i) => { const p = pct(w.helped, w.judged), t = w.judged ? `Εβδομάδα ${day(new Date(w.week))}: ${p}% (βοήθησαν ${w.helped} από ${w.judged})` : `Εβδομάδα ${day(new Date(w.week))}: καμία κρίση`; return (
                <div key={w.week} tabIndex={0} aria-label={t} className="group relative flex-1 h-full flex items-end outline-none">
                  <div className={`w-full rounded-t ${w.judged < 10 ? 'bg-sisyphus-400' : 'bg-sisyphus-700'} group-hover:bg-sisyphus-800 group-focus:bg-sisyphus-800`} style={{ height: `${w.judged ? Math.max(p, 2) : 0}%` }} />
                  <span className={`hidden group-hover:block group-focus:block absolute bottom-full mb-1 z-10 whitespace-nowrap rounded-md bg-neutral-90 text-white text-caption px-2 py-1 ${i < weeks.length / 2 ? 'left-0' : 'right-0'}`}>{t}</span>
                </div>); })}
            </div>
            <div className="flex justify-between text-caption text-neutral-60 mt-1"><span>{day(new Date(weeks[0].week))}</span><span>{day(new Date(weeks.at(-1)!.week))}</span></div>
          </> : <p className="text-body-sm text-neutral-60 mt-2">Το γράφημα θα εμφανιστεί μόλις κριθούν οι πρώτες ανακλήσεις. Η καταγραφή ξεκίνησε στις 11 Δεκ 2026.</p>}
        </section>
        <section className="rounded-xl border border-neutral-20 bg-neutral-0 p-4"><h2 className="text-body font-semibold">Τι βοηθά περισσότερο</h2>
          {top.length ? <><p className="text-caption text-neutral-60 mb-3">Πόσες φορές βοήθησε, από όσες φορές κρίθηκε.</p>
            <ul className="grid gap-3">{top.map((r) => <li key={r.sourceRef + r.title} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-body-sm"><span className="min-w-0 break-words">{r.title}</span><span className="tabular-nums text-neutral-60">{r.helped} από {r.judged}</span><div className="col-span-2 h-1.5 rounded bg-neutral-10 overflow-hidden"><div className="h-full bg-sisyphus-700" style={{ width: `${pct(r.helped, r.judged)}%` }} /></div></li>)}</ul>
            <p className="text-caption text-neutral-60 mt-3">Ό,τι κρίθηκε 5 φορές και δεν βοήθησε καμία, το συμμάζεμα θα προτείνει να αρχειοθετηθεί.</p></>
            : <p className="text-body-sm text-neutral-60 mt-2">Καμία εγγραφή δεν έχει κριθεί ακόμη.</p>}
        </section>
      </div>
    </>
  );
}

async function Log() {
  const rows = (await recentRecalls(30)) as RecallRow[];
  const V = ({ r, h, v, label }: { r: string; h?: { sourceRef: string; title: string }; v: string; label: string }) => (
    <form action={verdictAction}><input type="hidden" name="recallId" value={r} /><input type="hidden" name="verdict" value={v} />{h && <><input type="hidden" name="sourceRef" value={h.sourceRef} /><input type="hidden" name="title" value={h.title} /></>}
      <button className={`${btn} border border-neutral-30 bg-neutral-0 hover:bg-neutral-10`}>{label}</button></form>);
  const mark = (v: string | null) => v === 'helped' ? <Tag tone="bg-success-50 text-success-500">Βοήθησε</Tag> : v === 'not' ? <Tag tone="bg-neutral-10 text-neutral-70">Δεν βοήθησε</Tag> : null;
  return (
    <>
      <p className="text-body text-neutral-70 mb-5 max-w-[72ch]">Οι τελευταίες φορές που έγινε αναζήτηση στη μνήμη. Πες αν αυτό που βρέθηκε βοήθησε. Όταν εγκρίνεις την ανάλυση ενός έργου, όσα χρησιμοποιήθηκαν σημειώνονται μόνα τους.</p>
      {rows.length === 0 ? <div className="rounded-xl border border-neutral-20 bg-neutral-0 p-6 text-body-sm"><b>Δεν έχει καταγραφεί ακόμη καμία ανάκληση.</b><p className="text-neutral-60 mt-1">Θα εμφανιστούν εδώ μόλις ψάξεις στη μνήμη από την αρχική, ή αναλύσεις ένα νέο έργο.</p></div> : (
        <ul className="grid gap-3">{rows.map((r) => { const some = r.outcome ?? (r.hits.some((h) => h.verdict) ? 'part' : null); return (
          <li key={r.id} id={`r-${r.id}`} className="rounded-xl border border-neutral-20 bg-neutral-0 p-4 scroll-mt-20">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1 basis-64"><div className="text-body-sm font-semibold break-words">{r.query.length > 140 ? r.query.slice(0, 140) + '…' : r.query}</div><div className="text-caption text-neutral-60">{when(r.createdAt)} · {PURPOSE[r.purpose] ?? r.purpose}{r.scope ? ` · ${r.scope}` : ''}</div></div>
              {r.outcome ? <div className="flex items-center gap-2">{mark(r.outcome)}<V r={r.id} v="" label="Αναίρεση" /></div> : <div className="flex items-center gap-2"><span className="text-caption text-neutral-60">{some ? 'Κρίθηκε εν μέρει' : 'Βοήθησε;'}</span><V r={r.id} v="helped" label="Ναι, όλα" /><V r={r.id} v="not" label="Όχι, τίποτα" /></div>}
            </div>
            <details className="mt-2"><summary className="cursor-pointer py-[14px] text-body-sm text-sisyphus-600">Τι βρήκε ({r.hits.length}) · κρίνε τα ένα ένα</summary>
              <ul className="divide-y divide-neutral-20">{r.hits.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-2 py-2"><span className="min-w-0 flex-1 basis-56 text-body-sm break-words">{h.title} <span className="text-neutral-60">· μοιάζει {Math.round(h.score * 100)}%</span></span>
                  {mark(h.verdict)}<V r={r.id} h={h} v="helped" label="Χρήσιμο" /><V r={r.id} h={h} v="not" label="Άσχετο" /></li>))}</ul>
            </details>
          </li>); })}</ul>)}
    </>
  );
}
