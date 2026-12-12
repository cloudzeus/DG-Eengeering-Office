#!/usr/bin/env node
// Fold per-repo analysis JSON reports into the registry (Phase 1, deep pass).
// Reads reports/analysis/*.json (written by analysis subagents) and merges each
// into registry/repositories/index.json under repositories[].analysis.
// Idempotent; safe to re-run as batches complete.
//
// Usage: node scripts/discovery/fold-analysis.mjs

import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const idxPath = path.join(root, 'registry/repositories/index.json');
const repDir = path.join(root, 'reports/analysis');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const byName = Object.fromEntries(idx.repositories.map(r => [r.name, r]));

const reports = fs.existsSync(repDir) ? fs.readdirSync(repDir).filter(f => f.endsWith('.json')) : [];
let folded = 0;
for (const f of reports) {
  let a;
  try { a = JSON.parse(fs.readFileSync(path.join(repDir, f), 'utf8')); }
  catch (e) { console.error(`skip ${f}: ${e.message}`); continue; }
  const key = String(a.name || '').replace(/^.*\//, ''); // strip any owner/ prefix
  const r = byName[key];
  if (!r) { console.error(`skip ${f}: '${a.name}' not in registry`); continue; }
  a.name = key;
  r.analysis = {
    status: a.skip_reason ? 'skipped' : 'done',
    commit_sha: a.commit_sha ?? null,
    analyzed_at: a.analyzed_at ?? new Date().toISOString().slice(0, 10),
    product_or_customer: a.product_or_customer ?? null,
    frameworks: a.frameworks ?? null,
    databases: a.databases ?? null,
    architecture: a.architecture ?? null,
    integrations: a.external_integrations ?? a.integrations ?? null,
    auth: a.auth ?? null,
    deployment: a.deployment ?? null,
    testing: a.testing ?? null,
    ai_integrations: a.ai_integrations ?? null,
    mcp_servers: a.mcp_servers ?? null,
    reusable_components: a.reusable_components ?? null,
    tech_debt: a.tech_debt ?? null,
    risks: a.risks ?? null,
    similar_to: a.similar_to ?? null,
    skip_reason: a.skip_reason ?? null,
    business_domain: a.business_domain ?? null,
    evidence: a.evidence ?? null,
    notes: a.notes ?? null,
  };
  if (a.business_domain) r.domain_inferred = a.business_domain; // upgrade inferred -> evidence-based
  folded++;
}
idx.analyzed = idx.repositories.filter(r => r.analysis.status === 'done').length;
idx.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n');
console.log(`folded ${folded} report(s); analyzed now ${idx.analyzed}/${idx.total}. Re-run build-registry.mjs to refresh INDEX.md.`);
