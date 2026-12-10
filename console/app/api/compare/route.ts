import { NextRequest } from 'next/server';
import { compareComponents } from '@/lib/analyst.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let b: any;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.component?.trim()) return Response.json({ error: 'component required' }, { status: 400 });
  try { return Response.json({ result: await compareComponents({ component: b.component.trim() }) }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
