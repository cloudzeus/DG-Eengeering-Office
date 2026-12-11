// Full project dossier for the console: analysis + PMS + memory + Claude Code history.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { listLocalFolders } from './folders';
import { recall, listDocs } from './rag.mjs';
import { callTool } from './dgproject-mcp.mjs';
import { listEnvKeys } from './env-manager';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

export type Prompt = { ts: string; text: string };
export type TreeNode = { name: string; children: string[] };
export type AgentRole = { name: string; desc: string };
export type AuditRow = { ts: string; agent: string; action: string; target: string };
export type Dossier = {
  repo: string; folder: string; pmsId: string | null; pmsName: string | null; pmsCode: string | null;
  analysis: any | null;
  pms: { tasks: any[]; questions: any[]; error: string | null };
  memory: { title: string; score: number; kind: string }[];
  claude: { dir: string | null; sessions: number; totalLines: number; prompts: Prompt[] };
  documents: { name: string; chunks: number }[];
  tree: TreeNode[];
  agents: { roster: AgentRole[]; activity: AuditRow[] };
  envKeys: string[];
};

const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'build', '.turbo', 'coverage', 'out', 'vendor', '.vercel']);

function treeOf(folder: string): TreeNode[] {
  let top: fs.Dirent[]; try { top = fs.readdirSync(folder, { withFileTypes: true }); } catch { return []; }
  const out: TreeNode[] = [];
  for (const e of top.sort((a, b) => (b.isDirectory() ? 1 : 0) - (a.isDirectory() ? 1 : 0) || a.name.localeCompare(b.name))) {
    if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
    if (e.isDirectory()) {
      let kids: string[] = [];
      try { kids = fs.readdirSync(path.join(folder, e.name)).filter((n) => !n.startsWith('.') && !SKIP.has(n)); } catch {}
      out.push({ name: e.name + '/', children: kids.slice(0, 14) });
    } else out.push({ name: e.name, children: [] });
    if (out.length > 44) break;
  }
  return out;
}

function roster(): AgentRole[] {
  const dir = path.join(OFFICE, '.claude/agents');
  let files: string[] = []; try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')); } catch { return []; }
  return files.map((f) => {
    let desc = '';
    try { const m = fs.readFileSync(path.join(dir, f), 'utf8').match(/description:\s*(.+)/i); desc = m ? m[1].trim().replace(/^["']|["']$/g, '') : ''; } catch {}
    return { name: f.replace(/\.md$/, ''), desc: desc.slice(0, 130) };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function audit(repo: string, pmsId: string | null): AuditRow[] {
  let lines: string[] = [];
  try { lines = fs.readFileSync(path.join(OFFICE, 'state/audit.log.jsonl'), 'utf8').trim().split('\n'); } catch { return []; }
  const rows: any[] = [];
  for (const l of lines.slice(-500)) { try { rows.push(JSON.parse(l)); } catch {} }
  const rel = rows.filter((o) => o.target === repo || (pmsId && o.scope === pmsId) || JSON.stringify(o.refs || '').includes(repo));
  return (rel.length ? rel : rows).slice(-18).reverse()
    .map((o) => ({ ts: (o.ts || o.timestamp || '').slice(0, 16).replace('T', ' '), agent: o.agent || '', action: o.action || '', target: o.target || o.scope || '' }));
}

function readAnalysis(repo: string): any | null {
  try { return JSON.parse(fs.readFileSync(path.join(OFFICE, `reports/analysis/${repo}.json`), 'utf8')); }
  catch { return null; }
}

// Is this a genuine human prompt (not a tool result, system reminder, caveat or command echo)?
function humanText(o: any): string | null {
  if (o?.type !== 'user' || !o.message || o.isMeta) return null;
  const c = o.message.content;
  if (Array.isArray(c) && c.some((b: any) => b?.type === 'tool_result')) return null;
  let txt = typeof c === 'string' ? c : Array.isArray(c) ? c.map((b: any) => (typeof b === 'string' ? b : b?.text || '')).join(' ') : '';
  txt = txt.replace(/<[^>]*>[\s\S]*?<\/[^>]*>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!txt || txt.length < 6) return null;
  if (/^(Caveat|\[Request interrupted|Local command|This session is being continued|Please continue)/i.test(txt)) return null;
  return txt.slice(0, 180);
}

/** Extract the real human prompts across all Claude Code sessions for this folder (the dev history). */
function claudeHistory(folder: string): Dossier['claude'] {
  const dir = path.join(os.homedir(), '.claude/projects', folder.replace(/\//g, '-'));
  let files: string[] = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')); } catch { return { dir: null, sessions: 0, totalLines: 0, prompts: [] }; }
  let totalLines = 0;
  const prompts: Prompt[] = [];
  for (const f of files) {
    let content = ''; try { content = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; }
    const lines = content.split('\n');
    totalLines += lines.length;
    for (const line of lines) {
      if (!line.trim()) continue;
      let o: any; try { o = JSON.parse(line); } catch { continue; }
      const txt = humanText(o);
      if (txt) prompts.push({ ts: (o.timestamp || '').slice(0, 16).replace('T', ' '), text: txt });
    }
  }
  prompts.sort((a, b) => b.ts.localeCompare(a.ts)); // newest first
  // de-duplicate consecutive identical prompts
  const dedup: Prompt[] = [];
  for (const p of prompts) if (dedup[dedup.length - 1]?.text !== p.text) dedup.push(p);
  return { dir, sessions: files.length, totalLines, prompts: dedup.slice(0, 250) };
}

/** Is a Claude Code session for this folder active right now? (newest transcript mtime) */
export function sessionActivity(folder: string): { active: boolean; lastAt: string | null; agoMin: number | null } {
  const dir = path.join(os.homedir(), '.claude/projects', folder.replace(/\//g, '-'));
  let newest = 0;
  try { for (const f of fs.readdirSync(dir)) if (f.endsWith('.jsonl')) { const m = fs.statSync(path.join(dir, f)).mtimeMs; if (m > newest) newest = m; } } catch {}
  if (!newest) return { active: false, lastAt: null, agoMin: null };
  const agoMin = Math.round((Date.now() - newest) / 60000);
  return { active: agoMin < 3, lastAt: new Date(newest).toISOString().slice(0, 16).replace('T', ' '), agoMin };
}

export function folderForRepo(repo: string): string | null {
  return listLocalFolders().find((x) => x.repo === repo)?.folder || null;
}

export async function getDossier(repo: string): Promise<Dossier | null> {
  const f = listLocalFolders().find((x) => x.repo === repo);
  if (!f) return null;
  const analysis = readAnalysis(repo);

  const pms: Dossier['pms'] = { tasks: [], questions: [], error: null };
  if (f.pmsId) {
    try { pms.tasks = (await callTool('list_tasks', { project_id: f.pmsId })) || []; } catch (e) { pms.error = e instanceof Error ? e.message : String(e); }
    try { const cq = (await callTool('list_customer_questions', { project_id: f.pmsId })) || []; pms.questions = cq; } catch {}
  }

  let memory: Dossier['memory'] = [];
  try { memory = (await recall(`${repo} ${f.pmsName || ''} ${analysis?.business_domain || ''}`.slice(0, 300), { k: 8, log: false })).hits.map((h: any) => ({ title: h.title, score: h.score, kind: h.kind })); } catch {}

  let documents: Dossier['documents'] = [];
  try { documents = await listDocs(repo); } catch {}

  return {
    repo: f.repo, folder: f.folder, pmsId: f.pmsId, pmsName: f.pmsName, pmsCode: null,
    analysis, pms, memory, claude: claudeHistory(f.folder),
    documents, tree: treeOf(f.folder), agents: { roster: roster(), activity: audit(repo, f.pmsId) },
    envKeys: listEnvKeys(f.folder),
  };
}
