import { NextRequest } from 'next/server';
import { listLocalFolders } from '@/lib/folders';
import { analyzeFolder, ingestFolderReport } from '@/lib/analyst.mjs';
import { appendAudit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Analyze a picked local folder (what it does + reusable pieces) and ingest it into memory.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const f = listLocalFolders().find((x) => x.repo === b.repo);
  if (!f) return Response.json({ error: 'άγνωστο folder' }, { status: 400 });
  try {
    const report = await analyzeFolder({ path: f.folder, name: f.repo });
    await ingestFolderReport(report);
    appendAudit({ agent: 'console-operator', action: 'analyze-folder', target: f.repo });
    return Response.json({ report });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
