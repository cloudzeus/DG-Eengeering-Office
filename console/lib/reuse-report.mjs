// Reuse report: which components from OTHER projects this project can reuse, described for a human.
import fs from 'node:fs';
import path from 'node:path';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OFFICE, 'registry/components', f), 'utf8')); } catch { return {}; } };
function registry() {
  const catalog = (read('integrations-catalog.json').families || []).map((f) => ({ name: f.id, what: `${f.name} — υπάρχει σε ${f.count} έργα${f.skill ? ` · έτοιμο skill: ${f.skill}` : ''}`, status: f.status,
    sources: f.repos.slice(0, 5).map((r) => `${r.repo}${r.sha ? '@' + r.sha : ''}: ${r.evidence[0]}`) }));
  return [...(read('reusable-components.json').components || []), ...catalog];
}

/** Markdown report from an analysis ({reused:[{name,why}], reuseHits:[{title,score}], newComponents}). */
export function reuseReport({ name, version, analysis, components = registry() }) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9α-ω]+/g, '');
  const lines = [`# Αναφορά επαναχρησιμοποίησης — ${name} (v${version})`, '',
    'Components από άλλα έργα που μπορούν να χρησιμοποιηθούν εδώ. Πηγή: εταιρική μνήμη + registry/components.', ''];
  const reused = analysis.reused || [];
  if (!reused.length) lines.push('_Ο αναλυτής δεν βρήκε κάτι επαναχρησιμοποιήσιμο για αυτό το έργο._', '');
  for (const r of reused) {
    const c = components.find((x) => norm(x.name) === norm(r.name) || norm(r.name).includes(norm(x.name)));
    lines.push(`## ${r.name}`, '', `**Γιατί ταιριάζει εδώ:** ${r.why || '—'}`, '', ...(r.source ? [`**Θα παρθεί από:** ${r.source}`, ''] : []));
    if (c) lines.push(`**Τι κάνει:** ${c.what}`, '', '**Πού υπάρχει ήδη:**', ...(c.sources || []).map((s) => `- ${s}`), '',
      `**Κατάσταση:** ${c.status || '—'}${c.status === 'candidate' ? ' (δεν έχει εξαχθεί ακόμα σε κοινή βιβλιοθήκη)' : ''}`, '');
    else lines.push('**Πηγή:** αναφέρεται από την ανάλυση, αλλά δεν είναι καταχωρημένο στο registry — θέλει επαλήθευση πριν χρησιμοποιηθεί.', '');
  }
  if ((analysis.reuseHits || []).length) lines.push('## Σχετικές εγγραφές μνήμης', '', '| Εγγραφή | Ταίριασμα |', '|---|---|',
    ...analysis.reuseHits.map((h) => `| ${h.title} | ${Math.round(h.score * 100)}% |`), '');
  if ((analysis.newComponents || []).length) lines.push('## Νέα components (υποψήφια για τη μνήμη μετά την υλοποίηση)', '',
    ...analysis.newComponents.map((c) => `- ${c}`), '');
  return lines.join('\n');
}
