#!/usr/bin/env node
// Builds registry/components/integrations-catalog.json: every integration / shared building block we
// have already built, and in which repos — from reports/analysis/*.json (evidence = the report line + commit).
// Entries are status "candidate": found by keyword in an analysis report, NOT verified as the same code.
// Rerun after new repo analyses:  node scripts/indexing/build-integrations-catalog.mjs   (--selftest to check)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const w = (re) => new RegExp(`(?<![a-z])(${re})(?![a-z])`, 'i');

// One row per thing the analyst may reuse. Add a row here when a new kind of integration appears.
export const FAMILIES = [
  ['foundation', 'auth-rbac', 'Auth.js + RBAC (ρόλοι, δικαιώματα)', w('auth\\.js|next-?auth|rbac')],
  ['foundation', 'better-auth', 'better-auth', w('better-auth')],
  ['foundation', 'entra', 'Microsoft Entra / Azure AD login', w('entra|azure ad')],
  ['foundation', 'dg-design-system', 'DG design system (admin UI)', w('dg[ -]?(soft )?design system|design-system')],
  ['services', 'mailgun', 'Mailgun email', w('mailgun')],
  ['services', 'bunny-cdn', 'Bunny CDN / storage', w('bunny')],
  ['services', 'media-gallery', 'Media gallery / library', w('media (gallery|library)')],
  ['services', 'newsletter', 'Newsletter designer', w('newsletter')],
  ['services', 'sms', 'SMS', w('sms|twilio|apifon')],
  ['services', 'push', 'Push notifications', w('web push|push notification|fcm|expo push')],
  ['services', 's3', 'S3 / MinIO storage', w('s3|minio')],
  ['erp', 'softone', 'SoftOne ERP (client, συγχρονισμός αποθέματος/ειδών/παραγγελιών)', w('softone|soft1')],
  ['erp', 'woocommerce', 'WooCommerce', w('woocommerce')],
  ['erp', 'marketplaces', 'Skroutz / BestPrice feeds', w('skroutz|bestprice')],
  ['services', 'geocoding', 'Geocoding (geocode.maps.co / Nominatim / MapTiler)', w('geocod\\w*|nominatim|maptiler')],
  ['tax', 'afm2info', 'afm2info (στοιχεία επιχείρησης από ΑΦΜ)', w('afm2info')],
  ['tax', 'vies', 'VIES (έλεγχος ξένων ΑΦΜ)', w('vies')],
  ['tax', 'aade-mydata', 'AADE / myDATA', w('aade|mydata')],
  ['payments', 'viva', 'Viva (πληρωμές / fiscalisation)', w('viva')],
  ['payments', 'klarna', 'Klarna', w('klarna')],
  ['payments', 'piraeus', 'Τράπεζα Πειραιώς ePay', w('piraeus')],
  ['payments', 'iris', 'IRIS', w('iris')],
  ['payments', 'stripe', 'Stripe', w('stripe')],
  ['couriers', 'elta', 'ΕΛΤΑ Courier', w('elta')],
  ['couriers', 'acs', 'ACS', w('acs')],
  ['couriers', 'dhl', 'DHL Express', w('dhl')],
  ['couriers', 'geniki', 'Γενική Ταχυδρομική', w('geniki')],
  ['couriers', 'boxnow', 'Box Now', w('box ?now')],
  ['marketplaces', 'wolt-marketplace', 'Wolt και efood (παραγγελίες από πλατφόρμες)', w('wolt|efood|e-food')],
  ['couriers', 'wolt-drive', 'Wolt Drive (παράδοση σε μία ώρα)', w('wolt')],
  ['microsoft', 'ms-graph', 'Microsoft Graph (mail, SharePoint, Teams)', w('microsoft graph|graph api|sharepoint')],
  ['ai', 'ai-providers', 'AI providers (Claude / OpenAI / OpenRouter / DeepSeek / Gemini)', w('openai|openrouter|anthropic|claude|deepseek|gemini')],
  ['ai', 'ai-agent', 'AI agent / assistant (tools + RAG, μέσα στην εφαρμογή)', w('assistant agent|ai agent|ai assistant|rag agent|lib/assistant|chatbot|tool[- ]calling|rfp agent|advisor')],
  ['ai', 'ai-usage', 'AI usage / κόστος / budget guard (AiUsage)', w('aiusage|ai usage|budget guard')],
  ['ai', 'ocr', 'OCR εγγράφων', w('ocr')],
  ['media', 'video-remotion', 'Video production (Remotion / motion-studio)', w('remotion|motion-studio|motion video')],
  ['iot', 'milesight', 'Milesight (LoRaWAN / κάμερες, webhooks)', w('milesight')],
];

const SKILL = { vies: 'vies', elta: 'elta-courier', dhl: 'dhl-express', geniki: 'geniki-taxydromiki', woocommerce: 'woocommerce', softone: 'softone',
  viva: 'viva-fiscalisation', 'dg-design-system': 'dg-design-system', 'video-remotion': 'motion-video' };

/** Evidence lines of one analysis report that mention a family. */
export function evidence(report, re) {
  const lines = [...(report.external_integrations || []), ...(report.reusable_components || []), ...(report.ai_integrations || [])]
    .map((l) => (typeof l === 'string' ? l : JSON.stringify(l)));
  if (typeof report.auth === 'string') lines.push(report.auth); else if (report.auth) lines.push(JSON.stringify(report.auth));
  return lines.filter((l) => re.test(l)).map((l) => l.slice(0, 220));
}

export function build(reports) {
  return FAMILIES.map(([group, id, name, re]) => {
    const repos = reports.map((r) => ({ repo: r.name, sha: (r.commit_sha || '').slice(0, 7) || null, evidence: evidence(r, re) }))
      .filter((x) => x.evidence.length).sort((a, b) => b.evidence.length - a.evidence.length);
    return { id, group, name, skill: SKILL[id] || null, status: 'candidate', count: repos.length, repos };
  }).filter((f) => f.count || f.skill); // a house skill counts even with no repo hit yet
}

// Design systems made as Claude skills: brand rules + whatever ready components they ship.
const DS_USE = { 'dg-design-system': 'ΠΑΝΤΑ για admin / εσωτερικές οθόνες', 'vengeance-ui': 'έτοιμα components πάνω σε shadcn/ui για κάθε DGSoft έργο (public, landing, sections)',
  'wwa-design-system': 'ΜΟΝΟ για το public site της WWA', 'nova-design-system': 'ΜΟΝΟ για υλικό NOVA' };
const walk = (d, depth = 0) => { try { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') ? [] : e.isDirectory() ? (depth < 5 ? walk(path.join(d, e.name), depth + 1) : []) : [path.join(d, e.name)]); } catch { return []; } };

export function designSystems(roots) {
  const found = new Map();
  for (const skillMd of roots.flatMap((r) => walk(r)).filter((f) => f.endsWith('SKILL.md'))) {
    const dir = path.dirname(skillMd), name = path.basename(dir);
    if (!/design-system|vengeance-ui/.test(name) || /~g\d+/.test(dir)) continue;
    const md = fs.readFileSync(skillMd, 'utf8');
    const description = (md.match(/^description:\s*"?(.+?)"?\s*$/m)?.[1] || '').slice(0, 300);
    const files = walk(dir);
    const components = files.filter((f) => /\.(tsx|jsx)$/.test(f)).map((f) => path.basename(f).replace(/\.(tsx|jsx)$/, '')).sort();
    const tokens = files.some((f) => /\.css$|tailwind\.config/.test(f));
    const prev = found.get(name);
    if (!prev || components.length > prev.components.length) found.set(name, { name, use: DS_USE[name] || null, description, components, tokens, path: dir });
  }
  return [...found.values()].filter((d) => d.use || d.components.length || d.tokens).sort((a, b) => b.components.length - a.components.length);
}

// Ready components: skills that carry a component.json manifest (written by /office-component).
export function readyComponents(skillsRoot) {
  let names = []; try { names = fs.readdirSync(skillsRoot); } catch {}
  return names.flatMap((n) => { try { const m = JSON.parse(fs.readFileSync(path.join(skillsRoot, n, 'component.json'), 'utf8')); return m.id && m.name ? [{ ...m, skill: n }] : []; } catch { return []; } });
}

/** A manifest wins over keyword matching: its family becomes a ready package (or is added if new). */
export function mergeReady(families, ready) {
  for (const m of ready) {
    const f = families.find((x) => x.id === m.id);
    const extra = { name: m.name, skill: m.skill, status: m.status || 'candidate', version: m.version || null, env: m.env || [], requires: m.requires || [], fromCustomer: m.fromCustomer || [], offer: m.offer || null, customerName: m.customerName || null, ready: true };
    if (f) Object.assign(f, extra); else families.push({ id: m.id, group: m.group || 'services', count: 0, repos: [], ...extra });
    // `covers`: other families the same package satisfies (e.g. media-gallery also covers bunny-cdn). They keep their own name.
    for (const id of m.covers || []) { const c = id !== m.id && families.find((x) => x.id === id); if (c) Object.assign(c, { ...extra, name: c.name }); }
  }
  return families;
}

if (process.argv.includes('--selftest')) {
  const assert = (await import('node:assert/strict')).default;
  const out = build([{ name: 'a', commit_sha: '1234567890', external_integrations: ['ELTA Courier vouchers', 'Viva Smart Checkout'], reusable_components: ['lib/afm2info.ts'] },
    { name: 'b', external_integrations: ['delta sync', 'bacs'] }]);
  assert.deepEqual(out.filter((f) => f.count).map((f) => f.id).sort(), ['afm2info', 'elta', 'viva']);
  assert.equal(out.find((f) => f.id === 'video-remotion').skill, 'motion-video'); // kept via its skill, 0 repos // "delta"/"bacs" must not match elta/acs
  assert.equal(out.find((f) => f.id === 'elta').repos[0].sha, '1234567');
  const merged = mergeReady(out, [{ id: 'elta', name: 'x', skill: 'elta-courier', status: 'verified', version: '1.2.0' }, { id: 'wolt-drive', name: 'Wolt Drive', group: 'couriers', skill: 'wolt-drive' }]);
  assert.equal(merged.find((f) => f.id === 'elta').status, 'verified');
  assert.equal(merged.find((f) => f.id === 'wolt-drive').ready, true); // a new component appears without touching FAMILIES
  console.log('catalog selftest ok');
} else {
  const dir = path.join(ROOT, 'reports/analysis');
  const reports = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return { ...r, name: r.name || f.slice(0, -5) };
  });
  const families = mergeReady(build(reports), readyComponents(path.join(os.homedir(), '.claude/skills')));
  const ds = designSystems([path.join(os.homedir(), '.claude/skills'), path.join(os.homedir(), '.claude/plugins/synced')]);
  const out = { generated: new Date().toISOString().slice(0, 10), source: `reports/analysis (${reports.length} repos)`,
    note: 'status=candidate: keyword match in an analysis report, not verified as identical code. Verify the best source before reuse.', families, designSystems: ds };
  fs.writeFileSync(path.join(ROOT, 'registry/components/integrations-catalog.json'), JSON.stringify(out, null, 2) + '\n');
  for (const d of ds) console.log(`design-system ${d.name.padEnd(20)} ${d.components.length} components${d.tokens ? ' + tokens' : ''}  ${d.components.join(', ')}`);
  // Η εταιρική μνήμη μαθαίνει αμέσως ό,τι άλλαξε στα skills (στο παρασκήνιο, δεν κόβει το build).
  try { (await import('node:child_process')).spawn('bash', [path.join(ROOT, '.claude/hooks/ingest-skills-if-stale.sh')], { detached: true, stdio: 'ignore' }).unref(); } catch {}
  for (const f of families) console.log(`${f.group.padEnd(11)} ${f.id.padEnd(17)} ${String(f.count).padStart(2)}  ${f.repos.slice(0, 5).map((r) => r.repo).join(', ')}`);
}
