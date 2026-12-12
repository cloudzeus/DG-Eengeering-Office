// Αρχεία που ανεβάζει ο ιδιοκτήτης σε μια περίπτωση (π.χ. Excel που ήρθαν με email και λείπουν από το ticket).
// Είναι δεδομένα πελάτη: μένουν τοπικά στο state/case-files/ (git-ignored), ποτέ στη μνήμη ή σε commit.
import fs from 'node:fs';
import path from 'node:path';
import { extractText } from './extract';
import { redactSecrets } from './case-core.mjs';

const ROOT = path.resolve(process.cwd(), '..', 'state', 'case-files');
export const ALLOWED = /\.(xlsx|csv|pdf|txt|md|json|eml|png|jpe?g)$/i;
export const MAX_BYTES = 10 * 1024 * 1024; // όριο του DGproject για συνημμένα

const safe = (s: string) => s.replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(0, 120);
export const dirOf = (kind: string, id: string) => path.join(ROOT, `${safe(kind)}-${safe(id)}`);

export type CaseFile = { name: string; size: number; path: string };
export function listFiles(kind: string, id: string): CaseFile[] {
  const d = dirOf(kind, id);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((n) => !n.startsWith('.')).sort().map((n) => ({ name: n, size: fs.statSync(path.join(d, n)).size, path: path.join(d, n) }));
}
export function saveFile(kind: string, id: string, name: string, buf: Buffer) {
  const d = dirOf(kind, id); fs.mkdirSync(d, { recursive: true });
  const n = safe(path.basename(name)); fs.writeFileSync(path.join(d, n), buf); return n;
}
export function removeFile(kind: string, id: string, name: string) {
  const f = path.join(dirOf(kind, id), safe(path.basename(name)));
  if (fs.existsSync(f)) fs.rmSync(f);
}
// Τα αρχεία του πελάτη κατεβαίνουν ΜΟΝΟ από το CDN του DGproject, και κρατιούνται σε κρυφό υποφάκελο (δεν ξαναεπισυνάπτονται).
const CDN = /^https:\/\/dgsoft\.b-cdn\.net\//;
async function customerCopy(kind: string, id: string, f: { name: string; url: string; size: number }) {
  if (!CDN.test(f.url) || f.size > MAX_BYTES) return null;
  const d = path.join(dirOf(kind, id), '.customer'); fs.mkdirSync(d, { recursive: true });
  const p = path.join(d, safe(path.basename(new URL(f.url).pathname)));
  if (!fs.existsSync(p)) {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer()); if (b.length > MAX_BYTES) return null;
    fs.writeFileSync(p, b);
  }
  return fs.readFileSync(p);
}

// Το κείμενο των αρχείων (του πελάτη και τα δικά σου) για την πρόταση του Claude, κομμένο ώστε να μη φουσκώνει το κόστος.
export async function filesText(kind: string, id: string, customer: { name: string; url: string; size: number }[] = [], max = 16000) {
  const mine = listFiles(kind, id);
  const all = [...customer.map((f) => ({ who: 'του πελάτη στο DGproject', name: f.name, read: () => customerCopy(kind, id, f) })),
    ...mine.map((f) => ({ who: 'που πρόσθεσε ο ιδιοκτήτης', name: f.name, read: async () => fs.readFileSync(f.path) }))];
  const each = Math.floor(max / Math.max(1, all.length)), parts: string[] = [];
  for (const f of all) {
    const buf = await f.read().catch(() => null);
    const t = buf ? await extractText(f.name, buf).catch(() => '') : '';
    parts.push(`--- ${f.name} (${f.who}) ---\n${t ? redactSecrets(t).slice(0, each) : '(δεν διαβάζεται ως κείμενο: εικόνα, παλιό .xls ή δεν κατέβηκε)'}`);
  }
  return parts.join('\n\n');
}

// Σχόλια του ιδιοκτήτη σε μια περίπτωση: μένουν τοπικά και τα διαβάζει το Claude ως αξιόπιστη πληροφορία.
export type Note = { at: string; text: string };
const notesPath = (kind: string, id: string) => path.join(dirOf(kind, id), '.notes.json');
export function readNotes(kind: string, id: string): Note[] {
  try { return JSON.parse(fs.readFileSync(notesPath(kind, id), 'utf8')); } catch { return []; }
}
export function writeNotes(kind: string, id: string, notes: Note[]) {
  fs.mkdirSync(dirOf(kind, id), { recursive: true }); fs.writeFileSync(notesPath(kind, id), JSON.stringify(notes, null, 1));
}

// Απόφαση για ticket που το DGproject δεν δέχεται ακόμα από εδώ (απόρριψη / διευκρινίσεις): τοπικό αρχείο.
export type Decision = { action: 'reject' | 'clarify'; at: string; text: string };
const decPath = (kind: string, id: string) => path.join(dirOf(kind, id), '.decision.json');
export function readDecision(kind: string, id: string): Decision | null {
  try { return JSON.parse(fs.readFileSync(decPath(kind, id), 'utf8')); } catch { return null; }
}
export function writeDecision(kind: string, id: string, d: Decision) {
  fs.mkdirSync(dirOf(kind, id), { recursive: true }); fs.writeFileSync(decPath(kind, id), JSON.stringify(d, null, 1));
}

// Η συζήτηση με το Claude για μια εργασία: μένει τοπικά (git-ignored), για να τη βρίσκεις όταν ξαναμπείς.
export type ThreadMsg = { who: 'me' | 'agent'; text: string; plan?: unknown; run?: unknown };
const threadPath = (id: string) => path.join(dirOf('task', id), '.thread.json');
export function readThread(id: string): ThreadMsg[] {
  try { return JSON.parse(fs.readFileSync(threadPath(id), 'utf8')); } catch { return []; }
}
export function writeThread(id: string, thread: unknown) {
  if (!Array.isArray(thread)) return;
  const clean: ThreadMsg[] = thread.filter((m) => m && (m.who === 'me' || m.who === 'agent') && typeof m.text === 'string')
    .slice(-60).map((m) => ({ who: m.who, text: redactSecrets(m.text).slice(0, 20000), ...(m.plan ? { plan: m.plan } : {}), ...(m.run ? { run: m.run } : {}) }));
  fs.mkdirSync(dirOf('task', id), { recursive: true }); fs.writeFileSync(threadPath(id), JSON.stringify(clean, null, 1));
}
