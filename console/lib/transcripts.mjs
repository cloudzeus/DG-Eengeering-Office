// Συνομιλίες (MacWhisper) → ποιον πελάτη, ποιο έργο και ποια άτομα αφορούν.
// Καθαρές συναρτήσεις: η αντιστοίχιση γίνεται με ΑΠΟΔΕΙΞΕΙΣ (όνομα ομιλητή = άτομο του πελάτη,
// όνομα/ΑΦΜ/email/έργο μέσα στο κείμενο) — ποτέ με μαντεψιά. Ό,τι δεν αποδεικνύεται πάει στην ουρά.
// Το AI χρησιμοποιείται μόνο για τη σύνοψη, όχι για το δέσιμο με πελάτη.
import { norm, confirmed, resolveCustomer } from './customers.mjs';

/** Η επιλογή «νέο έργο» στα dropdown του console. */
export const NEW = '__new__';

/** «Speaker 1», «Ομιλητής 2», κενό: ετικέτα του whisper, όχι άνθρωπος. */
export const isStubSpeaker = (n) => !String(n ?? '').trim() || /^(speaker|ομιλητ)/i.test(String(n).trim());

/** Ταιριάζει δύο ονόματα ανθρώπων: ίδια λέξη-λέξη (χωρίς τόνους/σειρά), ή επώνυμο + αρχικό μικρού ονόματος. */
export function samePerson(a, b) {
  const wa = norm(a).split(/[^a-zα-ω0-9]+/).filter(Boolean), wb = norm(b).split(/[^a-zα-ω0-9]+/).filter(Boolean);
  if (!wa.length || !wb.length) return false;
  const [sa, sb] = [[...wa].sort().join(' '), [...wb].sort().join(' ')];
  if (sa === sb) return true;
  const last = (w) => w[w.length - 1], first = (w) => w[0];
  return wa.length >= 2 && wb.length >= 2 && last(wa) === last(wb) && first(wa)[0] === first(wb)[0];
}

/**
 * Ποιοι ομιλητές είναι γνωστά άτομα πελατών.
 * `aliases`: χειροκίνητες αντιστοιχίσεις από την οθόνη — { "<όνομα ομιλητή>": { customerId, contactId } }.
 * Επιστρέφει μία εγγραφή ανά ομιλητή που αναγνωρίστηκε, και τους υπόλοιπους σε `unknown`.
 */
export function matchPeople(speakers, customers, aliases = {}) {
  const list = confirmed(customers), found = [], unknown = [];
  for (const sp of speakers ?? []) {
    const name = String(sp ?? '').trim();
    if (isStubSpeaker(name)) continue;
    const a = aliases[norm(name)];
    if (a) {
      const c = list.find((x) => x.id === a.customerId);
      const p = c?.contacts?.find((x) => x.id === a.contactId);
      if (c) { found.push({ speaker: name, customerId: c.id, contactId: p?.id ?? null, person: p?.name ?? name, by: 'alias' }); continue; }
    }
    const hits = [];
    for (const c of list) for (const p of c.contacts ?? []) if (samePerson(name, p.name)) hits.push({ speaker: name, customerId: c.id, contactId: p.id, person: p.name, by: 'contact' });
    if (hits.length === 1) found.push(hits[0]); else unknown.push(name); // δύο πελάτες με ίδιο όνομα: δεν μαντεύουμε
  }
  return { people: found, unknown };
}

const toks = (s) => norm(s).split(/[^a-zα-ω0-9]+/).filter(Boolean);
/** Εμφανίζεται η ακολουθία λέξεων `needle` μέσα στο `hay`; (ολόκληρες λέξεις, ώστε το «PIM» να μην πιάνει το «pimp») */
const hasWords = (hay, needle) => needle.length > 0 && needle.join('').length >= 3 && hay.some((_, i) => needle.every((w, j) => hay[i + j] === w));

/** Ποιο έργο του πελάτη αναφέρεται στο κείμενο: μόνο αν ταιριάζει ακριβώς ένα (όνομα έργου ή repo). */
export function pickProject(text, customer) {
  const t = toks(text);
  const hits = (customer?.projects ?? []).filter((p) => hasWords(t, toks(p.name)) || (p.repos ?? []).some((r) => hasWords(t, toks(r))));
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Πού ανήκει μια συνομιλία. `matched: true` μόνο με απόδειξη και χωρίς αντίφαση — τότε γράφεται μόνη της.
 * Αλλιώς πάει στην ουρά με ό,τι βρήκαμε ως υπόδειξη.
 */
export function pickTarget({ title = '', text = '', speakers = [], customers = [], aliases = {} }) {
  const { people, unknown } = matchPeople(speakers, customers, aliases);
  const byText = resolveCustomer(`${title}\n${text}`, customers);
  const byPeople = [...new Set(people.map((p) => p.customerId))];
  let customerId = null, by = null;
  if (byPeople.length === 1 && (!byText || byText.id === byPeople[0])) { customerId = byPeople[0]; by = byText ? 'όνομα + ομιλητής' : 'ομιλητής'; }
  else if (!byPeople.length && byText) { customerId = byText.id; by = 'όνομα στο κείμενο'; }
  // δύο πελάτες στους ομιλητές, ή ομιλητής ≠ όνομα στο κείμενο: αντίφαση, αποφασίζει ο ιδιοκτήτης
  const customer = customerId ? confirmed(customers).find((c) => c.id === customerId) ?? null : null;
  const project = customer ? pickProject(`${title}\n${text}`, customer) : null;
  return {
    matched: !!customer, by, customerId: customer?.id ?? null, projectId: project?.id ?? null,
    people: customer ? people.filter((p) => p.customerId === customer.id) : people,
    unknownSpeakers: unknown,
    candidates: [...new Set([...byPeople, byText?.id].filter(Boolean))],
  };
}

const pad = (n) => String(n).padStart(2, '0');
export const dayOf = (iso) => { const d = new Date(iso); return isNaN(+d) ? String(iso).slice(0, 10) : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const mmss = (secs) => { const s = Math.round(Number(secs) || 0); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

/** Το αρχείο μνήμης μιας συνομιλίας: σύνοψη και αποφάσεις πρώτα (αυτά μπαίνουν στο RAG), μετά η απομαγνητοφώνηση. */
export function renderRecord({ id, customerId, customerShort, project, day, title, source, duration, people = [], speakers = [], summary = '', decisions = [], actions = [], topics = [], text = '', validation = 'assumption', by = null }) {
  const who = people.length ? people.map((p) => p.person).join(', ') : speakers.filter((s) => !isStubSpeaker(s)).join(', ');
  const head = `Συνομιλία της ${day}${project ? `, έργο «${project.name}»` : ''}${source ? ` · ${source}` : ''}${duration ? ` · ${mmss(duration)}` : ''}${who ? `. Συμμετέχουν: ${who}` : ''}.`;
  const line = (x) => (typeof x === 'string' ? x : `${x.title}${x.who ? ` — ${x.who}` : ''}${x.why ? ` (${x.why})` : ''}`);
  const list = (h, xs) => (xs?.length ? `\n\n## ${h}\n${xs.map((x) => `- ${line(x)}`).join('\n')}` : '');
  const body = `${head}\n\n${summary.trim() || '(χωρίς σύνοψη)'}${list('Αποφάσεις', decisions)}${list('Ενέργειες', actions)}${list('Θέματα', topics)}`;
  const meta = {
    id: `customer-${customerId}-sinomilia-${id.slice(0, 8)}`,
    title: `${customerShort} · συνομιλία · ${title}`,
    category: 'customer-conversation',
    scope_customer: customerId,
    ...(project ? { project: project.id } : {}),
    source_ref: `macwhisper:${id}`,
    created: day,
    ...(people.length ? { people: people.map((p) => `${p.person}${p.contactId ? ` (${p.contactId})` : ''}`).join(' · ') } : {}),
    ...(by ? { matched_by: by } : {}),
    validation,
    sensitivity: 'customer',
  };
  const md = `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body}\n\n## Απομαγνητοφώνηση\n${text.trim()}\n`;
  return { md, body, title: meta.title, file: `${day}-sinomilia-${id.slice(0, 8)}.md` };
}

/**
 * Οι εργασίες που προτείνει μια συνομιλία, έτοιμες να μπουν στο DGproject αφού τις εγκρίνει ο ιδιοκτήτης.
 * Πηγή είναι ΜΟΝΟ όσα ειπώθηκαν ότι πρέπει να γίνουν (summary.actions) — τίποτα δεν εφευρίσκεται εδώ.
 */
export function proposalsFrom({ session, summary, customer, project = null, day }) {
  return (summary.actions ?? []).map((a, i) => {
    const t = typeof a === 'string' ? { title: a, who: '', why: '' } : a;
    return {
      id: `${session.id}:${i}`, sessionId: session.id, day, conversation: summary.title,
      customerId: customer.id, customerProjectId: project?.id ?? null, pmsProjectId: project?.pmsProjectId ?? null,
      title: String(t.title).slice(0, 200), who: t.who ?? '', why: t.why ?? '', status: 'proposed', taskId: null,
    };
  });
}
