import { NextRequest } from 'next/server';
import { analyzeProject, customerProposal, generateMockup } from '@/lib/analyst.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Analyze (if needed) -> simple design + customer proposal + a ui/ux mockup (part of the proposal).
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!b.description?.trim()) return Response.json({ error: 'περιγραφή required' }, { status: 400 });
  try {
    const analysis = b.analysis || (await analyzeProject({ description: b.description }));
    const [proposal, mockup] = await Promise.all([
      customerProposal({ description: b.description, analysis, feedback: b.feedback || null }),
      generateMockup({ description: b.description, analysis, feedback: b.mockupFeedback || b.feedback || null }),
    ]);
    return Response.json({ analysis, proposal, mockup });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
