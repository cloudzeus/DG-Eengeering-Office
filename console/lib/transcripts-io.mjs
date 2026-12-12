// Η βιβλιοθήκη του MacWhisper (ανάγνωση) και η καταχώριση μιας συνομιλίας στη μνήμη ενός πελάτη.
// Το χρησιμοποιούν και το scripts/sync-transcripts.mjs (αυτόματα, όταν υπάρχει απόδειξη) και η
// οθόνη «Συνομιλίες» (όταν αποφασίζει ο ιδιοκτήτης). Η βάση του MacWhisper ΔΕΝ αγγίζεται ποτέ:
// δουλεύουμε πάνω σε αντίγραφο.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { upsertChunk, db } from './rag.mjs';
import { scopeOf } from './customers.mjs';
import { renderRecord, dayOf, isStubSpeaker, proposalsFrom } from './transcripts.mjs';

// cwd = ο φάκελος console, και στο script και στο Next (το import.meta.dirname δεν υπάρχει μετά το bundling)
export const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const LIB = () => process.env.MACWHISPER_DB || path.join(os.homedir(), 'Library/Application Support/MacWhisper/Database/main.sqlite');
const NAS_REC = () => process.env.NAS_RECORDINGS || '/home/RECORDINGS'; // ο ξεχωριστός φάκελος ηχητικών στο NAS

export const SEEN = () => path.join(OFFICE, 'state/transcripts-seen.json');
export const INBOX = () => path.join(OFFICE, 'state/transcripts-inbox.json');
export const ALIASES = () => path.join(OFFICE, 'state/speaker-aliases.json');
export const TASKS = () => path.join(OFFICE, 'state/transcripts-tasks.json');
export const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
export const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2)); };
export const audit = (action, note, refs = []) => { try { fs.appendFileSync(path.join(OFFICE, 'state/audit.log.jsonl'), JSON.stringify({ ts: new Date().toISOString(), agent: 'transcripts', action, note, refs: refs.filter(Boolean), approval: action.endsWith('.filed') ? 'αυτόματο: αντιστοίχιση με απόδειξη' : action === 'transcript.hook' ? 'αυτόματο: webhook MacWhisper' : 'operator click' }) + '\n'); } catch {} };

const SESSION_SQL = `
  SELECT lower(hex(s.id)) AS id, s.dateCreated AS at, s.fullText AS text, s.aiSummary AS aiSummary,
         coalesce(s.userChosenTitle, s.aiTitle, m.title, m.matchedCalendarTitle, s.originalFilename, 'Συνομιλία') AS title,
         coalesce(m.appName, sa.appName, s.sourceAppBundleID, '') AS app, s.playbackDuration AS secs, s.detectedLanguage AS lang
  FROM session s
  LEFT JOIN recordedmeeting m ON m.id = s.recordedMeetingID
  LEFT JOIN systemaudiorecording sa ON sa.id = s.systemAudioRecordingID
  WHERE s.dateDeleted IS NULL AND s.isTransient = 0 AND s.fullText IS NOT NULL AND length(s.fullText) > 80`;

// Ζωντανή υπαγόρευση χωρίς εφαρμογή-προορισμό = κλήση ή κουβέντα που γράφτηκε live, όχι κείμενο που
// υπαγόρευσες σε email/chat. shortcut: το όριο των 300 χαρακτήρων κόβει τα σύντομα υπαγορευμένα κείμενα·
// αν αρχίσουν να χάνονται σύντομες κλήσεις, κατέβασέ το ή κοίτα και τη διάρκεια.
const DICTATION_SQL = `
  SELECT lower(hex(d.id)) AS id, d.dateCreated AS at, coalesce(d.processedText, d.transcribedText) AS text,
         NULL AS aiSummary, 'Ζωντανή απομαγνητοφώνηση' AS title, '' AS app, NULL AS secs, NULL AS lang
  FROM dictation d
  WHERE d.dateDeleted IS NULL AND d.transcriptionDidSucceed = 1
    AND length(coalesce(d.processedText, d.transcribedText)) >= 300
    AND coalesce(d.targetAppLocalizedName, '') = ''`;
const ALL_SQL = (where = '') => `SELECT * FROM (${SESSION_SQL} UNION ALL ${DICTATION_SQL}) ${where}`;

/** Αντίγραφο της βιβλιοθήκης (μαζί με το WAL) και ερωτήματα πάνω σε αυτό. `null` αν δεν υπάρχει MacWhisper. */
export function openLibrary() {
  const src = LIB();
  if (!fs.existsSync(src)) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mw-'));
  for (const suf of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + suf, path.join(tmp, 'main.sqlite' + suf)); } catch {} }
  const copy = path.join(tmp, 'main.sqlite');
  const q = (sql, ...args) => JSON.parse(execFileSync('sqlite3', ['-json', copy, sql.replace(/\?(\d)/g, (_, i) => `'${String(args[i - 1]).replace(/'/g, "''")}'`)], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }) || '[]');
  return {
    media: path.join(path.dirname(src), 'ExternalMedia'),
    sessions: () => q(`${ALL_SQL()} ORDER BY at ASC`),
    session: (id) => q(ALL_SQL('WHERE id = ?1'), id)[0] ?? null,
    speakersOf: (id) => q(`SELECT sp.name AS name FROM session_speaker ss JOIN speaker sp ON sp.id = ss.speakerID WHERE lower(hex(ss.sessionID)) = ?1 AND sp.isStub = 0`, id).map((r) => r.name).filter((n) => !isStubSpeaker(n)),
    audioOf: (id) => q(`SELECT filename FROM mediafile WHERE (lower(hex(sessionID)) = ?1 OR lower(hex(dictationID)) = ?1) AND type = 'original' LIMIT 1`, id)[0]?.filename ?? null,
    close: () => fs.rmSync(tmp, { recursive: true, force: true }),
  };
}

let _nas = null, _nasErr = null;
async function nasClient() {
  if (_nas || _nasErr) return _nas;
  if (!process.env.SYNOLOGY_URL || !process.env.SYNOLOGY_PASS) { _nasErr = 'δεν έχει ρυθμιστεί'; return null; }
  if (process.env.SYNOLOGY_INSECURE_TLS === 'true') process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // το NAS έχει δικό του πιστοποιητικό, μόνο στο τοπικό δίκτυο
  try {
    const { configFromEnv, createSynology } = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${process.env.HOME}/.claude/skills/dg-synology/assets/synology/src/lib/synology/synology.ts`);
    _nas = createSynology(configFromEnv());
  } catch (e) { _nasErr = e.message; }
  return _nas;
}

/** Η σύνδεση με το NAS για όποιον άλλο τη χρειάζεται (π.χ. ο φάκελος έργου). Χωρίς ρύθμιση επιστρέφει το γιατί. */
export const nas = async () => ({ client: await nasClient(), error: _nasErr });

/** Το φυσικό αρχείο ήχου στο NAS, σε δικό του φάκελο ανά πελάτη. Αν το NAS λείπει, μένει τοπικά και το λέμε. */
export async function keepAudio(lib, s, who, { dry = false } = {}) {
  const file = lib.audioOf(s.id);
  if (!file) return { note: 'χωρίς αρχείο ήχου' };
  const abs = path.join(lib.media, file);
  if (!fs.existsSync(abs)) return { note: 'το αρχείο ήχου δεν βρέθηκε τοπικά' };
  const name = `${dayOf(s.at)}-${s.id.slice(0, 8)}${path.extname(file) || '.m4a'}`;
  const folder = `${NAS_REC()}/${who || '_αταξινόμητα'}`;
  if (dry) return { ref: `${folder}/${name}`, note: 'dry' };
  const c = await nasClient();
  if (!c) return { note: `NAS: ${_nasErr}`, local: abs };
  const up = await c.upload(folder, name, new Uint8Array(fs.readFileSync(abs)));
  return up.ok ? { ref: `${folder}/${name}` } : { note: `NAS: ${up.error}`, local: abs };
}

/**
 * Γράφει μια συνομιλία στη μνήμη ενός πελάτη: αρχείο στο memory/customers/<id>/feed/, εγγραφή στο
 * pgvector με scope του πελάτη, ο ήχος στο NAS, και σημάδι στο state ώστε να μην ξαναμπεί.
 * `validation`: 'assumption' όταν το δέσαμε μόνοι μας με απόδειξη, 'confirmed' όταν το είπε ο ιδιοκτήτης.
 */
export async function fileConversation({ lib, session, summary, customer, project = null, people = [], speakers = [], by = null, validation = 'assumption', dry = false }) {
  const kept = await keepAudio(lib, session, customer.id, { dry });
  const rec = renderRecord({
    id: session.id.toUpperCase(), customerId: customer.id, customerShort: customer.short, project, day: dayOf(session.at),
    title: summary.title, source: session.app, duration: session.secs, people, speakers,
    summary: summary.summary, decisions: summary.decisions, actions: summary.actions, topics: summary.topics,
    text: session.text, validation, by,
  });
  const rel = `memory/customers/${customer.id}/feed/${rec.file}`;
  const md = kept.ref ? rec.md.replace('\nvalidation:', `\naudio_ref: nas:${kept.ref}\nvalidation:`) : rec.md;
  if (!dry) {
    fs.mkdirSync(path.dirname(path.join(OFFICE, rel)), { recursive: true });
    fs.writeFileSync(path.join(OFFICE, rel), md);
    // αν ξαναπεράσει η ίδια συνομιλία (άλλος τίτλος σύνοψης), δεν αφήνουμε διπλοεγγραφές
    await db().$executeRawUnsafe(`DELETE FROM "MemoryChunk" WHERE "sourceRef" = $1`, rel);
    await upsertChunk({ kind: 'customer', sourceRef: rel, title: rec.title, body: rec.body.slice(0, 3500), scope: scopeOf(customer.id), customer: customer.id, project: project?.id ?? null });
    const seen = readJson(SEEN(), {});
    seen[session.id] = { at: new Date().toISOString(), where: rel, customer: customer.id, project: project?.id ?? null, audio: kept.ref ?? null, audioNote: kept.ref ? null : kept.note ?? null };
    writeJson(SEEN(), seen);
    const inbox = readJson(INBOX(), []).filter((x) => x.id !== session.id);
    writeJson(INBOX(), inbox);
    // ό,τι ειπώθηκε ότι πρέπει να γίνει, περιμένει έγκριση για να γίνει εργασία στο DGproject
    const now = new Date().toISOString();
    const old = readJson(TASKS(), []);
    const fresh = proposalsFrom({ session, summary, customer, project, day: dayOf(session.at) }).map((x) => ({ ...x, at: now }));
    writeJson(TASKS(), [...old.filter((x) => !fresh.some((f) => f.id === x.id)), ...fresh]);
    audit(validation === 'confirmed' ? 'transcript.assigned' : 'transcript.filed', `${rec.title}${by ? ` (${by})` : ''}`, [`Customer:${customer.id}`, `macwhisper:${session.id}`, kept.ref && `nas:${kept.ref}`]);
  }
  return { rel, title: rec.title, audio: kept.ref ?? null, audioNote: kept.note ?? null };
}
