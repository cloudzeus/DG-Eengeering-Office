#!/usr/bin/env node
// Build the repository registry from GitHub metadata (Phase 1, cheap pass).
// Input : registry/repositories/portfolio-raw.json  (gh repo list ... --json)
// Output: registry/repositories/index.json  + INDEX.md
// Pure metadata — no cloning, no deep analysis. Deep analysis fills analysis.* later.
//
// Usage: node scripts/discovery/build-registry.mjs
// Re-run anytime: it preserves existing analysis state keyed by repo name.

import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const dir = path.join(root, 'registry/repositories');
const raw = JSON.parse(fs.readFileSync(path.join(dir, 'portfolio-raw.json'), 'utf8'));
const prevPath = path.join(dir, 'index.json');
const prev = fs.existsSync(prevPath)
  ? Object.fromEntries(JSON.parse(fs.readFileSync(prevPath, 'utf8')).repositories.map(r => [r.name, r]))
  : {};

// Light, explicitly-flagged domain inference from the repo name. Not authoritative.
const DOMAIN = [
  [/soft|s1|erp|woocomm|connector|sync|pim|vtiger|magento/i, 'erp-integration'],
  [/hotel|villa|breeze|rental|ionian|corfu|achilleion|acheilion|pms|strapi.*hotel|newionian/i, 'hospitality'],
  [/parking|peoplecount|people-counter|lpr|milesight|camera|counting|survey|iot|mqtt|sensor/i, 'iot-vision'],
  [/video|zego|conference|stream|hotelvideo|cursorvideo|vcvideo/i, 'video'],
  [/crm|callcenter|sipbot|kimon|stamos/i, 'crm-comms'],
  [/gdpr|espa|vat|legal/i, 'compliance'],
  [/boilerplate|template|betterauth|myboiler|softboiler|postgres-boiler/i, 'boilerplate'],
  [/ecom|shop|woo|b2b|gellato|euronics|kolleris|damask|jordan/i, 'ecommerce-retail'],
  [/dgproject|dgbpm|dgsmart|dgsoft|dg-complete|dgconsult|office/i, 'dg-platform'],
  [/file|share|stamp/i, 'files'],
  [/portfolio|website|site|front|landing/i, 'web-presence'],
];
const inferDomain = (name, desc = '') => {
  const hay = `${name} ${desc || ''}`;
  for (const [re, d] of DOMAIN) if (re.test(hay)) return d;
  return 'unclassified';
};

const tierOf = (r) => {
  if (r.isFork) return 'F-fork';
  if (r.isArchived) return 'X-archived';
  const y = (r.pushedAt || '').slice(0, 4);
  if (y >= '2026') return 'A-active';
  if (y === '2025') return 'B-recent';
  return 'C-legacy';
};

const repositories = raw
  .map(r => {
    const p = prev[r.name] || {};
    return {
      name: r.name,
      visibility: r.isPrivate ? 'private' : 'public',
      archived: !!r.isArchived,
      fork: !!r.isFork,
      language: r.primaryLanguage?.name || null,
      pushed_at: (r.pushedAt || '').slice(0, 10),
      disk_kb: r.diskUsage ?? null,
      default_branch: r.defaultBranchRef?.name || null,
      description: r.description || null,
      tier: tierOf(r),
      domain_inferred: inferDomain(r.name, r.description),
      // deep-analysis slots (filled by Phase 1 subagents; preserved across re-runs)
      analysis: p.analysis || {
        status: 'pending',          // pending | analyzing | done | skipped
        commit_sha: null,           // SHA analyzed (resumable checkpoint)
        analyzed_at: null,
        product_or_customer: null,
        frameworks: null, databases: null, architecture: null,
        integrations: null, auth: null, deployment: null, testing: null,
        ai_integrations: null, mcp_servers: null,
        reusable_components: null, tech_debt: null, risks: null,
        similar_to: null, skip_reason: null,
      },
    };
  })
  .sort((a, b) => (a.tier + b.pushed_at).localeCompare(b.tier + a.pushed_at) || b.pushed_at.localeCompare(a.pushed_at));

const byTier = {};
for (const r of repositories) (byTier[r.tier] ??= []).push(r);

const out = {
  generated: new Date().toISOString().slice(0, 10),
  account: 'cloudzeus',
  total: repositories.length,
  counts: Object.fromEntries(Object.entries(byTier).map(([t, v]) => [t, v.length])),
  analyzed: repositories.filter(r => r.analysis.status === 'done').length,
  repositories,
};
fs.writeFileSync(prevPath, JSON.stringify(out, null, 2) + '\n');

// Human-readable index
const esc = s => (s ?? '').toString().replace(/\|/g, '\\|');
let md = `# Repository Registry — cloudzeus\n\n`;
md += `Generated ${out.generated} from GitHub metadata. ${out.total} repos. `;
md += `Analyzed (deep): ${out.analyzed}/${out.total}.\n\n`;
md += `Tier counts: ${Object.entries(out.counts).map(([t, n]) => `${t}=${n}`).join(' · ')}\n\n`;
md += `> Domains are **inferred from names** (not authoritative) until deep analysis runs.\n\n`;
const tierTitle = {
  'A-active': 'Tier A — Active (pushed 2026): deep-analyze first',
  'B-recent': 'Tier B — Recent (2025)',
  'C-legacy': 'Tier C — Legacy (≤2024)',
  'F-fork': 'Forks — skip deep analysis unless flagged (document reason)',
  'X-archived': 'Archived — skip unless flagged (document reason)',
};
for (const tier of ['A-active', 'B-recent', 'C-legacy', 'F-fork', 'X-archived']) {
  const rows = byTier[tier]; if (!rows) continue;
  md += `## ${tierTitle[tier]} (${rows.length})\n\n`;
  md += `| repo | vis | lang | pushed | domain (inferred) | analysis |\n`;
  md += `|------|-----|------|--------|-------------------|----------|\n`;
  for (const r of rows) {
    md += `| ${esc(r.name)} | ${r.visibility[0]} | ${esc(r.language) || '?'} | ${r.pushed_at} | ${r.domain_inferred} | ${r.analysis.status} |\n`;
  }
  md += `\n`;
}
fs.writeFileSync(path.join(dir, 'INDEX.md'), md);
console.log(`registry: ${out.total} repos, tiers ${JSON.stringify(out.counts)}, analyzed ${out.analyzed}`);
