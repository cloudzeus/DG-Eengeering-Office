import { callTool } from '@/lib/dgproject-mcp.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Existing PMS projects (for the "link to existing" dropdown).
export async function GET() {
  try {
    const list = await callTool('list_projects', { limit: 200 });
    const projects = (Array.isArray(list) ? list : []).map((p: any) => ({ id: p.id, name: p.name, code: p.projectCode || p.code || '' }));
    return Response.json({ projects });
  } catch (e) { return Response.json({ projects: [], error: e instanceof Error ? e.message : String(e) }, { status: 200 }); }
}
