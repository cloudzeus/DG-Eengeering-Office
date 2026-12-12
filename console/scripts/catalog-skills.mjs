// Catalog the available skills/design-systems/capabilities into the app's memory (registry + RAG),
// so the console "knows" its full toolbox and agents can discover it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { upsertChunk } from '../lib/rag.mjs';

const HOME = os.homedir();
const ROOTS = [path.join(HOME, '.claude/skills'), ...glob(path.join(HOME, '.claude/plugins/synced'))];

function glob(dir) { try { return fs.readdirSync(dir).map((d) => path.join(dir, d)); } catch { return []; } }
function findSkills(root, depth = 0, out = []) {
  if (depth > 3) return out;
  let ents; try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (e.name === '.trash' || e.name === 'node_modules') continue;
    const p = path.join(root, e.name);
    if (e.isDirectory()) findSkills(p, depth + 1, out);
    else if (e.name === 'SKILL.md') out.push(p);
  }
  return out;
}
function frontmatter(file) {
  let txt; try { txt = fs.readFileSync(file, 'utf8'); } catch { return {}; }
  const m = txt.match(/^---\n([\s\S]*?)\n---/);
  const fm = {};
  if (m) for (const line of m[1].split('\n')) { const mm = line.match(/^(\w[\w-]*):\s*(.*)$/); if (mm) fm[mm[1]] = mm[2].replace(/^["']|["']$/g, ''); }
  return fm;
}
const CATS = [
  ['design', /design|ui|ux|unslop|figma|brand|mockup|frontend|styling|taste/i],
  ['dataviz', /dataviz|chart|d3|visuali|dashboard|graph/i],
  ['video', /video|remotion|remocn|motion|ffmpeg/i],
  ['proposal', /proposal|pitch|deck|slides|offer|espa|enstasi/i],
  ['integration', /softone|woocommerce|vies|elta|courier|erp|webhook|prisma|postgres|mcp|dhl|taxydromiki|viva/i],
  ['marketing', /marketing|seo|ads|email|campaign|social|copywrit|aso|cro|lead/i],
  ['engineering', /code|debug|test|architect|security|docker|deploy|git|api|review|refactor/i],
  ['content', /pdf|docx|pptx|xlsx|document|image|audio|adobe/i],
];
const catOf = (name, desc) => { const s = name + ' ' + desc; for (const [c, re] of CATS) if (re.test(s)) return c; return 'other'; };

const seen = new Map();
for (const root of ROOTS) {
  for (const f of findSkills(root)) {
    const dir = path.basename(path.dirname(f));
    const fm = frontmatter(f);
    const name = fm.name || dir;
    const desc = (fm.description || '').replace(/\s+/g, ' ').trim().slice(0, 260);
    if (!desc || desc.length < 10) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue; // prefer first (skills/ before plugins)
    // Τα δικά μας components (έχουν component.json) μπαίνουν με όλη την περιγραφή και την αρχή του SKILL.md: από αυτά διαλέγει ο σχεδιασμός νέου έργου.
    let full = null;
    try {
      const c = JSON.parse(fs.readFileSync(path.join(path.dirname(f), 'component.json'), 'utf8'));
      const md = fs.readFileSync(f, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/```[\s\S]*?```/g, '').replace(/\n{3,}/g, '\n\n').trim();
      full = `Έτοιμο component DG: ${name} (έκδοση ${c.version}, κατάσταση ${c.status}${c.ui ? ', με οθόνες' : ', χωρίς οθόνες'}). ${c.name}. ${(fm.description || '').replace(/\s+/g, ' ').trim()} Χρειάζεται: ${(c.requires || []).join(', ') || 'τίποτα'}. Πίνακες: ${(c.prisma || []).join(', ') || 'κανένας'}. Ρυθμίσεις: ${(c.env || []).join(', ') || 'καμία'}.\n\n${md}`.slice(0, 3500);
    } catch { /* απλό skill */ }
    seen.set(key, { name, desc, category: full ? 'dg-component' : catOf(name, desc), source: f.replace(HOME, '~'), full });
  }
}
const skills = [...seen.values()].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
fs.writeFileSync(path.join(path.resolve(process.cwd(), '..'), 'registry/skills.json'), JSON.stringify({ generated: new Date().toISOString(), count: skills.length, skills: skills.map(({ full, ...r }) => r) }, null, 1));
console.log(`cataloged ${skills.length} skills`);

let n = 0;
for (const s of skills) { await upsertChunk({ kind: 'skill', sourceRef: `skill:${s.name}`, title: `skill: ${s.name}`, body: s.full ?? `[${s.category}] ${s.name} — ${s.desc}` }); n++; }
console.log(`ingested ${n} skills into memory`);
const byCat = {};
for (const s of skills) byCat[s.category] = (byCat[s.category] || 0) + 1;
console.log('by category:', JSON.stringify(byCat));
