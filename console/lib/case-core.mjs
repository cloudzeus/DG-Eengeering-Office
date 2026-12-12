import { looksSecret } from './customers.mjs';
// Η «περίπτωση» μιας απόφασης (ticket, παράδοση, ερώτηση πελάτη): τι επιτρέπεται να κάνεις και το ιστορικό της.
// Χωρίς βάση ή δίκτυο, για να ελέγχεται με test.

/** Οι μόνες ενέργειες ανά είδος. Κάθε μία είναι εγγραφή στο DGproject και γίνεται μόνο με το κλικ του ιδιοκτήτη. */
export const ACTIONS = {
  resolution: [
    { key: 'approve', label: 'Έγκριση παράδοσης', needsText: false, effect: 'Η εργασία κλείνει ως ολοκληρωμένη στο DGproject' },
    { key: 'request_changes', label: 'Επιστροφή για αλλαγές', needsText: true, effect: 'Η εργασία γυρίζει σε εξέλιξη με το σχόλιό σου' },
  ],
  question: [
    { key: 'answer', label: 'Απάντηση στον πελάτη', needsText: true, effect: 'Η απάντηση φεύγει στον πελάτη μέσα από το DGproject' },
  ],
  ticket: [
    { key: 'create_task', label: 'Άνοιγμα εργασίας', needsText: true, needsTitle: true, effect: 'Ανοίγει νέα εργασία στο έργο του DGproject' },
    // canEmail: ο ιδιοκτήτης διαλέγει αν θα φύγει και email στον πελάτη. Η απάντηση γράφεται πάντα στο ticket.
    { key: 'reject', label: 'Απόρριψη αιτήματος', needsText: true, canEmail: true, effect: 'Η εξήγηση γράφεται ως απάντηση στο ticket του DGproject και το ticket γίνεται «Απορρίφθηκε»' },
    { key: 'clarify', label: 'Ζήτα διευκρινίσεις', needsText: true, canEmail: true, effect: 'Οι ερωτήσεις γράφονται ως απάντηση στο ticket του DGproject και το ticket γίνεται «Ζητήθηκαν διευκρινίσεις». Ξαναγυρίζει στη λίστα σου μόλις απαντήσει ο πελάτης' },
  ],
};

export const STATUS = { todo: 'Προς υλοποίηση', new: 'Νέο', planning: 'Σχεδιασμός', in_progress: 'Σε εξέλιξη', review: 'Σε έλεγχο', done: 'Ολοκληρώθηκε', completed: 'Ολοκληρώθηκε', blocked: 'Μπλοκαρισμένο', triaged: 'Ταξινομήθηκε', open: 'Ανοιχτό', closed: 'Κλειστό', resolved: 'Λύθηκε' };
const st = (s) => STATUS[s] ?? s ?? '';
const VERB = { created: 'δημιούργησε', updated: 'ενημέρωσε', moved: 'μετακίνησε', assigned: 'ανέθεσε', commented: 'σχολίασε', approved: 'ενέκρινε', triaged: 'ταξινόμησε', resolved: 'έλυσε' };
const name = (o) => o?.name ?? o?.author?.name ?? o?.actor?.name ?? o?.authorName ?? o?.fromName ?? o?.from ?? '';
const parse = (x) => { if (typeof x !== 'string') return x ?? null; try { return JSON.parse(x); } catch { return null; } };

/** Ιστορικό εργασίας από το get_task_feed, νεότερο πρώτα. */
export function taskHistory(feed) {
  return (Array.isArray(feed) ? feed : []).map((f) => {
    const i = f.item ?? {};
    if (f.kind === 'comment') return { at: f.at ?? i.createdAt, who: name(i.author), what: 'σχόλιο', text: String(i.content ?? ''), internal: i.visibility === 'internal' };
    const m = i.metadata ?? {};
    const what = m.to ? `${VERB[i.action] ?? i.action} σε «${st(m.to)}»${m.from ? ` από «${st(m.from)}»` : ''}` : (VERB[i.action] ?? i.action ?? f.kind);
    return { at: f.at ?? i.createdAt, who: name(i.actor), what, text: '' };
  }).filter((h) => h.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** Ιστορικό ticket: μηνύματα και γεγονότα του get_ticket, νεότερο πρώτα. */
export function ticketHistory(t) {
  const msgs = (t?.messages ?? []).map((m) => ({ at: m.createdAt, who: name(m) || (m.direction === 'outbound' ? 'Εμείς' : t.reporterName ?? ''), what: 'μήνυμα', text: String(m.body ?? m.content ?? m.text ?? '') }));
  const evs = (t?.events ?? []).map((e) => { const p = parse(e.payload) ?? {}; return { at: e.createdAt, who: name(e) || (e.type === 'created' ? t.reporterName ?? '' : ''), what: e.type === 'created' ? `άνοιξε το ticket${p.origin ? ` (${p.origin === 'portal' ? 'από το portal' : p.origin})` : ''}` : `${VERB[e.type] ?? e.type}${p.to ? ` σε «${st(p.to)}»` : ''}`, text: '' }; });
  return [...msgs, ...evs].filter((h) => h.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** Κρατά από την πρόταση του Claude μόνο ενέργειες που επιτρέπονται για αυτό το είδος. */
export function cleanSuggestion(kind, out) {
  const allowed = new Set((ACTIONS[kind] ?? []).map((a) => a.key));
  const options = (Array.isArray(out?.options) ? out.options : []).filter((o) => allowed.has(o?.action))
    .map((o) => ({ action: o.action, why: String(o.why ?? '').trim(), title: String(o.title ?? '').trim().slice(0, 200), text: String(o.text ?? '').trim() })).slice(0, 4);
  const recommended = options.some((o) => o.action === out?.recommended) ? out.recommended : options[0]?.action ?? null;
  return { summary: String(out?.summary ?? '').trim(), missing: (Array.isArray(out?.missing) ? out.missing : []).map(String).filter(Boolean).slice(0, 5), recommended, options };
}

/** Κρύβει κωδικούς/κλειδιά από κείμενο αρχείων πριν φύγει προς το Claude (αρχεία πελατών έχουν συχνά stage/live keys). */
export function redactSecrets(text) {
  return String(text).split('\n').map((l) => looksSecret(l) || /(client[_ ]?secret|private[_ ]?key|bearer)\b/i.test(l) ? '[γραμμή με κωδικό/κλειδί: αφαιρέθηκε]'
    : l.replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[κλειδί]')).join('\n');
}
