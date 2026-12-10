// Project Management environment: a project spanning multiple folders (web/mobile/docs),
// its real PMS task board, and agent-driven task threads. Built on DGproject MCP + analyst + RAG.
import fs from 'node:fs';
import path from 'node:path';
import { listLocalFolders } from './folders';
import { callTool } from './dgproject-mcp.mjs';

export type Part = { label: string; path: string };
export type PmTask = { id: string; title: string; status: string; description?: string; priority?: string; agent?: string | null; part?: string | null };
export type Project = { repo: string; folder: string; pmsId: string | null; pmsName: string | null; parts: Part[]; tasks: PmTask[] };

const PART_DIRS = ['web', 'mobile', 'docs', 'app', 'api', 'server', 'backend', 'frontend', 'admin', 'native'];

export function partsOf(folder: string): Part[] {
  const found: Part[] = [];
  for (const k of PART_DIRS) { try { if (fs.statSync(path.join(folder, k)).isDirectory()) found.push({ label: k, path: path.join(folder, k) }); } catch {} }
  return found.length ? found : [{ label: 'app', path: folder }];
}

// Pull the "[agent: x]" and "[part: y]" tags we embed in task descriptions.
function tag(desc: string | undefined, key: string): string | null {
  const m = (desc || '').match(new RegExp(`\\[${key}:\\s*([^\\]]+)\\]`, 'i'));
  return m ? m[1].trim() : null;
}

export async function getProject(repo: string): Promise<Project | null> {
  const f = listLocalFolders().find((x) => x.repo === repo);
  if (!f) return null;
  let raw: any[] = [];
  if (f.pmsId) { try { raw = (await callTool('list_tasks', { project_id: f.pmsId })) || []; } catch {} }
  const tasks: PmTask[] = raw.map((t: any) => ({
    id: t.id, title: t.title, status: t.status || 'todo', description: t.description, priority: t.priority,
    agent: t.agentKey || tag(t.description, 'agent'), part: tag(t.description, 'part'),
  }));
  return { repo: f.repo, folder: f.folder, pmsId: f.pmsId, pmsName: f.pmsName, parts: partsOf(f.folder), tasks };
}

export const COLUMNS: { key: string; label: string; statuses: string[] }[] = [
  { key: 'todo', label: 'Backlog / Σχεδιασμός', statuses: ['todo', 'new', 'planning', 'backlog', 'blocked'] },
  { key: 'in_progress', label: 'Σε εξέλιξη', statuses: ['in_progress', 'doing', 'started'] },
  { key: 'review', label: 'Review', statuses: ['review', 'in_review'] },
  { key: 'done', label: 'Έτοιμα', statuses: ['done', 'completed', 'closed'] },
];
