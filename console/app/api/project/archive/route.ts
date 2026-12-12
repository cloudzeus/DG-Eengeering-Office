import { NextRequest } from 'next/server';
import { archiveProject, lastArchive } from '@/lib/project-archive';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 600; // πολλά συνημμένα = λεπτά

export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  try { return Response.json(await archiveProject(String(b.repo ?? ''))); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message.split('\n')[0] : String(e) }, { status: 500 }); }
}

export async function GET(req: NextRequest) { return Response.json({ last: lastArchive(req.nextUrl.searchParams.get('repo') ?? '') }); }
