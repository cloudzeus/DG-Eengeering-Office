// Server-only: read the Engineering Office's own files (the console lives inside
// DG-Engineering-Office/console, so the office root is the parent directory).
import fs from 'node:fs';
import path from 'node:path';

const OFFICE_ROOT = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

function readJson<T>(rel: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(path.join(OFFICE_ROOT, rel), 'utf8')) as T; }
  catch { return fallback; }
}
function readText(rel: string): string | null {
  try { return fs.readFileSync(path.join(OFFICE_ROOT, rel), 'utf8'); } catch { return null; }
}

export type ProjectBinding = {
  repo: string; pms_project_id: string | null; pms_project_name: string | null;
  primary_folder: string | null; folders: string[]; verified: boolean;
};

export function getBindings(): ProjectBinding[] {
  const db = readJson<{ bindings: Record<string, ProjectBinding> }>('registry/projects/bindings.json', { bindings: {} });
  return Object.values(db.bindings);
}

/** Projects that are linked to a PMS project (the ones we actively coordinate). */
export function getLinkedProjects(): ProjectBinding[] {
  return getBindings().filter((b) => b.pms_project_id).sort((a, b) => (a.pms_project_name || '').localeCompare(b.pms_project_name || ''));
}

export function getReusableComponents(): Array<{ name: string; what: string; priority?: string; sources?: string[] }> {
  const db = readJson<{ components: any[] }>('registry/components/reusable-components.json', { components: [] });
  return db.components || [];
}

export function getOfficeStatus() {
  const state = readJson<any>('state/execution-state.json', {});
  const sec = readText('reports/security-findings.md') || '';
  const securityFindings = (sec.match(/^\|\s*\d+\s*\|/gm) || []).length; // table rows
  const pms = readJson<{ count?: number }>('registry/projects/pms-projects.json', {});
  const bindings = getBindings();
  return {
    updated: state.updated || null,
    repoTotal: state.repo_total || null,
    pmsProjects: pms.count || null,
    linked: bindings.filter((b) => b.pms_project_id).length,
    reposMapped: bindings.length,
    securityFindings,
    openDecisions: Array.isArray(state.open_for_user) ? state.open_for_user.length : null,
  };
}
