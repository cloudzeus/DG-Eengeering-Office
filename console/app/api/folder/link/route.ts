import { NextRequest } from 'next/server';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { listLocalFolders } from '@/lib/folders';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

// Link a folder to an existing PMS project, or create a new PMS project and link it.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const f = listLocalFolders().find((x) => x.repo === b.repo);
  if (!f) return Response.json({ error: 'άγνωστο folder' }, { status: 400 });

  let pmsId = b.pmsId as string | undefined;
  let pmsName = b.pmsName as string | undefined;
  try {
    if (b.createName) { // create a new PMS project first
      const created = await callTool('create_project', { name: b.createName, status: 'active', is_internal: false });
      pmsId = created?.id; pmsName = created?.name || b.createName;
      if (!pmsId) return Response.json({ error: 'δεν δημιουργήθηκε project' }, { status: 500 });
    }
    if (!pmsId || !pmsName) return Response.json({ error: 'λείπει PMS project' }, { status: 400 });

    execFileSync('node', [
      path.join(OFFICE, 'scripts/synchronization/link-project.mjs'), 'link', f.repo,
      '--pms-id', pmsId, '--pms-name', pmsName, '--primary', f.folder, '--verified',
    ], { cwd: OFFICE, encoding: 'utf8' });

    appendAudit({ agent: 'console-operator', action: b.createName ? 'create+link-project' : 'link-project', target: f.repo, scope: pmsId });
    return Response.json({ ok: true, repo: f.repo, pmsId, pmsName, created: !!b.createName });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
