// Standard project folder — the SAME layout for every project. One source of truth for the tree.
import fs from 'node:fs';
import path from 'node:path';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
/** Numbered lines of registry/components/house-rules.md, copied into every new project's CLAUDE.md. */
const houseRules = () => { try { return fs.readFileSync(path.join(OFFICE, 'registry/components/house-rules.md'), 'utf8').split('\n').filter((l) => /^\d+\./.test(l)).join('\n'); } catch { return ''; } };
export const PROJECTS_ROOT = process.env.PROJECTS_ROOT || '/Volumes/EXTERNALSSD/PROJECTS';

export const LAYOUT = [
  ['00-brief', 'Ό,τι έδωσε ο πελάτης (αρχεία, emails, προδιαγραφές). Δεν το αλλάζουμε.'],
  ['01-analysis', 'Ανάλυση ανά έκδοση (analysis-vN.json) + αναφορά επαναχρησιμοποίησης (reuse-report-vN.md).'],
  ['02-proposal', 'Προσφορές ανά έκδοση: vN/proposal-vN.docx + .pdf + mockups/. acceptance.md όταν αποδεχτεί ο πελάτης.'],
  ['03-design', 'ADR, data model, προδιαγραφές.'],
  ['app', 'Ο κώδικας.'],
  ['docs', 'Τεκμηρίωση παράδοσης.'],
  ['.office', 'project.json: κατάσταση έργου, PMS id, εκδόσεις.'],
];

const GREEK = { α:'a',β:'v',γ:'g',δ:'d',ε:'e',ζ:'z',η:'i',θ:'th',ι:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o' };

/** "Παπαδόπουλος B2B" -> "papadopoulos-b2b". Only [a-z0-9-], so it is safe as a folder name. */
export function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ου/g, 'ou').replace(/[α-ως]/g, (c) => GREEK[c] || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

/** Uploaded file name -> a plain file name inside 00-brief (no path parts, no hidden files). */
export function safeFileName(name) {
  const base = path.basename(String(name || '').replace(/\\/g, '/')).replace(/[\u0000-\u001f<>:"|?*]/g, '_').replace(/^\.+/, '');
  return base.slice(0, 160) || 'file';
}

export function readProject(dir) { return JSON.parse(fs.readFileSync(path.join(dir, '.office/project.json'), 'utf8')); }
export function writeProject(dir, patch) {
  const next = { ...readProject(dir), ...patch, updated: new Date().toISOString() };
  fs.writeFileSync(path.join(dir, '.office/project.json'), JSON.stringify(next, null, 2) + '\n');
  return next;
}

/** Create the standard tree. Refuses to touch an existing folder. Returns the project dir. */
export function scaffoldProject({ root = PROJECTS_ROOT, slug, name, client = '', description = '' }) {
  if (!slug || slug !== slugify(slug)) throw new Error('μη έγκυρος κωδικός έργου (μόνο a-z, 0-9, παύλα)');
  const dir = path.join(root, slug);
  if (fs.existsSync(dir)) throw new Error(`ο φάκελος υπάρχει ήδη: ${dir}`);
  for (const [d, what] of LAYOUT) {
    fs.mkdirSync(path.join(dir, d), { recursive: true });
    if (d !== '.office') fs.writeFileSync(path.join(dir, d, 'README.md'), `# ${d}\n\n${what}\n`);
  }
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, '.office/project.json'), JSON.stringify({
    slug, name, client, description, stage: 'brief', // brief → analysis → proposal → accepted → distribution → running
    pmsId: null, analysisVersion: 0, proposalVersion: 0, acceptedVersion: null, briefFiles: [], created: now, updated: now,
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'CLAUDE.md'),
    `# ${name}\n\nΠελάτης: ${client || '—'}\n\n## Brief\n${description}\n\n## Δομή φακέλου (ίδια σε κάθε έργο)\n${LAYOUT.map(([d, w]) => `- \`${d}/\` — ${w}`).join('\n')}\n\n## Κανόνες\n- Admin οθόνες: DG design system. Προσφορά πελάτη: dg-proposal-builder (Word + PDF, με εκδόσεις).\n- Το stack και οι αποφάσεις γράφονται εδώ μετά την ανάλυση.\n\n## Σταθεροί κανόνες DG\n${houseRules()}\n`);
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n.env*\n.next\n');
  return dir;
}

/** Save one uploaded file into 00-brief; never overwrites (adds -2, -3…). Returns the stored name. */
export function saveBrief(dir, name, buf) {
  const safe = safeFileName(name);
  const ext = path.extname(safe), stem = safe.slice(0, safe.length - ext.length);
  let out = safe;
  for (let i = 2; fs.existsSync(path.join(dir, '00-brief', out)); i++) out = `${stem}-${i}${ext}`;
  fs.writeFileSync(path.join(dir, '00-brief', out), buf);
  return out;
}
