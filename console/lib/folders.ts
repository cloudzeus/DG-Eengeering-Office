// Local project folders for the console: which are analyzed (in memory) and which are PMS-linked.
import fs from 'node:fs';
import path from 'node:path';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

export type FolderInfo = {
  repo: string;
  folder: string;
  exists: boolean;
  analyzed: boolean;
  pmsId: string | null;
  pmsName: string | null;
};

function analyzedSet(): Set<string> {
  try { return new Set(fs.readdirSync(path.join(OFFICE, 'reports/analysis')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))); }
  catch { return new Set(); }
}

function bindingsByRepo(): Record<string, { pms_project_id: string | null; pms_project_name: string | null }> {
  try {
    const b = JSON.parse(fs.readFileSync(path.join(OFFICE, 'registry/projects/bindings.json'), 'utf8'));
    const coll = b.bindings || b.projects || b; // bindings is an object keyed by repo
    const list = Array.isArray(coll) ? coll : Object.values(coll);
    const map: Record<string, any> = {};
    for (const x of list as any[]) {
      const repo = x?.repo || x?.repository;
      if (repo) map[repo] = { pms_project_id: x.pms_project_id ?? null, pms_project_name: x.pms_project_name ?? null };
    }
    return map;
  } catch { return {}; }
}

export function listLocalFolders(): FolderInfo[] {
  const analyzed = analyzedSet();
  const binds = bindingsByRepo();
  const out: FolderInfo[] = [];
  const seen = new Set<string>();
  try {
    const tsv = fs.readFileSync(path.join(OFFICE, 'registry/projects/local-checkouts.tsv'), 'utf8').split('\n').slice(1);
    for (const line of tsv) {
      if (!line.trim()) continue;
      const [repo, folder] = line.split('\t').map((s) => s?.trim());
      if (!repo || !folder || seen.has(repo)) continue;
      seen.add(repo);
      out.push({
        repo, folder,
        exists: (() => { try { return fs.statSync(folder).isDirectory(); } catch { return false; } })(),
        analyzed: analyzed.has(repo),
        pmsId: binds[repo]?.pms_project_id ?? null,
        pmsName: binds[repo]?.pms_project_name ?? null,
      });
    }
  } catch { /* no tsv */ }
  return out.filter((f) => f.exists).sort((a, b) => a.repo.localeCompare(b.repo));
}
