// Συνομιλίες από το MacWhisper → σύνοψη → μνήμη του πελάτη (και ο ήχος στο NAS).
// Διαβάζει ΜΟΝΟ (σε αντίγραφο) τη βιβλιοθήκη του MacWhisper: ό,τι απομαγνητοφωνείται εκεί —
// συσκέψεις Zoom/Teams που ηχογραφεί μόνο του, system audio, voice memos, αρχεία που έριξες μέσα.
// Δένεται σε πελάτη/έργο/άτομα ΜΟΝΟ με απόδειξη (ομιλητής = άτομο του πελάτη, όνομα/ΑΦΜ/email/έργο
// στο κείμενο). Ό,τι δεν αποδεικνύεται περιμένει στην ουρά: console → Συνομιλίες.
//   node --env-file=.env.local scripts/sync-transcripts.mjs [--dry] [--limit N] [--all]
import { db } from '../lib/rag.mjs';
import { confirmed, looksSecret } from '../lib/customers.mjs';
import { pickTarget, dayOf } from '../lib/transcripts.mjs';
import { openLibrary, fileConversation, readJson, writeJson, SEEN, INBOX, ALIASES } from '../lib/transcripts-io.mjs';
import { matchPeople } from '../lib/transcripts.mjs';
import { summarizeConversation } from '../lib/analyst.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const ASSIGN = arg('--assign'); // μία συνομιλία, στον πελάτη που είπε ο ιδιοκτήτης από την οθόνη
const DRY = process.argv.includes('--dry');
const ALL = process.argv.includes('--all'); // ξανακάνει και όσα έχουν περάσει (για δοκιμή)
const LIMIT = Number(process.argv[process.argv.indexOf('--limit') + 1]) || 50;

const lib = openLibrary();
if (!lib) { console.log('Το MacWhisper δεν έχει βιβλιοθήκη σε αυτό το μηχάνημα: παράλειψη.'); process.exit(0); }

const seen = readJson(SEEN(), {}), inbox = readJson(INBOX(), []), aliases = readJson(ALIASES(), {});

if (ASSIGN) { // η οθόνη «Συνομιλίες» αποφάσισε: γράψ' την εκεί που είπε, με τα άτομα που δήλωσε
  const session = lib.session(ASSIGN);
  const item = inbox.find((x) => x.id === ASSIGN);
  if (!session) { console.error('Η συνομιλία δεν υπάρχει πια στο MacWhisper.'); process.exit(1); }
  if (looksSecret(session.text)) { console.error("Η απομαγνητοφώνηση φαίνεται να λέει κωδικό ή κλειδί. Σβήσ'τον πρώτα στο MacWhisper."); process.exit(1); }
  const customer = (await db().customer.findMany({ where: { id: arg('--customer') ?? '' }, include: { projects: true, contacts: true } }))[0];
  if (!customer) { console.error('Ο πελάτης δεν βρέθηκε.'); process.exit(1); }
  const speakers = lib.speakersOf(ASSIGN).length ? lib.speakersOf(ASSIGN) : (item?.speakers ?? []);
  const people = matchPeople(speakers, [{ ...customer, validation: 'confirmed' }], aliases).people;
  const project = customer.projects.find((x) => x.id === arg('--project')) ?? null;
  const sum = item ?? await summarizeConversation({ title: session.title, when: session.at, speakers, text: session.text });
  const out = await fileConversation({ lib, session, summary: sum, customer, project, people, speakers, by: 'ο ιδιοκτήτης', validation: 'confirmed' });
  lib.close();
  console.log(`Μπήκε στη μνήμη του ${customer.short}${project ? `, έργο «${project.name}»` : ''}${people.length ? `, με ${people.length} ${people.length === 1 ? 'άτομο' : 'άτομα'}` : ''}${out.audio ? '. Ο ήχος ανέβηκε στο NAS.' : out.audioNote ? `. Ο ήχος έμεινε τοπικά (${out.audioNote}).` : ''}`);
  process.exit(0);
}

const all = lib.sessions();
const todo = all.filter((s) => ALL || !seen[s.id]).slice(0, LIMIT);
if (!todo.length) { lib.close(); console.log(`Καμία νέα συνομιλία (${all.length} στη βιβλιοθήκη).`); process.exit(0); }

const customers = await db().customer.findMany({ include: { companies: true, projects: true, contacts: true } });
let filed = 0, queued = 0, failed = 0;

for (const s of todo) {
  const speakers = lib.speakersOf(s.id);
  const t = pickTarget({ title: s.title, text: s.text, speakers, customers, aliases });
  const secret = looksSecret(s.text); // κωδικός που ακούστηκε δυνατά δεν μπαίνει στη μνήμη χωρίς εμένα
  let sum;
  try {
    sum = s.aiSummary
      ? { title: s.title, summary: s.aiSummary, decisions: [], actions: [], topics: [], mentions: [] }
      : await summarizeConversation({ title: s.title, when: s.at, speakers, text: s.text });
  } catch (e) { console.log(`✗ ${s.title}: η σύνοψη απέτυχε (${e.message})`); failed++; continue; }

  const c = t.customerId ? confirmed(customers).find((x) => x.id === t.customerId) : null;

  if (!c || secret) { // ουρά: ο ιδιοκτήτης λέει πελάτη/έργο/άτομα (ή σβήνει πρώτα τον κωδικό)
    const item = { id: s.id, at: s.at, day: dayOf(s.at), app: s.app, secs: s.secs, lang: s.lang, chars: s.text.length,
      title: sum.title, summary: sum.summary, decisions: sum.decisions, actions: sum.actions, topics: sum.topics, mentions: sum.mentions,
      speakers, unknownSpeakers: t.unknownSpeakers, candidates: t.candidates, suggest: { customerId: t.customerId, projectId: t.projectId, by: t.by }, secret };
    if (!DRY) { const i = inbox.findIndex((x) => x.id === s.id); i < 0 ? inbox.push(item) : (inbox[i] = item); seen[s.id] = { at: new Date().toISOString(), where: 'inbox' }; }
    console.log(`→ ουρά: ${sum.title}${secret ? ' (φαίνεται να λέει κωδικό)' : ''}${t.candidates.length ? ` · υποψήφιοι: ${t.candidates.join(', ')}` : ''}`);
    queued++; continue;
  }

  const project = c.projects.find((x) => x.id === t.projectId) ?? null;
  const out = await fileConversation({ lib, session: s, summary: sum, customer: c, project, people: t.people, speakers, by: t.by, dry: DRY });
  console.log(`✓ ${c.short}${project ? ` · ${project.name}` : ''}: ${sum.title} (${t.by}${t.people.length ? `, άτομα: ${t.people.map((x) => x.person).join(', ')}` : ''}) · ήχος: ${out.audio ?? out.audioNote}`);
  filed++;
}

// το fileConversation γράφει το δικό του seen· εδώ προσθέτουμε όσα πήγαν στην ουρά, χωρίς να τα σβήσουμε
if (!DRY) { writeJson(SEEN(), { ...seen, ...readJson(SEEN(), {}) }); writeJson(INBOX(), inbox); }
lib.close();
console.log(`${filed} στη μνήμη πελατών, ${queued} στην ουρά (σύνολο ουράς: ${inbox.length})${failed ? `, ${failed} απέτυχαν` : ''}${DRY ? ' — dry run, δεν γράφτηκε τίποτα' : ''}`);
process.exit(0);
