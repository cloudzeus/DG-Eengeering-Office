import { NextRequest } from 'next/server';
import { analyzeProject } from '@/lib/analyst.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // opus-5-5 analysis can take ~45s+

export async function POST(req: NextRequest) {
  let b: any;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.description?.trim()) return Response.json({ error: 'description required' }, { status: 400 });
  try {
    const analysis = await analyzeProject({ description: b.description.trim(), feedback: b.feedback || null, prior: b.prior || null });
    return Response.json({ analysis });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
